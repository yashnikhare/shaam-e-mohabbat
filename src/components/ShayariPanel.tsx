import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronLeft, ChevronRight, Copy, Pause, Play } from 'lucide-react';
import { MOODS } from '../constants/moods';
import { SHAYARI_COLLECTION } from '../constants/shayari';
import { MoodId } from '../types';

interface ShayariPanelProps {
  mood: MoodId;
  autoAdvance: boolean;
  reducedMotion: boolean;
  onToggleAutoAdvance: (enabled: boolean) => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'warning' | 'error') => void;
  externalAdvanceTick: number;
}

export const ShayariPanel: React.FC<ShayariPanelProps> = ({
  mood,
  autoAdvance,
  reducedMotion,
  onToggleAutoAdvance,
  onNotify,
  externalAdvanceTick,
}) => {
  const couplets = SHAYARI_COLLECTION[mood];
  const [index, setIndex] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setIndex(0);
  }, [mood]);

  useEffect(() => {
    if (externalAdvanceTick > 0) {
      setIndex((prev) => (prev + 1) % couplets.length);
    }
  }, [externalAdvanceTick, couplets.length]);

  useEffect(() => {
    if (!autoAdvance) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % couplets.length);
    }, 12000);
    return () => window.clearInterval(timer);
  }, [autoAdvance, couplets.length]);

  const activeCouplet = couplets[index] ?? couplets[0];
  const moodInfo = MOODS[mood];

  const handlePrev = () => {
    setIndex((prev) => (prev - 1 + couplets.length) % couplets.length);
  };

  const handleNext = () => {
    setIndex((prev) => (prev + 1) % couplets.length);
  };

  const handleCopy = async () => {
    const text = `${activeCouplet.line1}\n${activeCouplet.line2}`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', 'true');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      onNotify('Shayari copied to clipboard.', 'success');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('Could not copy Shayari automatically. Please select and copy manually.', 'warning');
    }
  };

  return (
    <section
      id="shayari-section"
      aria-labelledby="shayari-heading"
      className="mood-border rounded-xl border bg-[#1A0B0E] p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[#F5EBE0]/10 pb-4">
        <div>
          <h2 id="shayari-heading" className="font-editorial text-2xl font-semibold text-[#F5EBE0]">
            शायरी · Evening Couplets
          </h2>
          <p className="mt-0.5 text-xs text-[#E8998D]">
            {moodInfo.nameHindi} · Original mood collection
          </p>
        </div>

        <span
          className="text-xs font-medium tracking-wide text-[#D4AF37] tabular-nums"
          aria-label={`Couplet ${index + 1} of ${couplets.length}`}
        >
          {index + 1} / {couplets.length}
        </span>
      </div>

      {/* Cross-fade transition for Shayari text */}
      <div className="min-h-[144px] flex items-center justify-center py-6 sm:py-8" aria-live="polite" aria-atomic="true">
        <AnimatePresence mode="wait">
          <motion.blockquote
            key={activeCouplet.id}
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
            transition={{ duration: reducedMotion ? 0 : 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="font-shayari space-y-2.5 text-center text-xl leading-relaxed text-[#F5EBE0] sm:text-2xl"
          >
            <p>{activeCouplet.line1}</p>
            <p className="text-[#F5EBE0]/90">{activeCouplet.line2}</p>
          </motion.blockquote>
        </AnimatePresence>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F5EBE0]/10 pt-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous Shayari"
            className="mood-border inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border bg-[#2B1217] px-3.5 py-2 text-xs font-medium text-[#F5EBE0] hover:bg-[#3A1A21] transition-colors whitespace-nowrap shrink-0"
          >
            <ChevronLeft className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
            <span>Previous</span>
          </button>

          <button
            type="button"
            onClick={handleNext}
            aria-label="Next Shayari"
            className="mood-border-strong inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border bg-[#2B1217] px-3.5 py-2 text-xs font-medium text-[#F5EBE0] hover:bg-[#3A1A21] transition-colors whitespace-nowrap shrink-0"
          >
            <span>Next Shayari</span>
            <ChevronRight className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleAutoAdvance(!autoAdvance)}
            aria-pressed={autoAdvance}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              autoAdvance
                ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]'
                : 'border-[#F5EBE0]/15 bg-[#120608] text-[#F5EBE0]/75 hover:text-[#F5EBE0]'
            }`}
          >
            {autoAdvance ? (
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Auto: {autoAdvance ? 'On' : 'Off'}</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="mood-border inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border bg-[#2B1217] px-3.5 py-2 text-xs font-medium text-[#F5EBE0] hover:bg-[#3A1A21] transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? (
              <Check className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4 text-[#E8998D]" aria-hidden="true" />
            )}
            <span>{copied ? 'Copied' : 'Copy Shayari'}</span>
          </button>
        </div>
      </div>
    </section>
  );
};
