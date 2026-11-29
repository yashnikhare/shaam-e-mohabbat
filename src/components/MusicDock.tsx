import React, { useState } from 'react';
import {
  Clock,
  FastForward,
  FileText,
  Heart,
  ListMusic,
  Minimize2,
  MoreHorizontal,
  Pause,
  Play,
  Rewind,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PlayerStatus, SleepTimerMode, Track } from '../types';
import { formatDuration, formatRemainingCountdown } from '../utils/formatTime';

interface MusicDockProps {
  profileName: string;
  currentTrack: Track | null;
  activePlaylistId: string | null;
  isCurrentFavorite: boolean;
  status: PlayerStatus;
  currentTime: number;
  duration: number;
  bufferedFraction: number;
  volume: number;
  isMuted: boolean;
  sleepMode: SleepTimerMode;
  sleepSecondsLeft: number | null;
  isMiniPlayer: boolean;
  reducedMotion: boolean;
  onToggleCurrentFavorite: () => void;
  onOpenLyrics: () => void;
  onTogglePlayPause: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onSeek: (seconds: number) => void;
  onVolumeChange: (volume: number) => void;
  onToggleMute: () => void;
  onSelectSleepTimer: (mode: SleepTimerMode) => void;
  onJumpToQueue: () => void;
  onToggleMiniPlayer: () => void;
}

const SLEEP_OPTIONS: Array<{ mode: SleepTimerMode; label: string }> = [
  { mode: 'off', label: 'Off' },
  { mode: '15', label: '15m' },
  { mode: '30', label: '30m' },
  { mode: '45', label: '45m' },
  { mode: '60', label: '60m' },
  { mode: 'end_of_track', label: 'Track End' },
];

const VISUALIZER_DELAYS = ['0ms', '140ms', '280ms', '90ms', '210ms'];

export const MusicDock: React.FC<MusicDockProps> = ({
  profileName,
  currentTrack,
  activePlaylistId,
  isCurrentFavorite,
  status,
  currentTime,
  duration,
  bufferedFraction,
  volume,
  isMuted,
  sleepMode,
  sleepSecondsLeft,
  isMiniPlayer,
  reducedMotion,
  onToggleCurrentFavorite,
  onOpenLyrics,
  onTogglePlayPause,
  onPrevious,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onSelectSleepTimer,
  onJumpToQueue,
  onToggleMiniPlayer,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [volumeOpen, setVolumeOpen] = useState(false);

  const isPlaying = status === PlayerStatus.PLAYING;
  const hasMedia = Boolean(currentTrack || activePlaylistId);
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const bufferedPct = Math.min(100, Math.max(0, bufferedFraction * 100));

  const titleText =
    currentTrack?.title || (activePlaylistId ? 'Curated Evening Playlist' : 'शाम-ए-मोहब्बत');
  const artistText = currentTrack ? currentTrack.artist : `Curated by ${profileName}`;

  return (
    <aside
      aria-label="Floating audio player bar"
      className="fixed bottom-3 left-1/2 z-30 w-[calc(100%-1.5rem)] max-w-[440px] -translate-x-1/2 pb-[env(safe-area-inset-bottom)] sm:bottom-5"
    >
      <div className="mood-border relative rounded-[22px] border bg-[#1A0B0E]/85 px-5 py-4 shadow-[0_20px_50px_rgba(0,0,0,0.72)] backdrop-blur-xl">
        {/* Top Row: Brass Visualizer + Title/Artist + Lyrics + Options (...) */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            {/* Brass Audio Visualizer */}
            <div
              aria-hidden="true"
              className="flex h-7 w-6 shrink-0 items-end justify-between gap-[2px] pb-0.5"
            >
              {VISUALIZER_DELAYS.map((delay, idx) => (
                <span
                  key={idx}
                  className={`w-[3px] rounded-full bg-gradient-to-t from-[#9d7a1d] via-[#D4AF37] to-[#f4dc89] transition-transform duration-300 ${
                    isPlaying && !reducedMotion ? 'brass-eq-bar h-6' : 'h-2 opacity-55'
                  }`}
                  style={
                    isPlaying && !reducedMotion
                      ? { animationDelay: delay }
                      : { transform: `scaleY(${0.45 + (idx % 3) * 0.25})` }
                  }
                />
              ))}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-semibold leading-snug text-[#F5EBE0] sm:text-lg">
                {titleText}
              </p>
              <p className="mt-0.5 truncate text-xs text-[#E8998D] sm:text-sm">
                {artistText}
              </p>
            </div>
          </div>

          <div className="relative flex items-center gap-0.5 shrink-0">
            {/* Lyrics Overlay Trigger */}
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setVolumeOpen(false);
                onOpenLyrics();
              }}
              disabled={!hasMedia}
              aria-label="Open track lyrics and metadata notes"
              title="Lyrics & Track Notes"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#D4AF37]/90 hover:bg-[#F5EBE0]/10 hover:text-[#D4AF37] transition-colors disabled:opacity-35"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => {
                setMenuOpen((v) => !v);
                setVolumeOpen(false);
              }}
              aria-expanded={menuOpen}
              aria-label="Player options, sleep timer, and queue"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#F5EBE0]/85 hover:bg-[#F5EBE0]/10 hover:text-[#F5EBE0] transition-colors"
            >
              <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                aria-label="Player menu"
                className="mood-border absolute right-0 bottom-12 z-50 w-52 rounded-2xl border bg-[#1A0B0E]/95 p-2 shadow-2xl backdrop-blur-xl"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onJumpToQueue();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#F5EBE0] hover:bg-[#2B1217]"
                >
                  <ListMusic className="h-3.5 w-3.5 text-[#D4AF37]" aria-hidden="true" />
                  <span>View Curated Queue</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onToggleMiniPlayer();
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#F5EBE0] hover:bg-[#2B1217]"
                >
                  <Minimize2 className="h-3.5 w-3.5 text-[#D4AF37]" aria-hidden="true" />
                  <span>{isMiniPlayer ? 'Dock Video Inline' : 'Float Mini-Player'}</span>
                </button>

                <div className="my-1.5 border-t border-[#F5EBE0]/10" />

                <div className="flex items-center justify-between px-3 py-1 text-[11px] font-medium text-[#E8998D]">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    <span>Sleep Timer</span>
                  </span>
                  {sleepMode !== 'off' && (
                    <span className="text-[#D4AF37] tabular-nums">
                      {sleepMode === 'end_of_track'
                        ? 'Track End'
                        : sleepSecondsLeft !== null
                          ? formatRemainingCountdown(sleepSecondsLeft)
                          : `${sleepMode}m`}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-1 px-2 pt-1 pb-1">
                  {SLEEP_OPTIONS.map((opt) => (
                    <button
                      key={opt.mode}
                      type="button"
                      role="menuitemradio"
                      aria-checked={sleepMode === opt.mode}
                      onClick={() => {
                        onSelectSleepTimer(opt.mode);
                        setMenuOpen(false);
                      }}
                      className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors ${
                        sleepMode === opt.mode
                          ? 'bg-[#D4AF37] text-[#120608]'
                          : 'bg-[#2B1217] text-[#F5EBE0]/80 hover:text-[#F5EBE0]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Middle Row: Timestamps & Seekable Progress Bar */}
        <div className="mt-3">
          <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-[#F5EBE0]/80 tabular-nums">
            <span>{formatDuration(currentTime)}</span>
            <span>{formatDuration(duration)}</span>
          </div>

          <div className="relative flex h-2 items-center">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F5EBE0]/22">
              <div
                aria-hidden="true"
                className="h-full bg-[#F5EBE0]/25 transition-all"
                style={{ width: `${bufferedPct}%` }}
              />
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-0 h-1.5 -translate-y-1/2 rounded-full bg-[#F5EBE0]"
              style={{ width: `${progressPct}%` }}
            />
            <input
              type="range"
              min={0}
              max={duration > 0 ? Math.floor(duration) : 100}
              value={duration > 0 ? Math.floor(currentTime) : 0}
              disabled={!hasMedia || duration <= 0}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label="Seek track position"
              className="absolute inset-0 h-5 w-full cursor-pointer opacity-0 disabled:cursor-default"
            />
          </div>
        </div>

        {/* Bottom Row: Heart | Rewind | Play/Pause | FastForward | Volume */}
        <div className="mt-3.5 flex items-center justify-between px-1">
          <button
            type="button"
            onClick={onToggleCurrentFavorite}
            disabled={!currentTrack}
            aria-pressed={isCurrentFavorite}
            aria-label={isCurrentFavorite ? 'Remove current track from favorites' : 'Favorite current track'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[#F5EBE0]/90 hover:bg-[#F5EBE0]/10 transition-colors disabled:opacity-35"
          >
            <Heart
              className={`h-5 w-5 ${isCurrentFavorite ? 'fill-[#E8998D] text-[#E8998D]' : ''}`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={onPrevious}
            disabled={!hasMedia}
            aria-label="Previous track"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[#F5EBE0] hover:bg-[#F5EBE0]/10 transition-colors disabled:opacity-35"
          >
            <Rewind className="h-6 w-6 fill-current" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onTogglePlayPause}
            disabled={!hasMedia}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="inline-flex h-12 w-12 items-center justify-center rounded-full text-[#F5EBE0] hover:bg-[#F5EBE0]/12 transition-transform active:scale-95 disabled:opacity-35"
          >
            {isPlaying ? (
              <Pause className="h-8 w-8 fill-current" aria-hidden="true" />
            ) : (
              <Play className="h-8 w-8 translate-x-0.5 fill-current" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            disabled={!hasMedia}
            aria-label="Next track"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[#F5EBE0] hover:bg-[#F5EBE0]/10 transition-colors disabled:opacity-35"
          >
            <FastForward className="h-6 w-6 fill-current" aria-hidden="true" />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setVolumeOpen((v) => !v);
                setMenuOpen(false);
              }}
              aria-expanded={volumeOpen}
              aria-label="Volume controls"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[#F5EBE0]/90 hover:bg-[#F5EBE0]/10 transition-colors"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="h-5 w-5 text-[#E8998D]" aria-hidden="true" />
              ) : (
                <Volume2 className="h-5 w-5" aria-hidden="true" />
              )}
            </button>

            {volumeOpen && (
              <div
                role="dialog"
                aria-label="Volume slider"
                className="mood-border absolute right-0 bottom-13 z-50 flex items-center gap-2.5 rounded-2xl border bg-[#1A0B0E]/95 px-3.5 py-2.5 shadow-2xl backdrop-blur-xl"
              >
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={isMuted ? 'Unmute player' : 'Mute player'}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#F5EBE0] hover:bg-[#2B1217]"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="h-4 w-4 text-[#E8998D]" aria-hidden="true" />
                  ) : (
                    <Volume2 className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => onVolumeChange(Number(e.target.value))}
                  aria-label="Music volume"
                  className="brass-slider w-28"
                />
                <span className="w-8 text-right text-[11px] text-[#D4AF37] tabular-nums">
                  {isMuted ? 0 : volume}%
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
};
