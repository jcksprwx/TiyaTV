import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Play, Radio, Sparkles, Tv } from 'lucide-react';
import { ChannelRow } from '@/components/channel/ChannelRow';
import { ErrorState, SkeletonGrid } from '@/components/common/States';
import { useAppStore } from '@/state/useAppStore';
import { Channel } from '@/types';
import { getCountryFlag } from '@/utils/countryLanguage';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const channels = useAppStore((s) => s.channels);
  const channelMap = useAppStore((s) => s.channelMap);
  const favoriteSet = useAppStore((s) => s.favoriteSet);
  const recentlyWatched = useAppStore((s) => s.recentlyWatched);
  const currentChannelId = useAppStore((s) => s.currentChannelId);
  const isLoading = useAppStore((s) => s.isLoading);
  const error = useAppStore((s) => s.error);
  const refreshPlaylists = useAppStore((s) => s.refreshPlaylists);
  const selectChannel = useAppStore((s) => s.selectChannel);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const setDetailChannelId = useAppStore((s) => s.setDetailChannelId);
  const setFilters = useAppStore((s) => s.setFilters);

  const handleSelectChannel = (channel: Channel) => {
    selectChannel(channel.id);
    navigate('/live');
  };

  const sections = useMemo(() => {
    const withLogos = channels.filter((c) => Boolean(c.logo));
    const featured = (withLogos.length >= 16 ? withLogos : channels).slice(0, 18);

    const continueWatching = recentlyWatched
      .map((r) => channelMap.get(r.channelId))
      .filter((c): c is Channel => Boolean(c))
      .slice(0, 18);

    const india = channels.filter((c) => c.country === 'IN').slice(0, 20);

    const byLang = (lang: string) =>
      channels
        .filter(
          (c) =>
            c.languageNames.some((l) => l.toLowerCase() === lang.toLowerCase()) ||
            c.name.toLowerCase().includes(lang.toLowerCase())
        )
        .slice(0, 20);

    const byCategory = (cat: string) =>
      channels
        .filter((c) =>
          c.categories.some((g) => g.toLowerCase().includes(cat.toLowerCase()))
        )
        .slice(0, 20);

    const recentlyAdded = [...channels]
      .sort((a, b) => b.addedAt - a.addedAt)
      .slice(0, 18);

    return {
      featured,
      continueWatching,
      india,
      assamese: byLang('Assamese'),
      bengali: byLang('Bengali'),
      hindi: byLang('Hindi'),
      english: byLang('English'),
      sports: byCategory('Sports'),
      news: byCategory('News'),
      movies: byCategory('Movies'),
      entertainment: byCategory('Entertainment'),
      music: byCategory('Music'),
      recentlyAdded,
    };
  }, [channels, channelMap, recentlyWatched]);

  const heroChannel =
    sections.continueWatching[0] ||
    sections.featured[0] ||
    channels[0] ||
    null;

  if (isLoading && channels.length === 0) {
    return (
      <div className="space-y-8">
        <div className="h-64 w-full animate-pulse rounded-3xl bg-surface-card border border-white/5" />
        <SkeletonGrid count={12} />
      </div>
    );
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
    <div className="space-y-9">
      {/* Hero Banner */}
      {heroChannel && (
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-surface-elevated via-surface-card to-accent-purple/15 p-6 sm:p-10 shadow-card"
        >
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-accent-purple/20 blur-3xl pointer-events-none" />
          <div className="absolute -left-16 -bottom-24 h-64 w-64 rounded-full bg-accent-blue/15 blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-accent-purple/40 bg-accent-purple/15 px-3 py-1 text-xs font-semibold text-accent-purple">
                <Sparkles className="h-3.5 w-3.5" />
                {sections.continueWatching.length > 0 ? 'Resume Watching' : 'Featured Live Stream'}
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
                {heroChannel.name}
              </h1>
              <p className="text-sm sm:text-base text-zinc-300">
                {getCountryFlag(heroChannel.country)} {heroChannel.countryName} •{' '}
                {heroChannel.group}
                {heroChannel.languageNames.length > 0
                  ? ` • ${heroChannel.languageNames.join(', ')}`
                  : ''}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleSelectChannel(heroChannel)}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-accent-purple to-accent-blue px-5 py-3 text-sm font-semibold text-white shadow-glow hover:opacity-95 transition-opacity"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Watch Live Now
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/live')}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-medium text-white hover:bg-white/10 transition-colors"
                >
                  <Tv className="h-4 w-4" />
                  Browse All {channels.length.toLocaleString()} Channels
                </button>
              </div>
            </div>

            {heroChannel.logo && (
              <div className="logo-backdrop hidden sm:flex h-36 w-52 items-center justify-center rounded-2xl border border-white/10 bg-black/50 p-4 shrink-0">
                <img
                  src={heroChannel.logo}
                  alt={heroChannel.name}
                  className="max-h-full max-w-full object-contain"
                />
              </div>
            )}
          </div>
        </motion.section>
      )}

      {/* Dynamic Discovery Rows */}
      <ChannelRow
        title="Featured Live Channels"
        subtitle="Channels with verified stream metadata and artwork"
        channels={sections.featured}
        favoriteSet={favoriteSet}
        currentChannelId={currentChannelId}
        onSelectChannel={handleSelectChannel}
        onToggleFavorite={toggleFavorite}
        onOpenDetails={setDetailChannelId}
        onViewAll={() => navigate('/live')}
      />

      {sections.continueWatching.length > 0 && (
        <ChannelRow
          title="Continue Watching"
          subtitle="Pick up right where you left off"
          channels={sections.continueWatching}
          favoriteSet={favoriteSet}
          currentChannelId={currentChannelId}
          onSelectChannel={handleSelectChannel}
          onToggleFavorite={toggleFavorite}
          onOpenDetails={setDetailChannelId}
          onViewAll={() => navigate('/recent')}
        />
      )}

      <ChannelRow
        title="India"
        subtitle="Live television from across India"
        channels={sections.india}
        favoriteSet={favoriteSet}
        currentChannelId={currentChannelId}
        onSelectChannel={handleSelectChannel}
        onToggleFavorite={toggleFavorite}
        onOpenDetails={setDetailChannelId}
        onViewAll={() => {
          setFilters({ country: 'IN' });
          navigate('/live');
        }}
      />

      <ChannelRow
        title="Assamese Channels"
        channels={sections.assamese}
        favoriteSet={favoriteSet}
        currentChannelId={currentChannelId}
        onSelectChannel={handleSelectChannel}
        onToggleFavorite={toggleFavorite}
        onOpenDetails={setDetailChannelId}
        onViewAll={() => {
          setFilters({ language: 'Assamese' });
          navigate('/live');
        }}
      />

      <ChannelRow
        title="Bengali Channels"
        channels={sections.bengali}
        favoriteSet={favoriteSet}
        currentChannelId={currentChannelId}
        onSelectChannel={handleSelectChannel}
        onToggleFavorite={toggleFavorite}
        onOpenDetails={setDetailChannelId}
        onViewAll={() => {
          setFilters({ language: 'Bengali' });
          navigate('/live');
        }}
      />

      <ChannelRow
        title="Hindi Channels"
        channels={sections.hindi}
        favoriteSet={favoriteSet}
        currentChannelId={currentChannelId}
        onSelectChannel={handleSelectChannel}
        onToggleFavorite={toggleFavorite}
        onOpenDetails={setDetailChannelId}
        onViewAll={() => {
          setFilters({ language: 'Hindi' });
          navigate('/live');
        }}
      />

      <ChannelRow
        title="English Channels"
        channels={sections.english}
        favoriteSet={favoriteSet}
        currentChannelId={currentChannelId}
        onSelectChannel={handleSelectChannel}
        onToggleFavorite={toggleFavorite}
        onOpenDetails={setDetailChannelId}
        onViewAll={() => {
          setFilters({ language: 'English' });
          navigate('/live');
        }}
      />

      <ChannelRow
        title="Sports"
        channels={sections.sports}
        favoriteSet={favoriteSet}
        currentChannelId={currentChannelId}
        onSelectChannel={handleSelectChannel}
        onToggleFavorite={toggleFavorite}
        onOpenDetails={setDetailChannelId}
        onViewAll={() => navigate('/sports')}
      />

      <ChannelRow
        title="News"
        channels={sections.news}
        favoriteSet={favoriteSet}
        currentChannelId={currentChannelId}
        onSelectChannel={handleSelectChannel}
        onToggleFavorite={toggleFavorite}
        onOpenDetails={setDetailChannelId}
        onViewAll={() => navigate('/news')}
      />

      <ChannelRow
        title="Movies"
        channels={sections.movies}
        favoriteSet={favoriteSet}
        currentChannelId={currentChannelId}
        onSelectChannel={handleSelectChannel}
        onToggleFavorite={toggleFavorite}
        onOpenDetails={setDetailChannelId}
        onViewAll={() => navigate('/movies')}
      />

      <ChannelRow
        title="Entertainment"
        channels={sections.entertainment}
        favoriteSet={favoriteSet}
        currentChannelId={currentChannelId}
        onSelectChannel={handleSelectChannel}
        onToggleFavorite={toggleFavorite}
        onOpenDetails={setDetailChannelId}
        onViewAll={() => {
          setFilters({ category: 'Entertainment' });
          navigate('/categories');
        }}
      />

      <ChannelRow
        title="Music"
        channels={sections.music}
        favoriteSet={favoriteSet}
        currentChannelId={currentChannelId}
        onSelectChannel={handleSelectChannel}
        onToggleFavorite={toggleFavorite}
        onOpenDetails={setDetailChannelId}
        onViewAll={() => navigate('/music')}
      />

      <ChannelRow
        title="Recently Added / Updated Channels"
        subtitle="Latest entries from active playlists"
        channels={sections.recentlyAdded}
        favoriteSet={favoriteSet}
        currentChannelId={currentChannelId}
        onSelectChannel={handleSelectChannel}
        onToggleFavorite={toggleFavorite}
        onOpenDetails={setDetailChannelId}
      />

      {channels.length === 0 && (
        <div className="flex items-center justify-center py-12 text-zinc-400 gap-2">
          <Radio className="h-5 w-5" />
          <span>No channels available yet.</span>
        </div>
      )}
    </div>
  );
};
