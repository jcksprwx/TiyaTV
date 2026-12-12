import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useWindowVirtualizer } from '@tanstack/react-virtual';
import { ChannelCard } from '@/components/channel/ChannelCard';
import { Channel, ViewMode } from '@/types';

interface VirtualChannelGridProps {
  channels: Channel[];
  viewMode: ViewMode;
  favoriteSet: Set<string>;
  currentChannelId: string | null;
  onSelectChannel: (channel: Channel) => void;
  onToggleFavorite: (channelId: string) => void;
  onOpenDetails: (channelId: string) => void;
}

function getColumnCount(width: number, viewMode: ViewMode): number {
  if (viewMode === 'list') {
    return width >= 1024 ? 2 : 1;
  }
  if (width >= 1280) return 6;
  if (width >= 1024) return 5;
  if (width >= 768) return 4;
  if (width >= 640) return 3;
  return 2;
}

export const VirtualChannelGrid: React.FC<VirtualChannelGridProps> = ({
  channels,
  viewMode,
  favoriteSet,
  currentChannelId,
  onSelectChannel,
  onToggleFavorite,
  onOpenDetails,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [columns, setColumns] = useState(() =>
    typeof window !== 'undefined' ? getColumnCount(window.innerWidth, viewMode) : 4
  );
  const [scrollMargin, setScrollMargin] = useState(0);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateMargin = () => {
      const top = el.getBoundingClientRect().top + window.scrollY;
      setScrollMargin(Math.round(top));
    };
    updateMargin();
    window.addEventListener('resize', updateMargin);
    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateMargin);
      ro.observe(document.body);
    }
    return () => {
      window.removeEventListener('resize', updateMargin);
      ro?.disconnect();
    };
  }, [channels.length, viewMode]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateCols = () => {
      setColumns(getColumnCount(el.clientWidth || window.innerWidth, viewMode));
    };
    updateCols();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateCols);
      observer.observe(el);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', updateCols);
    return () => window.removeEventListener('resize', updateCols);
  }, [viewMode]);

  const rowCount = Math.ceil(channels.length / columns);
  const estimateSize = viewMode === 'list' ? 76 : 210;

  const virtualizer = useWindowVirtualizer({
    count: rowCount,
    estimateSize: () => estimateSize,
    overscan: 6,
    scrollMargin,
  });

  return (
    <div ref={containerRef} className="w-full">
      <div
        style={{
          height: `${virtualizer.getTotalSize()}px`,
          width: '100%',
          position: 'relative',
        }}
      >
        {virtualizer.getVirtualItems().map((virtualRow) => {
          const startIdx = virtualRow.index * columns;
          const rowChannels = channels.slice(startIdx, startIdx + columns);

          return (
            <div
              key={virtualRow.key}
              data-index={virtualRow.index}
              ref={virtualizer.measureElement}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                transform: `translateY(${virtualRow.start - virtualizer.options.scrollMargin}px)`,
              }}
              className="pb-3.5"
            >
              <div
                style={{
                  gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                }}
                className="grid gap-3.5"
              >
                {rowChannels.map((ch) => (
                  <ChannelCard
                    key={ch.id}
                    channel={ch}
                    compact={viewMode === 'list'}
                    isFavorite={favoriteSet.has(ch.id)}
                    isActive={currentChannelId === ch.id}
                    onSelect={onSelectChannel}
                    onToggleFavorite={onToggleFavorite}
                    onOpenDetails={onOpenDetails}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
