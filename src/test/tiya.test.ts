import { beforeEach, describe, expect, it, vi } from 'vitest';
import type Hls from 'hls.js';
import type { ErrorData } from 'hls.js';
import { filterAndSortChannels } from '@/hooks/useFilteredChannels';
import { parseM3U } from '@/parser/m3uParser';
import { parseXmltv } from '@/parser/xmltvParser';
import { destroyHlsInstance } from '@/player/LivePlayer';
import { classifyHlsError } from '@/player/playerErrorClassifier';
import { DEFAULT_FILTERS, useAppStore } from '@/state/useAppStore';
import { loadFavorites } from '@/storage/localStorage';
import { detectStreamFormat } from '@/utils/streamFormat';

const SAMPLE_M3U = `#EXTM3U
#EXTINF:-1 tvg-id="DDNews.in" tvg-logo="https://example.com/dd.png" tvg-country="IN" tvg-language="hin;eng" group-title="News",DD News 1080p
https://example.com/ddnews.m3u8

# Duplicate URL with less metadata should merge cleanly
#EXTINF:-1 tvg-id="DDNews.in" group-title="General",DD News
https://example.com/ddnews.m3u8

# Malformed entry (no URL)
#EXTINF:-1 tvg-id="Broken",Broken Channel
#EXTINF:-1 tvg-id="BBCSport.uk" tvg-country="UK" tvg-language="en" group-title="Sports",BBC Sport HD
https://example.com/bbcsport.m3u8

# Invalid protocol should be skipped safely
#EXTINF:-1,Bad Protocol
javascript:alert(1)
`;

describe('M3U Parser', () => {
  it('parses metadata, deduplicates URLs, normalizes country/language, and skips malformed entries', () => {
    const channels = parseM3U(SAMPLE_M3U, 'iptv-org', 1000);
    expect(channels).toHaveLength(2);

    const dd = channels[0];
    expect(dd.name).toBe('DD News 1080p');
    expect(dd.country).toBe('IN');
    expect(dd.countryName).toBe('India');
    expect(dd.languageNames).toEqual(['Hindi', 'English']);
    expect(dd.categories).toContain('News');
    expect(dd.quality).toBe('1080p');

    const bbc = channels[1];
    expect(bbc.country).toBe('GB'); // UK normalized to GB
    expect(bbc.countryName).toBe('United Kingdom');
    expect(bbc.quality).toBe('HD');
  });
});

describe('Filtering and Sorting', () => {
  it('filters by country, language, category, search and sorts A-Z / Z-A', () => {
    const channels = parseM3U(SAMPLE_M3U, 'iptv-org', 1000);

    const onlyIndia = filterAndSortChannels(
      channels,
      { ...DEFAULT_FILTERS, country: 'IN' },
      'az',
      new Set(),
      [],
      []
    );
    expect(onlyIndia).toHaveLength(1);
    expect(onlyIndia[0].name).toContain('DD News');

    const searchSports = filterAndSortChannels(
      channels,
      { ...DEFAULT_FILTERS, search: 'sport' },
      'za',
      new Set(),
      [],
      []
    );
    expect(searchSports).toHaveLength(1);
    expect(searchSports[0].name).toContain('BBC Sport');

    const sortedZA = filterAndSortChannels(
      channels,
      DEFAULT_FILTERS,
      'za',
      new Set(),
      [],
      []
    );
    expect(sortedZA[0].name).toBe('DD News 1080p');
    expect(sortedZA[1].name).toBe('BBC Sport HD');
  });
});

describe('Favorites Persistence & Custom Playlist Import', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('persists favorites in Zustand store and LocalStorage', () => {
    const store = useAppStore.getState();
    store.toggleFavorite('ch-1');
    expect(useAppStore.getState().favoriteSet.has('ch-1')).toBe(true);
    expect(loadFavorites()).toContain('ch-1');

    store.toggleFavorite('ch-1');
    expect(useAppStore.getState().favoriteSet.has('ch-1')).toBe(false);
  });

  it('imports and removes a custom M3U playlist', async () => {
    const store = useAppStore.getState();
    const count = await store.addCustomPlaylistFromFile(
      'My Test Playlist',
      `#EXTM3U\n#EXTINF:-1 group-title="Music",Test Music\nhttps://example.com/music.m3u8`
    );
    expect(count).toBe(1);
    const playlists = useAppStore.getState().customPlaylists;
    expect(playlists.some((p) => p.name === 'My Test Playlist')).toBe(true);

    const added = playlists.find((p) => p.name === 'My Test Playlist')!;
    await store.removeCustomPlaylist(added.id);
    expect(
      useAppStore.getState().customPlaylists.some((p) => p.id === added.id)
    ).toBe(false);
  });
});

describe('Player Cleanup & Error Handling', () => {
  it('destroys previous HLS instance and resets video element on cleanup', () => {
    const destroyMock = vi.fn();
    const hlsRef = { current: { destroy: destroyMock } as unknown as Hls | null };
    const pauseMock = vi.fn();
    const removeAttributeMock = vi.fn();
    const loadMock = vi.fn();

    const fakeVideo = {
      pause: pauseMock,
      removeAttribute: removeAttributeMock,
      load: loadMock,
    } as unknown as HTMLVideoElement;

    destroyHlsInstance(hlsRef, fakeVideo);

    expect(destroyMock).toHaveBeenCalledTimes(1);
    expect(hlsRef.current).toBeNull();
    expect(pauseMock).toHaveBeenCalledTimes(1);
    expect(removeAttributeMock).toHaveBeenCalledWith('src');
    expect(loadMock).toHaveBeenCalledTimes(1);
  });

  it('distinguishes CORS/unreachable from confirmed 404 offline errors', () => {
    const corsResult = classifyHlsError({
      type: 'networkError',
      details: 'manifestLoadError',
      fatal: true,
      response: { code: 0, text: '', url: '' },
    } as unknown as ErrorData);
    expect(corsResult.error.type).toBe('cors');
    expect(corsResult.suggestedStatus).toBe('unreachable');

    const offlineResult = classifyHlsError({
      type: 'networkError',
      details: 'manifestLoadError',
      fatal: true,
      response: { code: 404, text: 'Not Found', url: '' },
    } as unknown as ErrorData);
    expect(offlineResult.error.type).toBe('stream_offline');
    expect(offlineResult.suggestedStatus).toBe('offline');
  });

  it('detects unsupported stream formats cleanly', () => {
    expect(detectStreamFormat('rtmp://live.example.com/app/stream').isBrowserSupported).toBe(false);
    expect(detectStreamFormat('https://live.example.com/stream.m3u8').isBrowserSupported).toBe(true);
  });
});

describe('XMLTV EPG Parser', () => {
  it('parses program schedules and handles timezone offsets', () => {
    const xml = `
      <tv>
        <programme start="20261212130000 +0530" stop="20261212140000 +0530" channel="DDNews.in">
          <title>Afternoon Bulletin</title>
          <desc>Top national headlines.</desc>
        </programme>
      </tv>
    `;
    const map = parseXmltv(xml);
    const progs = map.get('DDNews.in');
    expect(progs).toHaveLength(1);
    expect(progs![0].title).toBe('Afternoon Bulletin');
    // 13:00 +05:30 = 07:30 UTC
    expect(new Date(progs![0].start).toISOString()).toBe('2026-12-12T07:30:00.000Z');
  });
});
