import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ChannelCard } from '@/components/channel/ChannelCard';
import { Channel } from '@/types';

interface ChannelRowProps {
  title: string;
  subtitle?: string;
  channels: Channel[];
  favoriteSet: Set<string>;
  currentChannelId: string | null;
  onSelectChannel: (channel: Channel) => void;
  onToggleFavorite: (channelId: string) => void;
  onOpenDetails: (channelId: string) => void;
  onViewAll?: () => void;
}

export const ChannelRow: React.FC<ChannelRowProps> = ({
  title,
  subtitle,
  channels,
  favoriteSet,
  currentChannelId,
  onSelectChannel,
  onToggleFavorite,
  onOpenDetails,
  onViewAll,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  if (channels.length === 0) return null;

  const scrollBy = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    const offset = direction === 'left' ? -el.clientWidth * 0.75 : el.clientWidth * 0.75;
    el.scrollBy({ left: offset, behavior: 'smooth' });
  };

  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">{title}</h2>
          {subtitle && <p className="text-xs text-zinc-400 mt-0.5">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2">
          {onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="text-xs font-semibold text-accent-purple hover:text-accent-blue transition-colors mr-1"
            >
              View all
            </button>
          )}
          <div className="hidden sm:flex items-center gap-1">
            <button
              type="button"
              onClick={() => scrollBy('left')}
              aria-label={`Scroll ${title} left`}
              className="rounded-lg border border-white/10 bg-surface-card p-1.5 text-zinc-300 hover:bg-surface-hover hover:text-white transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollBy('right')}
              aria-label={`Scroll ${title} right`}
              className="rounded-lg border border-white/10 bg-surface-card p-1.5 text-zinc-300 hover:bg-surface-hover hover:text-white transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="no-scrollbar flex gap-3.5 overflow-x-auto pb-2 scroll-smooth"
      >
        {channels.map((ch) => (
          <div key={ch.id} className="w-48 sm:w-56 shrink-0">
            <ChannelCard
              channel={ch}
              isFavorite={favoriteSet.has(ch.id)}
              isActive={currentChannelId === ch.id}
              onSelect={onSelectChannel}
              onToggleFavorite={onToggleFavorite}
              onOpenDetails={onOpenDetails}
            />
          </div>
        ))}
      </div>
    </section>
  );
};
