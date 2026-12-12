export function formatRelativeTime(timestamp: number): string {
  if (!timestamp) return 'Never';
  const diffMs = Date.now() - timestamp;
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

export function formatTime(epochMs: number): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(epochMs));
}

export function formatDateTime(epochMs: number): string {
  if (!epochMs) return 'Never';
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(epochMs));
}

export function formatDuration(startMs: number, endMs: number): string {
  const mins = Math.max(1, Math.round((endMs - startMs) / 60000));
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function extractQualityFromText(text: string): string | undefined {
  const match = text.match(/\b(4K|2160p|1080p|720p|576p|480p|360p|HD|FHD|UHD|SD)\b/i);
  if (!match) return undefined;
  const val = match[1].toUpperCase();
  if (val === '2160P') return '4K';
  if (val === '1080P' || val === '720P' || val === '576P' || val === '480P' || val === '360P') {
    return val.toLowerCase();
  }
  return val;
}
