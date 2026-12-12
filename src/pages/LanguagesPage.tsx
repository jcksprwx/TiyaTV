import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Languages, Search } from 'lucide-react';
import { extractFacets } from '@/hooks/useFilteredChannels';
import { useAppStore } from '@/state/useAppStore';

export const LanguagesPage: React.FC = () => {
  const navigate = useNavigate();
  const channels = useAppStore((s) => s.channels);
  const setFilters = useAppStore((s) => s.setFilters);
  const resetFilters = useAppStore((s) => s.resetFilters);
  const [query, setQuery] = useState('');

  const languages = useMemo(() => {
    const all = extractFacets(channels).languages;
    if (!query.trim()) return all;
    const q = query.trim().toLowerCase();
    return all.filter((l) => l.label.toLowerCase().includes(q));
  }, [channels, query]);

  const handleOpenLanguage = (lang: string) => {
    resetFilters();
    setFilters({ language: lang });
    navigate('/live');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Languages
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Browse channels by broadcast language ({languages.length} languages)
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter languages..."
            className="w-full rounded-xl border border-white/10 bg-surface-card pl-9 pr-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-accent-purple focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5">
        {languages.map((lang) => (
          <button
            key={lang.value}
            type="button"
            onClick={() => handleOpenLanguage(lang.value)}
            className="flex items-center gap-3 rounded-2xl border border-white/5 bg-surface-card p-3.5 text-left hover:border-accent-purple/40 hover:bg-surface-hover transition-all"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-blue/15 text-accent-blue shrink-0">
              <Languages className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{lang.label}</p>
              <p className="text-xs text-zinc-400">
                {lang.count.toLocaleString()} channels
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
