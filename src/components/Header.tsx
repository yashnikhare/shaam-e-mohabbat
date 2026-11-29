import React from 'react';
import { Settings } from 'lucide-react';

interface HeaderProps {
  onOpenSettings: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenSettings }) => {
  return (
    <header className="mood-border sticky top-0 z-30 border-b bg-[#120608]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:gap-8 sm:px-6">
        {/* Zone 1: Brand wordmark paired with permanent subtle curator credit */}
        <div className="flex min-w-0 items-baseline gap-2.5 shrink-0">
          <a
            href="#window-scene"
            className="font-display text-lg tracking-wide text-[#F5EBE0] whitespace-nowrap shrink-0 hover:text-[#D4AF37] transition-colors sm:text-2xl"
          >
            शाम-ए-मोहब्बत
          </a>
          <span
            aria-hidden="true"
            className="text-xs text-[#D4AF37]/55 select-none"
          >
            ·
          </span>
          <span className="font-editorial text-xs italic tracking-wide text-[#E8998D]/85 whitespace-nowrap shrink-0 sm:text-sm">
            Curated by <span className="font-semibold not-italic text-[#D4AF37]/90">yashuK</span>
          </span>
        </div>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary sections"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#F5EBE0]/75"
        >
          <a
            href="#window-scene"
            className="whitespace-nowrap shrink-0 hover:text-[#F5EBE0] hover:underline underline-offset-4 transition-colors"
          >
            Window
          </a>
          <a
            href="#shayari-section"
            className="whitespace-nowrap shrink-0 hover:text-[#F5EBE0] hover:underline underline-offset-4 transition-colors"
          >
            Shayari
          </a>
          <a
            href="#playlist-section"
            className="whitespace-nowrap shrink-0 hover:text-[#F5EBE0] hover:underline underline-offset-4 transition-colors"
          >
            Playlist
          </a>
          <a
            href="#ambience-section"
            className="whitespace-nowrap shrink-0 hover:text-[#F5EBE0] hover:underline underline-offset-4 transition-colors"
          >
            Ambience
          </a>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings and preferences"
            className="mood-border-strong inline-flex min-h-[40px] items-center gap-2 rounded-lg border bg-[#2B1217] px-3 py-2 text-xs font-medium text-[#F5EBE0] whitespace-nowrap shrink-0 hover:bg-[#3A1A21] transition-colors sm:px-3.5 sm:text-sm"
          >
            <Settings className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
            <span className="hidden sm:inline">Settings</span>
          </button>
        </div>
      </div>
    </header>
  );
};
