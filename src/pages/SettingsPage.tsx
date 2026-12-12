import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  FileUp,
  Link2,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { extractFacets } from '@/hooks/useFilteredChannels';
import { useAppStore } from '@/state/useAppStore';
import { ThemeOption, ViewMode } from '@/types';
import { formatDateTime } from '@/utils/formatters';
import { ACCENT_THEMES } from '@/utils/themes';

export const SettingsPage: React.FC = () => {
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const channels = useAppStore((s) => s.channels);
  const customPlaylists = useAppStore((s) => s.customPlaylists);
  const customLists = useAppStore((s) => s.customLists);
  const metadata = useAppStore((s) => s.metadata);
  const isRefreshing = useAppStore((s) => s.isRefreshing);

  const refreshPlaylists = useAppStore((s) => s.refreshPlaylists);
  const clearCache = useAppStore((s) => s.clearCache);
  const addCustomPlaylistFromUrl = useAppStore((s) => s.addCustomPlaylistFromUrl);
  const addCustomPlaylistFromFile = useAppStore((s) => s.addCustomPlaylistFromFile);
  const removeCustomPlaylist = useAppStore((s) => s.removeCustomPlaylist);
  const toggleCustomPlaylist = useAppStore((s) => s.toggleCustomPlaylist);
  const deleteCustomList = useAppStore((s) => s.deleteCustomList);
  const exportSettingsJson = useAppStore((s) => s.exportSettingsJson);
  const importSettingsJson = useAppStore((s) => s.importSettingsJson);

  const facets = useMemo(() => extractFacets(channels), [channels]);

  const [playlistName, setPlaylistName] = useState('');
  const [playlistUrl, setPlaylistUrl] = useState('');
  const [playlistStatus, setPlaylistStatus] = useState<string | null>(null);
  const [playlistError, setPlaylistError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const m3uFileRef = useRef<HTMLInputElement>(null);
  const settingsFileRef = useRef<HTMLInputElement>(null);

  const handleImportUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playlistUrl.trim()) return;
    setImporting(true);
    setPlaylistError(null);
    setPlaylistStatus(null);
    try {
      const count = await addCustomPlaylistFromUrl(
        playlistName || 'Custom URL Playlist',
        playlistUrl.trim()
      );
      setPlaylistStatus(`Imported ${count.toLocaleString()} channels successfully.`);
      setPlaylistName('');
      setPlaylistUrl('');
    } catch (err) {
      setPlaylistError(err instanceof Error ? err.message : 'Failed to import playlist URL.');
    } finally {
      setImporting(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setPlaylistError(null);
    setPlaylistStatus(null);
    try {
      const text = await file.text();
      const count = await addCustomPlaylistFromFile(
        playlistName || file.name.replace(/\.(m3u8?|txt)$/i, ''),
        text
      );
      setPlaylistStatus(`Imported ${count.toLocaleString()} channels from ${file.name}.`);
      setPlaylistName('');
    } catch (err) {
      setPlaylistError(err instanceof Error ? err.message : 'Failed to parse M3U file.');
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  const handleExportSettings = () => {
    const json = exportSettingsJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tiya-tv-settings-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportSettingsFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      importSettingsJson(text);
      setPlaylistStatus('Settings and favorites imported successfully.');
    } catch (err) {
      setPlaylistError(err instanceof Error ? err.message : 'Invalid settings JSON file.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          Settings
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Customize playback, appearance, custom M3U playlists, and local cache.
        </p>
      </div>

      {/* Playback & Discovery Preferences */}
      <section className="rounded-2xl border border-white/10 bg-surface-elevated p-5 space-y-5">
        <h2 className="text-lg font-bold text-white">Playback & Discovery</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              Default Country
            </label>
            <select
              value={settings.defaultCountry}
              onChange={(e) => updateSettings({ defaultCountry: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-surface-card px-3 py-2 text-sm text-white focus:border-accent-purple focus:outline-none"
            >
              <option value="ALL">All Countries</option>
              {facets.countries.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              Preferred Language
            </label>
            <select
              value={settings.preferredLanguage}
              onChange={(e) => updateSettings({ preferredLanguage: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-surface-card px-3 py-2 text-sm text-white focus:border-accent-purple focus:outline-none"
            >
              <option value="ALL">All Languages</option>
              {facets.languages.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              Default Player Quality
            </label>
            <select
              value={settings.defaultQuality}
              onChange={(e) =>
                updateSettings({
                  defaultQuality: e.target.value as 'auto' | 'highest' | 'lowest',
                })
              }
              className="w-full rounded-xl border border-white/10 bg-surface-card px-3 py-2 text-sm text-white focus:border-accent-purple focus:outline-none"
            >
              <option value="auto">Auto (Adaptive ABR)</option>
              <option value="highest">Highest Available</option>
              <option value="lowest">Lowest (Data Saver)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              Default Layout
            </label>
            <select
              value={settings.defaultLayout}
              onChange={(e) =>
                updateSettings({ defaultLayout: e.target.value as ViewMode })
              }
              className="w-full rounded-xl border border-white/10 bg-surface-card px-3 py-2 text-sm text-white focus:border-accent-purple focus:outline-none"
            >
              <option value="grid">Grid View</option>
              <option value="list">Compact List View</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              Theme
            </label>
            <select
              value={settings.theme}
              onChange={(e) =>
                updateSettings({ theme: e.target.value as ThemeOption })
              }
              className="w-full rounded-xl border border-white/10 bg-surface-card px-3 py-2 text-sm text-white focus:border-accent-purple focus:outline-none"
            >
              <option value="charcoal">Deep Charcoal (Dark)</option>
              <option value="midnight">Midnight Blue (Dark)</option>
              <option value="oled">Pure OLED Black (Dark)</option>
              <option value="light">Clean Daylight (Light)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              Playlist Refresh Interval
            </label>
            <select
              value={settings.refreshIntervalHours}
              onChange={(e) =>
                updateSettings({ refreshIntervalHours: Number(e.target.value) })
              }
              className="w-full rounded-xl border border-white/10 bg-surface-card px-3 py-2 text-sm text-white focus:border-accent-purple focus:outline-none"
            >
              <option value={6}>Every 6 hours</option>
              <option value={12}>Every 12 hours</option>
              <option value={24}>Every 24 hours</option>
              <option value={72}>Every 3 days</option>
            </select>
          </div>
        </div>

        <div className="pt-2">
          <label className="block text-xs font-medium text-zinc-400 mb-2">
            Accent Colour Theme
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {ACCENT_THEMES.map((t) => {
              const active = settings.accentColor === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => updateSettings({ accentColor: t.id })}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs sm:text-sm font-medium transition-all ${
                    active
                      ? 'border-accent-purple bg-accent-purple/15 text-white'
                      : 'border-white/10 bg-surface-card text-zinc-300 hover:bg-surface-hover'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-4 w-4 rounded-full shrink-0 border border-white/20"
                      style={{
                        background: `linear-gradient(135deg, ${t.primaryHex}, ${t.secondaryHex})`,
                      }}
                    />
                    <span className="truncate">{t.name}</span>
                  </span>
                  {active && <Check className="h-4 w-4 text-accent-purple shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 pt-2">
          <label className="flex items-center gap-2.5 text-sm text-zinc-200 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.autoplayOnSelect}
              onChange={(e) => updateSettings({ autoplayOnSelect: e.target.checked })}
              className="accent-accent-purple h-4 w-4"
            />
            Auto-play on channel selection
          </label>
          <label className="flex items-center gap-2.5 text-sm text-zinc-200 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.autoplayNext}
              onChange={(e) => updateSettings({ autoplayNext: e.target.checked })}
              className="accent-accent-purple h-4 w-4"
            />
            Autoplay next channel if stream ends
          </label>
        </div>
      </section>

      {/* Custom M3U Playlists */}
      <section className="rounded-2xl border border-white/10 bg-surface-elevated p-5 space-y-4">
        <div>
          <h2 className="text-lg font-bold text-white">Custom M3U Playlists</h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Import an external M3U/M3U8 playlist by URL or upload a local file.
          </p>
        </div>

        <form onSubmit={handleImportUrl} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            type="text"
            value={playlistName}
            onChange={(e) => setPlaylistName(e.target.value)}
            placeholder="Playlist name (optional)"
            className="sm:col-span-4 rounded-xl border border-white/10 bg-surface-card px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-accent-purple focus:outline-none"
          />
          <input
            type="url"
            value={playlistUrl}
            onChange={(e) => setPlaylistUrl(e.target.value)}
            placeholder="https://example.com/playlist.m3u"
            className="sm:col-span-5 rounded-xl border border-white/10 bg-surface-card px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-accent-purple focus:outline-none"
          />
          <button
            type="submit"
            disabled={importing}
            className="sm:col-span-3 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-accent-purple to-accent-blue px-4 py-2 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-50"
          >
            <Link2 className="h-4 w-4" />
            Import URL
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={m3uFileRef}
            type="file"
            accept=".m3u,.m3u8,.txt"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            disabled={importing}
            onClick={() => m3uFileRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-surface-card px-4 py-2 text-sm font-medium text-zinc-200 hover:bg-surface-hover"
          >
            <FileUp className="h-4 w-4" />
            Import Local M3U File
          </button>
        </div>

        {playlistStatus && (
          <p className="text-xs font-medium text-emerald-400">{playlistStatus}</p>
        )}
        {playlistError && (
          <p className="text-xs font-medium text-rose-400">{playlistError}</p>
        )}

        {customPlaylists.length > 0 && (
          <div className="divide-y divide-white/5 rounded-xl border border-white/10 bg-surface-card">
            {customPlaylists.map((pl) => (
              <div
                key={pl.id}
                className="flex items-center justify-between gap-3 p-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">{pl.name}</p>
                  <p className="text-xs text-zinc-400">
                    {pl.channelCount.toLocaleString()} channels •{' '}
                    {pl.type === 'url' ? pl.url : 'Local file'}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void toggleCustomPlaylist(pl.id)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                      pl.enabled
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        : 'bg-white/5 text-zinc-400 border border-white/10'
                    }`}
                  >
                    {pl.enabled ? 'Enabled' : 'Disabled'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void removeCustomPlaylist(pl.id)}
                    aria-label={`Remove ${pl.name}`}
                    className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Custom Channel Lists */}
      {customLists.length > 0 && (
        <section className="rounded-2xl border border-white/10 bg-surface-elevated p-5 space-y-3">
          <h2 className="text-lg font-bold text-white">Custom Channel Lists</h2>
          <div className="divide-y divide-white/5 rounded-xl border border-white/10 bg-surface-card">
            {customLists.map((list) => (
              <div
                key={list.id}
                className="flex items-center justify-between p-3"
              >
                <div>
                  <p className="text-sm font-semibold text-white">{list.name}</p>
                  <p className="text-xs text-zinc-400">
                    {list.channelIds.length} channels
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteCustomList(list.id)}
                  className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Data, Cache & Backup */}
      <section className="rounded-2xl border border-white/10 bg-surface-elevated p-5 space-y-4">
        <h2 className="text-lg font-bold text-white">Data, Cache & Backup</h2>
        <div className="text-xs text-zinc-400 space-y-1">
          <p>
            Last updated:{' '}
            <span className="text-zinc-200">
              {metadata?.lastUpdated ? formatDateTime(metadata.lastUpdated) : 'Never'}
            </span>
          </p>
          {metadata?.sourceUsed && (
            <p className="truncate">
              Active source: <span className="text-zinc-300">{metadata.sourceUsed}</span>
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void refreshPlaylists(true)}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-surface-card px-4 py-2 text-sm font-medium text-white hover:bg-surface-hover disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            Force Refresh Playlists
          </button>

          <button
            type="button"
            onClick={handleExportSettings}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-surface-card px-4 py-2 text-sm font-medium text-zinc-200 hover:bg-surface-hover"
          >
            <Download className="h-4 w-4" />
            Export Settings
          </button>

          <input
            ref={settingsFileRef}
            type="file"
            accept=".json"
            onChange={handleImportSettingsFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => settingsFileRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-surface-card px-4 py-2 text-sm font-medium text-zinc-200 hover:bg-surface-hover"
          >
            <Upload className="h-4 w-4" />
            Import Settings
          </button>

          <button
            type="button"
            onClick={() => void clearCache()}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-sm font-medium text-rose-300 hover:bg-rose-500/20"
          >
            <Trash2 className="h-4 w-4" />
            Clear Cached Data
          </button>
        </div>
      </section>
    </div>
  );
};
