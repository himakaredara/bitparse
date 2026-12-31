import React, { useEffect, useRef, useState } from 'react';
import './SplashScreen.css';

interface SplashScreenProps {
  /** Total native animation duration (ms) before fade-out. */
  durationMs?: number;
  /** Fade/scale-out duration (ms) matching SplashScreen.css. */
  fadeDurationMs?: number;
  /** Optional callback fired after the splash finishes exiting. */
  onComplete?: () => void;
}

const DEFAULT_DURATION_MS = 2200;
const DEFAULT_FADE_MS = 350;
const REDUCED_DURATION_MS = 450;

interface BitParticle {
  angle: number;
  z: number; // 0.08 (near) -> 1.0 (far)
  speed: number;
  glyph: '0' | '1';
  tint: string;
}

interface StreakParticle {
  angle: number;
  z: number;
  speed: number;
  color: string;
  width: number;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - (1 - c) ** 3;
}

function easeInCubic(t: number): number {
  const c = clamp01(t);
  return c * c * c;
}

function createBitParticles(count: number): BitParticle[] {
  const tints = ['#67e8f9', '#a5f3fc', '#e0f2fe', '#99f6e4', '#bae6fd'];
  const list: BitParticle[] = [];
  for (let i = 0; i < count; i++) {
    const frac = (i * 0.6180339887) % 1;
    list.push({
      angle: frac * Math.PI * 2 + ((i % 7) - 3) * 0.03,
      z: 0.1 + ((i * 0.381966) % 0.9),
      speed: 0.52 + (i % 5) * 0.11,
      glyph: i % 2 === 0 ? '0' : '1',
      tint: tints[i % tints.length],
    });
  }
  return list;
}

function createStreaks(count: number): StreakParticle[] {
  const palette = ['#67e8f9', '#ffffff', '#22d3ee', '#a5b4fc', '#cffafe'];
  const list: StreakParticle[] = [];
  for (let i = 0; i < count; i++) {
    const frac = ((i * 0.6180339887) + 0.13) % 1;
    list.push({
      angle: frac * Math.PI * 2,
      z: 0.12 + ((i * 0.271828) % 0.88),
      speed: 1.05 + (i % 4) * 0.22,
      color: palette[i % palette.length],
      width: 0.9 + (i % 3) * 0.55,
    });
  }
  return list;
}

function drawCircuitEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  alpha: number,
  scale: number,
): void {
  if (alpha <= 0.005) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.globalAlpha = clamp01(alpha);

  const s = size * 0.24;

  // Radiating PCB trace lines + terminal nodes
  ctx.strokeStyle = 'rgba(165, 243, 252, 0.55)';
  ctx.fillStyle = '#e0f2fe';
  ctx.lineWidth = 0.9;
  const traces: Array<Array<[number, number]>> = [
    [[-s * 1.15, -s * 0.3], [-s * 1.75, -s * 0.3], [-s * 2.05, -s * 0.65]],
    [[-s * 1.25, s * 0.2], [-s * 1.9, s * 0.2], [-s * 2.2, s * 0.5]],
    [[s * 1.15, -s * 0.3], [s * 1.75, -s * 0.3], [s * 2.05, -s * 0.65]],
    [[s * 1.25, s * 0.2], [s * 1.9, s * 0.2], [s * 2.2, s * 0.5]],
    [[-s * 0.45, -s * 1.15], [-s * 0.45, -s * 1.75]],
    [[s * 0.45, -s * 1.15], [s * 0.45, -s * 1.75]],
    [[-s * 0.4, s * 1.15], [-s * 0.4, s * 1.78]],
    [[s * 0.4, s * 1.15], [s * 0.4, s * 1.78]],
  ];

  for (const pts of traces) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
    const end = pts[pts.length - 1];
    ctx.beginPath();
    ctx.arc(end[0], end[1], 1.45, 0, Math.PI * 2);
    ctx.fill();
  }

  // Faceted geometric diamond mark
  ctx.shadowColor = 'rgba(103, 232, 249, 0.55)';
  ctx.shadowBlur = 10;

  ctx.fillStyle = '#f0f9ff';
  ctx.beginPath();
  ctx.moveTo(0, -s * 1.12);
  ctx.lineTo(s * 0.96, -s * 0.16);
  ctx.lineTo(s * 0.56, s * 0.22);
  ctx.lineTo(0, -s * 0.34);
  ctx.lineTo(-s * 0.56, s * 0.22);
  ctx.lineTo(-s * 0.96, -s * 0.16);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#bae6fd';
  ctx.beginPath();
  ctx.moveTo(s * 0.08, s * 0.14);
  ctx.lineTo(s * 0.78, s * 0.14);
  ctx.lineTo(0, s * 1.05);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.moveTo(-s * 0.08, s * 0.14);
  ctx.lineTo(-s * 0.78, s * 0.14);
  ctx.lineTo(0, s * 1.05);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

export function renderTunnelFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  progress: number,
  bits: BitParticle[],
  streaks: StreakParticle[],
): void {
  const cx = w / 2;
  const cy = h / 2;
  const maxR = Math.hypot(cx, cy);

  // Base deep binary void background
  ctx.fillStyle = '#03090c';
  ctx.fillRect(0, 0, w, h);

  // Subtle ambient teal core glow
  const coreGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR * 0.95);
  coreGlow.addColorStop(0, 'rgba(14, 116, 144, 0.24)');
  coreGlow.addColorStop(0.55, 'rgba(3, 18, 24, 0.12)');
  coreGlow.addColorStop(1, 'rgba(3, 9, 12, 0)');
  ctx.fillStyle = coreGlow;
  ctx.fillRect(0, 0, w, h);

  // Phase 1: Streaming 0/1 binary tunnel (0.00 -> 1.00)
  const speedBoost = 1 + easeInCubic(clamp01((progress - 0.15) / 0.55)) * 2.1;
  const bitFieldAlpha = progress < 0.76 ? 1 : 0.55 + 0.2 * (1 - clamp01((progress - 0.76) / 0.24));

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const p of bits) {
    let z = (p.z - progress * p.speed * speedBoost * 0.92) % 0.92;
    if (z <= 0) z += 0.92;
    const depth = z + 0.08;
    const r = ((1 - depth) / 0.92) * maxR * 1.15;
    const x = cx + Math.cos(p.angle) * r;
    const y = cy + Math.sin(p.angle) * r;
    const fontSize = Math.max(5.5, (1 - depth) * 14.5);
    const alpha = clamp01((1 - depth) * 1.35) * bitFieldAlpha * 0.88;
    if (alpha < 0.03) continue;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.tint;
    ctx.font = `600 ${fontSize.toFixed(1)}px "JetBrains Mono", "Lucida Console", monospace`;
    ctx.fillText(p.glyph, x, y);
  }
  ctx.restore();

  // Phase 2: Radial cyan/white/indigo warp streaks
  const streakAlpha =
    progress < 0.22
      ? 0
      : progress < 0.36
        ? easeOutCubic((progress - 0.22) / 0.14)
        : progress < 0.7
          ? 1
          : 1 - easeOutCubic((progress - 0.7) / 0.16);

  if (streakAlpha > 0.01) {
    ctx.save();
    for (const st of streaks) {
      let z = (st.z - progress * st.speed * 1.85) % 0.88;
      if (z <= 0) z += 0.88;
      const r1 = (1 - (z + 0.12)) * maxR * 0.92;
      const r2 = r1 + (1 - z) * maxR * 0.42;
      ctx.strokeStyle = st.color;
      ctx.globalAlpha = streakAlpha * clamp01((1 - z) * 1.25) * 0.92;
      ctx.lineWidth = st.width * (0.7 + (1 - z) * 0.85);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(st.angle) * r1, cy + Math.sin(st.angle) * r1);
      ctx.lineTo(cx + Math.cos(st.angle) * r2, cy + Math.sin(st.angle) * r2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Phase 1: "BITS" wordmark zooming out of tunnel center
  if (progress >= 0.02 && progress <= 0.34) {
    const local = (progress - 0.02) / 0.32;
    const scale =
      local < 0.62
        ? 0.72 + easeOutCubic(local / 0.62) * 0.42
        : 1.14 + easeInCubic((local - 0.62) / 0.38) * 3.1;
    const alpha =
      local < 0.22
        ? easeOutCubic(local / 0.22)
        : local < 0.62
          ? 1
          : 1 - easeInCubic((local - 0.62) / 0.38);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.globalAlpha = clamp01(alpha);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(103, 232, 249, 0.5)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 ${(w * 0.165).toFixed(1)}px "Space Grotesk", system-ui, sans-serif`;
    ctx.fillText('BITS', 0, 1);
    ctx.restore();
  }

  // Phase 3: Luminous core burst flash
  const burst =
    progress < 0.38
      ? 0
      : progress < 0.67
        ? easeInCubic((progress - 0.38) / 0.29) * 0.94
        : Math.max(0, 0.94 * (1 - easeOutCubic((progress - 0.67) / 0.16)));

  if (burst > 0.01) {
    const fg = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR * (0.28 + burst * 0.95));
    fg.addColorStop(0, `rgba(255, 255, 255, ${(burst * 0.98).toFixed(3)})`);
    fg.addColorStop(0.35, `rgba(165, 243, 252, ${(burst * 0.72).toFixed(3)})`);
    fg.addColorStop(1, 'rgba(3, 9, 12, 0)');
    ctx.fillStyle = fg;
    ctx.fillRect(0, 0, w, h);
  }

  // Phase 4: Crisp geometric diamond circuit emblem reveal
  if (progress >= 0.7) {
    const enter = clamp01((progress - 0.7) / 0.18);
    drawCircuitEmblem(ctx, cx, cy, w, easeOutCubic(enter), 0.78 + easeOutCubic(enter) * 0.22);
  }
}

function prefersReducedMotion(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  } catch {
    return false;
  }
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  durationMs = DEFAULT_DURATION_MS,
  fadeDurationMs = DEFAULT_FADE_MS,
  onComplete,
}) => {
  const [visible, setVisible] = useState<boolean>(true);
  const [fading, setFading] = useState<boolean>(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const reduced = prefersReducedMotion();
    const holdTime = reduced ? REDUCED_DURATION_MS : durationMs;
    const exitTime = reduced ? 200 : fadeDurationMs;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d') ?? null;
    const bits = createBitParticles(44);
    const streaks = createStreaks(28);
    let rafId = 0;

    if (canvas && ctx) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const size = 144;
      canvas.width = size * dpr;
      canvas.height = size * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (reduced) {
        renderTunnelFrame(ctx, size, size, 0.96, bits, streaks);
      } else {
        const start = performance.now();
        const tick = (now: number) => {
          const progress = clamp01((now - start) / holdTime);
          renderTunnelFrame(ctx, size, size, progress, bits, streaks);
          if (progress < 1) {
            rafId = window.requestAnimationFrame(tick);
          }
        };
        rafId = window.requestAnimationFrame(tick);
      }
    }

    let unmountTimer: number | null = null;
    const fadeTimer = window.setTimeout(() => {
      setFading(true);
      unmountTimer = window.setTimeout(() => {
        document.body.style.overflow = prevOverflow;
        setVisible(false);
        onComplete?.();
      }, exitTime);
    }, holdTime);

    return () => {
      document.body.style.overflow = prevOverflow;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.clearTimeout(fadeTimer);
      if (unmountTimer !== null) window.clearTimeout(unmountTimer);
    };
  }, [durationMs, fadeDurationMs, onComplete]);

  if (!visible) return null;

  return (
    <div
      id="bitparse-splash"
      className={`bp-splash${fading ? ' bp-splash--fading' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="Opening BitParse"
    >
      <div className="bp-splash-center">
        <div className="bp-splash-emblem-box">
          <canvas
            ref={canvasRef}
            id="bitparse-splash-canvas"
            className="bp-splash-canvas"
            aria-hidden="true"
          />
        </div>

        <div className="bp-splash-text">
          <span className="bp-splash-wordmark">BitParse</span>
          <span className="bp-splash-meta">Base-2 Utility</span>
        </div>

        <div className="bp-splash-bits" aria-hidden="true">
          <span className="bp-splash-dot" />
          <span className="bp-splash-dot" />
          <span className="bp-splash-dot" />
          <span className="bp-splash-dot" />
        </div>
      </div>
    </div>
  );
};

export default SplashScreen;
