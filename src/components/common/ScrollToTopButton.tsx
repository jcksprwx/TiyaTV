import React, { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

export const ScrollToTopButton: React.FC = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 500);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Scroll to top"
      className="fixed bottom-20 lg:bottom-6 left-4 lg:left-72 z-40 flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-surface-elevated/90 text-zinc-200 shadow-lg backdrop-blur-md hover:bg-accent-purple hover:text-white transition-all"
    >
      <ArrowUp className="h-4 w-4" />
    </button>
  );
};
