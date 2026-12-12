import { parseM3U } from '@/parser/m3uParser';
import {
  getChannelsForSource,
  getCustomPlaylists,
  getPlaylistMetadata,
  saveChannelsForSource,
  savePlaylistMetadata,
} from '@/storage/indexedDb';
import { Channel, CustomPlaylist, PlaylistMetadata } from '@/types';
import { getCountryName, normalizeCountryCode, parseLanguagesList } from '@/utils/countryLanguage';

export const PRIMARY_PLAYLIST_URL = 'https://iptv-org.github.io/iptv/index.m3u';
export const FALLBACK_PLAYLIST_URLS = [
  'https://iptv-org.github.io/iptv/index.category.m3u',
  'https://iptv-org.github.io/iptv/index.country.m3u',
  'https://iptv-org.github.io/iptv/index.language.m3u',
  'https://raw.githubusercontent.com/iptv-org/iptv/gh-pages/index.m3u',
];
export const CHANNELS_API_URL = 'https://iptv-org.github.io/api/channels.json';
export const FEEDS_API_URL = 'https://iptv-org.github.io/api/feeds.json';

interface ApiChannelRecord {
  id: string;
  name: string;
  country?: string;
  languages?: string[];
  categories?: string[];
  logo?: string;
  is_nsfw?: boolean;
}

interface ApiFeedRecord {
  channel: string;
  id: string;
  is_main?: boolean;
  languages?: string[];
  format?: string;
}

async function fetchWithTimeout(url: string, timeoutMs = 20000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} while fetching ${url}`);
    }
    return res;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchPrimaryM3UWithFallbacks(): Promise<{ content: string; sourceUsed: string }> {
  const urls = [PRIMARY_PLAYLIST_URL, ...FALLBACK_PLAYLIST_URLS];
  let lastError: unknown = null;

  for (const url of urls) {
    try {
      const res = await fetchWithTimeout(url, 25000);
      const text = await res.text();
      if (text && text.includes('#EXTINF')) {
        return { content: text, sourceUsed: url };
      }
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('All IPTV playlist sources are currently unavailable.');
}

async function tryEnrichWithChannelsApi(channels: Channel[]): Promise<Channel[]> {
  try {
    const [channelsRes, feedsRes] = await Promise.all([
      fetchWithTimeout(CHANNELS_API_URL, 15000),
      fetchWithTimeout(FEEDS_API_URL, 15000).catch(() => null),
    ]);
    const data = (await channelsRes.json()) as ApiChannelRecord[];
    if (!Array.isArray(data)) return channels;

    const byId = new Map<string, ApiChannelRecord>();
    for (const item of data) {
      if (item.id) byId.set(item.id, item);
    }

    const feedsByKey = new Map<string, ApiFeedRecord>();
    const langsByChannelId = new Map<string, Set<string>>();
    if (feedsRes) {
      try {
        const feedsData = (await feedsRes.json()) as ApiFeedRecord[];
        if (Array.isArray(feedsData)) {
          for (const feed of feedsData) {
            if (!feed.channel) continue;
            if (feed.id) {
              feedsByKey.set(`${feed.channel}@${feed.id}`, feed);
            }
            if (feed.is_main || !feedsByKey.has(feed.channel)) {
              feedsByKey.set(feed.channel, feed);
            }
            if (Array.isArray(feed.languages) && feed.languages.length > 0) {
              const set = langsByChannelId.get(feed.channel) ?? new Set<string>();
              for (const l of feed.languages) set.add(l);
              langsByChannelId.set(feed.channel, set);
            }
          }
        }
      } catch {
        // feeds.json parse failure is non-fatal
      }
    }

    return channels
      .filter((ch) => {
        if (!ch.tvgId) return true;
        const meta = byId.get(ch.tvgId.split('@')[0]) || byId.get(ch.tvgId);
        return !meta?.is_nsfw;
      })
      .map((ch) => {
        if (!ch.tvgId) return ch;
        const baseId = ch.tvgId.split('@')[0];
        const meta = byId.get(baseId) || byId.get(ch.tvgId);
        const feed = feedsByKey.get(ch.tvgId) || feedsByKey.get(baseId);
        const feedLangs = feed?.languages?.length
          ? feed.languages
          : Array.from(langsByChannelId.get(baseId) ?? []);

        if (!meta && feedLangs.length === 0 && !feed?.format) return ch;

        const country =
          ch.country === 'UNKNOWN' && meta?.country
            ? normalizeCountryCode(meta.country)
            : ch.country;
        const countryName = getCountryName(country);

        let languages = ch.languages;
        let languageNames = ch.languageNames;
        const rawLangs =
          meta?.languages && meta.languages.length > 0 ? meta.languages : feedLangs;
        if (languages.length === 0 && rawLangs.length > 0) {
          const parsed = parseLanguagesList(rawLangs.join(';'));
          languages = parsed.codes;
          languageNames = parsed.names;
        }

        let categories = ch.categories;
        let group = ch.group;
        if (
          (categories.length === 0 || (categories.length === 1 && categories[0] === 'General')) &&
          Array.isArray(meta?.categories) &&
          meta.categories.length > 0
        ) {
          categories = meta.categories.map((c) => c.charAt(0).toUpperCase() + c.slice(1));
          group = categories[0];
        }

        const logo = ch.logo || meta?.logo;
        const quality = ch.quality || feed?.format;

        return {
          ...ch,
          country,
          countryName,
          languages,
          languageNames,
          categories,
          group,
          logo,
          quality,
        };
      });
  } catch {
    // Enrichment is optional; return parsed M3U channels as-is
    return channels;
  }
}

export async function loadCachedChannelsAndMeta(): Promise<{
  channels: Channel[];
  customPlaylists: CustomPlaylist[];
  metadata: PlaylistMetadata | null;
}> {
  const [primaryEntry, customPlaylists, metadata] = await Promise.all([
    getChannelsForSource('iptv-org'),
    getCustomPlaylists(),
    getPlaylistMetadata(),
  ]);

  const enabledCustom = customPlaylists.filter((p) => p.enabled);
  const customChannelsArrays = await Promise.all(
    enabledCustom.map((p) => getChannelsForSource(p.id))
  );

  const allChannels: Channel[] = [
    ...(primaryEntry?.channels ?? []),
    ...customChannelsArrays.flatMap((entry) => entry?.channels ?? []),
  ];

  return {
    channels: allChannels,
    customPlaylists,
    metadata: metadata ?? null,
  };
}

export async function refreshPrimaryPlaylist(): Promise<{
  channels: Channel[];
  metadata: PlaylistMetadata;
}> {
  const { content, sourceUsed } = await fetchPrimaryM3UWithFallbacks();
  const now = Date.now();
  const parsed = parseM3U(content, 'iptv-org', now);
  const enriched = await tryEnrichWithChannelsApi(parsed);

  await saveChannelsForSource('iptv-org', enriched);

  const metadata: PlaylistMetadata = {
    lastUpdated: now,
    sourceUsed,
    totalChannels: enriched.length,
    isStale: false,
  };
  await savePlaylistMetadata(metadata);

  return { channels: enriched, metadata };
}

export async function fetchCustomPlaylistFromUrl(
  url: string,
  playlistId: string
): Promise<Channel[]> {
  const res = await fetchWithTimeout(url, 20000);
  const text = await res.text();
  if (!text.includes('#EXTINF') && !text.includes('http')) {
    throw new Error('The provided URL does not appear to contain a valid M3U playlist.');
  }
  const channels = parseM3U(text, playlistId, Date.now());
  if (channels.length === 0) {
    throw new Error('No playable channel entries were found in this playlist.');
  }
  return channels;
}
