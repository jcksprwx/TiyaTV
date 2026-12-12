export interface StreamFormatResult {
  format: 'hls' | 'mp4' | 'webm' | 'dash' | 'rtmp' | 'ts' | 'unknown';
  isBrowserSupported: boolean;
  reason?: string;
}

export function detectStreamFormat(url: string): StreamFormatResult {
  const lower = url.toLowerCase().split('?')[0].split('#')[0];

  if (lower.startsWith('rtmp://') || lower.startsWith('rtmps://') || lower.startsWith('rtsp://')) {
    return {
      format: 'rtmp',
      isBrowserSupported: false,
      reason: 'RTMP/RTSP streams are not natively supported by modern web browsers.',
    };
  }

  if (lower.endsWith('.mpd')) {
    return {
      format: 'dash',
      isBrowserSupported: false,
      reason: 'MPEG-DASH (.mpd) streams require a DASH player and are not supported in this HLS-focused player.',
    };
  }

  if (lower.endsWith('.m3u8') || lower.includes('.m3u8')) {
    return { format: 'hls', isBrowserSupported: true };
  }

  if (lower.endsWith('.mp4') || lower.endsWith('.m4v')) {
    return { format: 'mp4', isBrowserSupported: true };
  }

  if (lower.endsWith('.webm')) {
    return { format: 'webm', isBrowserSupported: true };
  }

  if (lower.endsWith('.ts')) {
    return {
      format: 'ts',
      isBrowserSupported: false,
      reason: 'Raw MPEG-TS (.ts) streams without an HLS playlist are generally unsupported directly in HTML5 video.',
    };
  }

  // Many HLS streams don't end with .m3u8 in the path (e.g. dynamic endpoints)
  return { format: 'unknown', isBrowserSupported: true };
}

export function isValidStreamUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
