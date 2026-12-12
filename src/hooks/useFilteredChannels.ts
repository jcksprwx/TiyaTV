import { useMemo } from 'react';
import { RecentWatchEntry } from '@/storage/localStorage';
import { Channel, ChannelFilters, CustomChannelList, SortOption } from '@/types';

export interface FacetOption {
  value: string;
  label: string;
  count: number;
}

export function filterAndSortChannels(
  channels: Channel[],
  filters: ChannelFilters,
  sortBy: SortOption,
  favoriteSet: Set<string>,
  recentlyWatched: RecentWatchEntry[],
  customLists: CustomChannelList[]
): Channel[] {
  const searchLower = filters.search.trim().toLowerCase();
  const customListSet =
    filters.customListId !== 'ALL'
      ? new Set(
          customLists.find((l) => l.id === filters.customListId)?.channelIds ?? []
        )
      : null;

  const filtered = channels.filter((ch) => {
    if (filters.favoritesOnly && !favoriteSet.has(ch.id)) return false;
    if (customListSet && !customListSet.has(ch.id)) return false;
    if (filters.country !== 'ALL' && ch.country !== filters.country) return false;
    if (
      filters.language !== 'ALL' &&
      !ch.languageNames.some((l) => l.toLowerCase() === filters.language.toLowerCase()) &&
      !ch.languages.some((l) => l.toLowerCase() === filters.language.toLowerCase())
    ) {
      return false;
    }
    if (
      filters.category !== 'ALL' &&
      !ch.categories.some((c) => c.toLowerCase() === filters.category.toLowerCase())
    ) {
      return false;
    }
    if (filters.quality !== 'ALL' && (ch.quality || '').toLowerCase() !== filters.quality.toLowerCase()) {
      return false;
    }
    if (filters.status !== 'ALL' && ch.status !== filters.status) {
      return false;
    }
    if (searchLower) {
      const matchesName = ch.name.toLowerCase().includes(searchLower);
      const matchesCountry =
        ch.countryName.toLowerCase().includes(searchLower) ||
        ch.country.toLowerCase().includes(searchLower);
      const matchesLang = ch.languageNames.some((l) => l.toLowerCase().includes(searchLower));
      const matchesCat = ch.categories.some((c) => c.toLowerCase().includes(searchLower));
      const matchesId = (ch.tvgId || ch.id).toLowerCase().includes(searchLower);
      if (!matchesName && !matchesCountry && !matchesLang && !matchesCat && !matchesId) {
        return false;
      }
    }
    return true;
  });

  const recentIndexMap =
    sortBy === 'recent'
      ? new Map(recentlyWatched.map((entry, idx) => [entry.channelId, idx]))
      : null;

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    switch (sortBy) {
      case 'az':
        return a.name.localeCompare(b.name);
      case 'za':
        return b.name.localeCompare(a.name);
      case 'country':
        return a.countryName.localeCompare(b.countryName) || a.name.localeCompare(b.name);
      case 'language': {
        const la = a.languageNames[0] || 'Zzz';
        const lb = b.languageNames[0] || 'Zzz';
        return la.localeCompare(lb) || a.name.localeCompare(b.name);
      }
      case 'category':
        return a.group.localeCompare(b.group) || a.name.localeCompare(b.name);
      case 'recent': {
        const ia = recentIndexMap?.get(a.id) ?? Number.MAX_SAFE_INTEGER;
        const ib = recentIndexMap?.get(b.id) ?? Number.MAX_SAFE_INTEGER;
        if (ia !== ib) return ia - ib;
        return a.name.localeCompare(b.name);
      }
      case 'added':
        return b.addedAt - a.addedAt || a.name.localeCompare(b.name);
      default:
        return 0;
    }
  });

  return sorted;
}

export function extractFacets(channels: Channel[]) {
  const countries = new Map<string, FacetOption>();
  const languages = new Map<string, FacetOption>();
  const categories = new Map<string, FacetOption>();
  const qualities = new Map<string, FacetOption>();

  for (const ch of channels) {
    if (ch.country && ch.country !== 'UNKNOWN') {
      const existing = countries.get(ch.country);
      if (existing) existing.count++;
      else countries.set(ch.country, { value: ch.country, label: ch.countryName, count: 1 });
    }

    for (const langName of ch.languageNames) {
      const existing = languages.get(langName);
      if (existing) existing.count++;
      else languages.set(langName, { value: langName, label: langName, count: 1 });
    }

    for (const cat of ch.categories) {
      const existing = categories.get(cat);
      if (existing) existing.count++;
      else categories.set(cat, { value: cat, label: cat, count: 1 });
    }

    if (ch.quality) {
      const existing = qualities.get(ch.quality);
      if (existing) existing.count++;
      else qualities.set(ch.quality, { value: ch.quality, label: ch.quality, count: 1 });
    }
  }

  return {
    countries: Array.from(countries.values()).sort((a, b) => b.count - a.count),
    languages: Array.from(languages.values()).sort((a, b) => b.count - a.count),
    categories: Array.from(categories.values()).sort((a, b) => b.count - a.count),
    qualities: Array.from(qualities.values()).sort((a, b) => b.count - a.count),
  };
}

export function useFilteredChannels(
  channels: Channel[],
  filters: ChannelFilters,
  sortBy: SortOption,
  favoriteSet: Set<string>,
  recentlyWatched: RecentWatchEntry[],
  customLists: CustomChannelList[]
) {
  return useMemo(
    () =>
      filterAndSortChannels(
        channels,
        filters,
        sortBy,
        favoriteSet,
        recentlyWatched,
        customLists
      ),
    [channels, filters, sortBy, favoriteSet, recentlyWatched, customLists]
  );
}
