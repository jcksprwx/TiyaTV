import { ErrorData } from 'hls.js';
import { PlayerErrorInfo, StreamStatus } from '@/types';

export function classifyHlsError(data: ErrorData): {
  error: PlayerErrorInfo;
  suggestedStatus: StreamStatus;
} {
  const responseCode = data.response?.code;

  if (responseCode === 403 || responseCode === 451) {
    return {
      error: {
        type: 'geo_restriction',
        title: 'Access or Geographic Restriction',
        message:
          'This stream returned an access restriction (HTTP ' +
          responseCode +
          '). It may be restricted to specific regions or require authorization.',
        canRetry: true,
      },
      suggestedStatus: 'unreachable',
    };
  }

  if (responseCode === 404 || responseCode === 410) {
    return {
      error: {
        type: 'stream_offline',
        title: 'Stream Not Found',
        message: `The broadcaster endpoint returned HTTP ${responseCode}. This stream may currently be offline.`,
        canRetry: true,
      },
      suggestedStatus: 'offline',
    };
  }

  if (data.type === 'networkError') {
    if (responseCode === 0 || responseCode === undefined) {
      return {
        error: {
          type: 'cors',
          title: 'Stream Unreachable or CORS Blocked',
          message:
            'Your browser could not connect to the stream host. This is often caused by CORS policies on the broadcaster server, mixed HTTP/HTTPS content, or temporary network issues.',
          canRetry: true,
        },
        suggestedStatus: 'unreachable',
      };
    }

    return {
      error: {
        type: 'network',
        title: 'Network Error',
        message: `Unable to load stream segments (HTTP ${responseCode}). Check your internet connection or try again.`,
        canRetry: true,
      },
      suggestedStatus: 'unreachable',
    };
  }

  if (data.type === 'mediaError') {
    return {
      error: {
        type: 'unsupported_format',
        title: 'Media Decode Error',
        message:
          'The video stream could not be decoded by your browser. The codec or container may be unsupported.',
        canRetry: true,
      },
      suggestedStatus: 'unreachable',
    };
  }

  return {
    error: {
      type: 'unknown',
      title: 'Playback Error',
      message: 'An unexpected playback error occurred while loading this stream.',
      canRetry: true,
    },
    suggestedStatus: 'unreachable',
  };
}

export function classifyNativeVideoError(mediaError: MediaError | null): PlayerErrorInfo {
  if (!mediaError) {
    return {
      type: 'unknown',
      title: 'Playback Error',
      message: 'The video player encountered an error.',
      canRetry: true,
    };
  }

  switch (mediaError.code) {
    case MediaError.MEDIA_ERR_NETWORK:
      return {
        type: 'network',
        title: 'Network Error',
        message: 'A network error interrupted video playback.',
        canRetry: true,
      };
    case MediaError.MEDIA_ERR_DECODE:
    case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
      return {
        type: 'unsupported_format',
        title: 'Unsupported Stream Format',
        message:
          'This stream format or codec is not supported by your browser, or the stream is unreachable.',
        canRetry: true,
      };
    default:
      return {
        type: 'unknown',
        title: 'Playback Error',
        message: 'The video could not be played.',
        canRetry: true,
      };
  }
}
