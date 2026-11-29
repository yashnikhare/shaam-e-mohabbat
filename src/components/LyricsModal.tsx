import React, { useEffect } from 'react';
import { FileText, X } from 'lucide-react';
import { Track } from '../types';

interface LyricsModalProps {
  isOpen: boolean;
  track: Track | null;
  lyricsText: string | null;
  sourceLabel: string | null;
  isLoading: boolean;
  errorMessage: string | null;
  onClose: () => void;
}

export const LyricsModal: React.FC<LyricsModalProps> = ({
  isOpen,
  track,
  lyricsText,
  sourceLabel,
  isLoading,
  errorMessage,
  onClose,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#120608]/82 p-4 backdrop-blur-sm"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="lyrics-modal-title"
        className="mood-border flex max-h-[85dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border bg-[#1A0B0E] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#F5EBE0]/10 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2
              id="lyrics-modal-title"
              className="truncate font-editorial text-xl font-semibold text-[#F5EBE0] sm:text-2xl"
            >
              {track?.title || 'Track Lyrics & Notes'}
            </h2>
            <p className="mt-0.5 truncate text-xs text-[#E8998D]">
              {track?.artist || 'Curated Evening Selection'}
              {sourceLabel ? ` · ${sourceLabel}` : ''}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close lyrics modal"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#F5EBE0]/75 hover:bg-[#2B1217] hover:text-[#F5EBE0]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {isLoading ? (
            <div className="py-10 text-center text-sm text-[#F5EBE0]/75">
              Checking track metadata for lyrics…
            </div>
          ) : errorMessage ? (
            <div className="rounded-xl border border-[#E8998D]/30 bg-[#120608]/70 p-4 text-xs leading-relaxed text-[#E8998D]">
              {errorMessage}
            </div>
          ) : lyricsText ? (
            <pre className="font-shayari whitespace-pre-wrap text-sm leading-relaxed text-[#F5EBE0]/90 sm:text-base">
              {lyricsText}
            </pre>
          ) : (
            <div className="py-8 text-center">
              <FileText className="mx-auto h-8 w-8 text-[#D4AF37]/65" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-[#F5EBE0]">
                Lyrics are not included in this track&apos;s YouTube metadata.
              </p>
              <p className="mt-1 text-xs text-[#F5EBE0]/65">
                Auto-generated Topic tracks often omit lyrics from video descriptions.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
