import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FilterBar } from '@/components/channel/FilterBar';
import { VirtualChannelGrid } from '@/components/channel/VirtualChannelGrid';
import { EmptyState, SkeletonGrid } from '@/components/common/States';
import { extractFacets, filterAndSortChannels } from '@/hooks/useFilteredChannels';
import { DEFAULT_FILTERS, useAppStore } from '@/state/useAppStore';
import { Channel, ChannelFilters, SortOption } from '@/types';

interface ExplorerPageProps {
  title: string;
  subtitle: string;
  presetCategory?: string;
  favoritesOnly?: boolean;
  recentOnly?: boolean;
}

export const ExplorerPage: React.FC<ExplorerPageProps> = ({
  title,
  subtitle,
  presetCategory,
  favoritesOnly = false,
  recentOnly = false,
}) => {
  const navigate = useNavigate();
  const channels = useAppStore((s) => s.channels);
  const channelMap = useAppStore((s) => s.channelMap);
  const favoriteSet = useAppStore((s) => s.favoriteSet);
  const recentlyWatched = useAppStore((s) => s.recentlyWatched);
  const customLists = useAppStore((s) => s.customLists);
  const currentChannelId = useAppStore((s) => s.currentChannelId);
  const viewMode = useAppStore((s) => s.viewMode);
  const isLoading = useAppStore((s) => s.isLoading);

  const selectChannel = useAppStore((s) => s.selectChannel);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const setDetailChannelId = useAppStore((s) => s.setDetailChannelId);
  const setViewMode = useAppStore((s) => s.setViewMode);

  const [localFilters, setLocalFilters] = useState<ChannelFilters>({
    ...DEFAULT_FILTERS,
    category: presetCategory || 'ALL',
    favoritesOnly,
  });
  const [sortBy, setSortBy] = useState<SortOption>(recentOnly ? 'recent' : 'az');

  const baseChannels = useMemo(() => {
    if (recentOnly) {
      return recentlyWatched
        .map((r) => channelMap.get(r.channelId))
        .filter((c): c is Channel => Boolean(c));
    }
    return channels;
  }, [channels, channelMap, recentlyWatched, recentOnly]);

  const facets = useMemo(() => extractFacets(baseChannels), [baseChannels]);

  const effectiveFilters: ChannelFilters = useMemo(
    () => ({
      ...localFilters,
      category: presetCategory ? presetCategory : localFilters.category,
      favoritesOnly: favoritesOnly ? true : localFilters.favoritesOnly,
    }),
    [localFilters, presetCategory, favoritesOnly]
  );

  const filteredChannels = useMemo(
    () =>
      filterAndSortChannels(
        baseChannels,
        effectiveFilters,
        sortBy,
        favoriteSet,
        recentlyWatched,
        customLists
      ),
    [baseChannels, effectiveFilters, sortBy, favoriteSet, recentlyWatched, customLists]
  );

  const handleSelectChannel = (ch: Channel) => {
    selectChannel(ch.id);
    navigate('/live');
  };

  const handleUpdateFilters = (partial: Partial<ChannelFilters>) => {
    setLocalFilters((prev) => ({ ...prev, ...partial }));
  };

  const handleResetFilters = () => {
    setLocalFilters({
      ...DEFAULT_FILTERS,
      category: presetCategory || 'ALL',
      favoritesOnly,
    });
  };

  if (isLoading && channels.length === 0) {
    return <SkeletonGrid count={12} />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          {title}
        </h1>
        <p className="mt-1 text-sm text-zinc-400">{subtitle}</p>
      </div>

      <FilterBar
        filters={effectiveFilters}
        sortBy={sortBy}
        viewMode={viewMode}
        totalCount={filteredChannels.length}
        facets={facets}
        customLists={customLists}
        onUpdateFilters={handleUpdateFilters}
        onResetFilters={handleResetFilters}
        onSortChange={setSortBy}
        onViewModeChange={setViewMode}
        hideCategoryFilter={Boolean(presetCategory)}
      />

      {filteredChannels.length === 0 ? (
        <EmptyState
          title={
            favoritesOnly
              ? 'No favorite channels yet'
              : recentOnly
                ? 'No recently watched channels'
                : 'No channels found'
          }
          description={
            favoritesOnly
              ? 'Tap the heart icon on any channel card or inside the player to save it here.'
              : recentOnly
                ? 'Channels you watch will appear here for quick resuming.'
                : 'Try adjusting your search or clearing active filters.'
          }
          action={
            <button
              type="button"
              onClick={() => navigate('/live')}
              className="rounded-xl bg-gradient-to-r from-accent-purple to-accent-blue px-4 py-2 text-sm font-semibold text-white"
            >
              Browse Live TV
            </button>
          }
        />
      ) : (
        <VirtualChannelGrid
          channels={filteredChannels}
          viewMode={viewMode}
          favoriteSet={favoriteSet}
          currentChannelId={currentChannelId}
          onSelectChannel={handleSelectChannel}
          onToggleFavorite={toggleFavorite}
          onOpenDetails={setDetailChannelId}
        />
      )}
    </div>
  );
};
