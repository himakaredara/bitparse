import React, { useEffect, useState } from 'react';
import './SplashScreen.css';

interface SplashScreenProps {
  /** Total visible duration (ms) before starting the fade-out transition. */
  durationMs?: number;
  /** Smooth fade/scale-out transition duration (ms) matching SplashScreen.css. */
  fadeDurationMs?: number;
  /** Optional callback fired once the splash screen has fully exited. */
  onComplete?: () => void;
}

const DEFAULT_DURATION_MS = 1950;
const REDUCED_DURATION_MS = 400;
const DEFAULT_FADE_MS = 350;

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

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const reduced = prefersReducedMotion();
    const holdTime = reduced ? REDUCED_DURATION_MS : durationMs;
    const exitTime = reduced ? 200 : fadeDurationMs;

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
        <svg
          className="bp-splash-emblem"
          width="72"
          height="72"
          viewBox="0 0 72 72"
          fill="none"
          aria-hidden="true"
        >
          <rect x="3" y="3" width="66" height="66" rx="16.5" fill="#18181B" />
          <rect
            className="bp-splash-zero"
            x="17.7"
            y="21"
            width="16.8"
            height="30"
            rx="8.4"
            stroke="#FFFFFF"
            strokeWidth="5.4"
          />
          <rect
            className="bp-splash-one"
            x="44.25"
            y="21"
            width="7.2"
            height="30"
            rx="3.6"
            fill="#EA580C"
          />
        </svg>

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
