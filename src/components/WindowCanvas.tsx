import React, { useEffect, useRef } from 'react';
import { Clock3 } from 'lucide-react';
import { MOOD_ORDER, MOODS } from '../constants/moods';
import { MoodConfig, MoodId } from '../types';

interface WindowCanvasProps {
  mood: MoodId;
  autoTimeOfDay: boolean;
  onSelectMood: (mood: MoodId) => void;
  onToggleAutoTimeOfDay: () => void;
  reducedMotion: boolean;
  isPlaying: boolean;
  rainEnabled?: boolean;
}

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
}

interface Cloud {
  x: number;
  y: number;
  w: number;
  h: number;
  speed: number;
}

interface Petal {
  x: number;
  y: number;
  size: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  swayPhase: number;
  alpha: number;
}

interface DustMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
}

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
}

interface Diya {
  x: number;
  yOffset: number;
  speed: number;
  phase: number;
  scale: number;
}

interface RGB {
  r: number;
  g: number;
  b: number;
  a: number;
}

function parseColor(color: string): RGB {
  const hex = color.trim();
  if (hex.startsWith('#')) {
    const clean = hex.slice(1);
    const full =
      clean.length === 3
        ? clean
            .split('')
            .map((c) => c + c)
            .join('')
        : clean;
    const n = parseInt(full, 16);
    return {
      r: (n >> 16) & 255,
      g: (n >> 8) & 255,
      b: n & 255,
      a: 1,
    };
  }
  const match = color.match(/rgba?\(([^)]+)\)/i);
  if (match) {
    const parts = match[1].split(',').map((s) => Number(s.trim()));
    return {
      r: parts[0] ?? 0,
      g: parts[1] ?? 0,
      b: parts[2] ?? 0,
      a: parts[3] ?? 1,
    };
  }
  return { r: 0, g: 0, b: 0, a: 1 };
}

function lerpColor(from: string, to: string, t: number): string {
  const c1 = parseColor(from);
  const c2 = parseColor(to);
  const r = Math.round(c1.r + (c2.r - c1.r) * t);
  const g = Math.round(c1.g + (c2.g - c1.g) * t);
  const b = Math.round(c1.b + (c2.b - c1.b) * t);
  const a = c1.a + (c2.a - c1.a) * t;
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function scaleColorAlpha(color: string, factor: number): string {
  const c = parseColor(color);
  const a = Math.min(1, Math.max(0, c.a * factor));
  return `rgba(${c.r}, ${c.g}, ${c.b}, ${a.toFixed(3)})`;
}

function interpolateMood(from: MoodConfig, to: MoodConfig, rawT: number): MoodConfig {
  const t = easeInOutCubic(Math.min(1, Math.max(0, rawT)));
  return {
    ...to,
    skyStops: [
      lerpColor(from.skyStops[0], to.skyStops[0], t),
      lerpColor(from.skyStops[1], to.skyStops[1], t),
      lerpColor(from.skyStops[2], to.skyStops[2], t),
    ],
    celestialColor: lerpColor(from.celestialColor, to.celestialColor, t),
    celestialGlow: lerpColor(from.celestialGlow, to.celestialGlow, t),
    celestialYRatio: lerpNum(from.celestialYRatio, to.celestialYRatio, t),
    starsOpacity: lerpNum(from.starsOpacity, to.starsOpacity, t),
    cloudColor: lerpColor(from.cloudColor, to.cloudColor, t),
    hillFarColor: lerpColor(from.hillFarColor, to.hillFarColor, t),
    hillNearColor: lerpColor(from.hillNearColor, to.hillNearColor, t),
    lakeTopColor: lerpColor(from.lakeTopColor, to.lakeTopColor, t),
    lakeBottomColor: lerpColor(from.lakeBottomColor, to.lakeBottomColor, t),
    petalColor: lerpColor(from.petalColor, to.petalColor, t),
    ambientGlow: lerpColor(from.ambientGlow, to.ambientGlow, t),
    lightLeakPrimary: lerpColor(from.lightLeakPrimary, to.lightLeakPrimary, t),
    lightLeakSecondary: lerpColor(from.lightLeakSecondary, to.lightLeakSecondary, t),
    lightLeakIntensity: lerpNum(from.lightLeakIntensity, to.lightLeakIntensity, t),
  };
}

export const WindowCanvas: React.FC<WindowCanvasProps> = ({
  mood,
  autoTimeOfDay,
  onSelectMood,
  onToggleAutoTimeOfDay,
  reducedMotion,
  isPlaying,
  rainEnabled = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fromMoodRef = useRef<MoodConfig>(MOODS[mood]);
  const toMoodRef = useRef<MoodConfig>(MOODS[mood]);
  const currentBlendedRef = useRef<MoodConfig>(MOODS[mood]);
  const transitionProgressRef = useRef<number>(1);
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const rainEnabledRef = useRef<boolean>(rainEnabled);
  const redrawStaticRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (toMoodRef.current.id !== mood) {
      fromMoodRef.current = currentBlendedRef.current;
      toMoodRef.current = MOODS[mood];
      transitionProgressRef.current = reducedMotionRef.current ? 1 : 0;
      if (reducedMotionRef.current) {
        redrawStaticRef.current?.();
      }
    }
  }, [mood]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
    if (reducedMotion) {
      transitionProgressRef.current = 1;
      redrawStaticRef.current?.();
    }
  }, [reducedMotion]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    rainEnabledRef.current = rainEnabled;
  }, [rainEnabled]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const stars: Star[] = Array.from({ length: 64 }, (_, idx) => ({
      x: ((idx * 73) % 100) / 100,
      y: ((idx * 37) % 48) / 100 + 0.03,
      r: (idx % 3) * 0.45 + 0.65,
      phase: idx * 0.7,
      speed: 1.1 + (idx % 5) * 0.45,
    }));

    const clouds: Cloud[] = [
      { x: 0.08, y: 0.19, w: 0.25, h: 0.058, speed: 0.022 },
      { x: 0.46, y: 0.14, w: 0.29, h: 0.062, speed: 0.016 },
      { x: 0.74, y: 0.27, w: 0.21, h: 0.048, speed: 0.026 },
      { x: 0.26, y: 0.31, w: 0.19, h: 0.042, speed: 0.019 },
    ];

    const petals: Petal[] = Array.from({ length: 32 }, (_, i) => ({
      x: ((i * 53) % 100) / 100,
      y: ((i * 29) % 100) / 100,
      size: 4 + (i % 4) * 1.45,
      vx: -0.018 - (i % 4) * 0.007,
      vy: 0.045 + (i % 5) * 0.014,
      rot: i * 0.8,
      vRot: 1.1 + (i % 4) * 0.45,
      swayPhase: i * 1.1,
      alpha: 0.55 + (i % 4) * 0.11,
    }));

    const motes: DustMote[] = Array.from({ length: 18 }, (_, i) => ({
      x: ((i * 61 + 13) % 100) / 100,
      y: ((i * 43 + 7) % 90) / 100,
      r: 1.2 + (i % 3) * 0.65,
      vx: 0.006 + (i % 3) * 0.003,
      vy: -0.008 - (i % 2) * 0.004,
      phase: i * 1.4,
    }));

    const rainDrops: RainDrop[] = Array.from({ length: 48 }, (_, i) => ({
      x: ((i * 31 + 11) % 100) / 100,
      y: ((i * 47 + 5) % 100) / 100,
      len: 12 + (i % 4) * 5,
      speed: 0.75 + (i % 5) * 0.14,
    }));

    const diyas: Diya[] = [
      { x: 0.24, yOffset: 0.56, speed: 0.0065, phase: 0.4, scale: 0.88 },
      { x: 0.39, yOffset: 0.68, speed: 0.0082, phase: 1.7, scale: 1.04 },
      { x: 0.55, yOffset: 0.61, speed: 0.0055, phase: 2.9, scale: 0.94 },
      { x: 0.68, yOffset: 0.75, speed: 0.0074, phase: 4.1, scale: 1.08 },
      { x: 0.82, yOffset: 0.53, speed: 0.006, phase: 5.2, scale: 0.82 },
    ];

    let width = Math.max(1, canvas.clientWidth || 800);
    let height = Math.max(1, canvas.clientHeight || 440);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const drawScene = (dt: number, animate: boolean) => {
      if (width < 2 || height < 2) return;

      if (animate) {
        elapsed += dt;
        if (transitionProgressRef.current < 1) {
          transitionProgressRef.current = Math.min(1, transitionProgressRef.current + dt / 0.95);
        }
      } else if (reducedMotionRef.current) {
        transitionProgressRef.current = 1;
      }

      const m = interpolateMood(
        fromMoodRef.current,
        toMoodRef.current,
        transitionProgressRef.current,
      );
      currentBlendedRef.current = m;

      ctx.save();
      try {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, height);

        const horizonY = height * 0.58;

        // 1. Evening Sky
        const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
        skyGrad.addColorStop(0, m.skyStops[0]);
        skyGrad.addColorStop(0.55, m.skyStops[1]);
        skyGrad.addColorStop(1, m.skyStops[2]);
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, width, horizonY + 4);

        // 2. Twinkling Stars + Periodic Shooting Star
        if (m.starsOpacity > 0.05) {
          for (const s of stars) {
            const twinkle = animate
              ? 0.4 + 0.6 * Math.sin(elapsed * s.speed + s.phase)
              : 0.8;
            ctx.fillStyle = `rgba(245, 235, 224, ${m.starsOpacity * twinkle})`;
            ctx.beginPath();
            ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
            ctx.fill();
          }

          // Shooting star every ~5.2 seconds
          if (animate) {
            const shootCycle = elapsed % 5.2;
            if (shootCycle < 1.15) {
              const prog = shootCycle / 1.15;
              const startX = width * 0.18 + prog * width * 0.52;
              const startY = height * 0.07 + prog * height * 0.18;
              const tailLen = 54 * Math.sin(prog * Math.PI);
              const shootAlpha = Math.min(1, m.starsOpacity * 1.15) * Math.sin(prog * Math.PI);

              ctx.save();
              ctx.globalCompositeOperation = 'lighter';
              const shootGrad = ctx.createLinearGradient(
                startX,
                startY,
                startX - tailLen,
                startY - tailLen * 0.34,
              );
              shootGrad.addColorStop(0, `rgba(255, 244, 222, ${shootAlpha.toFixed(3)})`);
              shootGrad.addColorStop(1, 'rgba(255, 244, 222, 0)');
              ctx.strokeStyle = shootGrad;
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              ctx.moveTo(startX, startY);
              ctx.lineTo(startX - tailLen, startY - tailLen * 0.34);
              ctx.stroke();

              ctx.fillStyle = `rgba(255, 248, 235, ${shootAlpha.toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(startX, startY, 1.8, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
          }
        }

        // 3. Sun or Moon with atmospheric halo
        const celX = width * 0.52;
        const celY = height * m.celestialYRatio;
        const celRadius = Math.max(
          8,
          Math.min(width, height) * (m.celestialType === 'moon' ? 0.07 : 0.095),
        );

        const haloPulse = animate ? 1 + 0.06 * Math.sin(elapsed * 1.1) : 1;
        const haloOuter = Math.max(celRadius * 0.3 + 2, celRadius * 3.5 * haloPulse);
        const halo = ctx.createRadialGradient(
          celX,
          celY,
          celRadius * 0.3,
          celX,
          celY,
          haloOuter,
        );
        halo.addColorStop(0, m.celestialGlow);
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(celX, celY, haloOuter, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = m.celestialColor;
        ctx.beginPath();
        ctx.arc(celX, celY, celRadius, 0, Math.PI * 2);
        ctx.fill();

        if (m.celestialType === 'moon') {
          ctx.fillStyle = m.skyStops[1];
          ctx.beginPath();
          ctx.arc(celX + celRadius * 0.32, celY - celRadius * 0.14, celRadius * 0.85, 0, Math.PI * 2);
          ctx.fill();
        }

        // 4. Moving Clouds
        ctx.fillStyle = m.cloudColor;
        for (const c of clouds) {
          if (animate) {
            c.x += c.speed * dt;
            if (c.x > 1.25) c.x = -0.3;
          }
          const cx = c.x * width;
          const cy = c.y * height;
          const cw = c.w * width;
          const ch = c.h * height;

          ctx.beginPath();
          ctx.ellipse(cx, cy, cw * 0.5, ch * 0.55, 0, 0, Math.PI * 2);
          ctx.ellipse(cx - cw * 0.24, cy + ch * 0.12, cw * 0.32, ch * 0.42, 0, 0, Math.PI * 2);
          ctx.ellipse(cx + cw * 0.26, cy + ch * 0.1, cw * 0.3, ch * 0.4, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // 4b. Gliding Dusk Birds Silhouette across the sky
        if (animate) {
          const flockCycle = ((elapsed * 0.045) % 1.35) - 0.18;
          ctx.strokeStyle = 'rgba(20, 8, 12, 0.52)';
          ctx.lineWidth = 1.4;
          for (let b = 0; b < 5; b += 1) {
            const bx = (flockCycle - b * 0.032) * width;
            const by = height * (0.24 + (b % 3) * 0.028) + Math.sin(elapsed * 1.8 + b) * 4;
            const wing = Math.sin(elapsed * 7.2 + b * 0.9) * 3.8;
            ctx.beginPath();
            ctx.moveTo(bx - 6, by + wing);
            ctx.quadraticCurveTo(bx - 2, by - 2.5, bx, by);
            ctx.quadraticCurveTo(bx + 2, by - 2.5, bx + 6, by + wing);
            ctx.stroke();
          }
        }

        // 5. Distant Hills
        ctx.fillStyle = m.hillFarColor;
        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        ctx.quadraticCurveTo(width * 0.18, horizonY - height * 0.13, width * 0.38, horizonY - height * 0.04);
        ctx.quadraticCurveTo(width * 0.62, horizonY - height * 0.16, width * 0.84, horizonY - height * 0.06);
        ctx.quadraticCurveTo(width * 0.94, horizonY - height * 0.09, width, horizonY - height * 0.03);
        ctx.lineTo(width, horizonY + 4);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = m.hillNearColor;
        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        ctx.quadraticCurveTo(width * 0.14, horizonY - height * 0.07, width * 0.32, horizonY);
        ctx.quadraticCurveTo(width * 0.52, horizonY - height * 0.05, width * 0.72, horizonY - height * 0.01);
        ctx.quadraticCurveTo(width * 0.88, horizonY - height * 0.08, width, horizonY - height * 0.01);
        ctx.lineTo(width, horizonY + 4);
        ctx.closePath();
        ctx.fill();

        // 6. Reflective Lake & Drifting Horizon Mist
        const lakeGrad = ctx.createLinearGradient(0, horizonY, 0, height);
        lakeGrad.addColorStop(0, m.lakeTopColor);
        lakeGrad.addColorStop(1, m.lakeBottomColor);
        ctx.fillStyle = lakeGrad;
        ctx.fillRect(0, horizonY, width, height - horizonY);

        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const mistShift = animate ? Math.sin(elapsed * 0.35) * width * 0.07 : 0;
        const mistGrad = ctx.createLinearGradient(0, horizonY - 10, 0, horizonY + 26);
        mistGrad.addColorStop(0, 'rgba(0,0,0,0)');
        mistGrad.addColorStop(0.5, scaleColorAlpha(m.lightLeakSecondary, 0.35));
        mistGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = mistGrad;
        ctx.fillRect(mistShift - 20, horizonY - 10, width + 40, 36);
        ctx.restore();

        const shimmerCount = 20;
        for (let i = 0; i < shimmerCount; i += 1) {
          const t = i / shimmerCount;
          const ry = horizonY + 8 + t * (height - horizonY - 16);
          const wave = animate ? Math.sin(elapsed * 2.5 + i * 0.9) * (5 + t * 10) : 0;
          const rw = celRadius * (1.9 - t * 1.1) + Math.sin(i * 1.7) * 9;
          ctx.fillStyle = m.celestialGlow;
          ctx.globalAlpha = 0.38 - t * 0.24;
          ctx.fillRect(celX - rw / 2 + wave, ry, rw, 2.3);
        }
        ctx.globalAlpha = 1;

        // 7. Arched Bridge across the lake
        const bridgeLeft = width * 0.18;
        const bridgeRight = width * 0.82;
        const bridgeDeckY = horizonY + (height - horizonY) * 0.24;
        const bridgePeakY = horizonY + (height - horizonY) * 0.08;

        ctx.fillStyle = '#140609';
        ctx.beginPath();
        ctx.moveTo(bridgeLeft, bridgeDeckY + 18);
        ctx.quadraticCurveTo(width * 0.5, bridgePeakY, bridgeRight, bridgeDeckY + 18);
        ctx.lineTo(bridgeRight, bridgeDeckY + 34);
        ctx.quadraticCurveTo(width * 0.5, bridgePeakY + 24, bridgeLeft, bridgeDeckY + 34);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(212, 175, 55, 0.42)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(bridgeLeft, bridgeDeckY + 6);
        ctx.quadraticCurveTo(width * 0.5, bridgePeakY - 12, bridgeRight, bridgeDeckY + 6);
        ctx.stroke();

        for (let p = 0; p <= 10; p += 1) {
          const pt = p / 10;
          const px = bridgeLeft + (bridgeRight - bridgeLeft) * pt;
          const archOffset = Math.sin(pt * Math.PI);
          const pyTop = bridgeDeckY + 6 - archOffset * (bridgeDeckY - bridgePeakY + 16);
          const pyBot = pyTop + 14;
          ctx.beginPath();
          ctx.moveTo(px, pyTop);
          ctx.lineTo(px, pyBot);
          ctx.stroke();
        }

        // 7b. Floating Glowing Diyas (Lanterns) on the Lake
        for (const diya of diyas) {
          if (animate) {
            diya.x += diya.speed * dt;
            if (diya.x > 1.06) diya.x = -0.06;
          }
          const dx = diya.x * width;
          const bob = animate ? Math.sin(elapsed * 2.2 + diya.phase) * 2.2 : 0;
          const dy = horizonY + (height - horizonY) * diya.yOffset + bob;
          const flicker = animate ? 0.85 + 0.15 * Math.sin(elapsed * 9.5 + diya.phase) : 0.92;

          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          const diyaGlow = ctx.createRadialGradient(
            dx,
            dy - 2,
            1,
            dx,
            dy - 2,
            18 * diya.scale * flicker,
          );
          diyaGlow.addColorStop(0, `rgba(255, 206, 112, ${(0.58 * flicker).toFixed(3)})`);
          diyaGlow.addColorStop(1, 'rgba(255, 160, 70, 0)');
          ctx.fillStyle = diyaGlow;
          ctx.beginPath();
          ctx.arc(dx, dy - 2, 18 * diya.scale * flicker, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Tiny earthen bowl & flickering flame
          ctx.fillStyle = '#3b1812';
          ctx.beginPath();
          ctx.ellipse(dx, dy + 1.5, 5.5 * diya.scale, 2.2 * diya.scale, 0, 0, Math.PI);
          ctx.fill();

          ctx.fillStyle = '#ffdf88';
          ctx.beginPath();
          ctx.ellipse(dx, dy - 2 * diya.scale, 2 * diya.scale, 3.6 * diya.scale * flicker, 0, 0, Math.PI * 2);
          ctx.fill();

          // Water reflection below diya
          ctx.fillStyle = `rgba(255, 198, 96, ${(0.28 * flicker).toFixed(3)})`;
          ctx.fillRect(dx - 5 * diya.scale, dy + 4.5, 10 * diya.scale, 1.6);
        }

        // 8. Romantic Couple Silhouette
        const coupleX = width * 0.52;
        const coupleFootY = bridgePeakY + 10;
        const scale = Math.max(0.25, Math.min(width, height) / 460);

        ctx.fillStyle = '#0e0406';
        ctx.beginPath();
        ctx.ellipse(coupleX - 8 * scale, coupleFootY - 22 * scale, 5.5 * scale, 14 * scale, 0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(coupleX - 7 * scale, coupleFootY - 39 * scale, 4.6 * scale, 0, Math.PI * 2);
        ctx.fill();

        const sway = animate
          ? Math.sin(elapsed * (isPlayingRef.current ? 1.8 : 1.1)) *
            (isPlayingRef.current ? 1.6 : 0.9) *
            scale
          : 0;
        ctx.beginPath();
        ctx.ellipse(coupleX + 7 * scale + sway, coupleFootY - 20 * scale, 5.2 * scale, 13 * scale, -0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(coupleX + 5.5 * scale + sway, coupleFootY - 36 * scale, 4.3 * scale, 0, Math.PI * 2);
        ctx.fill();

        const coupleGlowRadius = Math.max(6, 44 * scale);
        const coupleGlow = ctx.createRadialGradient(
          coupleX,
          coupleFootY - 24 * scale,
          2,
          coupleX,
          coupleFootY - 24 * scale,
          coupleGlowRadius,
        );
        coupleGlow.addColorStop(0, m.ambientGlow);
        coupleGlow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = coupleGlow;
        ctx.beginPath();
        ctx.arc(coupleX, coupleFootY - 24 * scale, coupleGlowRadius, 0, Math.PI * 2);
        ctx.fill();

        // 9. Luminous Evening Fireflies with Warm Glow Halos
        for (let f = 0; f < 14; f += 1) {
          const fx =
            ((f * 19 + 7) % 90) / 100 +
            (animate ? Math.sin(elapsed * 0.65 + f * 1.7) * 0.04 : 0);
          const fy =
            0.52 +
            ((f * 13) % 30) / 100 +
            (animate ? Math.cos(elapsed * 0.8 + f * 1.2) * 0.025 : 0);
          const pulse = animate ? 0.32 + 0.68 * Math.max(0, Math.sin(elapsed * 2.4 + f * 2.1)) : 0.5;

          const px = fx * width;
          const py = fy * height;

          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          const fireflyHalo = ctx.createRadialGradient(px, py, 0.5, px, py, 9.5);
          fireflyHalo.addColorStop(0, `rgba(255, 224, 138, ${(pulse * 0.72).toFixed(3)})`);
          fireflyHalo.addColorStop(1, 'rgba(244, 206, 120, 0)');
          ctx.fillStyle = fireflyHalo;
          ctx.beginPath();
          ctx.arc(px, py, 9.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          ctx.fillStyle = `rgba(255, 244, 200, ${(pulse * 0.92).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, 1.7, 0, Math.PI * 2);
          ctx.fill();
        }

        // 10. Falling & Fluttering Rose Petals
        for (const petal of petals) {
          if (animate) {
            petal.x += (petal.vx + Math.sin(elapsed * 1.6 + petal.swayPhase) * 0.022) * dt;
            petal.y += petal.vy * dt;
            petal.rot += petal.vRot * dt;

            if (petal.y > 1.05) {
              petal.y = -0.05;
              petal.x = Math.random();
            }
            if (petal.x < -0.05) petal.x = 1.04;
            if (petal.x > 1.05) petal.x = -0.04;
          }

          const flutter = animate ? 0.45 + 0.55 * Math.abs(Math.cos(petal.rot * 1.3)) : 0.85;
          ctx.save();
          ctx.translate(petal.x * width, petal.y * height);
          ctx.rotate(petal.rot);
          ctx.fillStyle = scaleColorAlpha(m.petalColor, petal.alpha);
          ctx.beginPath();
          ctx.ellipse(0, 0, petal.size, petal.size * 0.56 * flutter, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // 10b. Floating Golden Dust Motes in Evening Light
        for (const mote of motes) {
          if (animate) {
            mote.x += (mote.vx + Math.sin(elapsed * 0.9 + mote.phase) * 0.005) * dt;
            mote.y += mote.vy * dt;
            if (mote.y < -0.04) {
              mote.y = 1.02;
              mote.x = Math.random();
            }
            if (mote.x > 1.04) mote.x = -0.04;
          }
          const shimmer = animate ? 0.3 + 0.65 * (0.5 + 0.5 * Math.sin(elapsed * 2.2 + mote.phase)) : 0.45;
          ctx.fillStyle = `rgba(255, 224, 156, ${(shimmer * 0.55).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(mote.x * width, mote.y * height, mote.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // 10c. Gentle Rain Streaks on Glass when Rain Ambience is Active
        if (rainEnabledRef.current) {
          ctx.save();
          ctx.strokeStyle = 'rgba(245, 235, 224, 0.24)';
          ctx.lineWidth = 1.1;
          for (const drop of rainDrops) {
            if (animate) {
              drop.y += drop.speed * dt;
              drop.x -= drop.speed * 0.14 * dt;
              if (drop.y > 1.05) {
                drop.y = -0.06;
                drop.x = Math.random();
              }
              if (drop.x < -0.05) drop.x = 1.04;
            }
            const rx = drop.x * width;
            const ry = drop.y * height;
            ctx.beginPath();
            ctx.moveTo(rx, ry);
            ctx.lineTo(rx - drop.len * 0.18, ry + drop.len);
            ctx.stroke();
          }
          ctx.restore();
        }

        // 11. Cinematic Mood-Reactive Light-Leaks (screen + lighter + soft-light composite passes)
        const breath = animate ? 0.84 + 0.16 * Math.sin(elapsed * 0.65) : 0.9;
        const playBoost = isPlayingRef.current ? 1.14 : 1.0;
        const leakIntensity = Math.min(1.18, m.lightLeakIntensity * breath * playBoost);

        const driftX = animate ? Math.sin(elapsed * 0.34) * width * 0.1 : 0;
        const driftY = animate ? Math.cos(elapsed * 0.28) * height * 0.07 : 0;

        // Pass A: Soft atmospheric corner blooms via 'screen'
        ctx.save();
        ctx.globalCompositeOperation = 'screen';

        const leak1Radius = Math.max(12, width * 0.46);
        const leak1 = ctx.createRadialGradient(
          width * 0.14 + driftX,
          height * 0.18 + driftY,
          4,
          width * 0.14 + driftX,
          height * 0.18 + driftY,
          leak1Radius,
        );
        leak1.addColorStop(0, scaleColorAlpha(m.lightLeakPrimary, leakIntensity));
        leak1.addColorStop(0.55, scaleColorAlpha(m.lightLeakSecondary, leakIntensity * 0.42));
        leak1.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = leak1;
        ctx.fillRect(0, 0, width, height);

        const leak2Radius = Math.max(12, width * 0.4);
        const leak2 = ctx.createRadialGradient(
          width * 0.86 - driftX * 0.75,
          height * 0.34 - driftY,
          6,
          width * 0.86 - driftX * 0.75,
          height * 0.34 - driftY,
          leak2Radius,
        );
        leak2.addColorStop(0, scaleColorAlpha(m.lightLeakSecondary, leakIntensity * 0.9));
        leak2.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = leak2;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();

        // Pass B: Diagonal 35mm anamorphic film streak via 'lighter'
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const streakOffset = animate ? Math.sin(elapsed * 0.18) * width * 0.1 : 0;
        const streakGrad = ctx.createLinearGradient(
          width * 0.05 + streakOffset,
          0,
          width * 0.85 + streakOffset,
          height * 0.72,
        );
        streakGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
        streakGrad.addColorStop(0.35, scaleColorAlpha(m.lightLeakPrimary, 0.22 * leakIntensity));
        streakGrad.addColorStop(0.5, scaleColorAlpha(m.lightLeakSecondary, 0.28 * leakIntensity));
        streakGrad.addColorStop(0.7, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = streakGrad;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();

        // Pass C: Subtle horizon warm-cool glass bounce via 'soft-light'
        ctx.save();
        ctx.globalCompositeOperation = 'soft-light';
        const horizonBloom = ctx.createRadialGradient(
          celX + driftX * 0.35,
          horizonY,
          6,
          celX + driftX * 0.35,
          horizonY,
          Math.max(16, width * 0.48),
        );
        horizonBloom.addColorStop(0, scaleColorAlpha(m.lightLeakPrimary, 0.7 * leakIntensity));
        horizonBloom.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = horizonBloom;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();

        // 12. Atmospheric glass vignette & subtle warm lamp reflection at bottom-right
        const lampRadius = Math.max(12, width * 0.36);
        const lampReflection = ctx.createRadialGradient(
          width * 0.88,
          height * 0.86,
          6,
          width * 0.88,
          height * 0.86,
          lampRadius,
        );
        lampReflection.addColorStop(0, 'rgba(244, 184, 96, 0.16)');
        lampReflection.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = lampReflection;
        ctx.fillRect(0, 0, width, height);

        const vigInner = Math.max(10, width * 0.25);
        const vigOuter = Math.max(vigInner + 10, width * 0.72);
        const vignette = ctx.createRadialGradient(
          width * 0.5,
          height * 0.45,
          vigInner,
          width * 0.5,
          height * 0.5,
          vigOuter,
        );
        vignette.addColorStop(0, 'rgba(0,0,0,0)');
        vignette.addColorStop(1, 'rgba(18, 6, 8, 0.36)');
        ctx.fillStyle = vignette;
        ctx.fillRect(0, 0, width, height);
      } finally {
        ctx.restore();
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.round(rect.width);
      const nextH = Math.round(rect.height);
      const targetPixelW = Math.round(nextW * nextDpr);
      const targetPixelH = Math.round(nextH * nextDpr);

      width = nextW;
      height = nextH;
      dpr = nextDpr;

      if (canvas.width !== targetPixelW || canvas.height !== targetPixelH) {
        canvas.width = targetPixelW;
        canvas.height = targetPixelH;
      }
      // Immediately repaint after dimension adjustment so ResizeObserver never blanks the pane
      drawScene(0, false);
    };

    redrawStaticRef.current = () => {
      resize();
      drawScene(0, false);
    };

    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);

    const handleResumePaint = () => {
      if (document.visibilityState === 'visible') {
        lastTime = performance.now();
        resize();
      }
    };
    document.addEventListener('visibilitychange', handleResumePaint);
    window.addEventListener('pageshow', handleResumePaint);

    const tick = (now: number) => {
      const dt = Math.min(Math.max((now - lastTime) / 1000, 0), 0.05);
      lastTime = now;

      const shouldAnimate = !reducedMotionRef.current;
      drawScene(dt, shouldAnimate);

      if (shouldAnimate) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    if (!reducedMotion) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      redrawStaticRef.current = null;
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', handleResumePaint);
      window.removeEventListener('pageshow', handleResumePaint);
    };
  }, [reducedMotion]);

  const currentMood = MOODS[mood];

  return (
    <section
      id="window-scene"
      aria-label="Cinematic evening wooden window"
      className="relative mx-auto w-full max-w-6xl"
    >
      {/* Mahogany Wooden Window Frame with mood-reactive border */}
      <div className="mahogany-frame mood-border relative rounded-2xl border p-3 sm:p-5">
        <span
          aria-hidden="true"
          className="brass-hardware pointer-events-none absolute top-2.5 left-2.5 h-3 w-3 rounded-xs opacity-80"
        />
        <span
          aria-hidden="true"
          className="brass-hardware pointer-events-none absolute top-2.5 right-2.5 h-3 w-3 rounded-xs opacity-80"
        />
        <span
          aria-hidden="true"
          className="brass-hardware pointer-events-none absolute bottom-2.5 left-2.5 h-3 w-3 rounded-xs opacity-80"
        />
        <span
          aria-hidden="true"
          className="brass-hardware pointer-events-none absolute bottom-2.5 right-2.5 h-3 w-3 rounded-xs opacity-80"
        />

        {/* Glass Window Pane Container (with CSS sky fallback under canvas) */}
        <div
          className="relative min-h-[260px] overflow-hidden rounded-xl border border-[#120608] shadow-inner sm:min-h-[360px] lg:min-h-[440px]"
          style={{
            background: `linear-gradient(180deg, ${currentMood.skyStops[0]} 0%, ${currentMood.skyStops[1]} 55%, ${currentMood.skyStops[2]} 100%)`,
          }}
        >
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={`Animated romantic evening view outside the window in ${currentMood.nameEnglish} mood: ${currentMood.tagline}`}
            className="relative z-0 block h-[260px] w-full sm:h-[360px] lg:h-[440px]"
          />

          {/* Wooden Window Mullions */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 grid grid-cols-2 grid-rows-2"
          >
            <div className="border-r-[3px] border-b-[3px] border-[#260d11]/85 shadow-[inset_0_0_24px_rgba(18,6,8,0.25)]" />
            <div className="border-b-[3px] border-l-[1px] border-[#260d11]/85 border-l-[#D4AF37]/15" />
            <div className="border-t-[1px] border-r-[3px] border-[#260d11]/85 border-t-[#D4AF37]/15" />
            <div className="border-t-[1px] border-l-[1px] border-[#D4AF37]/15" />
          </div>

          <div
            aria-hidden="true"
            className="brass-hardware pointer-events-none absolute top-1/2 left-1/2 h-7 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-xs opacity-90"
          />

          {/* Warm Table Lamp on the right window sill */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-4 bottom-0 z-10 flex flex-col items-center sm:right-8"
          >
            <div
              className={`h-24 w-24 rounded-full blur-2xl ${!reducedMotion ? 'animate-pulse' : ''}`}
              style={{ background: 'radial-gradient(circle, rgba(244,185,96,0.52), transparent 70%)' }}
            />
            <div className="-mt-16 flex flex-col items-center">
              <div
                className="h-9 w-14 rounded-t-lg border border-[#D4AF37]/40 sm:h-11 sm:w-16"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(246, 203, 128, 0.92) 0%, rgba(212, 138, 62, 0.88) 100%)',
                  clipPath: 'polygon(18% 0%, 82% 0%, 100% 100%, 0% 100%)',
                  boxShadow: '0 0 24px rgba(246, 193, 108, 0.55)',
                }}
              />
              <div className="brass-hardware h-6 w-1.5" />
              <div className="brass-hardware h-2 w-8 rounded-t-sm" />
            </div>
          </div>
        </div>

        {/* Mahogany Window Sill */}
        <div className="mahogany-sill mood-border relative mt-2 flex flex-wrap items-center justify-between gap-4 rounded-b-lg border-t px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <p className="font-editorial text-lg font-medium tracking-wide text-[#F5EBE0] sm:text-xl">
              {currentMood.nameHindi}{' '}
              <span className="text-[#E8998D]/85">· {currentMood.nameEnglish}</span>
            </p>
            <p className="text-xs text-[#F5EBE0]/75 sm:text-sm">{currentMood.tagline}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleAutoTimeOfDay}
              aria-pressed={autoTimeOfDay}
              title="Automatically transition mood and ambient soundscape from sunset to night"
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                autoTimeOfDay
                  ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]'
                  : 'border-[#F5EBE0]/15 bg-[#120608]/80 text-[#F5EBE0]/75 hover:text-[#F5EBE0]'
              }`}
            >
              <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Auto Dusk: {autoTimeOfDay ? 'On' : 'Off'}</span>
            </button>

            <div
              role="group"
              aria-label="Select evening mood"
              className="mood-border flex flex-wrap items-center gap-1.5 rounded-lg border bg-[#120608]/80 p-1"
            >
              {MOOD_ORDER.map((id) => {
                const item = MOODS[id];
                const active = mood === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectMood(id)}
                    aria-pressed={active}
                    className={`min-h-[40px] whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-200 sm:text-sm ${
                      active
                        ? 'bg-[#D4AF37] text-[#120608] shadow-sm'
                        : 'text-[#F5EBE0]/80 hover:bg-[#2B1217] hover:text-[#F5EBE0]'
                    }`}
                  >
                    {item.nameHindi} · {item.nameEnglish}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
