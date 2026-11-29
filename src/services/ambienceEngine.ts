import { AmbienceState } from '../types';

type AmbienceLayerKey = 'rain' | 'crickets' | 'breeze' | 'vinyl';

interface LayerNodes {
  gain: GainNode;
  cleanup: () => void;
}

/**
 * Pure Web Audio API synthesizer for Rain, Crickets, Breeze, and Vinyl Crackle.
 * Zero external audio files. Manages user-gesture AudioContext lifecycle cleanly.
 */
export class AmbienceAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private layers: Partial<Record<AmbienceLayerKey, LayerNodes>> = {};
  private lastState: AmbienceState | null = null;

  public isSupported(): boolean {
    if (typeof window === 'undefined') return false;
    return Boolean(
      window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext,
    );
  }

  public getContextState(): AudioContextState | 'unsupported' | 'uninitialized' {
    if (!this.isSupported()) return 'unsupported';
    if (!this.ctx) return 'uninitialized';
    return this.ctx.state;
  }

  private ensureContext(): AudioContext | null {
    if (!this.isSupported()) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.lastState?.masterVolume ?? 0.65;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, seconds: number, kind: 'pink' | 'brown' | 'vinyl'): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    if (kind === 'pink') {
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
        b6 = white * 0.115926;
      }
    } else if (kind === 'brown') {
      let lastOut = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 2.2;
      }
    } else {
      // Vinyl: subtle low-level hiss + sparse crisp crackle impulses
      for (let i = 0; i < length; i += 1) {
        const hiss = (Math.random() * 2 - 1) * 0.018;
        const pop = Math.random() < 0.0014 ? (Math.random() * 2 - 1) * 0.65 : 0;
        data[i] = hiss + pop;
      }
    }

    return buffer;
  }

  private buildRainLayer(ctx: AudioContext, dest: AudioNode): LayerNodes {
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(dest);

    const src = ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(ctx, 4, 'pink');
    src.loop = true;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 1150;
    bandpass.Q.value = 0.55;

    const lowshelf = ctx.createBiquadFilter();
    lowshelf.type = 'lowshelf';
    lowshelf.frequency.value = 260;
    lowshelf.gain.value = 4;

    src.connect(bandpass);
    bandpass.connect(lowshelf);
    lowshelf.connect(gain);
    src.start();

    return {
      gain,
      cleanup: () => {
        try {
          src.stop();
          src.disconnect();
          bandpass.disconnect();
          lowshelf.disconnect();
          gain.disconnect();
        } catch {
          // ignore
        }
      },
    };
  }

  private buildBreezeLayer(ctx: AudioContext, dest: AudioNode): LayerNodes {
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(dest);

    const src = ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(ctx, 5, 'brown');
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    filter.Q.value = 1.4;

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.11;

    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 160;

    lfo.connect(lfoDepth);
    lfoDepth.connect(filter.frequency);

    src.connect(filter);
    filter.connect(gain);
    src.start();
    lfo.start();

    return {
      gain,
      cleanup: () => {
        try {
          src.stop();
          lfo.stop();
          src.disconnect();
          lfo.disconnect();
          lfoDepth.disconnect();
          filter.disconnect();
          gain.disconnect();
        } catch {
          // ignore
        }
      },
    };
  }

  private buildCricketsLayer(ctx: AudioContext, dest: AudioNode): LayerNodes {
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(dest);

    const carrier = ctx.createOscillator();
    carrier.type = 'sine';
    carrier.frequency.value = 4150;

    const carrier2 = ctx.createOscillator();
    carrier2.type = 'sine';
    carrier2.frequency.value = 4320;

    // Rapid pulse gate for cricket chirp texture
    const pulseOsc = ctx.createOscillator();
    pulseOsc.type = 'square';
    pulseOsc.frequency.value = 26;

    const pulseGate = ctx.createGain();
    pulseGate.gain.value = 0;

    const pulseScale = ctx.createGain();
    pulseScale.gain.value = 0.035;
    pulseOsc.connect(pulseScale);
    pulseScale.connect(pulseGate.gain);

    // Slow cadence envelope so crickets chirp in natural intervals
    const cadenceLfo = ctx.createOscillator();
    cadenceLfo.type = 'sine';
    cadenceLfo.frequency.value = 0.55;

    const cadenceGain = ctx.createGain();
    cadenceGain.gain.value = 0.45;

    const envelope = ctx.createGain();
    envelope.gain.value = 0.45;
    cadenceLfo.connect(cadenceGain);
    cadenceGain.connect(envelope.gain);

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 4200;
    bandpass.Q.value = 4;

    carrier.connect(pulseGate);
    carrier2.connect(pulseGate);
    pulseGate.connect(envelope);
    envelope.connect(bandpass);
    bandpass.connect(gain);

    carrier.start();
    carrier2.start();
    pulseOsc.start();
    cadenceLfo.start();

    return {
      gain,
      cleanup: () => {
        try {
          carrier.stop();
          carrier2.stop();
          pulseOsc.stop();
          cadenceLfo.stop();
          carrier.disconnect();
          carrier2.disconnect();
          pulseOsc.disconnect();
          cadenceLfo.disconnect();
          bandpass.disconnect();
          gain.disconnect();
        } catch {
          // ignore
        }
      },
    };
  }

  private buildVinylLayer(ctx: AudioContext, dest: AudioNode): LayerNodes {
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(dest);

    const src = ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(ctx, 6, 'vinyl');
    src.loop = true;

    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 950;

    src.connect(highpass);
    highpass.connect(gain);
    src.start();

    return {
      gain,
      cleanup: () => {
        try {
          src.stop();
          src.disconnect();
          highpass.disconnect();
          gain.disconnect();
        } catch {
          // ignore
        }
      },
    };
  }

  private ensureLayer(key: AmbienceLayerKey): LayerNodes | null {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return null;

    if (this.layers[key]) {
      return this.layers[key] ?? null;
    }

    let nodes: LayerNodes;
    if (key === 'rain') nodes = this.buildRainLayer(ctx, this.masterGain);
    else if (key === 'breeze') nodes = this.buildBreezeLayer(ctx, this.masterGain);
    else if (key === 'crickets') nodes = this.buildCricketsLayer(ctx, this.masterGain);
    else nodes = this.buildVinylLayer(ctx, this.masterGain);

    this.layers[key] = nodes;
    return nodes;
  }

  /**
   * Synchronizes Web Audio nodes smoothly with the given ambience state.
   * Only initializes AudioContext when at least one layer is enabled (respecting user-gesture policy).
   */
  public sync(state: AmbienceState, fromUserGesture = false): void {
    this.lastState = state;
    const anyEnabled =
      state.rain.enabled ||
      state.crickets.enabled ||
      state.breeze.enabled ||
      state.vinyl.enabled;

    if (!this.ctx && !anyEnabled && !fromUserGesture) {
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(state.masterVolume, now, 0.08);

    const keys: AmbienceLayerKey[] = ['rain', 'crickets', 'breeze', 'vinyl'];
    for (const key of keys) {
      const layerState = state[key];
      if (layerState.enabled) {
        const nodes = this.ensureLayer(key);
        if (nodes) {
          const multiplier = key === 'vinyl' ? 0.55 : key === 'crickets' ? 0.45 : 0.7;
          nodes.gain.gain.setTargetAtTime(layerState.volume * multiplier, now, 0.12);
        }
      } else if (this.layers[key]) {
        this.layers[key]!.gain.gain.setTargetAtTime(0, now, 0.08);
      }
    }
  }

  public resumeIfActive(): void {
    if (!this.ctx || !this.lastState) return;
    const anyEnabled =
      this.lastState.rain.enabled ||
      this.lastState.crickets.enabled ||
      this.lastState.breeze.enabled ||
      this.lastState.vinyl.enabled;
    if (anyEnabled && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public dispose(): void {
    const keys: AmbienceLayerKey[] = ['rain', 'crickets', 'breeze', 'vinyl'];
    for (const key of keys) {
      this.layers[key]?.cleanup();
      delete this.layers[key];
    }
    if (this.masterGain) {
      this.masterGain.disconnect();
      this.masterGain = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
