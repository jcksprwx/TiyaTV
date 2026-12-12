import React, { useCallback, useEffect, useRef, useState } from 'react';
import Hls, { Events, ErrorData } from 'hls.js';
import {
  AlertTriangle,
  ArrowUp,
  Heart,
  Info,
  Loader2,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  RectangleHorizontal,
  RefreshCw,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { classifyHlsError, classifyNativeVideoError } from '@/player/playerErrorClassifier';
import { useAppStore } from '@/state/useAppStore';
import { Channel, PlayerErrorInfo, PlayerQualityLevel } from '@/types';
import { getCountryFlag } from '@/utils/countryLanguage';
import { detectStreamFormat } from '@/utils/streamFormat';

export function destroyHlsInstance(
  hlsRef: React.MutableRefObject<Hls | null>,
  videoEl: HTMLVideoElement | null
) {
  if (hlsRef.current) {
    try {
      hlsRef.current.destroy();
    } catch {
      // ignore cleanup errors
    }
    hlsRef.current = null;
  }
  if (videoEl) {
    try {
      videoEl.pause();
      videoEl.removeAttribute('src');
      videoEl.load();
    } catch {
      // ignore
    }
  }
}

interface LivePlayerProps {
  channel: Channel;
  onNextChannel?: () => void;
  onPrevChannel?: () => void;
  hasNext?: boolean;
  hasPrev?: boolean;
}

export const LivePlayer: React.FC<LivePlayerProps> = ({
  channel,
  onNextChannel,
  onPrevChannel,
  hasNext = false,
  hasPrev = false,
}) => {
  const anchorRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const retryCountRef = useRef(0);

  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const favoriteSet = useAppStore((s) => s.favoriteSet);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const setChannelStatus = useAppStore((s) => s.setChannelStatus);
  const setDetailChannelId = useAppStore((s) => s.setDetailChannelId);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isOutOfView, setIsOutOfView] = useState(false);
  const [miniDismissed, setMiniDismissed] = useState(false);
  const [swipeOffsetX, setSwipeOffsetX] = useState(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const [isPip, setIsPip] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [showQualityMenu, setShowQualityMenu] = useState(false);
  const [qualities, setQualities] = useState<PlayerQualityLevel[]>([]);
  const [currentQuality, setCurrentQuality] = useState<number>(-1);
  const [errorInfo, setErrorInfo] = useState<PlayerErrorInfo | null>(null);
  const [retrySeed, setRetrySeed] = useState(0);

  const isFavorite = favoriteSet.has(channel.id);

  const resetHideTimer = useCallback(() => {
    setShowControls(true);
    if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current);
    }
    hideTimerRef.current = window.setTimeout(() => {
      if (isPlaying && !showQualityMenu) {
        setShowControls(false);
      }
    }, 3000);
  }, [isPlaying, showQualityMenu]);

  useEffect(() => {
    resetHideTimer();
    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, [resetHideTimer]);

  // Sync volume & mute to video element
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.volume = settings.volume;
    video.muted = settings.muted;
  }, [settings.volume, settings.muted]);

  // Fullscreen & orientation unlock listener
  useEffect(() => {
    const onFsChange = () => {
      const fs = Boolean(document.fullscreenElement);
      setIsFullscreen(fs);
      if (!fs) {
        try {
          screen.orientation?.unlock?.();
        } catch {
          // ignore on unsupported browsers
        }
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Float mini-player to bottom-right when inline player scrolls out of view
  useEffect(() => {
    const anchor = anchorRef.current;
    if (!anchor || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const out = !entry.isIntersecting;
        setIsOutOfView(out);
        if (!out) {
          setMiniDismissed(false);
          setSwipeOffsetX(0);
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(anchor);
    return () => observer.disconnect();
  }, []);

  // Load stream when channel or retrySeed changes
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    destroyHlsInstance(hlsRef, video);
    retryCountRef.current = 0;
    setErrorInfo(null);
    setIsLoading(true);
    setIsBuffering(false);
    setIsPlaying(false);
    setQualities([]);
    setCurrentQuality(-1);
    setShowQualityMenu(false);

    const formatCheck = detectStreamFormat(channel.url);
    if (!formatCheck.isBrowserSupported) {
      setIsLoading(false);
      setErrorInfo({
        type: 'unsupported_format',
        title: 'Unsupported Stream Format',
        message:
          formatCheck.reason ||
          'This stream format is not supported in web browsers.',
        canRetry: false,
      });
      return;
    }

    const attemptPlay = () => {
      if (!settings.autoplayOnSelect) {
        setIsLoading(false);
        return;
      }
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise.catch((err: unknown) => {
          if (err instanceof DOMException && err.name === 'NotAllowedError') {
            setIsLoading(false);
            setErrorInfo({
              type: 'browser_restriction',
              title: 'Autoplay Blocked by Browser',
              message:
                'Your browser prevented automatic playback with audio. Click Play to start watching.',
              canRetry: true,
            });
          }
        });
      }
    };

    const isDirectMedia = formatCheck.format === 'mp4' || formatCheck.format === 'webm';

    if (!isDirectMedia && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        backBufferLength: 30,
        maxBufferLength: 30,
        maxMaxBufferLength: 60,
        manifestLoadingTimeOut: 15000,
        manifestLoadingMaxRetry: 1,
        levelLoadingTimeOut: 15000,
        levelLoadingMaxRetry: 1,
        fragLoadingTimeOut: 15000,
        fragLoadingMaxRetry: 2,
      });

      hlsRef.current = hls;

      hls.on(Events.MANIFEST_PARSED, (_event, data) => {
        setIsLoading(false);
        setChannelStatus(channel.id, 'online');

        const levels: PlayerQualityLevel[] = data.levels.map((lvl, idx) => ({
          index: idx,
          label: lvl.height ? `${lvl.height}p` : `Level ${idx + 1}`,
          height: lvl.height,
          bitrate: lvl.bitrate,
        }));

        if (levels.length > 0) {
          setQualities([{ index: -1, label: 'Auto' }, ...levels]);
          if (settings.defaultQuality === 'highest') {
            const topIdx = levels.reduce(
              (best, cur) => ((cur.height ?? 0) > (best.height ?? 0) ? cur : best),
              levels[0]
            ).index;
            hls.currentLevel = topIdx;
            setCurrentQuality(topIdx);
          } else if (settings.defaultQuality === 'lowest') {
            const lowIdx = levels.reduce(
              (low, cur) => ((cur.height ?? 9999) < (low.height ?? 9999) ? cur : low),
              levels[0]
            ).index;
            hls.currentLevel = lowIdx;
            setCurrentQuality(lowIdx);
          } else {
            hls.currentLevel = -1;
            setCurrentQuality(-1);
          }
        }

        attemptPlay();
      });

      hls.on(Events.ERROR, (_event, data: ErrorData) => {
        if (!data.fatal) return;

        // Limited, non-aggressive recovery
        if (data.type === 'networkError' && retryCountRef.current < 1) {
          retryCountRef.current += 1;
          hls.startLoad();
          return;
        }
        if (data.type === 'mediaError' && retryCountRef.current < 1) {
          retryCountRef.current += 1;
          hls.recoverMediaError();
          return;
        }

        const classified = classifyHlsError(data);
        setChannelStatus(channel.id, classified.suggestedStatus);
        setIsLoading(false);
        setIsBuffering(false);
        setErrorInfo(classified.error);
        destroyHlsInstance(hlsRef, null);
      });

      hls.loadSource(channel.url);
      hls.attachMedia(video);
    } else if (
      isDirectMedia ||
      video.canPlayType('application/vnd.apple.mpegurl') !== ''
    ) {
      video.src = channel.url;
      video.load();
      attemptPlay();
    } else {
      setIsLoading(false);
      setErrorInfo({
        type: 'unsupported_format',
        title: 'HLS Playback Unsupported',
        message:
          'Your browser does not support MediaSource Extensions or native HLS playback.',
        canRetry: false,
      });
    }

    return () => {
      destroyHlsInstance(hlsRef, video);
    };
  }, [channel.id, channel.url, retrySeed]);

  const handlePlayPause = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    setErrorInfo(null);
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
    resetHideTimer();
  }, [resetHideTimer]);

  const handleMuteToggle = useCallback(() => {
    updateSettings({ muted: !settings.muted });
    resetHideTimer();
  }, [settings.muted, updateSettings, resetHideTimer]);

  const handleVolumeChange = (val: number) => {
    const clamped = Math.max(0, Math.min(1, val));
    updateSettings({ volume: clamped, muted: clamped === 0 });
    resetHideTimer();
  };

  const handleFullscreenToggle = useCallback(async () => {
    const el = containerRef.current;
    const video = videoRef.current as
      | (HTMLVideoElement & { webkitEnterFullscreen?: () => void })
      | null;
    if (!el) return;

    const isMobile =
      typeof window !== 'undefined' &&
      (window.innerWidth < 1024 ||
        (typeof window.matchMedia === 'function' &&
          window.matchMedia('(pointer: coarse)').matches));

    try {
      if (!document.fullscreenElement) {
        if (el.requestFullscreen) {
          await el.requestFullscreen();
          if (isMobile) {
            try {
              const orientation = screen.orientation as ScreenOrientation & {
                lock?: (mode: string) => Promise<void>;
              };
              await orientation?.lock?.('landscape');
            } catch {
              // Orientation lock may be unsupported on some browsers/devices
            }
          }
        } else if (video?.webkitEnterFullscreen) {
          video.webkitEnterFullscreen();
        }
      } else {
        await document.exitFullscreen();
        try {
          screen.orientation?.unlock?.();
        } catch {
          // ignore
        }
      }
    } catch {
      // ignore fullscreen denial
    }
  }, []);

  const handlePipToggle = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !document.pictureInPictureEnabled) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
        setIsPip(false);
      } else {
        await video.requestPictureInPicture();
        setIsPip(true);
      }
    } catch {
      // ignore PiP errors
    }
  }, []);

  const handleTheaterToggle = useCallback(() => {
    updateSettings({ theaterMode: !settings.theaterMode });
  }, [settings.theaterMode, updateSettings]);

  const handleSelectQuality = (index: number) => {
    setCurrentQuality(index);
    if (hlsRef.current) {
      hlsRef.current.currentLevel = index;
    }
    setShowQualityMenu(false);
  };

  const handleRetry = () => {
    setRetrySeed((s) => s + 1);
  };

  useKeyboardShortcuts(
    {
      onPlayPause: handlePlayPause,
      onMute: handleMuteToggle,
      onFullscreen: handleFullscreenToggle,
      onTheater: handleTheaterToggle,
      onNextChannel: hasNext ? onNextChannel : undefined,
      onPrevChannel: hasPrev ? onPrevChannel : undefined,
      onVolumeUp: () => handleVolumeChange(settings.volume + 0.1),
      onVolumeDown: () => handleVolumeChange(settings.volume - 0.1),
    },
    true
  );

  const statusBadge = errorInfo
    ? { label: channel.status === 'offline' ? 'Offline' : 'Unreachable', dot: 'bg-rose-500' }
    : isLoading
      ? { label: 'Connecting', dot: 'bg-amber-400 animate-pulse' }
      : isBuffering
        ? { label: 'Buffering', dot: 'bg-amber-400 animate-pulse' }
        : isPlaying
          ? { label: 'LIVE', dot: 'bg-emerald-400 animate-pulse' }
          : { label: 'Paused', dot: 'bg-zinc-400' };

  const isFloating = isOutOfView && !isFullscreen && !miniDismissed;

  const handleTouchStart = (e: React.TouchEvent) => {
    resetHideTimer();
    if (!isFloating || e.touches.length !== 1) return;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isFloating || !touchStartRef.current || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - touchStartRef.current.x;
    const dy = e.touches[0].clientY - touchStartRef.current.y;
    // Track horizontal left swipe
    if (dx < -8 && Math.abs(dx) > Math.abs(dy)) {
      setSwipeOffsetX(Math.max(-240, dx));
    }
  };

  const handleTouchEnd = () => {
    if (!isFloating || !touchStartRef.current) {
      touchStartRef.current = null;
      return;
    }
    if (swipeOffsetX <= -65) {
      setMiniDismissed(true);
    }
    setSwipeOffsetX(0);
    touchStartRef.current = null;
  };

  const aspectClass =
    settings.theaterMode && !isFullscreen
      ? 'aspect-[21/9] max-h-[75vh]'
      : 'aspect-video';

  const floatingStyle =
    isFloating && swipeOffsetX !== 0
      ? {
          transform: `translateX(${swipeOffsetX}px)`,
          opacity: Math.max(0.25, 1 + swipeOffsetX / 200),
        }
      : undefined;

  return (
    <div ref={anchorRef} className={`relative w-full ${aspectClass}`}>
      <div
        ref={containerRef}
        onMouseMove={resetHideTimer}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        onDoubleClick={handleFullscreenToggle}
        style={floatingStyle}
        className={`player-surface group overflow-hidden bg-black select-none ${
          isFloating
            ? `fixed bottom-20 right-3 w-64 sm:w-80 lg:bottom-6 lg:right-6 lg:w-96 z-40 aspect-video rounded-2xl border border-accent-purple/50 shadow-2xl ${
                swipeOffsetX === 0 ? 'transition-all duration-200' : ''
              }`
            : `relative w-full h-full rounded-2xl border border-white/10 shadow-card transition-shadow`
        }`}
      >
      <video
        ref={videoRef}
        playsInline
        onClick={handlePlayPause}
        onPlay={() => {
          setIsPlaying(true);
          setIsLoading(false);
          setIsBuffering(false);
          setErrorInfo(null);
        }}
        onPause={() => setIsPlaying(false)}
        onWaiting={() => setIsBuffering(true)}
        onPlaying={() => {
          setIsBuffering(false);
          setIsLoading(false);
          setChannelStatus(channel.id, 'online');
        }}
        onEnded={() => {
          if (settings.autoplayNext && hasNext && onNextChannel) {
            onNextChannel();
          }
        }}
        onError={() => {
          if (!hlsRef.current && videoRef.current?.error) {
            setIsLoading(false);
            setIsBuffering(false);
            setChannelStatus(channel.id, 'unreachable');
            setErrorInfo(classifyNativeVideoError(videoRef.current.error));
          }
        }}
        className="h-full w-full object-contain bg-black cursor-pointer"
      />

      {/* Top Overlay: Channel Info & Status */}
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 bg-gradient-to-b from-black/85 via-black/40 to-transparent transition-opacity duration-300 ${
          isFloating ? 'p-2.5' : 'p-4 gap-4'
        } ${showControls || errorInfo || isFloating ? 'opacity-100' : 'opacity-0'}`}
      >
        <div className="pointer-events-auto flex items-center gap-2.5 min-w-0">
          {!isFloating && channel.logo && (
            <img
              src={channel.logo}
              alt={channel.name}
              className="h-10 w-10 rounded-lg bg-zinc-900/90 object-contain p-1 border border-white/10 shrink-0"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2
                className={`truncate font-semibold text-white ${
                  isFloating ? 'text-xs' : 'text-base sm:text-lg'
                }`}
              >
                {channel.name}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-medium text-zinc-200 border border-white/10 shrink-0">
                <span className={`h-1.5 w-1.5 rounded-full ${statusBadge.dot}`} />
                {statusBadge.label}
              </span>
            </div>
            {!isFloating && (
              <p className="truncate text-xs text-zinc-300 mt-0.5">
                {getCountryFlag(channel.country)} {channel.countryName} • {channel.group}
                {channel.quality ? ` • ${channel.quality}` : ''}
              </p>
            )}
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-1 shrink-0">
          {isFloating ? (
            <>
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                title="Back to main player"
                aria-label="Back to main player"
                className="rounded-lg bg-black/60 p-1.5 text-zinc-200 hover:bg-white/20 hover:text-white transition-colors"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setMiniDismissed(true)}
                title="Close mini-player"
                aria-label="Close mini-player"
                className="rounded-lg bg-black/60 p-1.5 text-zinc-200 hover:bg-rose-500/40 hover:text-white transition-colors"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => toggleFavorite(channel.id)}
                title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                className={`rounded-lg p-2 transition-colors ${
                  isFavorite
                    ? 'bg-rose-500/20 text-rose-400 hover:bg-rose-500/30'
                    : 'bg-black/50 text-zinc-300 hover:bg-white/15 hover:text-white'
                }`}
              >
                <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => setDetailChannelId(channel.id)}
                title="Channel details"
                className="rounded-lg bg-black/50 p-2 text-zinc-300 hover:bg-white/15 hover:text-white transition-colors"
              >
                <Info className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Center Loading / Buffering Spinner */}
      {(isLoading || isBuffering) && !errorInfo && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-black/35">
          <Loader2 className="h-10 w-10 animate-spin text-accent-purple" />
          <span className="mt-2 text-xs font-medium text-zinc-200">
            {isLoading ? 'Connecting to stream...' : 'Buffering...'}
          </span>
        </div>
      )}

      {/* Error Overlay */}
      {errorInfo && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/85 p-6 backdrop-blur-sm">
          <div className="max-w-md text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/15 text-rose-400 border border-rose-500/30">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-semibold text-white">{errorInfo.title}</h3>
            <p className="mt-2 text-sm text-zinc-300 leading-relaxed">{errorInfo.message}</p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {errorInfo.canRetry && (
                <button
                  type="button"
                  onClick={handleRetry}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-accent-purple to-accent-blue px-4 py-2 text-sm font-semibold text-white shadow-glow hover:opacity-95 transition-opacity"
                >
                  <RefreshCw className="h-4 w-4" />
                  Retry Stream
                </button>
              )}
              {hasNext && onNextChannel && (
                <button
                  type="button"
                  onClick={onNextChannel}
                  className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-sm font-medium text-white hover:bg-white/20 transition-colors"
                >
                  <SkipForward className="h-4 w-4" />
                  Next Channel
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Bottom Controls Bar */}
      <div
        className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-4 pb-3 pt-10 transition-opacity duration-300 ${
          showControls && !errorInfo ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          {/* Left Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={handlePlayPause}
              title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
              className="rounded-lg p-2 text-white hover:bg-white/15 transition-colors"
            >
              {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
            </button>

            {hasPrev && onPrevChannel && (
              <button
                type="button"
                onClick={onPrevChannel}
                title="Previous channel (Left Arrow)"
                className="rounded-lg p-2 text-zinc-200 hover:bg-white/15 hover:text-white transition-colors"
              >
                <SkipBack className="h-4 w-4" />
              </button>
            )}

            {hasNext && onNextChannel && (
              <button
                type="button"
                onClick={onNextChannel}
                title="Next channel (Right Arrow)"
                className="rounded-lg p-2 text-zinc-200 hover:bg-white/15 hover:text-white transition-colors"
              >
                <SkipForward className="h-4 w-4" />
              </button>
            )}

            <div className="flex items-center gap-1.5 ml-1">
              <button
                type="button"
                onClick={handleMuteToggle}
                title={settings.muted ? 'Unmute (M)' : 'Mute (M)'}
                className="rounded-lg p-2 text-zinc-200 hover:bg-white/15 hover:text-white transition-colors"
              >
                {settings.muted || settings.volume === 0 ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.muted ? 0 : settings.volume}
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                aria-label="Volume"
                className="hidden sm:block w-20 accent-accent-purple cursor-pointer"
              />
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 relative">
            <button
              type="button"
              onClick={handleRetry}
              title="Reload stream"
              className="rounded-lg p-2 text-zinc-200 hover:bg-white/15 hover:text-white transition-colors"
            >
              <RefreshCw className="h-4 w-4" />
            </button>

            {qualities.length > 0 && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowQualityMenu((v) => !v)}
                  title="Stream quality"
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/15 hover:text-white transition-colors"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  <span className="hidden sm:inline">
                    {qualities.find((q) => q.index === currentQuality)?.label || 'Auto'}
                  </span>
                </button>
                {showQualityMenu && (
                  <div className="absolute bottom-full right-0 mb-2 w-36 rounded-xl bg-surface-elevated border border-white/10 p-1.5 shadow-xl z-20">
                    {qualities.map((q) => (
                      <button
                        key={q.index}
                        type="button"
                        onClick={() => handleSelectQuality(q.index)}
                        className={`w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium transition-colors ${
                          currentQuality === q.index
                            ? 'bg-accent-purple text-white'
                            : 'text-zinc-300 hover:bg-white/10'
                        }`}
                      >
                        {q.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {typeof document !== 'undefined' && document.pictureInPictureEnabled && (
              <button
                type="button"
                onClick={handlePipToggle}
                title="Picture-in-Picture"
                className={`rounded-lg p-2 transition-colors ${
                  isPip
                    ? 'text-accent-purple bg-white/10'
                    : 'text-zinc-200 hover:bg-white/15 hover:text-white'
                }`}
              >
                <PictureInPicture2 className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={handleTheaterToggle}
              title="Theater mode (T)"
              className={`hidden md:inline-flex rounded-lg p-2 transition-colors ${
                settings.theaterMode
                  ? 'text-accent-purple bg-white/10'
                  : 'text-zinc-200 hover:bg-white/15 hover:text-white'
              }`}
            >
              <RectangleHorizontal className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleFullscreenToggle}
              title="Fullscreen (F)"
              className="rounded-lg p-2 text-zinc-200 hover:bg-white/15 hover:text-white transition-colors"
            >
              {isFullscreen ? (
                <Minimize className="h-4 w-4" />
              ) : (
                <Maximize className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
};
