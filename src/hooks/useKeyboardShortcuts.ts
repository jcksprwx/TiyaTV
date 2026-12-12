import { useEffect } from 'react';

interface ShortcutHandlers {
  onPlayPause?: () => void;
  onMute?: () => void;
  onFullscreen?: () => void;
  onTheater?: () => void;
  onNextChannel?: () => void;
  onPrevChannel?: () => void;
  onVolumeUp?: () => void;
  onVolumeDown?: () => void;
}

export function useKeyboardShortcuts(handlers: ShortcutHandlers, enabled = true) {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      switch (e.key.toLowerCase()) {
        case ' ':
        case 'k':
          e.preventDefault();
          handlers.onPlayPause?.();
          break;
        case 'm':
          e.preventDefault();
          handlers.onMute?.();
          break;
        case 'f':
          e.preventDefault();
          handlers.onFullscreen?.();
          break;
        case 't':
          e.preventDefault();
          handlers.onTheater?.();
          break;
        case 'arrowup':
          e.preventDefault();
          handlers.onVolumeUp?.();
          break;
        case 'arrowdown':
          e.preventDefault();
          handlers.onVolumeDown?.();
          break;
        case 'arrowright':
        case 'n':
          e.preventDefault();
          handlers.onNextChannel?.();
          break;
        case 'arrowleft':
        case 'p':
          e.preventDefault();
          handlers.onPrevChannel?.();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, handlers]);
}
