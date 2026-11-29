import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { MOOD_ORDER, MOODS } from '../constants/moods';
import { AppSettings, MoodId } from '../types';
import { estimateStorageBytes } from '../utils/storage';

interface SettingsModalProps {
  isOpen: boolean;
  settings: AppSettings;
  onClose: () => void;
  onSaveSettings: (next: AppSettings) => void;
  onResetAll: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  settings,
  onClose,
  onSaveSettings,
  onResetAll,
}) => {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [confirmReset, setConfirmReset] = useState(false);
  const [storageBytes, setStorageBytes] = useState(0);

  const wakeLockSupported =
    typeof navigator !== 'undefined' && 'wakeLock' in navigator;

  useEffect(() => {
    if (isOpen) {
      setDraft(settings);
      setConfirmReset(false);
      setStorageBytes(estimateStorageBytes());
    }
  }, [isOpen, settings]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      ...draft,
      profileName: 'yashuK',
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#120608]/80 p-4 backdrop-blur-sm"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        className="mood-border max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border bg-[#1A0B0E] p-5 shadow-2xl sm:p-6"
      >
        <div className="flex items-center justify-between border-b border-[#F5EBE0]/10 pb-4">
          <h2 id="settings-title" className="font-editorial text-2xl font-semibold text-[#F5EBE0]">
            Settings &amp; Preferences
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#F5EBE0]/75 hover:bg-[#2B1217] hover:text-[#F5EBE0]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-5">
          {/* Default Mood */}
          <div>
            <label htmlFor="default-mood" className="block text-xs font-medium text-[#F5EBE0]/90">
              Default Evening Mood
            </label>
            <select
              id="default-mood"
              value={draft.defaultMood}
              onChange={(e) => setDraft({ ...draft, defaultMood: e.target.value as MoodId })}
              className="mood-border mt-1.5 min-h-[44px] w-full rounded-lg border bg-[#120608] px-3 py-2 text-sm text-[#F5EBE0] focus:border-[#D4AF37] focus:outline-none"
            >
              {MOOD_ORDER.map((id) => (
                <option key={id} value={id}>
                  {MOODS[id].nameHindi} · {MOODS[id].nameEnglish}
                </option>
              ))}
            </select>
          </div>

          {/* Default Volume */}
          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="default-volume" className="font-medium text-[#F5EBE0]/90">
                Default Music Volume
              </label>
              <span className="text-[#D4AF37] tabular-nums">{draft.defaultVolume}%</span>
            </div>
            <input
              id="default-volume"
              type="range"
              min={0}
              max={100}
              value={draft.defaultVolume}
              onChange={(e) => setDraft({ ...draft, defaultVolume: Number(e.target.value) })}
              className="brass-slider mt-2 w-full"
            />
          </div>

          {/* Evening Automation, Keep Awake, Shayari & Motion Preferences */}
          <div className="space-y-3.5 rounded-xl border border-[#F5EBE0]/10 bg-[#120608]/50 p-4">
            <label className="flex cursor-pointer items-center justify-between gap-3 text-xs text-[#F5EBE0]">
              <div>
                <span>Auto Sunset-to-Night Mode</span>
                <p className="mt-0.5 text-[11px] text-[#F5EBE0]/60">
                  Slowly shifts mood and evening ambience based on time of day
                </p>
              </div>
              <input
                type="checkbox"
                checked={draft.autoTimeOfDay}
                onChange={(e) => setDraft({ ...draft, autoTimeOfDay: e.target.checked })}
                className="h-4 w-4 shrink-0 accent-[#D4AF37]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-3 text-xs text-[#F5EBE0]">
              <div>
                <span>Keep Awake While Playing</span>
                <p className="mt-0.5 text-[11px] text-[#F5EBE0]/60">
                  {wakeLockSupported
                    ? 'Uses Screen Wake Lock API to keep display on during playback'
                    : 'Not supported by this browser'}
                </p>
              </div>
              <input
                type="checkbox"
                disabled={!wakeLockSupported}
                checked={draft.keepAwake && wakeLockSupported}
                onChange={(e) => setDraft({ ...draft, keepAwake: e.target.checked })}
                className="h-4 w-4 shrink-0 accent-[#D4AF37] disabled:opacity-40"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-3 text-xs text-[#F5EBE0]">
              <span>Auto-advance Shayari every 12 seconds</span>
              <input
                type="checkbox"
                checked={draft.shayariAutoAdvance}
                onChange={(e) => setDraft({ ...draft, shayariAutoAdvance: e.target.checked })}
                className="h-4 w-4 shrink-0 accent-[#D4AF37]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-3 text-xs text-[#F5EBE0]">
              <span>Reduce window canvas motion</span>
              <input
                type="checkbox"
                checked={draft.reducedMotionOverride === true}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    reducedMotionOverride: e.target.checked ? true : null,
                  })
                }
                className="h-4 w-4 shrink-0 accent-[#D4AF37]"
              />
            </label>
          </div>

          {/* Keyboard Shortcuts */}
          <div className="rounded-xl border border-[#F5EBE0]/10 bg-[#120608]/50 p-4 text-xs text-[#F5EBE0]/75">
            <p className="font-medium text-[#F5EBE0]">Keyboard Shortcuts</p>
            <div className="mt-2 grid grid-cols-2 gap-y-1.5 gap-x-4">
              <span>Space — Play / Pause</span>
              <span>M — Mute / Unmute</span>
              <span>N / P — Next / Previous Track</span>
              <span>S — Next Shayari</span>
            </div>
          </div>

          {/* Storage & Reset */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F5EBE0]/10 pt-4">
            <p className="text-xs text-[#F5EBE0]/65 tabular-nums">
              Local preferences used: {(storageBytes / 1024).toFixed(1)} KB (unencrypted)
            </p>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#E8998D]/40 px-3 py-1.5 text-xs font-medium text-[#E8998D] hover:bg-[#2B1217]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Preferences</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetAll();
                    onClose();
                  }}
                  className="min-h-[38px] rounded-md bg-[#E8998D] px-3 py-1.5 text-xs font-semibold text-[#120608]"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[38px] rounded-md border border-[#F5EBE0]/20 px-3 py-1.5 text-xs text-[#F5EBE0]"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-lg border border-[#F5EBE0]/20 px-4 py-2 text-xs font-medium text-[#F5EBE0] hover:bg-[#2B1217]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded-lg bg-[#D4AF37] px-5 py-2 text-xs font-semibold text-[#120608] hover:bg-[#e3be4b]"
            >
              Save Preferences
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
