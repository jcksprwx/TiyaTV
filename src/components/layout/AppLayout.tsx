import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarClock,
  Clock,
  Film,
  Globe,
  Grid,
  Heart,
  Home,
  Info,
  Languages,
  Menu,
  Moon,
  Music,
  Newspaper,
  Palette,
  RefreshCw,
  Search,
  Settings,
  Sun,
  Trophy,
  Tv,
  X,
} from 'lucide-react';
import { ScrollToTopButton } from '@/components/common/ScrollToTopButton';
import { Toast } from '@/components/common/Toast';
import { useAppStore } from '@/state/useAppStore';
import { formatRelativeTime } from '@/utils/formatters';
import { ACCENT_THEMES } from '@/utils/themes';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/live', label: 'Live TV', icon: Tv },
  { to: '/countries', label: 'Countries', icon: Globe },
  { to: '/languages', label: 'Languages', icon: Languages },
  { to: '/categories', label: 'Categories', icon: Grid },
  { to: '/sports', label: 'Sports', icon: Trophy },
  { to: '/news', label: 'News', icon: Newspaper },
  { to: '/movies', label: 'Movies', icon: Film },
  { to: '/music', label: 'Music', icon: Music },
  { to: '/favorites', label: 'Favorites', icon: Heart },
  { to: '/recent', label: 'Recently Watched', icon: Clock },
  { to: '/guide', label: 'TV Guide', icon: CalendarClock },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/about', label: 'About', icon: Info },
];

const MOBILE_BOTTOM_ITEMS = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/live', label: 'Live TV', icon: Tv },
  { to: '/categories', label: 'Explore', icon: Grid },
  { to: '/favorites', label: 'Favorites', icon: Heart },
  { to: '/guide', label: 'Guide', icon: CalendarClock },
];

export const AppLayout: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const channelsCount = useAppStore((s) => s.channels.length);
  const metadata = useAppStore((s) => s.metadata);
  const isRefreshing = useAppStore((s) => s.isRefreshing);
  const refreshPlaylists = useAppStore((s) => s.refreshPlaylists);
  const currentChannelId = useAppStore((s) => s.currentChannelId);
  const channelMap = useAppStore((s) => s.channelMap);
  const theme = useAppStore((s) => s.settings.theme);
  const accentColor = useAppStore((s) => s.settings.accentColor);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const showToast = useAppStore((s) => s.showToast);
  const toggleColorMode = useAppStore((s) => s.toggleColorMode);

  const isLight = theme === 'light';
  const activeChannel = currentChannelId ? channelMap.get(currentChannelId) : null;

  return (
    <div className="min-h-screen bg-surface-base flex flex-col lg:flex-row transition-colors duration-200">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-white/10 bg-surface-elevated z-30 transition-colors duration-200">
        <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
          <Link
            to="/"
            className="flex items-center gap-3 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-purple group"
          >
            <div className="flex h-11 w-11 items-center justify-center transition-transform group-hover:scale-105">
              <img src="/logo.png" alt="Tiya TV" className="h-full w-full object-contain drop-shadow" />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-white group-hover:text-accent-purple transition-colors">
                Tiya TV
              </span>
              <p className="text-[11px] text-zinc-400">Live IPTV Platform</p>
            </div>
          </Link>

          <div className="relative flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPaletteOpen((v) => !v)}
              title="Change colour theme"
              aria-label="Change colour theme"
              className="rounded-xl border border-white/10 bg-surface-card p-2 text-zinc-300 hover:bg-surface-hover hover:text-white transition-colors"
            >
              <Palette className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleColorMode}
              title={isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
              aria-label={isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
              className="rounded-xl border border-white/10 bg-surface-card p-2 text-zinc-300 hover:bg-surface-hover hover:text-white transition-colors overflow-hidden"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={isLight ? 'moon' : 'sun'}
                  initial={{ rotate: -60, scale: 0.6, opacity: 0 }}
                  animate={{ rotate: 0, scale: 1, opacity: 1 }}
                  exit={{ rotate: 60, scale: 0.6, opacity: 0 }}
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                  className="block"
                >
                  {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                </motion.span>
              </AnimatePresence>
            </button>

            {paletteOpen && (
              <div className="absolute left-0 top-full mt-2 w-48 rounded-2xl border border-white/10 bg-surface-elevated p-2 shadow-2xl z-50">
                <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Colour Theme
                </p>
                <div className="mt-1 space-y-1">
                  {ACCENT_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        updateSettings({ accentColor: t.id });
                        showToast(`Theme: ${t.name}`, 'info');
                        setPaletteOpen(false);
                      }}
                      className={`w-full flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        accentColor === t.id
                          ? 'bg-accent-purple/20 text-white'
                          : 'text-zinc-300 hover:bg-white/5'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full shrink-0"
                        style={{
                          background: `linear-gradient(135deg, ${t.primaryHex}, ${t.secondaryHex})`,
                        }}
                      />
                      <span className="truncate">{t.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="px-3 pt-3">
          <button
            type="button"
            onClick={() => navigate('/live')}
            className="w-full flex items-center gap-2.5 rounded-xl border border-white/10 bg-surface-card px-3.5 py-2 text-xs font-medium text-zinc-400 hover:border-accent-purple/40 hover:text-zinc-100 transition-colors"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Quick Search Channels...</span>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-accent-purple/25 to-accent-blue/15 text-white border border-accent-purple/40 shadow-glow'
                      : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-100'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4 text-xs text-zinc-400 space-y-2">
          <div className="flex items-center justify-between">
            <span>Channels</span>
            <span className="font-semibold text-zinc-200">{channelsCount.toLocaleString()}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Updated</span>
            <span>{metadata?.lastUpdated ? formatRelativeTime(metadata.lastUpdated) : '—'}</span>
          </div>
          <button
            type="button"
            onClick={() => void refreshPlaylists(false)}
            disabled={isRefreshing}
            className="w-full mt-1 inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-surface-card px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-surface-hover disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            {isRefreshing ? 'Refreshing...' : 'Refresh Playlists'}
          </button>
        </div>
      </aside>

      {/* Mobile / Tablet Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-surface-elevated/95 backdrop-blur-md px-4 py-3 lg:hidden">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center">
            <img src="/logo.png" alt="Tiya TV" className="h-full w-full object-contain" />
          </div>
          <span className="text-base font-extrabold text-white">Tiya TV</span>
        </Link>

        <div className="flex items-center gap-1.5">
          {activeChannel && (
            <button
              type="button"
              onClick={() => navigate('/live')}
              className="inline-flex items-center gap-1.5 rounded-full bg-accent-purple/20 border border-accent-purple/40 px-2.5 py-1 text-xs font-medium text-white max-w-[130px]"
            >
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              <span className="truncate">{activeChannel.name}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              const idx = ACCENT_THEMES.findIndex((t) => t.id === accentColor);
              const next = ACCENT_THEMES[(idx + 1) % ACCENT_THEMES.length];
              updateSettings({ accentColor: next.id });
              showToast(`Theme: ${next.name}`, 'info');
            }}
            aria-label="Cycle colour theme"
            className="rounded-lg p-2 text-zinc-300 hover:bg-white/10"
          >
            <Palette className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={toggleColorMode}
            aria-label={isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
            className="rounded-lg p-2 text-zinc-300 hover:bg-white/10 overflow-hidden"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={isLight ? 'moon-m' : 'sun-m'}
                initial={{ rotate: -60, scale: 0.6, opacity: 0 }}
                animate={{ rotate: 0, scale: 1, opacity: 1 }}
                exit={{ rotate: 60, scale: 0.6, opacity: 0 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                className="block"
              >
                {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              </motion.span>
            </AnimatePresence>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="rounded-lg p-2 text-zinc-300 hover:bg-white/10"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden bg-black/70 backdrop-blur-sm">
          <div className="absolute right-0 top-0 bottom-0 w-72 bg-surface-elevated border-l border-white/10 p-4 overflow-y-auto">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/10">
              <span className="font-bold text-white">Navigation</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-zinc-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                        isActive
                          ? 'bg-accent-purple/20 text-white border border-accent-purple/40'
                          : 'text-zinc-300 hover:bg-white/5'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area with smooth page transitions */}
      <main className="flex-1 lg:pl-64 pb-20 lg:pb-8 min-w-0">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-8 py-5 sm:py-6"
        >
          <Outlet />
        </motion.div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-white/10 bg-surface-elevated/95 backdrop-blur-md py-2 lg:hidden">
        {MOBILE_BOTTOM_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-medium ${
                  isActive ? 'text-accent-purple' : 'text-zinc-400'
                }`
              }
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <ScrollToTopButton />
      <Toast />
    </div>
  );
};
