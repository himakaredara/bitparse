import React, { useCallback, useEffect, useRef, useState } from 'react';
import './SplashScreen.css';

interface SplashScreenProps {
  /** Local path to the intro MP4 (excluded from Git via .gitignore). */
  videoSrc?: string;
  /** Maximum time (ms) before automatically revealing BitParse. */
  fallbackTimeoutMs?: number;
  /** Fade-out transition duration (ms) matching SplashScreen.css. */
  fadeDurationMs?: number;
  /** Optional callback fired once the splash screen has finished exiting. */
  onComplete?: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  videoSrc = '/bit.mp4',
  fallbackTimeoutMs = 5000,
  fadeDurationMs = 350,
  onComplete,
}) => {
  const [visible, setVisible] = useState<boolean>(true);
  const [fading, setFading] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const doneRef = useRef<boolean>(false);
  const fadeTimerRef = useRef<number | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);

  const dismiss = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;

    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }

    setFading(true);
    fadeTimerRef.current = window.setTimeout(() => {
      setVisible(false);
      onComplete?.();
    }, fadeDurationMs);
  }, [fadeDurationMs, onComplete]);

  useEffect(() => {
    if (!visible) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Automatic 5-second fallback so the app always opens even if bit.mp4 is missing.
    fallbackTimerRef.current = window.setTimeout(dismiss, fallbackTimeoutMs);

    const video = videoRef.current;
    if (video) {
      video.muted = true;
      video.playsInline = true;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Autoplay blocked or file missing: let fallback or onError close cleanly.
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
  }, [dismiss, fallbackTimeoutMs, visible]);

  if (!visible) return null;

  return (
    <div
      id="bitparse-splash"
      className={`bp-splash${fading ? ' bp-splash--fading' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="BitParse intro screen"
    >
      <div className="bp-splash-frame">
        <video
          ref={videoRef}
          id="bitparse-splash-video"
          className="bp-splash-video"
          src={videoSrc}
          autoPlay
          muted
          playsInline
          preload="auto"
          controls={false}
          disablePictureInPicture
          disableRemotePlayback
          tabIndex={-1}
          onEnded={dismiss}
          onError={dismiss}
        />
      </div>

      <button
        id="bitparse-splash-skip"
        type="button"
        className="bp-splash-skip"
        onClick={dismiss}
        aria-label="Skip intro video"
      >
        Skip
      </button>
    </div>
  );
};

export default SplashScreen;
