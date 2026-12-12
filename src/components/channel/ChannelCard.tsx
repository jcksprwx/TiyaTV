import React from 'react';
import { Heart, Info, Play } from 'lucide-react';
import { CountryFlag } from '@/components/common/CountryFlag';
import { LogoImage } from '@/components/common/LogoImage';
import { Channel } from '@/types';

interface ChannelCardProps {
  channel: Channel;
  isFavorite: boolean;
  isActive?: boolean;
  onSelect: (channel: Channel) => void;
  onToggleFavorite: (channelId: string) => void;
  onOpenDetails: (channelId: string) => void;
  compact?: boolean;
}

export const ChannelCard: React.FC<ChannelCardProps> = React.memo(
  ({
    channel,
    isFavorite,
    isActive = false,
    onSelect,
    onToggleFavorite,
    onOpenDetails,
    compact = false,
  }) => {
    if (compact) {
      return (
        <div
          onClick={() => onSelect(channel)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelect(channel);
            }
          }}
          className={`group flex items-center gap-3 rounded-xl border px-3 py-2.5 cursor-pointer transition-all ${
            isActive
              ? 'border-accent-purple/60 bg-accent-purple/10 shadow-glow'
              : 'border-white/5 bg-surface-card hover:border-white/15 hover:bg-surface-hover'
          }`}
        >
          <LogoImage
            src={channel.logo}
            name={channel.name}
            className="h-10 w-14 rounded-lg bg-black/40 p-1 shrink-0 text-xs"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="truncate text-sm font-semibold text-white group-hover:text-accent-purple transition-colors">
                {channel.name}
              </p>
              {channel.quality && (
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-200 shrink-0">
                  {channel.quality}
                </span>
              )}
            </div>
            <p className="flex items-center gap-1.5 truncate text-xs text-zinc-400 mt-0.5">
              <CountryFlag code={channel.country} size="sm" />
              <span className="truncate">{channel.countryName} • {channel.group}</span>
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite(channel.id);
              }}
              aria-label={isFavorite ? 'Remove favorite' : 'Add favorite'}
              className={`rounded-lg p-1.5 transition-colors ${
                isFavorite
                  ? 'text-rose-400 hover:bg-rose-500/15'
                  : 'text-zinc-400 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenDetails(channel.id);
              }}
              aria-label="Channel info"
              className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white transition-colors"
            >
              <Info className="h-4 w-4" />
            </button>
          </div>
        </div>
      );
    }

    return (
      <div
        onClick={() => onSelect(channel)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(channel);
          }
        }}
        className={`group relative flex flex-col overflow-hidden rounded-2xl border p-3 cursor-pointer transition-all duration-200 ${
          isActive
            ? 'border-accent-purple/70 bg-accent-purple/10 shadow-glow'
            : 'border-white/5 bg-surface-card hover:-translate-y-0.5 hover:border-accent-purple/40 hover:bg-surface-hover hover:shadow-card'
        }`}
      >
        <div className="logo-backdrop relative aspect-video w-full overflow-hidden rounded-xl bg-black/50 flex items-center justify-center p-3">
          <LogoImage
            src={channel.logo}
            name={channel.name}
            className="h-full w-full rounded-lg text-lg"
          />

          {/* Hover Play Overlay */}
          <div className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-r from-accent-purple to-accent-blue text-white shadow-glow">
              <Play className="h-5 w-5 fill-current ml-0.5" />
            </div>
          </div>

          {/* Quality Badge */}
          {channel.quality && (
            <span className="absolute left-2 top-2 rounded-md bg-black/75 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-200 border border-white/10">
              {channel.quality}
            </span>
          )}

          {/* Action Buttons */}
          <div className="absolute right-2 top-2 flex items-center gap-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite(channel.id);
              }}
              aria-label={isFavorite ? 'Remove favorite' : 'Add favorite'}
              className={`rounded-lg p-1.5 backdrop-blur-md transition-colors ${
                isFavorite
                  ? 'bg-rose-500/25 text-rose-400'
                  : 'bg-black/55 text-zinc-300 opacity-0 group-hover:opacity-100 hover:text-white'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${isFavorite ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenDetails(channel.id);
              }}
              aria-label="Channel details"
              className="rounded-lg bg-black/55 p-1.5 text-zinc-300 opacity-0 group-hover:opacity-100 hover:text-white backdrop-blur-md transition-colors"
            >
              <Info className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-3 min-w-0">
          <h3 className="truncate text-sm font-semibold text-white group-hover:text-accent-purple transition-colors">
            {channel.name}
          </h3>
          <div className="mt-1 flex items-center justify-between gap-2 text-xs text-zinc-400">
            <span className="flex items-center gap-1.5 min-w-0 truncate">
              <CountryFlag code={channel.country} size="sm" />
              <span className="truncate">{channel.countryName}</span>
            </span>
            <span className="shrink-0 rounded-md bg-white/5 px-1.5 py-0.5 text-[11px] text-zinc-300">
              {channel.group}
            </span>
          </div>
        </div>
      </div>
    );
  }
);

ChannelCard.displayName = 'ChannelCard';
