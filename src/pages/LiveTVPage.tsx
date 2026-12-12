import React, { useMemo, useState } from 'react';
import { PanelRightClose, PanelRightOpen } from 'lucide-react';
import { FilterBar } from '@/components/channel/FilterBar';
import { VirtualChannelGrid } from '@/components/channel/VirtualChannelGrid';
import { ChannelCard } from '@/components/channel/ChannelCard';
import { ChannelRow } from '@/components/channel/ChannelRow';
import { EmptyState, ErrorState, SkeletonGrid } from '@/components/common/States';
import { extractFacets, useFilteredChannels } from '@/hooks/useFilteredChannels';
import { LivePlayer } from '@/player/LivePlayer';
import { useAppStore } from '@/state/useAppStore';
import { Channel } from '@/types';
import { getCountryFlag } from '@/utils/countryLanguage';

export const LiveTVPage: React.FC = () => {
  const [showSideList, setShowSideList] = useState(true);

  const channels = useAppStore((s) => s.channels);
  const channelMap = useAppStore((s) => s.channelMap);
  const currentChannelId = useAppStore((s) => s.currentChannelId);
  const favoriteSet = useAppStore((s) => s.favoriteSet);
  const recentlyWatched = useAppStore((s) => s.recentlyWatched);
  const customLists = useAppStore((s) => s.customLists);
  const filters = useAppStore((s) => s.filters);
  const sortBy = useAppStore((s) => s.sortBy);
  const viewMode = useAppStore((s) => s.viewMode);
  const settings = useAppStore((s) => s.settings);
  const isLoading = useAppStore((s) => s.isLoading);
  const error = useAppStore((s) => s.error);

  const selectChannel = useAppStore((s) => s.selectChannel);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const setDetailChannelId = useAppStore((s) => s.setDetailChannelId);
  const setFilters = useAppStore((s) => s.setFilters);
  const resetFilters = useAppStore((s) => s.resetFilters);
  const setSortBy = useAppStore((s) => s.setSortBy);
  const setViewMode = useAppStore((s) => s.setViewMode);
  const refreshPlaylists = useAppStore((s) => s.refreshPlaylists);

  const facets = useMemo(() => extractFacets(channels), [channels]);
  const filteredChannels = useFilteredChannels(
    channels,
    filters,
    sortBy,
    favoriteSet,
    recentlyWatched,
    customLists
  );

  const activeChannel =
    (currentChannelId ? channelMap.get(currentChannelId) : null) ||
    filteredChannels[0] ||
    channels[0] ||
    null;

  const sameCountryChannels = useMemo(() => {
    if (!activeChannel || activeChannel.country === 'UNKNOWN') return [];
    const sameCountry = channels.filter(
      (c) => c.country === activeChannel.country && c.id !== activeChannel.id
    );
    // Prioritize channels sharing the same category, then others from the same country
    sameCountry.sort((a, b) => {
      const aMatch = a.group === activeChannel.group ? 0 : 1;
      const bMatch = b.group === activeChannel.group ? 0 : 1;
      return aMatch - bMatch;
    });
    return sameCountry.slice(0, 24);
  }, [channels, activeChannel]);

  const activeIndex = activeChannel
    ? filteredChannels.findIndex((c) => c.id === activeChannel.id)
    : -1;

  const handleNext = () => {
    if (filteredChannels.length === 0) return;
    const nextIdx = activeIndex >= 0 ? (activeIndex + 1) % filteredChannels.length : 0;
    selectChannel(filteredChannels[nextIdx].id);
  };

  const handlePrev = () => {
    if (filteredChannels.length === 0) return;
    const prevIdx =
      activeIndex > 0 ? activeIndex - 1 : filteredChannels.length - 1;
    selectChannel(filteredChannels[prevIdx].id);
  };

  const handleSelectChannel = (ch: Channel) => {
    selectChannel(ch.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (isLoading && channels.length === 0) {
    return <SkeletonGrid count={12} />;
  }

  if (error && channels.length === 0) {
    return (
      <ErrorState
        title="Playlist Unavailable"
        message={error}
        onRetry={() => void refreshPlaylists(true)}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Player + Optional Side Channel List */}
      {activeChannel && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold text-white">Live TV Player</h1>
            {!settings.theaterMode && (
              <button
                type="button"
                onClick={() => setShowSideList((v) => !v)}
                className="hidden xl:inline-flex items-center gap-2 rounded-xl border border-white/10 bg-surface-card px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-surface-hover"
              >
                {showSideList ? (
                  <>
                    <PanelRightClose className="h-4 w-4" />
                    Hide Channel List
                  </>
                ) : (
                  <>
                    <PanelRightOpen className="h-4 w-4" />
                    Show Channel List
                  </>
                )}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
            <div
              className={
                showSideList && !settings.theaterMode
                  ? 'xl:col-span-8 2xl:col-span-9'
                  : 'xl:col-span-12'
              }
            >
              <LivePlayer
                channel={activeChannel}
                onNextChannel={handleNext}
                onPrevChannel={handlePrev}
                hasNext={filteredChannels.length > 1}
                hasPrev={filteredChannels.length > 1}
              />
              <p className="hidden md:flex items-center gap-3 mt-2 text-[11px] text-zinc-400 px-1">
                <span>Shortcuts:</span>
                <span><kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono">Space</kbd> Play/Pause</span>
                <span><kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono">M</kbd> Mute</span>
                <span><kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono">F</kbd> Fullscreen</span>
                <span><kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono">T</kbd> Theater</span>
                <span><kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono">← / →</kbd> Switch Channel</span>
              </p>
            </div>

            {showSideList && !settings.theaterMode && (
              <div className="hidden xl:flex xl:col-span-4 2xl:col-span-3 flex-col rounded-2xl border border-white/10 bg-surface-elevated overflow-hidden h-[460px]">
                <div className="border-b border-white/10 px-4 py-3 flex items-center justify-between">
                  <span className="text-sm font-semibold text-white">Up Next / Channels</span>
                  <span className="text-xs text-zinc-400">
                    {filteredChannels.length.toLocaleString()}
                  </span>
                </div>
                <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
                  {filteredChannels.slice(0, 60).map((ch) => (
                    <ChannelCard
                      key={ch.id}
                      channel={ch}
                      compact
                      isFavorite={favoriteSet.has(ch.id)}
                      isActive={activeChannel.id === ch.id}
                      onSelect={handleSelectChannel}
                      onToggleFavorite={toggleFavorite}
                      onOpenDetails={setDetailChannelId}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Same-Country Related Channels */}
      {activeChannel && sameCountryChannels.length > 0 && (
        <div className="pt-2 border-t border-white/10">
          <ChannelRow
            title={`More from ${getCountryFlag(activeChannel.country)} ${activeChannel.countryName}`}
            subtitle={`Channels from ${activeChannel.countryName}`}
            channels={sameCountryChannels}
            favoriteSet={favoriteSet}
            currentChannelId={activeChannel.id}
            onSelectChannel={handleSelectChannel}
            onToggleFavorite={toggleFavorite}
            onOpenDetails={setDetailChannelId}
            onViewAll={() => setFilters({ country: activeChannel.country })}
          />
        </div>
      )}

      {/* Channel Explorer */}
      <section className="space-y-4 pt-2 border-t border-white/10">
        <FilterBar
          filters={filters}
          sortBy={sortBy}
          viewMode={viewMode}
          totalCount={filteredChannels.length}
          facets={facets}
          customLists={customLists}
          onUpdateFilters={setFilters}
          onResetFilters={resetFilters}
          onSortChange={setSortBy}
          onViewModeChange={setViewMode}
        />

        {filteredChannels.length === 0 ? (
          <EmptyState
            title="No matching channels"
            description="Try adjusting your search query or clearing some active filters."
            action={
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-xl bg-accent-purple px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
              >
                Clear All Filters
              </button>
            }
          />
        ) : (
          <VirtualChannelGrid
            channels={filteredChannels}
            viewMode={viewMode}
            favoriteSet={favoriteSet}
            currentChannelId={activeChannel?.id ?? null}
            onSelectChannel={handleSelectChannel}
            onToggleFavorite={toggleFavorite}
            onOpenDetails={setDetailChannelId}
          />
        )}
      </section>
    </div>
  );
};
