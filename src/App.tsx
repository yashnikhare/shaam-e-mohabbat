import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AmbiencePanel } from './components/AmbiencePanel';
import { Header } from './components/Header';
import { LyricsModal } from './components/LyricsModal';
import { MusicDock } from './components/MusicDock';
import { QueuePanel } from './components/QueuePanel';
import { SettingsModal } from './components/SettingsModal';
import { ShayariPanel } from './components/ShayariPanel';
import { ToastRegion } from './components/ToastRegion';
import { WindowCanvas } from './components/WindowCanvas';
import { YouTubePlayerView } from './components/YouTubePlayerView';
import { getSunsetToNightMoodForDate, MOOD_ORDER, MOODS } from './constants/moods';
import { AmbienceAudioEngine } from './services/ambienceEngine';
import { BackgroundAudioController } from './services/backgroundAudio';
import {
  describeYouTubeError,
  loadYouTubeIframeApi,
  YTPlayer,
} from './services/youtubeApi';
import {
  AmbienceState,
  AppSettings,
  CuratedPlaylistResponse,
  CuratorStatus,
  MoodId,
  PlayerStatus,
  SleepTimerMode,
  StorageSchemaV1,
  ToastMessage,
  Track,
  TrackAvailability,
} from './types';
import { fisherYatesShuffle, restoreOrderByIds } from './utils/shuffle';
import {
  clearStorageState,
  createDefaultStorageState,
  loadStorageState,
  saveStorageState,
} from './utils/storage';

export default function App() {
  const initialLoad = useMemo(() => loadStorageState(), []);

  const [state, setState] = useState<StorageSchemaV1>(initialLoad.state);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isMiniPlayer, setIsMiniPlayer] = useState(false);
  const [isLoadingPlaylist, setIsLoadingPlaylist] = useState(true);
  const [hasCuratedPlaylist, setHasCuratedPlaylist] = useState(false);
  const [playlistWarning, setPlaylistWarning] = useState<string | null>(null);
  const [curatorStatus, setCuratorStatus] = useState<CuratorStatus>({
    curator: 'yashuK',
    hasCuratedPlaylist: false,
  });
  const [shayariAdvanceTick, setShayariAdvanceTick] = useState(0);

  // Lyrics modal state
  const [lyricsOpen, setLyricsOpen] = useState(false);
  const [lyricsLoading, setLyricsLoading] = useState(false);
  const [lyricsText, setLyricsText] = useState<string | null>(null);
  const [lyricsSourceLabel, setLyricsSourceLabel] = useState<string | null>(null);
  const [lyricsError, setLyricsError] = useState<string | null>(null);

  // Player runtime state
  const [playerStatus, setPlayerStatus] = useState<PlayerStatus>(PlayerStatus.LOADING_API);
  const [playerError, setPlayerError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedFraction, setBufferedFraction] = useState(0);
  const [directPlaylistMeta, setDirectPlaylistMeta] = useState<{
    videoId: string;
    title: string;
    artist: string;
  } | null>(null);

  // Sleep timer state
  const [sleepMode, setSleepMode] = useState<SleepTimerMode>('off');
  const [sleepSecondsLeft, setSleepSecondsLeft] = useState<number | null>(null);

  // Reduced motion media query
  const [systemReducedMotion, setSystemReducedMotion] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  const playerHostRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YTPlayer | null>(null);
  const playerReadyRef = useRef(false);
  const ambienceEngineRef = useRef<AmbienceAudioEngine | null>(null);
  const backgroundAudioRef = useRef<BackgroundAudioController | null>(null);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const explicitPauseRef = useRef(false);
  const hiddenAtRef = useRef(0);
  const bgResumeAttemptsRef = useRef(0);
  const backGuardActiveRef = useRef(false);
  const lastBackPressRef = useRef(0);
  const playerStatusRef = useRef(playerStatus);
  playerStatusRef.current = playerStatus;
  const currentTimeRef = useRef(currentTime);
  currentTimeRef.current = currentTime;
  const settingsOpenRef = useRef(settingsOpen);
  settingsOpenRef.current = settingsOpen;
  const lyricsOpenRef = useRef(lyricsOpen);
  lyricsOpenRef.current = lyricsOpen;
  const pendingActionRef = useRef<{
    type: 'video' | 'playlist';
    id: string;
    autoplay: boolean;
  } | null>(null);

  const stateRef = useRef(state);
  stateRef.current = state;
  const sleepModeRef = useRef(sleepMode);
  sleepModeRef.current = sleepMode;

  const notify = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    [],
  );

  useEffect(() => {
    if (initialLoad.recoveredFromCorruption) {
      notify('Recovered from corrupted browser storage and restored defaults.', 'warning');
    }
  }, [initialLoad.recoveredFromCorruption, notify]);

  // Persist listener preferences (queue comes from server curator endpoint)
  useEffect(() => {
    saveStorageState({
      ...state,
      queue: [],
      originalQueueOrder: [],
    });
  }, [state]);

  // System prefers-reduced-motion listener
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const listener = (e: MediaQueryListEvent) => setSystemReducedMotion(e.matches);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  const effectiveReducedMotion =
    state.settings.reducedMotionOverride !== null
      ? state.settings.reducedMotionOverride
      : systemReducedMotion;

  // Web Audio Ambience Engine & Background Audio Controller lifecycle
  if (!ambienceEngineRef.current) {
    ambienceEngineRef.current = new AmbienceAudioEngine();
  }
  if (!backgroundAudioRef.current) {
    backgroundAudioRef.current = new BackgroundAudioController();
  }
  const isWebAudioSupported = ambienceEngineRef.current.isSupported();

  useEffect(() => {
    const onVisibilityResume = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAtRef.current = Date.now();
        bgResumeAttemptsRef.current = 0;
      } else if (document.visibilityState === 'visible') {
        ambienceEngineRef.current?.resumeIfActive();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityResume);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityResume);
      ambienceEngineRef.current?.dispose();
      backgroundAudioRef.current?.dispose();
    };
  }, []);

  const handleAmbienceChange = useCallback((nextAmbience: AmbienceState) => {
    ambienceEngineRef.current?.sync(nextAmbience, true);
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ambience: nextAmbience,
      },
    }));
  }, []);

  // Automatic Sunset-to-Night mood & ambience progression
  useEffect(() => {
    if (!state.settings.autoTimeOfDay) return;

    const applyTimeOfDay = () => {
      const target = getSunsetToNightMoodForDate(new Date());
      setState((prev) => {
        if (!prev.settings.autoTimeOfDay) return prev;
        const nextAmbience: AmbienceState = {
          ...prev.settings.ambience,
          breeze: { ...prev.settings.ambience.breeze, volume: target.breezeWeight },
          crickets: { ...prev.settings.ambience.crickets, volume: target.cricketsWeight },
        };
        ambienceEngineRef.current?.sync(nextAmbience, false);
        if (
          prev.activeMood === target.mood &&
          prev.settings.ambience.breeze.volume === target.breezeWeight &&
          prev.settings.ambience.crickets.volume === target.cricketsWeight
        ) {
          return prev;
        }
        return {
          ...prev,
          activeMood: target.mood,
          settings: {
            ...prev.settings,
            ambience: nextAmbience,
          },
        };
      });
    };

    applyTimeOfDay();
    const timer = window.setInterval(applyTimeOfDay, 60_000);
    return () => window.clearInterval(timer);
  }, [state.settings.autoTimeOfDay]);

  // Screen Wake Lock API while playing & enabled
  useEffect(() => {
    const releaseLock = async () => {
      if (wakeLockRef.current) {
        try {
          await wakeLockRef.current.release();
        } catch {
          // ignore
        }
        wakeLockRef.current = null;
      }
    };

    const requestLock = async () => {
      if (
        typeof navigator === 'undefined' ||
        !('wakeLock' in navigator) ||
        document.visibilityState !== 'visible'
      ) {
        return;
      }
      try {
        wakeLockRef.current = await navigator.wakeLock.request('screen');
      } catch {
        // Browser may deny wake lock on low battery or background tab
      }
    };

    const shouldHold =
      state.settings.keepAwake && playerStatus === PlayerStatus.PLAYING;

    if (shouldHold) {
      void requestLock();
    } else {
      void releaseLock();
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && shouldHold && !wakeLockRef.current) {
        void requestLock();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      void releaseLock();
    };
  }, [state.settings.keepAwake, playerStatus]);

  const applyServerPlaylist = useCallback(
    (payload: CuratedPlaylistResponse, autoplayFirst = false) => {
      setHasCuratedPlaylist(payload.hasCuratedPlaylist);
      setPlaylistWarning(payload.warning ?? null);

      const tracks = payload.tracks || [];
      setState((prev) => {
        const ordered = prev.isShuffled ? fisherYatesShuffle(tracks) : tracks;
        const matchingCurrent =
          ordered.find((t) => t.id === prev.currentTrackId)?.id ?? ordered[0]?.id ?? null;

        return {
          ...prev,
          queue: ordered,
          originalQueueOrder: tracks.map((t) => t.id),
          currentTrackId: matchingCurrent,
          activePlaylistId: payload.activePlaylistId,
        };
      });

      const firstPlayable = tracks.find((t) => t.availability !== TrackAvailability.UNAVAILABLE);
      if (firstPlayable) {
        if (ytPlayerRef.current && playerReadyRef.current) {
          if (autoplayFirst) ytPlayerRef.current.loadVideoById(firstPlayable.videoId);
          else ytPlayerRef.current.cueVideoById(firstPlayable.videoId);
        } else {
          pendingActionRef.current = {
            type: 'video',
            id: firstPlayable.videoId,
            autoplay: autoplayFirst,
          };
        }
      } else if (payload.activePlaylistId) {
        if (ytPlayerRef.current && playerReadyRef.current) {
          if (autoplayFirst) {
            ytPlayerRef.current.loadPlaylist({
              list: payload.activePlaylistId,
              listType: 'playlist',
            });
          } else {
            ytPlayerRef.current.cuePlaylist({
              list: payload.activePlaylistId,
              listType: 'playlist',
            });
          }
        } else {
          pendingActionRef.current = {
            type: 'playlist',
            id: payload.activePlaylistId,
            autoplay: autoplayFirst,
          };
        }
      }
    },
    [],
  );

  const fetchCuratedData = useCallback(
    async (forceRefresh = false) => {
      setIsLoadingPlaylist(true);
      try {
        const [statusRes, playlistRes] = await Promise.all([
          fetch('/api/curator/status'),
          fetch(`/api/playlist${forceRefresh ? '?refresh=1' : ''}`),
        ]);
        if (statusRes.ok) {
          const statusData = (await statusRes.json()) as CuratorStatus;
          setCuratorStatus(statusData);
        }
        if (playlistRes.ok) {
          const playlistData = (await playlistRes.json()) as CuratedPlaylistResponse;
          applyServerPlaylist(playlistData, false);
          if (forceRefresh) {
            notify("Synced yashuK's curated playlist.", 'success');
          }
        }
      } catch {
        setPlaylistWarning('Unable to reach server to fetch curated playlist.');
      } finally {
        setIsLoadingPlaylist(false);
      }
    },
    [applyServerPlaylist, notify],
  );

  useEffect(() => {
    void fetchCuratedData(false);
  }, [fetchCuratedData]);

  const currentTrack = useMemo(() => {
    if (state.currentTrackId) {
      const match = state.queue.find((t) => t.id === state.currentTrackId);
      if (match) return match;
    }
    if (directPlaylistMeta && state.activePlaylistId) {
      return {
        id: `yt-pl-${directPlaylistMeta.videoId}`,
        videoId: directPlaylistMeta.videoId,
        sourceUrl: `https://www.youtube.com/watch?v=${directPlaylistMeta.videoId}&list=${state.activePlaylistId}`,
        title: directPlaylistMeta.title || `Playlist Track (${directPlaylistMeta.videoId})`,
        artist: directPlaylistMeta.artist || 'yashuK Curated Playlist',
        thumbnailUrl: `https://i.ytimg.com/vi/${directPlaylistMeta.videoId}/hqdefault.jpg`,
        availability: TrackAvailability.AVAILABLE,
        playlistId: state.activePlaylistId,
        addedAt: 0,
      } satisfies Track;
    }
    return null;
  }, [state.currentTrackId, state.queue, directPlaylistMeta, state.activePlaylistId]);

  const handleOpenLyrics = useCallback(async () => {
    setLyricsOpen(true);
    setLyricsError(null);

    if (!currentTrack) {
      setLyricsText(null);
      setLyricsSourceLabel(null);
      return;
    }

    if (currentTrack.lyrics) {
      setLyricsText(currentTrack.lyrics);
      setLyricsSourceLabel('Track metadata');
      return;
    }

    setLyricsLoading(true);
    setLyricsText(null);
    setLyricsSourceLabel(null);
    try {
      const res = await fetch(
        `/api/track-lyrics?videoId=${encodeURIComponent(currentTrack.videoId)}`,
      );
      if (!res.ok) {
        setLyricsError('Unable to check track lyrics metadata right now.');
        return;
      }
      const data = (await res.json()) as {
        lyrics?: string | null;
        sourceLabel?: string | null;
      };
      setLyricsText(data.lyrics ?? null);
      setLyricsSourceLabel(data.sourceLabel ?? null);
    } catch {
      setLyricsError('Network error while checking track lyrics metadata.');
    } finally {
      setLyricsLoading(false);
    }
  }, [currentTrack]);

  const playNextTrack = useCallback((autoplay = true) => {
    if (autoplay) {
      explicitPauseRef.current = false;
      backgroundAudioRef.current?.unlockFromGesture();
    }
    const s = stateRef.current;
    if (s.queue.length === 0) {
      if (s.activePlaylistId && ytPlayerRef.current && playerReadyRef.current) {
        ytPlayerRef.current.nextVideo();
      }
      return;
    }

    const idx = s.queue.findIndex((t) => t.id === s.currentTrackId);
    for (let offset = 1; offset <= s.queue.length; offset += 1) {
      const candidate = s.queue[(Math.max(idx, -1) + offset) % s.queue.length];
      if (candidate.availability !== TrackAvailability.UNAVAILABLE) {
        setState((prev) => ({ ...prev, currentTrackId: candidate.id }));
        setPlayerError(null);
        if (ytPlayerRef.current && playerReadyRef.current) {
          if (autoplay) ytPlayerRef.current.loadVideoById(candidate.videoId);
          else ytPlayerRef.current.cueVideoById(candidate.videoId);
        } else {
          pendingActionRef.current = {
            type: 'video',
            id: candidate.videoId,
            autoplay,
          };
        }
        return;
      }
    }
  }, []);

  const playPreviousTrack = useCallback(() => {
    explicitPauseRef.current = false;
    backgroundAudioRef.current?.unlockFromGesture();
    const s = stateRef.current;
    if (s.queue.length === 0) {
      if (s.activePlaylistId && ytPlayerRef.current && playerReadyRef.current) {
        ytPlayerRef.current.previousVideo();
      }
      return;
    }

    const idx = s.queue.findIndex((t) => t.id === s.currentTrackId);
    const startIdx = idx === -1 ? 0 : idx;
    for (let offset = 1; offset <= s.queue.length; offset += 1) {
      const candidate =
        s.queue[(startIdx - offset + s.queue.length) % s.queue.length];
      if (candidate.availability !== TrackAvailability.UNAVAILABLE) {
        setState((prev) => ({ ...prev, currentTrackId: candidate.id }));
        setPlayerError(null);
        if (ytPlayerRef.current && playerReadyRef.current) {
          ytPlayerRef.current.loadVideoById(candidate.videoId);
        }
        return;
      }
    }
  }, []);

  // Initialize YouTube IFrame API once
  useEffect(() => {
    let cancelled = false;

    loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled || !playerHostRef.current) return;

        const mountEl = document.createElement('div');
        mountEl.className = 'h-full w-full';
        playerHostRef.current.innerHTML = '';
        playerHostRef.current.appendChild(mountEl);

        const player = new YT.Player(mountEl, {
          width: '100%',
          height: '100%',
          playerVars: {
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            enablejsapi: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (ev) => {
              if (cancelled) return;
              playerReadyRef.current = true;
              setPlayerStatus(PlayerStatus.READY);
              setPlayerError(null);

              const s = stateRef.current;
              ev.target.setVolume(s.volume);
              if (s.isMuted) ev.target.mute();
              else ev.target.unMute();

              const pending = pendingActionRef.current;
              if (pending) {
                pendingActionRef.current = null;
                if (pending.type === 'video') {
                  if (pending.autoplay) ev.target.loadVideoById(pending.id);
                  else ev.target.cueVideoById(pending.id);
                } else if (pending.autoplay) {
                  ev.target.loadPlaylist({ list: pending.id, listType: 'playlist' });
                } else {
                  ev.target.cuePlaylist({ list: pending.id, listType: 'playlist' });
                }
                return;
              }

              const initialTrack = s.queue.find((t) => t.id === s.currentTrackId) ?? s.queue[0];
              if (initialTrack) {
                ev.target.cueVideoById(initialTrack.videoId);
              } else if (s.activePlaylistId) {
                ev.target.cuePlaylist({ list: s.activePlaylistId, listType: 'playlist' });
              }
            },
            onStateChange: (ev) => {
              if (cancelled) return;
              const code = ev.data;
              if (code === YT.PlayerState.PLAYING) {
                explicitPauseRef.current = false;
                bgResumeAttemptsRef.current = 0;
                setPlayerStatus(PlayerStatus.PLAYING);
                setPlayerError(null);
                const data = ev.target.getVideoData?.();
                if (data?.video_id) {
                  setDirectPlaylistMeta({
                    videoId: data.video_id,
                    title: data.title || `Track (${data.video_id})`,
                    artist: data.author || 'yashuK Curated Playlist',
                  });
                }
              } else if (code === YT.PlayerState.PAUSED) {
                // On mobile Chrome/Safari, hiding the tab/app may auto-pause hidden video elements.
                // If user did not explicitly pause, immediately resume playback in background.
                if (
                  document.visibilityState === 'hidden' &&
                  !explicitPauseRef.current &&
                  bgResumeAttemptsRef.current < 2 &&
                  Date.now() - hiddenAtRef.current < 4000
                ) {
                  bgResumeAttemptsRef.current += 1;
                  window.setTimeout(() => {
                    try {
                      if (!explicitPauseRef.current) {
                        ev.target.playVideo();
                      }
                    } catch {
                      // ignore
                    }
                  }, 180);
                  return;
                }
                setPlayerStatus(PlayerStatus.PAUSED);
              } else if (code === YT.PlayerState.BUFFERING) {
                setPlayerStatus(PlayerStatus.BUFFERING);
              } else if (code === YT.PlayerState.ENDED) {
                setPlayerStatus(PlayerStatus.ENDED);
                if (sleepModeRef.current === 'end_of_track') {
                  explicitPauseRef.current = true;
                  setSleepMode('off');
                  setSleepSecondsLeft(null);
                  notify('Sleep timer paused playback at track end.', 'info');
                  return;
                }
                if (stateRef.current.queue.length > 0) {
                  playNextTrack(true);
                }
              } else if (code === YT.PlayerState.CUED) {
                setPlayerStatus(PlayerStatus.READY);
                const data = ev.target.getVideoData?.();
                if (data?.video_id) {
                  setDirectPlaylistMeta({
                    videoId: data.video_id,
                    title: data.title || `Track (${data.video_id})`,
                    artist: data.author || 'yashuK Curated Playlist',
                  });
                }
              }
            },
            onError: (ev) => {
              if (cancelled) return;
              const info = describeYouTubeError(ev.data);
              setPlayerStatus(PlayerStatus.ERROR);
              setPlayerError(info.message);

              const activeId = stateRef.current.currentTrackId;
              if (activeId) {
                setState((prev) => ({
                  ...prev,
                  queue: prev.queue.map((t) =>
                    t.id === activeId
                      ? {
                          ...t,
                          availability: info.availability,
                          availabilityReason: info.message,
                        }
                      : t,
                  ),
                }));
              }
              notify(info.message, 'error');
            },
          },
        });

        ytPlayerRef.current = player;
      })
      .catch((err) => {
        if (cancelled) return;
        setPlayerStatus(PlayerStatus.ERROR);
        setPlayerError(
          err instanceof Error ? err.message : 'Unable to initialize YouTube Player API.',
        );
      });

    return () => {
      cancelled = true;
      playerReadyRef.current = false;
      try {
        ytPlayerRef.current?.destroy();
      } catch {
        // ignore
      }
      ytPlayerRef.current = null;
    };
  }, [notify, playNextTrack]);

  // Poll player progress
  useEffect(() => {
    const interval = window.setInterval(() => {
      const p = ytPlayerRef.current;
      if (!p || !playerReadyRef.current) return;
      try {
        const cur = p.getCurrentTime?.() ?? 0;
        const dur = p.getDuration?.() ?? 0;
        const frac = p.getVideoLoadedFraction?.() ?? 0;
        if (Number.isFinite(cur)) setCurrentTime(cur);
        if (Number.isFinite(dur) && dur > 0) setDuration(dur);
        if (Number.isFinite(frac)) setBufferedFraction(frac);
      } catch {
        // ignore
      }
    }, 500);
    return () => window.clearInterval(interval);
  }, []);

  // Sleep Timer countdown
  useEffect(() => {
    if (sleepMode === 'off' || sleepMode === 'end_of_track') {
      setSleepSecondsLeft(null);
      return;
    }

    const totalSec = Number(sleepMode) * 60;
    setSleepSecondsLeft(totalSec);

    const interval = window.setInterval(() => {
      setSleepSecondsLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          explicitPauseRef.current = true;
          ytPlayerRef.current?.pauseVideo();
          setSleepMode('off');
          notify('Sleep timer finished — music paused.', 'info');
          return null;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [sleepMode, notify]);

  const handlePlayTrack = useCallback((trackId: string) => {
    const track = stateRef.current.queue.find((t) => t.id === trackId);
    if (!track) return;
    explicitPauseRef.current = false;
    backgroundAudioRef.current?.unlockFromGesture();
    setState((prev) => ({ ...prev, currentTrackId: trackId }));
    setPlayerError(null);
    if (ytPlayerRef.current && playerReadyRef.current) {
      ytPlayerRef.current.loadVideoById(track.videoId);
    } else {
      pendingActionRef.current = { type: 'video', id: track.videoId, autoplay: true };
    }
  }, []);

  const handleTogglePlayPause = useCallback(() => {
    const p = ytPlayerRef.current;
    if (!p || !playerReadyRef.current) return;
    if (playerStatus === PlayerStatus.PLAYING) {
      explicitPauseRef.current = true;
      p.pauseVideo();
    } else {
      explicitPauseRef.current = false;
      backgroundAudioRef.current?.unlockFromGesture();
      p.playVideo();
    }
  }, [playerStatus]);

  const handleSeek = useCallback((seconds: number) => {
    const p = ytPlayerRef.current;
    if (!p || !playerReadyRef.current) return;
    p.seekTo(seconds, true);
    setCurrentTime(seconds);
  }, []);

  // Media Session metadata, playback state, position & lock-screen action handlers
  useEffect(() => {
    backgroundAudioRef.current?.setTrackMetadata(currentTrack, curatorStatus.curator);
  }, [currentTrack, curatorStatus.curator]);

  useEffect(() => {
    backgroundAudioRef.current?.setPlaying(playerStatus === PlayerStatus.PLAYING);
  }, [playerStatus]);

  useEffect(() => {
    if (playerStatus === PlayerStatus.PLAYING && duration > 0) {
      backgroundAudioRef.current?.updatePositionState(duration, currentTime);
    }
  }, [playerStatus, duration, currentTime]);

  useEffect(() => {
    const controller = backgroundAudioRef.current;
    if (!controller) return;
    return controller.bindActions({
      onPlay: () => {
        explicitPauseRef.current = false;
        controller.unlockFromGesture();
        ytPlayerRef.current?.playVideo();
      },
      onPause: () => {
        explicitPauseRef.current = true;
        ytPlayerRef.current?.pauseVideo();
      },
      onPrevious: () => playPreviousTrack(),
      onNext: () => playNextTrack(true),
      onSeekTo: (seconds) => handleSeek(seconds),
      onSeekBy: (delta) => handleSeek(Math.max(0, currentTimeRef.current + delta)),
    });
  }, [playPreviousTrack, playNextTrack, handleSeek]);

  // Double-Back / Modal Back-button guard while music is playing or modals are open
  useEffect(() => {
    const needsGuard =
      playerStatus === PlayerStatus.PLAYING || settingsOpen || lyricsOpen;
    if (needsGuard && !backGuardActiveRef.current) {
      try {
        window.history.pushState(
          { ...(window.history.state ?? {}), shaamGuard: true },
          '',
          window.location.href,
        );
        backGuardActiveRef.current = true;
      } catch {
        // ignore sandboxed history restrictions
      }
    }
  }, [playerStatus, settingsOpen, lyricsOpen]);

  useEffect(() => {
    const onPopState = () => {
      backGuardActiveRef.current = false;

      if (settingsOpenRef.current) {
        setSettingsOpen(false);
        if (playerStatusRef.current === PlayerStatus.PLAYING) {
          try {
            window.history.pushState(
              { ...(window.history.state ?? {}), shaamGuard: true },
              '',
              window.location.href,
            );
            backGuardActiveRef.current = true;
          } catch {
            // ignore
          }
        }
        return;
      }

      if (lyricsOpenRef.current) {
        setLyricsOpen(false);
        if (playerStatusRef.current === PlayerStatus.PLAYING) {
          try {
            window.history.pushState(
              { ...(window.history.state ?? {}), shaamGuard: true },
              '',
              window.location.href,
            );
            backGuardActiveRef.current = true;
          } catch {
            // ignore
          }
        }
        return;
      }

      if (playerStatusRef.current === PlayerStatus.PLAYING) {
        const now = Date.now();
        if (now - lastBackPressRef.current > 2800) {
          lastBackPressRef.current = now;
          try {
            window.history.pushState(
              { ...(window.history.state ?? {}), shaamGuard: true },
              '',
              window.location.href,
            );
            backGuardActiveRef.current = true;
          } catch {
            // ignore
          }
          notify('Music is still playing — press Back again to leave the page.', 'info');
        }
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [notify]);

  const handleVolumeChange = useCallback((nextVolume: number) => {
    const clamped = Math.min(100, Math.max(0, nextVolume));
    setState((prev) => ({ ...prev, volume: clamped, isMuted: clamped === 0 }));
    if (ytPlayerRef.current && playerReadyRef.current) {
      ytPlayerRef.current.setVolume(clamped);
      if (clamped === 0) ytPlayerRef.current.mute();
      else ytPlayerRef.current.unMute();
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    setState((prev) => {
      const nextMuted = !prev.isMuted;
      if (ytPlayerRef.current && playerReadyRef.current) {
        if (nextMuted) ytPlayerRef.current.mute();
        else {
          ytPlayerRef.current.unMute();
          ytPlayerRef.current.setVolume(prev.volume);
        }
      }
      return { ...prev, isMuted: nextMuted };
    });
  }, []);

  const handleMoveTrack = useCallback((trackId: string, direction: 'up' | 'down') => {
    setState((prev) => {
      const idx = prev.queue.findIndex((t) => t.id === trackId);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= prev.queue.length) return prev;

      const copy = [...prev.queue];
      const temp = copy[idx];
      copy[idx] = copy[targetIdx];
      copy[targetIdx] = temp;

      return {
        ...prev,
        queue: copy,
        originalQueueOrder: prev.isShuffled ? prev.originalQueueOrder : copy.map((t) => t.id),
      };
    });
  }, []);

  const handleToggleFavorite = useCallback((trackId: string) => {
    setState((prev) => {
      const exists = prev.favoriteIds.includes(trackId);
      return {
        ...prev,
        favoriteIds: exists
          ? prev.favoriteIds.filter((id) => id !== trackId)
          : [...prev.favoriteIds, trackId],
      };
    });
  }, []);

  const handleToggleShuffle = useCallback(() => {
    setState((prev) => {
      if (prev.queue.length < 2) return prev;
      if (!prev.isShuffled) {
        const originalIds = prev.queue.map((t) => t.id);
        const shuffled = fisherYatesShuffle(prev.queue);
        return {
          ...prev,
          originalQueueOrder: originalIds,
          queue: shuffled,
          isShuffled: true,
        };
      }
      const restored = restoreOrderByIds(prev.queue, prev.originalQueueOrder);
      return {
        ...prev,
        queue: restored,
        isShuffled: false,
      };
    });
  }, []);

  const handleSaveSettings = useCallback(
    (nextSettings: AppSettings) => {
      setState((prev) => ({
        ...prev,
        settings: nextSettings,
      }));
      notify('Preferences saved.', 'success');
    },
    [notify],
  );

  const handleResetAll = useCallback(() => {
    clearStorageState();
    const fresh = createDefaultStorageState();
    ambienceEngineRef.current?.sync(fresh.settings.ambience, false);
    setState((prev) => ({
      ...fresh,
      queue: prev.queue,
      originalQueueOrder: prev.originalQueueOrder,
      activePlaylistId: prev.activePlaylistId,
      currentTrackId: prev.queue[0]?.id ?? null,
    }));
    setSleepMode('off');
    notify('Listener preferences have been reset.', 'info');
  }, [notify]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (settingsOpen || lyricsOpen) return;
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

      if (e.code === 'Space') {
        if (stateRef.current.queue.length > 0 || stateRef.current.activePlaylistId) {
          e.preventDefault();
          handleTogglePlayPause();
        }
      } else if (e.key === 'n' || e.key === 'N') {
        playNextTrack(true);
      } else if (e.key === 'p' || e.key === 'P') {
        playPreviousTrack();
      } else if (e.key === 'm' || e.key === 'M') {
        handleToggleMute();
      } else if (e.key === 's' || e.key === 'S') {
        setShayariAdvanceTick((t) => t + 1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    settingsOpen,
    lyricsOpen,
    handleTogglePlayPause,
    playNextTrack,
    playPreviousTrack,
    handleToggleMute,
  ]);

  const jumpToQueue = () => {
    document.getElementById('playlist-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className={`mood-theme-${state.activeMood} relative min-h-dvh bg-[#120608] text-[#F5EBE0]`}>
      <div aria-hidden="true" className="film-grain fixed inset-0 z-20" />

      {/* Layered smooth CSS cross-fading mood atmospheric glow */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 h-[560px]">
        {MOOD_ORDER.map((moodId) => (
          <div
            key={moodId}
            className="absolute inset-0 transition-opacity duration-1000 ease-in-out"
            style={{
              opacity: state.activeMood === moodId ? 1 : 0,
              background: `radial-gradient(ellipse 75% 60% at 50% 18%, ${MOODS[moodId].ambientGlow}, transparent 75%)`,
            }}
          />
        ))}
      </div>

      <Header onOpenSettings={() => setSettingsOpen(true)} />

      <ToastRegion
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />

      <main className="relative z-10 mx-auto max-w-6xl space-y-8 px-4 pt-6 pb-48 sm:px-6 sm:pt-8">
        {/* Editorial Intro */}
        <section className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wider text-[#E8998D]">
              गुलाबी संध्याकाळ · An Evening of Love
            </p>
            <h1 className="font-display mt-1 text-3xl leading-tight text-[#F5EBE0] sm:text-5xl [text-wrap:balance]">
              शाम-ए-मोहब्बत
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#F5EBE0]/80 sm:text-base">
              Sit by the mahogany window at dusk, listen to {curatorStatus.curator}&apos;s curated
              evening playlist, and linger with original Hindi Shayari.
            </p>
          </div>
        </section>

        {/* Signature Wooden Window */}
        <WindowCanvas
          mood={state.activeMood}
          autoTimeOfDay={state.settings.autoTimeOfDay}
          onSelectMood={(mood: MoodId) =>
            setState((prev) => ({
              ...prev,
              activeMood: mood,
              settings: { ...prev.settings, autoTimeOfDay: false },
            }))
          }
          onToggleAutoTimeOfDay={() =>
            setState((prev) => ({
              ...prev,
              settings: { ...prev.settings, autoTimeOfDay: !prev.settings.autoTimeOfDay },
            }))
          }
          reducedMotion={effectiveReducedMotion}
          isPlaying={playerStatus === PlayerStatus.PLAYING}
          rainEnabled={state.settings.ambience.rain.enabled}
        />

        {/* Two-column Sanctuary Workspace */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          <div className="space-y-6 lg:col-span-6">
            <ShayariPanel
              mood={state.activeMood}
              autoAdvance={state.settings.shayariAutoAdvance}
              reducedMotion={effectiveReducedMotion}
              onToggleAutoAdvance={(enabled) =>
                setState((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, shayariAutoAdvance: enabled },
                }))
              }
              onNotify={notify}
              externalAdvanceTick={shayariAdvanceTick}
            />

            <AmbiencePanel
              ambience={state.settings.ambience}
              isWebAudioSupported={isWebAudioSupported}
              onChangeAmbience={handleAmbienceChange}
            />
          </div>

          <div className="space-y-6 lg:col-span-6">
            <YouTubePlayerView
              playerHostRef={playerHostRef}
              status={playerStatus}
              errorMessage={playerError}
              currentTrack={currentTrack}
              activePlaylistId={state.activePlaylistId}
              isMiniPlayer={isMiniPlayer}
              onToggleMiniPlayer={() => setIsMiniPlayer((v) => !v)}
              profileName={curatorStatus.curator}
            />

            <QueuePanel
              curatorName={curatorStatus.curator}
              queue={state.queue}
              currentTrackId={state.currentTrackId}
              favoriteIds={state.favoriteIds}
              isShuffled={state.isShuffled}
              isLoadingPlaylist={isLoadingPlaylist}
              activePlaylistId={state.activePlaylistId}
              hasCuratedPlaylist={hasCuratedPlaylist}
              playlistWarning={playlistWarning}
              onRefreshPlaylist={() => void fetchCuratedData(true)}
              onPlayTrack={handlePlayTrack}
              onMoveTrack={handleMoveTrack}
              onToggleFavorite={handleToggleFavorite}
              onToggleShuffle={handleToggleShuffle}
            />
          </div>
        </div>

        {/* Quiet Footer */}
        <footer className="border-t border-[#F5EBE0]/10 pt-6 text-center text-xs text-[#F5EBE0]/65">
          <p>
            शाम-ए-मोहब्बत · गुलाबी संध्याकाळ · Curated by{' '}
            <span className="font-medium text-[#D4AF37]">{curatorStatus.curator}</span>
          </p>
          <p className="mt-1 text-[11px] text-[#F5EBE0]/50">
            Listener preferences and favorites are saved in browser localStorage (unencrypted).
          </p>
        </footer>
      </main>

      <MusicDock
        profileName={curatorStatus.curator}
        currentTrack={currentTrack}
        activePlaylistId={state.activePlaylistId}
        isCurrentFavorite={Boolean(currentTrack && state.favoriteIds.includes(currentTrack.id))}
        status={playerStatus}
        currentTime={currentTime}
        duration={duration}
        bufferedFraction={bufferedFraction}
        volume={state.volume}
        isMuted={state.isMuted}
        sleepMode={sleepMode}
        sleepSecondsLeft={sleepSecondsLeft}
        isMiniPlayer={isMiniPlayer}
        reducedMotion={effectiveReducedMotion}
        onToggleCurrentFavorite={() => {
          if (currentTrack) handleToggleFavorite(currentTrack.id);
        }}
        onOpenLyrics={() => void handleOpenLyrics()}
        onTogglePlayPause={handleTogglePlayPause}
        onPrevious={playPreviousTrack}
        onNext={() => playNextTrack(true)}
        onSeek={handleSeek}
        onVolumeChange={handleVolumeChange}
        onToggleMute={handleToggleMute}
        onSelectSleepTimer={setSleepMode}
        onJumpToQueue={jumpToQueue}
        onToggleMiniPlayer={() => setIsMiniPlayer((v) => !v)}
      />

      <LyricsModal
        isOpen={lyricsOpen}
        track={currentTrack}
        lyricsText={lyricsText}
        sourceLabel={lyricsSourceLabel}
        isLoading={lyricsLoading}
        errorMessage={lyricsError}
        onClose={() => setLyricsOpen(false)}
      />

      <SettingsModal
        isOpen={settingsOpen}
        settings={state.settings}
        onClose={() => setSettingsOpen(false)}
        onSaveSettings={handleSaveSettings}
        onResetAll={handleResetAll}
      />
    </div>
  );
}
