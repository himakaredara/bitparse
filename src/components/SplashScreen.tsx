import React, { useCallback, useEffect, useRef, useState } from 'react';
import './SplashScreen.css';

interface SplashScreenProps {
  /** Public path to the compact emblem video asset. */
  videoSrc?: string;
  /** Playback speed multiplier for a snappy ~2.9s launch (4.625s / 1.6). */
  playbackRate?: number;
  /** Safe fallback timeout (ms) if the video fails to load or stalls. */
  fallbackTimeoutMs?: number;
  /** Smooth fade/scale-out duration (ms) matching SplashScreen.css. */
  fadeDurationMs?: number;
  /** Optional callback fired once the splash screen has fully exited. */
  onComplete?: () => void;
}

const DEFAULT_VIDEO_SRC = '/video_1.mp4';
const DEFAULT_PLAYBACK_RATE = 1.6;
const DEFAULT_FALLBACK_MS = 5000;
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
  videoSrc = DEFAULT_VIDEO_SRC,
  playbackRate = DEFAULT_PLAYBACK_RATE,
  fallbackTimeoutMs = DEFAULT_FALLBACK_MS,
  fadeDurationMs = DEFAULT_FADE_MS,
  onComplete,
}) => {
  const [visible, setVisible] = useState<boolean>(true);
  const [fading, setFading] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const doneRef = useRef<boolean>(false);
  const fallbackTimerRef = useRef<number | null>(null);
  const fadeTimerRef = useRef<number | null>(null);

  const dismiss = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;

    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }

    const exitTime = prefersReducedMotion() ? 200 : fadeDurationMs;
    setFading(true);
    fadeTimerRef.current = window.setTimeout(() => {
      setVisible(false);
      onComplete?.();
    }, exitTime);
  }, [fadeDurationMs, onComplete]);

  useEffect(() => {
    if (!visible) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const reduced = prefersReducedMotion();
    if (reduced) {
      fallbackTimerRef.current = window.setTimeout(dismiss, 450);
    } else {
      fallbackTimerRef.current = window.setTimeout(dismiss, fallbackTimeoutMs);
    }

    const video = videoRef.current;
    if (video && !reduced) {
      video.muted = true;
      video.playsInline = true;
      video.playbackRate = playbackRate;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Autoplay blocked: safe fallback timer reveals the app cleanly.
        });
      }
    }

    return () => {
      document.body.style.overflow = prevOverflow;
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
        fallbackTimerRef.current = null;
      }
      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
        fadeTimerRef.current = null;
      }
    };
  }, [dismiss, fallbackTimeoutMs, playbackRate, visible]);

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
          <video
            ref={videoRef}
            id="bitparse-splash-video"
            className="bp-splash-emblem-video"
            src={videoSrc}
            autoPlay
            muted
            playsInline
            preload="auto"
            controls={false}
            disablePictureInPicture
            disableRemotePlayback
            tabIndex={-1}
            onLoadedMetadata={(e) => {
              e.currentTarget.playbackRate = playbackRate;
            }}
            onEnded={dismiss}
            onError={dismiss}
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
