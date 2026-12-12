import { create } from 'zustand';
import { parseM3U } from '@/parser/m3uParser';
import {
  fetchCustomPlaylistFromUrl,
  loadCachedChannelsAndMeta,
  refreshPrimaryPlaylist,
} from '@/services/iptvService';
import {
  clearAllCachedData,
  deleteCustomPlaylist,
  saveChannelsForSource,
  saveCustomPlaylist,
} from '@/storage/indexedDb';
import {
  DEFAULT_SETTINGS,
  RecentWatchEntry,
  exportAllPreferences,
  importAllPreferences,
  loadCustomLists,
  loadFavorites,
  loadLastChannelId,
  loadRecentlyWatched,
  loadSettings,
  saveCustomLists,
  saveFavorites,
  saveLastChannelId,
  saveRecentlyWatched,
  saveSettings,
} from '@/storage/localStorage';
import {
  AccentThemeOption,
  Channel,
  ChannelFilters,
  CustomChannelList,
  CustomPlaylist,
  PlaylistMetadata,
  SortOption,
  StreamStatus,
  ThemeOption,
  UserSettings,
  ViewMode,
} from '@/types';

export const DEFAULT_FILTERS: ChannelFilters = {
  search: '',
  country: 'ALL',
  language: 'ALL',
  category: 'ALL',
  quality: 'ALL',
  status: 'ALL',
  favoritesOnly: false,
  customListId: 'ALL',
};

let themeTransitionTimer: number | null = null;

function applyThemeClass(theme: ThemeOption, animate = false) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;

  const apply = () => {
    if (animate) {
      root.classList.add('theme-transitioning');
      if (themeTransitionTimer) window.clearTimeout(themeTransitionTimer);
      themeTransitionTimer = window.setTimeout(() => {
        root.classList.remove('theme-transitioning');
      }, 460);
    }
    root.classList.remove('theme-charcoal', 'theme-midnight', 'theme-oled', 'theme-light', 'dark', 'light');
    if (theme === 'light') {
      root.classList.add('light', 'theme-light');
    } else {
      root.classList.add('dark');
      if (theme !== 'charcoal') {
        root.classList.add(`theme-${theme}`);
      }
    }
  };

  const prefersReduced =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const docWithVT = document as Document & {
    startViewTransition?: (cb: () => void) => { finished: Promise<void> };
  };

  if (animate && !prefersReduced && typeof docWithVT.startViewTransition === 'function') {
    try {
      docWithVT.startViewTransition(apply);
      return;
    } catch {
      // Fallback to CSS transition
    }
  }

  apply();
}

function applyAccentClass(accent: AccentThemeOption) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.remove(
    'accent-violet',
    'accent-crimson',
    'accent-ocean',
    'accent-emerald',
    'accent-amber',
    'accent-indigo'
  );
  if (accent && accent !== 'violet') {
    root.classList.add(`accent-${accent}`);
  }
}

function buildChannelMap(channels: Channel[]): Map<string, Channel> {
  const map = new Map<string, Channel>();
  for (const ch of channels) {
    map.set(ch.id, ch);
  }
  return map;
}

interface AppState {
  channels: Channel[];
  channelMap: Map<string, Channel>;
  customPlaylists: CustomPlaylist[];
  customLists: CustomChannelList[];
  favorites: string[];
  favoriteSet: Set<string>;
  recentlyWatched: RecentWatchEntry[];
  currentChannelId: string | null;
  detailChannelId: string | null;
  settings: UserSettings;
  metadata: PlaylistMetadata | null;
  isLoading: boolean;
  isRefreshing: boolean;
  initialized: boolean;
  error: string | null;
  filters: ChannelFilters;
  sortBy: SortOption;
  viewMode: ViewMode;
  toast: { id: number; message: string; type: 'info' | 'success' | 'error' } | null;

  initialize: () => Promise<void>;
  refreshPlaylists: (force?: boolean) => Promise<void>;
  selectChannel: (channelId: string) => void;
  setDetailChannelId: (channelId: string | null) => void;
  toggleFavorite: (channelId: string) => void;
  setChannelStatus: (channelId: string, status: StreamStatus) => void;
  toggleColorMode: () => void;
  showToast: (message: string, type?: 'info' | 'success' | 'error') => void;
  clearToast: () => void;

  addCustomPlaylistFromUrl: (name: string, url: string) => Promise<number>;
  addCustomPlaylistFromFile: (name: string, content: string) => Promise<number>;
  removeCustomPlaylist: (id: string) => Promise<void>;
  toggleCustomPlaylist: (id: string) => Promise<void>;

  createCustomList: (name: string) => CustomChannelList;
  deleteCustomList: (id: string) => void;
  toggleChannelInList: (listId: string, channelId: string) => void;

  updateSettings: (partial: Partial<UserSettings>) => void;
  clearCache: () => Promise<void>;
  exportSettingsJson: () => string;
  importSettingsJson: (json: string) => void;

  setFilters: (partial: Partial<ChannelFilters>) => void;
  resetFilters: () => void;
  setSortBy: (sort: SortOption) => void;
  setViewMode: (mode: ViewMode) => void;
}

export const useAppStore = create<AppState>((set, get) => {
  const initialSettings = loadSettings();
  applyThemeClass(initialSettings.theme);
  applyAccentClass(initialSettings.accentColor);
  const initialFavorites = loadFavorites();

  return {
    channels: [],
    channelMap: new Map(),
    customPlaylists: [],
    customLists: loadCustomLists(),
    favorites: initialFavorites,
    favoriteSet: new Set(initialFavorites),
    recentlyWatched: loadRecentlyWatched(),
    currentChannelId: loadLastChannelId(),
    detailChannelId: null,
    settings: initialSettings,
    metadata: null,
    isLoading: true,
    isRefreshing: false,
    initialized: false,
    error: null,
    filters: {
      ...DEFAULT_FILTERS,
      country: initialSettings.defaultCountry || 'ALL',
      language: initialSettings.preferredLanguage || 'ALL',
    },
    sortBy: 'az',
    viewMode: initialSettings.defaultLayout || 'grid',
    toast: null,

    showToast: (message: string, type: 'info' | 'success' | 'error' = 'info') => {
      set({ toast: { id: Date.now(), message, type } });
    },

    clearToast: () => set({ toast: null }),

    toggleColorMode: () => {
      const current = get().settings.theme;
      const nextTheme: ThemeOption = current === 'light' ? 'charcoal' : 'light';
      get().updateSettings({ theme: nextTheme });
      get().showToast(
        nextTheme === 'light' ? 'Switched to Light Mode' : 'Switched to Dark Mode',
        'info'
      );
    },

    initialize: async () => {
      if (get().initialized) return;
      set({ isLoading: true, error: null });

      try {
        const { channels, customPlaylists, metadata } = await loadCachedChannelsAndMeta();

        if (channels.length > 0) {
          set({
            channels,
            channelMap: buildChannelMap(channels),
            customPlaylists,
            metadata,
            isLoading: false,
            initialized: true,
          });

          const intervalMs = get().settings.refreshIntervalHours * 60 * 60 * 1000;
          const missingLanguages = channels.every((c) => c.languageNames.length === 0);
          const isStale =
            !metadata?.lastUpdated ||
            Date.now() - metadata.lastUpdated > intervalMs ||
            missingLanguages;
          if (isStale) {
            // Background refresh without interrupting UI/playback
            void get().refreshPlaylists(false);
          }
        } else {
          set({ customPlaylists, initialized: true });
          await get().refreshPlaylists(true);
        }
      } catch (err) {
        set({
          isLoading: false,
          initialized: true,
          error: err instanceof Error ? err.message : 'Failed to initialize channel data.',
        });
      }
    },

    refreshPlaylists: async (force = false) => {
      if (get().isRefreshing) return;
      const hasExisting = get().channels.length > 0;
      set({ isRefreshing: true, isLoading: !hasExisting || force, error: null });

      try {
        await refreshPrimaryPlaylist();
        const { channels, customPlaylists, metadata } = await loadCachedChannelsAndMeta();
        set({
          channels,
          channelMap: buildChannelMap(channels),
          customPlaylists,
          metadata,
          isLoading: false,
          isRefreshing: false,
          error: null,
        });
      } catch (err) {
        set({
          isLoading: false,
          isRefreshing: false,
          error:
            err instanceof Error
              ? err.message
              : 'Unable to download IPTV playlists. Please check your connection.',
        });
      }
    },

    selectChannel: (channelId: string) => {
      saveLastChannelId(channelId);
      const prev = get().recentlyWatched.filter((item) => item.channelId !== channelId);
      const updated = [{ channelId, watchedAt: Date.now() }, ...prev].slice(0, 100);
      saveRecentlyWatched(updated);
      set({ currentChannelId: channelId, recentlyWatched: updated });
    },

    setDetailChannelId: (channelId: string | null) => {
      set({ detailChannelId: channelId });
    },

    toggleFavorite: (channelId: string) => {
      const current = get().favorites;
      const exists = get().favoriteSet.has(channelId);
      const next = exists
        ? current.filter((id) => id !== channelId)
        : [channelId, ...current];
      saveFavorites(next);
      set({ favorites: next, favoriteSet: new Set(next) });
      const ch = get().channelMap.get(channelId);
      get().showToast(
        exists
          ? `Removed ${ch?.name || 'channel'} from Favorites`
          : `Added ${ch?.name || 'channel'} to Favorites`,
        exists ? 'info' : 'success'
      );
    },

    setChannelStatus: (channelId: string, status: StreamStatus) => {
      const map = get().channelMap;
      const target = map.get(channelId);
      if (!target || target.status === status) return;

      const updatedChannel = { ...target, status };
      const nextMap = new Map(map);
      nextMap.set(channelId, updatedChannel);
      const nextChannels = get().channels.map((c) =>
        c.id === channelId ? updatedChannel : c
      );
      set({ channels: nextChannels, channelMap: nextMap });
    },

    addCustomPlaylistFromUrl: async (name: string, url: string) => {
      const id = `custom-url-${Date.now()}`;
      const channels = await fetchCustomPlaylistFromUrl(url, id);
      const now = Date.now();
      const playlist: CustomPlaylist = {
        id,
        name: name.trim() || 'Custom Playlist',
        url,
        type: 'url',
        channelCount: channels.length,
        addedAt: now,
        lastUpdated: now,
        enabled: true,
      };
      await saveChannelsForSource(id, channels);
      await saveCustomPlaylist(playlist);

      const loaded = await loadCachedChannelsAndMeta();
      set({
        channels: loaded.channels,
        channelMap: buildChannelMap(loaded.channels),
        customPlaylists: loaded.customPlaylists,
      });
      return channels.length;
    },

    addCustomPlaylistFromFile: async (name: string, content: string) => {
      const id = `custom-file-${Date.now()}`;
      const now = Date.now();
      const channels = parseM3U(content, id, now);
      if (channels.length === 0) {
        throw new Error('No valid stream entries found in the uploaded M3U file.');
      }
      const playlist: CustomPlaylist = {
        id,
        name: name.trim() || 'Local Playlist',
        type: 'file',
        channelCount: channels.length,
        addedAt: now,
        lastUpdated: now,
        enabled: true,
      };
      await saveChannelsForSource(id, channels);
      await saveCustomPlaylist(playlist);

      const loaded = await loadCachedChannelsAndMeta();
      set({
        channels: loaded.channels,
        channelMap: buildChannelMap(loaded.channels),
        customPlaylists: loaded.customPlaylists,
      });
      return channels.length;
    },

    removeCustomPlaylist: async (id: string) => {
      await deleteCustomPlaylist(id);
      const loaded = await loadCachedChannelsAndMeta();
      set({
        channels: loaded.channels,
        channelMap: buildChannelMap(loaded.channels),
        customPlaylists: loaded.customPlaylists,
      });
    },

    toggleCustomPlaylist: async (id: string) => {
      const target = get().customPlaylists.find((p) => p.id === id);
      if (!target) return;
      await saveCustomPlaylist({ ...target, enabled: !target.enabled });
      const loaded = await loadCachedChannelsAndMeta();
      set({
        channels: loaded.channels,
        channelMap: buildChannelMap(loaded.channels),
        customPlaylists: loaded.customPlaylists,
      });
    },

    createCustomList: (name: string) => {
      const newList: CustomChannelList = {
        id: `list-${Date.now()}`,
        name: name.trim() || 'My List',
        channelIds: [],
        createdAt: Date.now(),
      };
      const updated = [...get().customLists, newList];
      saveCustomLists(updated);
      set({ customLists: updated });
      return newList;
    },

    deleteCustomList: (id: string) => {
      const updated = get().customLists.filter((l) => l.id !== id);
      saveCustomLists(updated);
      const filters = get().filters;
      set({
        customLists: updated,
        filters: filters.customListId === id ? { ...filters, customListId: 'ALL' } : filters,
      });
    },

    toggleChannelInList: (listId: string, channelId: string) => {
      const updated = get().customLists.map((list) => {
        if (list.id !== listId) return list;
        const exists = list.channelIds.includes(channelId);
        return {
          ...list,
          channelIds: exists
            ? list.channelIds.filter((id) => id !== channelId)
            : [...list.channelIds, channelId],
        };
      });
      saveCustomLists(updated);
      set({ customLists: updated });
    },

    updateSettings: (partial: Partial<UserSettings>) => {
      const next = { ...get().settings, ...partial };
      saveSettings(next);
      if (partial.theme) {
        applyThemeClass(partial.theme, true);
      }
      if (partial.accentColor) {
        applyAccentClass(partial.accentColor);
      }
      set({ settings: next });
    },

    clearCache: async () => {
      await clearAllCachedData();
      set({
        channels: [],
        channelMap: new Map(),
        metadata: null,
      });
      await get().refreshPlaylists(true);
    },

    exportSettingsJson: () => exportAllPreferences(),

    importSettingsJson: (json: string) => {
      const { settings, favorites, customLists } = importAllPreferences(json);
      applyThemeClass(settings.theme);
      applyAccentClass(settings.accentColor);
      set({
        settings,
        favorites,
        favoriteSet: new Set(favorites),
        customLists,
      });
    },

    setFilters: (partial: Partial<ChannelFilters>) => {
      set({ filters: { ...get().filters, ...partial } });
    },

    resetFilters: () => {
      set({ filters: { ...DEFAULT_FILTERS } });
    },

    setSortBy: (sortBy: SortOption) => set({ sortBy }),
    setViewMode: (viewMode: ViewMode) => set({ viewMode }),
  };
});

export { DEFAULT_SETTINGS };
