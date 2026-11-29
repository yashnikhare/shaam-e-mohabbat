import { TrackAvailability } from '../types';

export interface YTPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  nextVideo: () => void;
  previousVideo: () => void;
  playVideoAt: (index: number) => void;
  setVolume: (volume: number) => void;
  getVolume: () => number;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  loadVideoById: (videoId: string, startSeconds?: number) => void;
  cueVideoById: (videoId: string, startSeconds?: number) => void;
  loadPlaylist: (
    playlist: string | { list: string; listType?: 'playlist'; index?: number; startSeconds?: number },
  ) => void;
  cuePlaylist: (
    playlist: string | { list: string; listType?: 'playlist'; index?: number; startSeconds?: number },
  ) => void;
  getPlaylist: () => string[] | null;
  getPlaylistIndex: () => number;
  getCurrentTime: () => number;
  getDuration: () => number;
  getVideoLoadedFraction: () => number;
  getPlayerState: () => number;
  getVideoData: () => { video_id?: string; title?: string; author?: string } | undefined;
  destroy: () => void;
}

export interface YTPlayerOptions {
  height?: string | number;
  width?: string | number;
  videoId?: string;
  playerVars?: Record<string, string | number>;
  events?: {
    onReady?: (event: { target: YTPlayer }) => void;
    onStateChange?: (event: { target: YTPlayer; data: number }) => void;
    onError?: (event: { target: YTPlayer; data: number }) => void;
  };
}

export interface YTNamespace {
  Player: new (elementId: string | HTMLElement, options: YTPlayerOptions) => YTPlayer;
  PlayerState: {
    UNSTARTED: -1;
    ENDED: 0;
    PLAYING: 1;
    PAUSED: 2;
    BUFFERING: 3;
    CUED: 5;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiLoadPromise: Promise<YTNamespace> | null = null;

/**
 * Loads the YouTube IFrame Player API script exactly once.
 */
export function loadYouTubeIframeApi(timeoutMs = 12000): Promise<YTNamespace> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('YouTube Player API requires a browser environment.'));
  }

  if (window.YT && typeof window.YT.Player === 'function') {
    return Promise.resolve(window.YT);
  }

  if (apiLoadPromise) {
    return apiLoadPromise;
  }

  apiLoadPromise = new Promise<YTNamespace>((resolve, reject) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        apiLoadPromise = null;
        reject(new Error('Timed out loading YouTube IFrame API. Check network or blocker settings.'));
      }
    }, timeoutMs);

    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (prevCallback) {
        try {
          prevCallback();
        } catch {
          // ignore previous listener errors
        }
      }
      if (!settled && window.YT && typeof window.YT.Player === 'function') {
        settled = true;
        window.clearTimeout(timer);
        resolve(window.YT);
      }
    };

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]',
    );

    if (!existingScript) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        if (!settled) {
          settled = true;
          window.clearTimeout(timer);
          apiLoadPromise = null;
          reject(new Error('Failed to load YouTube IFrame API script.'));
        }
      };
      document.head.appendChild(script);
    }
  });

  return apiLoadPromise;
}

export function describeYouTubeError(code: number): {
  message: string;
  availability: TrackAvailability;
} {
  switch (code) {
    case 2:
      return {
        message: 'Invalid YouTube video parameter or malformed ID.',
        availability: TrackAvailability.UNAVAILABLE,
      };
    case 5:
      return {
        message: 'HTML5 player encountered a playback error for this video.',
        availability: TrackAvailability.UNAVAILABLE,
      };
    case 100:
      return {
        message: 'This video was removed or marked private on YouTube.',
        availability: TrackAvailability.UNAVAILABLE,
      };
    case 101:
    case 150:
      return {
        message: 'Playback disabled by video owner for embedded players.',
        availability: TrackAvailability.RESTRICTED,
      };
    default:
      return {
        message: `YouTube playback error (code ${code}).`,
        availability: TrackAvailability.UNAVAILABLE,
      };
  }
}
