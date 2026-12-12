import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { extractFacets } from '@/hooks/useFilteredChannels';
import { useAppStore } from '@/state/useAppStore';
import { getCountryFlag } from '@/utils/countryLanguage';

export const CountriesPage: React.FC = () => {
  const navigate = useNavigate();
  const channels = useAppStore((s) => s.channels);
  const setFilters = useAppStore((s) => s.setFilters);
  const resetFilters = useAppStore((s) => s.resetFilters);
  const [query, setQuery] = useState('');

  const countries = useMemo(() => {
    const all = extractFacets(channels).countries;
    if (!query.trim()) return all;
    const q = query.trim().toLowerCase();
    return all.filter(
      (c) => c.label.toLowerCase().includes(q) || c.value.toLowerCase().includes(q)
    );
  }, [channels, query]);

  const handleOpenCountry = (code: string) => {
    resetFilters();
    setFilters({ country: code });
    navigate('/live');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Countries
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Explore live television channels organized by country ({countries.length} regions)
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter countries..."
            className="w-full rounded-xl border border-white/10 bg-surface-card pl-9 pr-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-accent-purple focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5">
        {countries.map((country) => (
          <button
            key={country.value}
            type="button"
            onClick={() => handleOpenCountry(country.value)}
            className="flex items-center gap-3 rounded-2xl border border-white/5 bg-surface-card p-3.5 text-left hover:border-accent-purple/40 hover:bg-surface-hover transition-all"
          >
            <span className="text-2xl shrink-0">{getCountryFlag(country.value)}</span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{country.label}</p>
              <p className="text-xs text-zinc-400">
                {country.count.toLocaleString()} channels
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
