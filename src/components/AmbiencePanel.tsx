import React from 'react';
import { CloudRain, Volume2, VolumeX, Wind, Disc3, Bug } from 'lucide-react';
import { AmbienceState } from '../types';

interface AmbiencePanelProps {
  ambience: AmbienceState;
  isWebAudioSupported: boolean;
  onChangeAmbience: (next: AmbienceState) => void;
}

type LayerKey = 'rain' | 'crickets' | 'breeze' | 'vinyl';

interface LayerMeta {
  key: LayerKey;
  label: string;
  hindi: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

const LAYERS: LayerMeta[] = [
  { key: 'rain', label: 'Rain', hindi: 'बारिश', icon: CloudRain },
  { key: 'breeze', label: 'Breeze', hindi: 'हवा', icon: Wind },
  { key: 'crickets', label: 'Crickets', hindi: 'झींगुर', icon: Bug },
  { key: 'vinyl', label: 'Vinyl Crackle', hindi: 'विनाइल', icon: Disc3 },
];

export const AmbiencePanel: React.FC<AmbiencePanelProps> = ({
  ambience,
  isWebAudioSupported,
  onChangeAmbience,
}) => {
  const toggleLayer = (key: LayerKey) => {
    const current = ambience[key];
    onChangeAmbience({
      ...ambience,
      [key]: { ...current, enabled: !current.enabled },
    });
  };

  const setLayerVolume = (key: LayerKey, volume: number) => {
    const current = ambience[key];
    onChangeAmbience({
      ...ambience,
      [key]: {
        enabled: volume > 0 ? true : current.enabled,
        volume,
      },
    });
  };

  const setMasterVolume = (masterVolume: number) => {
    onChangeAmbience({
      ...ambience,
      masterVolume,
    });
  };

  const disableAll = () => {
    onChangeAmbience({
      ...ambience,
      rain: { ...ambience.rain, enabled: false },
      crickets: { ...ambience.crickets, enabled: false },
      breeze: { ...ambience.breeze, enabled: false },
      vinyl: { ...ambience.vinyl, enabled: false },
    });
  };

  const anyActive =
    ambience.rain.enabled ||
    ambience.crickets.enabled ||
    ambience.breeze.enabled ||
    ambience.vinyl.enabled;

  return (
    <section
      id="ambience-section"
      aria-labelledby="ambience-heading"
      className="mood-border rounded-xl border bg-[#1A0B0E] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F5EBE0]/10 pb-4">
        <div>
          <h2 id="ambience-heading" className="font-editorial text-2xl font-semibold text-[#F5EBE0]">
            माहौल · Evening Ambience
          </h2>
          <p className="mt-0.5 text-xs text-[#F5EBE0]/70">
            Synthesized Web Audio soundscapes — no external audio files
          </p>
        </div>

        <button
          type="button"
          onClick={disableAll}
          disabled={!anyActive}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#F5EBE0]/15 bg-[#120608] px-3 py-1.5 text-xs font-medium text-[#F5EBE0]/80 hover:text-[#F5EBE0] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
        >
          <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Mute All</span>
        </button>
      </div>

      {!isWebAudioSupported && (
        <div
          role="status"
          className="mt-4 rounded-lg border border-[#E8998D]/40 bg-[#2B1217] p-3 text-xs text-[#F5EBE0]"
        >
          Your browser does not support Web Audio API synthesis. Ambient soundscapes are unavailable.
        </div>
      )}

      {/* Master Ambience Volume */}
      <div className="mt-4 flex items-center gap-3 rounded-lg bg-[#120608]/60 px-3.5 py-2.5 border border-[#F5EBE0]/10">
        <Volume2 className="h-4 w-4 text-[#D4AF37] shrink-0" aria-hidden="true" />
        <label htmlFor="ambience-master" className="text-xs font-medium text-[#F5EBE0]/85 whitespace-nowrap">
          Master Level
        </label>
        <input
          id="ambience-master"
          type="range"
          min={0}
          max={100}
          value={Math.round(ambience.masterVolume * 100)}
          disabled={!isWebAudioSupported}
          onChange={(e) => setMasterVolume(Number(e.target.value) / 100)}
          className="brass-slider w-full"
          aria-label="Master ambience volume"
        />
        <span className="w-10 text-right text-xs text-[#D4AF37] tabular-nums">
          {Math.round(ambience.masterVolume * 100)}%
        </span>
      </div>

      {/* Four Independent Layers */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {LAYERS.map(({ key, label, hindi, icon: Icon }) => {
          const layer = ambience[key];
          const pct = Math.round(layer.volume * 100);
          return (
            <div
              key={key}
              className={`rounded-lg border p-3.5 transition-colors ${
                layer.enabled
                  ? 'border-[#D4AF37]/45 bg-[#2B1217]'
                  : 'border-[#F5EBE0]/10 bg-[#120608]/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => toggleLayer(key)}
                  disabled={!isWebAudioSupported}
                  aria-pressed={layer.enabled}
                  className="inline-flex min-h-[40px] items-center gap-2 text-left text-sm font-medium text-[#F5EBE0] hover:text-[#D4AF37] transition-colors disabled:opacity-40"
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      layer.enabled ? 'text-[#D4AF37]' : 'text-[#F5EBE0]/60'
                    }`}
                    aria-hidden={true}
                  />
                  <span>
                    {label} <span className="text-xs text-[#E8998D]">· {hindi}</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleLayer(key)}
                  disabled={!isWebAudioSupported}
                  aria-label={`${layer.enabled ? 'Disable' : 'Enable'} ${label}`}
                  className={`min-h-[36px] rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    layer.enabled
                      ? 'bg-[#D4AF37] text-[#120608]'
                      : 'bg-[#2B1217] text-[#F5EBE0]/75 hover:text-[#F5EBE0]'
                  }`}
                >
                  {layer.enabled ? 'On' : 'Off'}
                </button>
              </div>

              <div className="mt-2.5 flex items-center gap-2.5">
                <input
                  id={`ambience-${key}`}
                  type="range"
                  min={0}
                  max={100}
                  value={pct}
                  disabled={!isWebAudioSupported}
                  onChange={(e) => setLayerVolume(key, Number(e.target.value) / 100)}
                  className="brass-slider w-full"
                  aria-label={`${label} volume`}
                />
                <span className="w-9 text-right text-xs text-[#F5EBE0]/75 tabular-nums">
                  {pct}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
