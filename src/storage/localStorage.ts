import { CustomChannelList, UserSettings } from '@/types';

const KEYS = {
  SETTINGS: 'tiya_tv_settings_v1',
  FAVORITES: 'tiya_tv_favorites_v1',
  RECENTLY_WATCHED: 'tiya_tv_recent_v1',
  LAST_CHANNEL: 'tiya_tv_last_channel_v1',
  CUSTOM_LISTS: 'tiya_tv_custom_lists_v1',
};

export const DEFAULT_SETTINGS: UserSettings = {
  defaultCountry: 'ALL',
  preferredLanguage: 'ALL',
  defaultQuality: 'auto',
  autoplayNext: true,
  autoplayOnSelect: true,
  theme: 'charcoal',
  accentColor: 'violet',
  defaultLayout: 'grid',
  refreshIntervalHours: 12,
  theaterMode: false,
  volume: 0.85,
  muted: false,
};

export interface RecentWatchEntry {
  channelId: string;
  watchedAt: number;
}

const memoryFallback = new Map<string, string>();

function getStorage(): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> {
  try {
    if (
      typeof globalThis !== 'undefined' &&
      globalThis.localStorage &&
      typeof globalThis.localStorage.getItem === 'function'
    ) {
      return globalThis.localStorage;
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
  return {
    getItem: (key: string) => memoryFallback.get(key) ?? null,
    setItem: (key: string, value: string) => {
      memoryFallback.set(key, value);
    },
    removeItem: (key: string) => {
      memoryFallback.delete(key);
    },
  };
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadSettings(): UserSettings {
  const saved = safeParse<Partial<UserSettings>>(
    getStorage().getItem(KEYS.SETTINGS),
    {}
  );
  return { ...DEFAULT_SETTINGS, ...saved };
}

export function saveSettings(settings: UserSettings): void {
  try {
    getStorage().setItem(KEYS.SETTINGS, JSON.stringify(settings));
  } catch {
    // Ignore quota errors
  }
}

export function loadFavorites(): string[] {
  return safeParse<string[]>(getStorage().getItem(KEYS.FAVORITES), []);
}

export function saveFavorites(ids: string[]): void {
  try {
    getStorage().setItem(KEYS.FAVORITES, JSON.stringify(ids));
  } catch {
    // Ignore quota errors
  }
}

export function loadRecentlyWatched(): RecentWatchEntry[] {
  return safeParse<RecentWatchEntry[]>(getStorage().getItem(KEYS.RECENTLY_WATCHED), []);
}

export function saveRecentlyWatched(entries: RecentWatchEntry[]): void {
  try {
    getStorage().setItem(KEYS.RECENTLY_WATCHED, JSON.stringify(entries.slice(0, 100)));
  } catch {
    // Ignore quota errors
  }
}

export function loadLastChannelId(): string | null {
  return getStorage().getItem(KEYS.LAST_CHANNEL);
}

export function saveLastChannelId(id: string | null): void {
  try {
    if (id) {
      getStorage().setItem(KEYS.LAST_CHANNEL, id);
    } else {
      getStorage().removeItem(KEYS.LAST_CHANNEL);
    }
  } catch {
    // Ignore
  }
}

export function loadCustomLists(): CustomChannelList[] {
  return safeParse<CustomChannelList[]>(getStorage().getItem(KEYS.CUSTOM_LISTS), []);
}

export function saveCustomLists(lists: CustomChannelList[]): void {
  try {
    getStorage().setItem(KEYS.CUSTOM_LISTS, JSON.stringify(lists));
  } catch {
    // Ignore
  }
}

export function exportAllPreferences(): string {
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: loadSettings(),
      favorites: loadFavorites(),
      customLists: loadCustomLists(),
    },
    null,
    2
  );
}

export function importAllPreferences(jsonStr: string): {
  settings: UserSettings;
  favorites: string[];
  customLists: CustomChannelList[];
} {
  const parsed = JSON.parse(jsonStr);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid settings file format.');
  }
  const settings = { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) };
  const favorites = Array.isArray(parsed.favorites)
    ? parsed.favorites.filter((x: unknown): x is string => typeof x === 'string')
    : [];
  const customLists = Array.isArray(parsed.customLists) ? parsed.customLists : [];

  saveSettings(settings);
  saveFavorites(favorites);
  saveCustomLists(customLists);

  return { settings, favorites, customLists };
}
