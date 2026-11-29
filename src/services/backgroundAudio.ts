import { Track } from '../types';

export interface MediaSessionHandlers {
  onPlay: () => void;
  onPause: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onSeekTo: (seconds: number) => void;
  onSeekBy: (deltaSeconds: number) => void;
}

/**
 * Generates a 1-second silent mono PCM WAV Blob URL so mobile/desktop browsers
 * maintain an active MediaSession and background audio focus even when the
 * listener navigates away, switches apps, or turns off the screen.
 */
function createSilentWavUrl(): string | null {
  if (typeof window === 'undefined' || typeof URL === 'undefined' || typeof Blob === 'undefined') {
    return null;
  }
  const sampleRate = 8000;
  const numSamples = sampleRate; // 1 second
  const dataSize = numSamples * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeAscii(36, 'data');
  view.setUint32(40, dataSize, true);

  const blob = new Blob([buffer], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
}

export class BackgroundAudioController {
  private audioEl: HTMLAudioElement | null = null;
  private wavUrl: string | null = null;
  private lastMetadataKey = '';

  private ensureAudio(): HTMLAudioElement | null {
    if (typeof document === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.audioEl) {
      this.wavUrl = createSilentWavUrl();
      if (!this.wavUrl) return null;
      const el = new Audio(this.wavUrl);
      el.loop = true;
      el.preload = 'auto';
      el.volume = 0.01;
      el.setAttribute('playsinline', 'true');
      el.setAttribute('webkit-playsinline', 'true');
      el.setAttribute('aria-hidden', 'true');
      this.audioEl = el;
    }
    return this.audioEl;
  }

  public unlockFromGesture(): void {
    const el = this.ensureAudio();
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {
        // Browser may defer until user taps Play again
      });
    }
  }

  public setPlaying(isPlaying: boolean): void {
    const el = this.ensureAudio();
    if (el) {
      if (isPlaying) {
        if (el.paused) {
          el.play().catch(() => {
            // Ignore autoplay restriction if not triggered by gesture
          });
        }
      } else if (!el.paused) {
        el.pause();
      }
    }

    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
      try {
        navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
      } catch {
        // ignore unsupported browsers
      }
    }
  }

  public setTrackMetadata(track: Track | null, curatorName: string): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    if (typeof MediaMetadata === 'undefined') return;

    const title = track?.title || 'शाम-ए-मोहब्बत';
    const artist = track?.artist || `Curated by ${curatorName}`;
    const videoId = track?.videoId || '';
    const key = `${videoId}|${title}|${artist}`;
    if (key === this.lastMetadataKey) return;
    this.lastMetadataKey = key;

    const artwork: MediaImage[] = videoId
      ? [
          { src: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`, sizes: '320x180', type: 'image/jpeg' },
          { src: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`, sizes: '480x360', type: 'image/jpeg' },
        ]
      : [];

    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title,
        artist,
        album: 'शाम-ए-मोहब्बत — गुलाबी संध्याकाळ',
        artwork,
      });
    } catch {
      // ignore
    }
  }

  public updatePositionState(duration: number, position: number): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    if (typeof navigator.mediaSession.setPositionState !== 'function') return;
    if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(position)) return;

    try {
      navigator.mediaSession.setPositionState({
        duration,
        playbackRate: 1,
        position: Math.min(Math.max(0, position), duration),
      });
    } catch {
      // ignore browsers that throw on transient duration transitions
    }
  }

  public bindActions(handlers: MediaSessionHandlers): () => void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
      return () => {};
    }

    const ms = navigator.mediaSession;
    const trySet = (
      action: MediaSessionAction,
      cb: MediaSessionActionHandler | null,
    ) => {
      try {
        ms.setActionHandler(action, cb);
      } catch {
        // ignore unsupported actions
      }
    };

    trySet('play', () => handlers.onPlay());
    trySet('pause', () => handlers.onPause());
    trySet('previoustrack', () => handlers.onPrevious());
    trySet('nexttrack', () => handlers.onNext());
    trySet('seekto', (details) => {
      if (typeof details.seekTime === 'number' && Number.isFinite(details.seekTime)) {
        handlers.onSeekTo(details.seekTime);
      }
    });
    trySet('seekbackward', (details) => {
      handlers.onSeekBy(-(details.seekOffset ?? 10));
    });
    trySet('seekforward', (details) => {
      handlers.onSeekBy(details.seekOffset ?? 10);
    });

    return () => {
      const actions: MediaSessionAction[] = [
        'play',
        'pause',
        'previoustrack',
        'nexttrack',
        'seekto',
        'seekbackward',
        'seekforward',
      ];
      for (const action of actions) {
        trySet(action, null);
      }
    };
  }

  public dispose(): void {
    if (this.audioEl) {
      try {
        this.audioEl.pause();
        this.audioEl.src = '';
      } catch {
        // ignore
      }
      this.audioEl = null;
    }
    if (this.wavUrl) {
      try {
        URL.revokeObjectURL(this.wavUrl);
      } catch {
        // ignore
      }
      this.wavUrl = null;
    }
  }
}
