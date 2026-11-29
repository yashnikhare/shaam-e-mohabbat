import React from 'react';
import { X } from 'lucide-react';
import { ToastMessage } from '../types';

interface ToastRegionProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastRegion: React.FC<ToastRegionProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed top-16 right-4 z-50 flex w-full max-w-sm flex-col gap-2"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className="pointer-events-auto flex items-center justify-between gap-3 rounded-xl border border-[#D4AF37]/35 bg-[#1A0B0E]/95 px-4 py-3 text-xs text-[#F5EBE0] shadow-xl backdrop-blur-md"
        >
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="Dismiss notification"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#F5EBE0]/70 hover:bg-[#2B1217] hover:text-[#F5EBE0]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
};
