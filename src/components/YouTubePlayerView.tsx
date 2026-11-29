import React from 'react';
import { AlertTriangle, Maximize2, Minimize2, Tv } from 'lucide-react';
import { PlayerStatus, Track } from '../types';

interface YouTubePlayerViewProps {
  playerHostRef: React.RefObject<HTMLDivElement | null>;
  status: PlayerStatus;
  errorMessage: string | null;
  currentTrack: Track | null;
  activePlaylistId: string | null;
  isMiniPlayer: boolean;
  onToggleMiniPlayer: () => void;
  profileName: string;
}

export const YouTubePlayerView: React.FC<YouTubePlayerViewProps> = ({
  playerHostRef,
  status,
  errorMessage,
  currentTrack,
  activePlaylistId,
  isMiniPlayer,
  onToggleMiniPlayer,
  profileName,
}) => {
  const hasMedia = Boolean(currentTrack || activePlaylistId);

  const statusLabel = (() => {
    switch (status) {
      case PlayerStatus.LOADING_API:
        return 'Loading YouTube player…';
      case PlayerStatus.BUFFERING:
        return 'Buffering…';
      case PlayerStatus.PLAYING:
        return 'Playing';
      case PlayerStatus.PAUSED:
        return 'Paused';
      case PlayerStatus.ENDED:
        return 'Ended';
      case PlayerStatus.ERROR:
        return 'Playback issue';
      case PlayerStatus.READY:
        return 'Ready';
      default:
        return 'Waiting for playlist';
    }
  })();

  return (
    <div
      className={
        isMiniPlayer
          ? 'mood-border-strong fixed right-3 bottom-44 z-40 w-[240px] sm:right-6 sm:bottom-48 sm:w-[300px] rounded-xl border bg-[#1A0B0E] p-2.5 shadow-2xl'
          : 'mood-border rounded-xl border bg-[#1A0B0E] p-4 sm:p-5'
      }
      aria-label="YouTube video player"
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-[#E8998D]">
            {profileName} · {statusLabel}
          </p>
          {currentTrack && !isMiniPlayer && (
            <p className="truncate text-sm font-medium text-[#F5EBE0]">{currentTrack.title}</p>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleMiniPlayer}
          aria-label={isMiniPlayer ? 'Dock YouTube player inline' : 'Switch to mini-player'}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[#F5EBE0]/15 bg-[#2B1217] px-2.5 py-1 text-xs font-medium text-[#F5EBE0] hover:border-[#D4AF37] transition-colors whitespace-nowrap shrink-0"
        >
          {isMiniPlayer ? (
            <>
              <Maximize2 className="h-3.5 w-3.5 text-[#D4AF37]" aria-hidden="true" />
              <span>Dock</span>
            </>
          ) : (
            <>
              <Minimize2 className="h-3.5 w-3.5 text-[#D4AF37]" aria-hidden="true" />
              <span>Mini</span>
            </>
          )}
        </button>
      </div>

      {/* Policy-compliant, visible 16:9 YouTube IFrame container (always >= 220px wide) */}
      <div className="relative aspect-video w-full min-w-[216px] overflow-hidden rounded-lg border border-[#F5EBE0]/10 bg-[#120608]">
        <div ref={playerHostRef} className="h-full w-full" />

        {!hasMedia && status !== PlayerStatus.ERROR && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#120608]/95 p-4 text-center">
            <Tv className="h-7 w-7 text-[#D4AF37]/70" aria-hidden="true" />
            <p className="text-xs text-[#F5EBE0]/80">
              YouTube player appears here once you paste a playlist or track link.
            </p>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#120608]/95 p-4 text-center"
          >
            <AlertTriangle className="h-6 w-6 text-[#E8998D]" aria-hidden="true" />
            <p className="text-xs leading-relaxed text-[#F5EBE0]">{errorMessage}</p>
          </div>
        )}
      </div>
    </div>
  );
};
