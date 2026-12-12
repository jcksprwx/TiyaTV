import React, { useEffect, useState } from 'react';
import {
  LayoutGrid,
  List,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { FacetOption } from '@/hooks/useFilteredChannels';
import { ChannelFilters, CustomChannelList, SortOption, ViewMode } from '@/types';

interface FilterBarProps {
  filters: ChannelFilters;
  sortBy: SortOption;
  viewMode: ViewMode;
  totalCount: number;
  facets: {
    countries: FacetOption[];
    languages: FacetOption[];
    categories: FacetOption[];
    qualities: FacetOption[];
  };
  customLists: CustomChannelList[];
  onUpdateFilters: (partial: Partial<ChannelFilters>) => void;
  onResetFilters: () => void;
  onSortChange: (sort: SortOption) => void;
  onViewModeChange: (mode: ViewMode) => void;
  hideCategoryFilter?: boolean;
  hideCountryFilter?: boolean;
  hideLanguageFilter?: boolean;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  filters,
  sortBy,
  viewMode,
  totalCount,
  facets,
  customLists,
  onUpdateFilters,
  onResetFilters,
  onSortChange,
  onViewModeChange,
  hideCategoryFilter = false,
  hideCountryFilter = false,
  hideLanguageFilter = false,
}) => {
  const [searchInput, setSearchInput] = useState(filters.search);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const debouncedSearch = useDebouncedValue(searchInput, 180);

  useEffect(() => {
    setSearchInput(filters.search);
  }, [filters.search]);

  useEffect(() => {
    if (debouncedSearch !== filters.search) {
      onUpdateFilters({ search: debouncedSearch });
    }
  }, [debouncedSearch, filters.search, onUpdateFilters]);

  const activeChips: { key: keyof ChannelFilters; label: string; resetValue: string | boolean }[] = [];
  if (filters.country !== 'ALL') {
    const label = facets.countries.find((c) => c.value === filters.country)?.label || filters.country;
    activeChips.push({ key: 'country', label: `Country: ${label}`, resetValue: 'ALL' });
  }
  if (filters.language !== 'ALL') {
    activeChips.push({ key: 'language', label: `Language: ${filters.language}`, resetValue: 'ALL' });
  }
  if (filters.category !== 'ALL') {
    activeChips.push({ key: 'category', label: `Category: ${filters.category}`, resetValue: 'ALL' });
  }
  if (filters.quality !== 'ALL') {
    activeChips.push({ key: 'quality', label: `Quality: ${filters.quality}`, resetValue: 'ALL' });
  }
  if (filters.status !== 'ALL') {
    activeChips.push({ key: 'status', label: `Status: ${filters.status}`, resetValue: 'ALL' });
  }
  if (filters.favoritesOnly) {
    activeChips.push({ key: 'favoritesOnly', label: 'Favorites only', resetValue: false });
  }
  if (filters.customListId !== 'ALL') {
    const listName = customLists.find((l) => l.id === filters.customListId)?.name || 'Custom List';
    activeChips.push({ key: 'customListId', label: `List: ${listName}`, resetValue: 'ALL' });
  }

  const hasActiveFilters = activeChips.length > 0 || filters.search.trim() !== '';

  return (
    <div className="space-y-3">
      {/* Main Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-xl">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search channels, countries, languages, categories, or ID..."
            className="w-full rounded-xl border border-white/10 bg-surface-card pl-10 pr-9 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-accent-purple focus:outline-none focus:ring-1 focus:ring-accent-purple"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                onUpdateFilters({ search: '' });
              }}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-zinc-400 mr-1">
            {totalCount.toLocaleString()} {totalCount === 1 ? 'channel' : 'channels'}
          </span>

          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as SortOption)}
            aria-label="Sort channels"
            className="rounded-xl border border-white/10 bg-surface-card px-3 py-2 text-xs sm:text-sm text-zinc-200 focus:border-accent-purple focus:outline-none"
          >
            <option value="az">Sort: A–Z</option>
            <option value="za">Sort: Z–A</option>
            <option value="country">Sort: Country</option>
            <option value="language">Sort: Language</option>
            <option value="category">Sort: Category</option>
            <option value="recent">Sort: Recently watched</option>
            <option value="added">Sort: Recently added</option>
          </select>

          <button
            type="button"
            onClick={() => setDrawerOpen((v) => !v)}
            className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs sm:text-sm font-medium transition-colors ${
              drawerOpen || activeChips.length > 0
                ? 'border-accent-purple/50 bg-accent-purple/15 text-white'
                : 'border-white/10 bg-surface-card text-zinc-200 hover:bg-surface-hover'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
            {activeChips.length > 0 && (
              <span className="rounded-full bg-accent-purple px-1.5 py-0.5 text-[10px] font-bold text-white">
                {activeChips.length}
              </span>
            )}
          </button>

          <div className="flex items-center rounded-xl border border-white/10 bg-surface-card p-1">
            <button
              type="button"
              onClick={() => onViewModeChange('grid')}
              aria-label="Grid view"
              className={`rounded-lg p-1.5 transition-colors ${
                viewMode === 'grid'
                  ? 'bg-accent-purple text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('list')}
              aria-label="Compact list view"
              className={`rounded-lg p-1.5 transition-colors ${
                viewMode === 'list'
                  ? 'bg-accent-purple text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Expandable Filter Drawer */}
      {drawerOpen && (
        <div className="rounded-2xl border border-white/10 bg-surface-elevated p-4 shadow-card">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {!hideCountryFilter && (
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Country</label>
                <select
                  value={filters.country}
                  onChange={(e) => onUpdateFilters({ country: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-surface-card px-3 py-2 text-sm text-white focus:border-accent-purple focus:outline-none"
                >
                  <option value="ALL">All Countries</option>
                  {facets.countries.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label} ({c.count})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {!hideLanguageFilter && (
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Language</label>
                <select
                  value={filters.language}
                  onChange={(e) => onUpdateFilters({ language: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-surface-card px-3 py-2 text-sm text-white focus:border-accent-purple focus:outline-none"
                >
                  <option value="ALL">All Languages</option>
                  {facets.languages.map((l) => (
                    <option key={l.value} value={l.value}>
                      {l.label} ({l.count})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {!hideCategoryFilter && (
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Category</label>
                <select
                  value={filters.category}
                  onChange={(e) => onUpdateFilters({ category: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-surface-card px-3 py-2 text-sm text-white focus:border-accent-purple focus:outline-none"
                >
                  <option value="ALL">All Categories</option>
                  {facets.categories.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label} ({cat.count})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">Quality</label>
              <select
                value={filters.quality}
                onChange={(e) => onUpdateFilters({ quality: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-surface-card px-3 py-2 text-sm text-white focus:border-accent-purple focus:outline-none"
              >
                <option value="ALL">Any Quality</option>
                {facets.qualities.map((q) => (
                  <option key={q.value} value={q.value}>
                    {q.label} ({q.count})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">Stream Status</label>
              <select
                value={filters.status}
                onChange={(e) => onUpdateFilters({ status: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-surface-card px-3 py-2 text-sm text-white focus:border-accent-purple focus:outline-none"
              >
                <option value="ALL">All Statuses</option>
                <option value="online">Online</option>
                <option value="unknown">Unknown (Untested)</option>
                <option value="unreachable">Unreachable</option>
                <option value="offline">Offline</option>
              </select>
            </div>

            {customLists.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Custom List</label>
                <select
                  value={filters.customListId}
                  onChange={(e) => onUpdateFilters({ customListId: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-surface-card px-3 py-2 text-sm text-white focus:border-accent-purple focus:outline-none"
                >
                  <option value="ALL">All Lists</option>
                  {customLists.map((list) => (
                    <option key={list.id} value={list.id}>
                      {list.name} ({list.channelIds.length})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-end">
              <label className="flex items-center gap-2 cursor-pointer rounded-xl border border-white/10 bg-surface-card px-3 py-2 text-sm text-zinc-200 w-full">
                <input
                  type="checkbox"
                  checked={filters.favoritesOnly}
                  onChange={(e) => onUpdateFilters({ favoritesOnly: e.target.checked })}
                  className="accent-accent-purple h-4 w-4 rounded"
                />
                Favorites only
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Active Filter Chips */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => onUpdateFilters({ [chip.key]: chip.resetValue })}
              className="inline-flex items-center gap-1.5 rounded-full border border-accent-purple/30 bg-accent-purple/15 px-3 py-1 text-xs font-medium text-zinc-100 hover:bg-accent-purple/25 transition-colors"
            >
              {chip.label}
              <X className="h-3 w-3" />
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setSearchInput('');
              onResetFilters();
            }}
            className="text-xs font-medium text-zinc-400 hover:text-white underline underline-offset-2 ml-1"
          >
            Clear all filters
          </button>
        </div>
      )}
    </div>
  );
};
