import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Heart,
  Play,
  Plus,
  Tv,
  X,
} from 'lucide-react';
import { LogoImage } from '@/components/common/LogoImage';
import { getCurrentAndUpcomingPrograms, loadEpgForChannel } from '@/services/epgService';
import { useAppStore } from '@/state/useAppStore';
import { Channel, EpgProgram } from '@/types';
import { getCountryFlag } from '@/utils/countryLanguage';
import { formatTime } from '@/utils/formatters';

interface ChannelDetailPanelProps {
  onWatchChannel: (channel: Channel) => void;
}

export const ChannelDetailPanel: React.FC<ChannelDetailPanelProps> = ({
  onWatchChannel,
}) => {
  const detailChannelId = useAppStore((s) => s.detailChannelId);
  const setDetailChannelId = useAppStore((s) => s.setDetailChannelId);
  const channelMap = useAppStore((s) => s.channelMap);
  const favoriteSet = useAppStore((s) => s.favoriteSet);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const customLists = useAppStore((s) => s.customLists);
  const toggleChannelInList = useAppStore((s) => s.toggleChannelInList);
  const createCustomList = useAppStore((s) => s.createCustomList);

  const [copied, setCopied] = useState(false);
  const [epgPrograms, setEpgPrograms] = useState<EpgProgram[]>([]);
  const [epgLoading, setEpgLoading] = useState(false);
  const [newListName, setNewListName] = useState('');

  const channel = detailChannelId ? channelMap.get(detailChannelId) ?? null : null;

  useEffect(() => {
    if (!channel) return;
    setCopied(false);
    setEpgLoading(true);
    loadEpgForChannel(channel.tvgId)
      .then((res) => setEpgPrograms(res.programs))
      .finally(() => setEpgLoading(false));
  }, [channel]);

  if (!channel) return null;

  const isFavorite = favoriteSet.has(channel.id);
  const { current, upcoming } = getCurrentAndUpcomingPrograms(epgPrograms);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(channel.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard restriction
    }
  };

  const handleCreateList = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListName.trim()) return;
    const created = createCustomList(newListName);
    toggleChannelInList(created.id, channel.id);
    setNewListName('');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm">
      <div
        className="fixed inset-0"
        onClick={() => setDetailChannelId(null)}
        aria-hidden="true"
      />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-white/10 bg-surface-elevated shadow-2xl overflow-y-auto">
        <div className="flex items-center justify-between border-b border-white/10 p-4">
          <h2 className="text-base font-semibold text-white">Channel Details</h2>
          <button
            type="button"
            onClick={() => setDetailChannelId(null)}
            aria-label="Close details"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-6">
          {/* Header */}
          <div className="flex items-center gap-4">
            <LogoImage
              src={channel.logo}
              name={channel.name}
              className="h-20 w-24 rounded-2xl bg-black/50 p-2 border border-white/10 shrink-0"
            />
            <div className="min-w-0">
              <h3 className="text-xl font-bold text-white break-words">{channel.name}</h3>
              <p className="mt-1 text-sm text-zinc-300">
                {getCountryFlag(channel.country)} {channel.countryName}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {channel.categories.map((cat) => (
                  <span
                    key={cat}
                    className="rounded-md bg-white/10 px-2 py-0.5 text-xs font-medium text-zinc-200"
                  >
                    {cat}
                  </span>
                ))}
                {channel.quality && (
                  <span className="rounded-md bg-accent-purple/20 border border-accent-purple/40 px-2 py-0.5 text-xs font-semibold text-accent-purple">
                    {channel.quality}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                onWatchChannel(channel);
                setDetailChannelId(null);
              }}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-accent-purple to-accent-blue px-4 py-2.5 text-sm font-semibold text-white shadow-glow hover:opacity-95 transition-opacity"
            >
              <Play className="h-4 w-4 fill-current" />
              Watch Live
            </button>
            <button
              type="button"
              onClick={() => toggleFavorite(channel.id)}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors ${
                isFavorite
                  ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                  : 'border-white/10 bg-surface-card text-zinc-200 hover:bg-surface-hover'
              }`}
            >
              <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
              {isFavorite ? 'Favorited' : 'Favorite'}
            </button>
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-surface-card px-3.5 py-2.5 text-sm font-medium text-zinc-200 hover:bg-surface-hover transition-colors"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied' : 'Copy Link'}
            </button>
          </div>

          {/* Metadata Grid */}
          <div className="rounded-2xl border border-white/10 bg-surface-card p-4 space-y-2.5 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-zinc-400">Languages</span>
              <span className="text-zinc-100 text-right">
                {channel.languageNames.length > 0 ? channel.languageNames.join(', ') : 'Not specified'}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-zinc-400">Channel ID</span>
              <span className="text-zinc-200 font-mono text-xs truncate max-w-[220px]">
                {channel.tvgId || channel.id}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-zinc-400">Stream Status</span>
              <span className="capitalize text-zinc-100">{channel.status}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-zinc-400">Reported Quality</span>
              <span className="text-zinc-100">{channel.quality || 'Not specified'}</span>
            </div>
          </div>

          {/* Program Guide Section */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-white flex items-center gap-2">
              <Tv className="h-4 w-4 text-accent-purple" />
              Program Guide
            </h4>
            {epgLoading ? (
              <p className="text-xs text-zinc-400">Checking program schedule...</p>
            ) : current || upcoming.length > 0 ? (
              <div className="space-y-2">
                {current && (
                  <div className="rounded-xl border border-accent-purple/30 bg-accent-purple/10 p-3">
                    <div className="flex items-center justify-between text-xs text-accent-purple font-semibold">
                      <span>ON NOW</span>
                      <span>
                        {formatTime(current.start)} – {formatTime(current.end)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-white">{current.title}</p>
                    {current.description && (
                      <p className="mt-1 text-xs text-zinc-300 line-clamp-3">
                        {current.description}
                      </p>
                    )}
                  </div>
                )}
                {upcoming.slice(0, 4).map((prog, idx) => (
                  <div
                    key={`${prog.start}-${idx}`}
                    className="rounded-xl border border-white/5 bg-surface-card p-3"
                  >
                    <div className="text-xs text-zinc-400">
                      {formatTime(prog.start)} – {formatTime(prog.end)}
                    </div>
                    <p className="mt-0.5 text-sm font-medium text-zinc-200">{prog.title}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-white/5 bg-surface-card p-3 text-xs text-zinc-400">
                Program information unavailable
              </p>
            )}
          </div>

          {/* Custom Channel Lists */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-white">Custom Channel Lists</h4>
            {customLists.length > 0 && (
              <div className="space-y-1.5">
                {customLists.map((list) => {
                  const inList = list.channelIds.includes(channel.id);
                  return (
                    <label
                      key={list.id}
                      className="flex items-center justify-between rounded-xl border border-white/5 bg-surface-card px-3 py-2 text-sm text-zinc-200 cursor-pointer hover:bg-surface-hover"
                    >
                      <span>{list.name}</span>
                      <input
                        type="checkbox"
                        checked={inList}
                        onChange={() => toggleChannelInList(list.id, channel.id)}
                        className="accent-accent-purple h-4 w-4"
                      />
                    </label>
                  );
                })}
              </div>
            )}
            <form onSubmit={handleCreateList} className="flex gap-2">
              <input
                type="text"
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                placeholder="New list name..."
                className="flex-1 rounded-xl border border-white/10 bg-surface-card px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-accent-purple focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-3 py-2 text-xs font-medium text-white hover:bg-white/20"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </form>
          </div>
        </div>
      </aside>
    </div>
  );
};
