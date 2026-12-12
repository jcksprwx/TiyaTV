import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarClock, Clock, Play, Search, Upload } from 'lucide-react';
import { LogoImage } from '@/components/common/LogoImage';
import {
  getCurrentAndUpcomingPrograms,
  importXmltvEpgFromUrl,
  loadEpgForChannel,
} from '@/services/epgService';
import { useAppStore } from '@/state/useAppStore';
import { Channel, EpgProgram } from '@/types';
import { formatDuration, formatTime } from '@/utils/formatters';

export const TVGuidePage: React.FC = () => {
  const navigate = useNavigate();
  const channels = useAppStore((s) => s.channels);
  const favoriteSet = useAppStore((s) => s.favoriteSet);
  const selectChannel = useAppStore((s) => s.selectChannel);

  const [search, setSearch] = useState('');
  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(null);
  const [programs, setPrograms] = useState<EpgProgram[]>([]);
  const [loadingEpg, setLoadingEpg] = useState(false);
  const [xmltvUrl, setXmltvUrl] = useState('');
  const [epgMessage, setEpgMessage] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  // Update current-time indicator every minute
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  const guideChannels = useMemo(() => {
    const q = search.trim().toLowerCase();
    const withId = channels.filter((c) => Boolean(c.tvgId));
    const list = withId.length > 0 ? withId : channels;

    const sorted = [...list].sort((a, b) => {
      const fa = favoriteSet.has(a.id) ? 0 : 1;
      const fb = favoriteSet.has(b.id) ? 0 : 1;
      if (fa !== fb) return fa - fb;
      return a.name.localeCompare(b.name);
    });

    if (!q) return sorted.slice(0, 80);
    return sorted
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.tvgId || '').toLowerCase().includes(q)
      )
      .slice(0, 80);
  }, [channels, favoriteSet, search]);

  const activeChannel: Channel | null =
    guideChannels.find((c) => c.id === selectedChannelId) ||
    guideChannels[0] ||
    null;

  useEffect(() => {
    if (!activeChannel) return;
    setLoadingEpg(true);
    loadEpgForChannel(activeChannel.tvgId)
      .then((res) => setPrograms(res.programs))
      .finally(() => setLoadingEpg(false));
  }, [activeChannel]);

  const { current, upcoming } = useMemo(
    () => getCurrentAndUpcomingPrograms(programs, now),
    [programs, now]
  );

  const handleImportXmltv = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!xmltvUrl.trim()) return;
    setEpgMessage('Importing XMLTV schedule...');
    try {
      const count = await importXmltvEpgFromUrl(xmltvUrl.trim());
      setEpgMessage(`Imported ${count.toLocaleString()} program entries.`);
      setXmltvUrl('');
      if (activeChannel) {
        const res = await loadEpgForChannel(activeChannel.tvgId);
        setPrograms(res.programs);
      }
    } catch (err) {
      setEpgMessage(
        err instanceof Error ? err.message : 'Unable to load XMLTV guide.'
      );
    }
  };

  const progressPct = current
    ? Math.min(
        100,
        Math.max(0, ((now - current.start) / (current.end - current.start)) * 100)
      )
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            TV Guide (EPG)
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Schedule times shown in your local timezone (
            {Intl.DateTimeFormat().resolvedOptions().timeZone})
          </p>
        </div>

        <form onSubmit={handleImportXmltv} className="flex gap-2 w-full md:w-auto">
          <input
            type="url"
            value={xmltvUrl}
            onChange={(e) => setXmltvUrl(e.target.value)}
            placeholder="Import XMLTV EPG URL (.xml)..."
            className="flex-1 md:w-72 rounded-xl border border-white/10 bg-surface-card px-3 py-2 text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:border-accent-purple focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs sm:text-sm font-medium text-white hover:bg-white/20 transition-colors shrink-0"
          >
            <Upload className="h-4 w-4" />
            Load EPG
          </button>
        </form>
      </div>

      {epgMessage && (
        <div className="rounded-xl border border-accent-purple/30 bg-accent-purple/10 px-4 py-2.5 text-xs text-zinc-200">
          {epgMessage}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Channel List */}
        <div className="lg:col-span-4 rounded-2xl border border-white/10 bg-surface-elevated overflow-hidden">
          <div className="p-3 border-b border-white/10">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search guide channels..."
                className="w-full rounded-xl border border-white/10 bg-surface-card pl-9 pr-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-accent-purple focus:outline-none"
              />
            </div>
          </div>

          <div className="max-h-[540px] overflow-y-auto p-2 space-y-1">
            {guideChannels.map((ch) => {
              const isSelected = activeChannel?.id === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setSelectedChannelId(ch.id)}
                  className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                    isSelected
                      ? 'bg-accent-purple/20 border border-accent-purple/40 text-white'
                      : 'hover:bg-white/5 text-zinc-300'
                  }`}
                >
                  <LogoImage
                    src={ch.logo}
                    name={ch.name}
                    className="h-8 w-10 rounded-lg bg-black/40 p-0.5 shrink-0 text-[10px]"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{ch.name}</p>
                    <p className="truncate text-[11px] text-zinc-400">
                      {ch.tvgId || ch.group}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Schedule Timeline */}
        <div className="lg:col-span-8 rounded-2xl border border-white/10 bg-surface-elevated p-5 space-y-5">
          {activeChannel ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
                <div className="flex items-center gap-3 min-w-0">
                  <LogoImage
                    src={activeChannel.logo}
                    name={activeChannel.name}
                    className="h-12 w-16 rounded-xl bg-black/40 p-1 shrink-0"
                  />
                  <div className="min-w-0">
                    <h2 className="truncate text-lg font-bold text-white">
                      {activeChannel.name}
                    </h2>
                    <p className="text-xs text-zinc-400">
                      Current time: {formatTime(now)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    selectChannel(activeChannel.id);
                    navigate('/live');
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-accent-purple to-accent-blue px-4 py-2 text-sm font-semibold text-white shadow-glow"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Watch Channel
                </button>
              </div>

              {loadingEpg ? (
                <p className="text-sm text-zinc-400 py-8 text-center">
                  Loading program guide...
                </p>
              ) : !current && upcoming.length === 0 ? (
                <div className="rounded-2xl border border-white/5 bg-surface-card p-8 text-center space-y-2">
                  <CalendarClock className="h-8 w-8 text-zinc-500 mx-auto" />
                  <p className="text-sm font-medium text-zinc-200">
                    Program information unavailable
                  </p>
                  <p className="text-xs text-zinc-400 max-w-md mx-auto">
                    Compatible iptv-org EPG data was not found or could not be fetched directly by the browser for this channel. You can import a compatible XMLTV URL above.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Currently Airing */}
                  {current && (
                    <div className="rounded-2xl border border-accent-purple/40 bg-accent-purple/10 p-4 space-y-2">
                      <div className="flex items-center justify-between text-xs font-semibold text-accent-purple">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                          ON NOW
                        </span>
                        <span>
                          {formatTime(current.start)} – {formatTime(current.end)} (
                          {formatDuration(current.start, current.end)})
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-white">{current.title}</h3>
                      {current.description && (
                        <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                          {current.description}
                        </p>
                      )}
                      {/* Timeline Progress Bar */}
                      <div className="pt-1">
                        <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-accent-purple to-accent-blue transition-all"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Upcoming Programs */}
                  {upcoming.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" />
                        Upcoming Schedule
                      </h4>
                      <div className="divide-y divide-white/5 rounded-2xl border border-white/10 bg-surface-card">
                        {upcoming.map((prog, idx) => (
                          <div key={`${prog.start}-${idx}`} className="p-3.5 space-y-1">
                            <div className="flex items-center justify-between text-xs text-zinc-400">
                              <span>
                                {formatTime(prog.start)} – {formatTime(prog.end)}
                              </span>
                              <span>{formatDuration(prog.start, prog.end)}</span>
                            </div>
                            <p className="text-sm font-semibold text-zinc-100">{prog.title}</p>
                            {prog.description && (
                              <p className="text-xs text-zinc-400 line-clamp-2">
                                {prog.description}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-zinc-400">Select a channel to view its guide.</p>
          )}
        </div>
      </div>
    </div>
  );
};
