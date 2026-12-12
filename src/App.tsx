import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ChannelDetailPanel } from '@/components/channel/ChannelDetailPanel';
import { SkeletonGrid } from '@/components/common/States';
import { AppLayout } from '@/components/layout/AppLayout';
import { HomePage } from '@/pages/HomePage';
import { useAppStore } from '@/state/useAppStore';
import { Channel } from '@/types';

const LiveTVPage = lazy(() =>
  import('@/pages/LiveTVPage').then((m) => ({ default: m.LiveTVPage }))
);
const ExplorerPage = lazy(() =>
  import('@/pages/ExplorerPage').then((m) => ({ default: m.ExplorerPage }))
);
const CountriesPage = lazy(() =>
  import('@/pages/CountriesPage').then((m) => ({ default: m.CountriesPage }))
);
const LanguagesPage = lazy(() =>
  import('@/pages/LanguagesPage').then((m) => ({ default: m.LanguagesPage }))
);
const TVGuidePage = lazy(() =>
  import('@/pages/TVGuidePage').then((m) => ({ default: m.TVGuidePage }))
);
const SettingsPage = lazy(() =>
  import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const AboutPage = lazy(() =>
  import('@/pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);

const AppRoutes: React.FC = () => {
  const navigate = useNavigate();
  const initialize = useAppStore((s) => s.initialize);
  const selectChannel = useAppStore((s) => s.selectChannel);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  const handleWatchChannel = (ch: Channel) => {
    selectChannel(ch.id);
    navigate('/live');
  };

  return (
    <>
      <Suspense fallback={<SkeletonGrid count={12} />}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/live" element={<LiveTVPage />} />
            <Route path="/countries" element={<CountriesPage />} />
            <Route path="/languages" element={<LanguagesPage />} />
            <Route
              path="/categories"
              element={
                <ExplorerPage
                  title="Categories"
                  subtitle="Discover live channels across all categories"
                />
              }
            />
            <Route
              path="/sports"
              element={
                <ExplorerPage
                  title="Sports"
                  subtitle="Live sports broadcasts and networks"
                  presetCategory="Sports"
                />
              }
            />
            <Route
              path="/news"
              element={
                <ExplorerPage
                  title="News"
                  subtitle="24/7 global and regional news channels"
                  presetCategory="News"
                />
              }
            />
            <Route
              path="/movies"
              element={
                <ExplorerPage
                  title="Movies"
                  subtitle="Cinema and movie channels"
                  presetCategory="Movies"
                />
              }
            />
            <Route
              path="/music"
              element={
                <ExplorerPage
                  title="Music"
                  subtitle="Music television and live radio-TV channels"
                  presetCategory="Music"
                />
              }
            />
            <Route
              path="/favorites"
              element={
                <ExplorerPage
                  title="Favorites"
                  subtitle="Your saved channels stored locally on this device"
                  favoritesOnly
                />
              }
            />
            <Route
              path="/recent"
              element={
                <ExplorerPage
                  title="Recently Watched"
                  subtitle="Resume channels you watched recently"
                  recentOnly
                />
              }
            />
            <Route path="/guide" element={<TVGuidePage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Suspense>

      <ChannelDetailPanel onWatchChannel={handleWatchChannel} />
    </>
  );
};

export const App: React.FC = () => {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </MotionConfig>
  );
};

export default App;
