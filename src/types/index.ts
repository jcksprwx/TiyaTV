export type StreamStatus = 'unknown' | 'online' | 'unreachable' | 'offline';

export interface Channel {
  id: string;
  name: string;
  url: string;
  logo?: string;
  group: string;
  categories: string[];
  country: string;
  countryName: string;
  languages: string[];
  languageNames: string[];
  tvgId?: string;
  quality?: string;
  status: StreamStatus;
  sourceId: string;
  addedAt: number;
  userAgent?: string;
  referrer?: string;
}

export interface CustomPlaylist {
  id: string;
  name: string;
  url?: string;
  type: 'url' | 'file';
  channelCount: number;
  addedAt: number;
  lastUpdated: number;
  enabled: boolean;
}

export interface CustomChannelList {
  id: string;
  name: string;
  channelIds: string[];
  createdAt: number;
}

export interface EpgProgram {
  channelId: string;
  title: string;
  description?: string;
  category?: string;
  start: number;
  end: number;
}

export interface ChannelFilters {
  search: string;
  country: string;
  language: string;
  category: string;
  quality: string;
  status: string;
  favoritesOnly: boolean;
  customListId: string;
}

export type SortOption =
  | 'az'
  | 'za'
  | 'country'
  | 'language'
  | 'category'
  | 'recent'
  | 'added';

export type ViewMode = 'grid' | 'list';
export type ThemeOption = 'charcoal' | 'midnight' | 'oled' | 'light';
export type AccentThemeOption =
  | 'violet'
  | 'crimson'
  | 'ocean'
  | 'emerald'
  | 'amber'
  | 'indigo';

export interface UserSettings {
  defaultCountry: string;
  preferredLanguage: string;
  defaultQuality: 'auto' | 'highest' | 'lowest';
  autoplayNext: boolean;
  autoplayOnSelect: boolean;
  theme: ThemeOption;
  accentColor: AccentThemeOption;
  defaultLayout: ViewMode;
  refreshIntervalHours: number;
  theaterMode: boolean;
  volume: number;
  muted: boolean;
}

export interface PlayerQualityLevel {
  index: number; // -1 for Auto
  label: string;
  height?: number;
  bitrate?: number;
}

export type PlayerErrorType =
  | 'network'
  | 'cors'
  | 'unsupported_format'
  | 'browser_restriction'
  | 'geo_restriction'
  | 'stream_offline'
  | 'unknown';

export interface PlayerErrorInfo {
  type: PlayerErrorType;
  title: string;
  message: string;
  canRetry: boolean;
}

export interface PlaylistMetadata {
  lastUpdated: number;
  sourceUsed: string;
  totalChannels: number;
  isStale: boolean;
}
