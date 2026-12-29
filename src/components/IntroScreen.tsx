import React, { useEffect, useRef, useState } from 'react';

export const INTRO_SEEN_KEY = 'bitparse.intro.seen.v1';
export const INTRO_VIDEO_SRC = '/intro/bitparse-intro.mp4';

const METADATA_TIMEOUT_MS = 3500;
const FADE_OUT_MS = 450;

interface IntroScreenProps {
  /** Whether the underlying BitParse workspace is mounted and ready to reveal. */
  appReady: boolean;
  /** Optional src override (e.g. relative path for zero-build standalone usage). */
  videoSrc?: string;
}

function hasSeenIntro(): boolean {
  try {
    return window.sessionStorage.getItem(INTRO_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

function markIntroSeen(): void {
  try {
    window.sessionStorage.setItem(INTRO_SEEN_KEY, '1');
  } catch {
    // Ignore restricted sessionStorage errors.
  }
}

function prefersReducedMotion(): boolean {
  try {
    return (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  } catch {
    return false;
  }
}

export const IntroScreen: React.FC<IntroScreenProps> = ({
  appReady,
  videoSrc = INTRO_VIDEO_SRC,
}) => {
  const [shouldRender, setShouldRender] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (prefersReducedMotion()) return false;
    if (hasSeenIntro()) return false;
    return true;
  });
  const [videoDone, setVideoDone] = useState<boolean>(false);
  const [fading, setFading] = useState<boolean>(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const finishedRef = useRef<boolean>(false);

  // Trigger clean exit when both the video has ended/failed AND the app is ready.
  useEffect(() => {
    if (!shouldRender || !videoDone || !appReady || fading) return;
    markIntroSeen();
    setFading(true);
    const fadeTimer = window.setTimeout(() => {
      setShouldRender(false);
    }, FADE_OUT_MS);
    return () => window.clearTimeout(fadeTimer);
  }, [shouldRender, videoDone, appReady, fading]);

  useEffect(() => {
    if (!shouldRender) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const video = videoRef.current;
    if (!video) {
      setVideoDone(true);
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }

    let metadataTimer: number | null = null;
    let durationWatchdog: number | null = null;

    const complete = () => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      if (metadataTimer !== null) window.clearTimeout(metadataTimer);
      if (durationWatchdog !== null) window.clearTimeout(durationWatchdog);
      setVideoDone(true);
    };

    const handleLoadedMetadata = () => {
      if (metadataTimer !== null) {
        window.clearTimeout(metadataTimer);
        metadataTimer = null;
      }
      // Derive safety watchdog strictly from the video's actual duration.
      if (Number.isFinite(video.duration) && video.duration > 0) {
        const bufferMs = 1500;
        durationWatchdog = window.setTimeout(
          complete,
          Math.ceil(video.duration * 1000) + bufferMs,
        );
      }
    };

    const handleEnded = () => complete();
    const handleError = () => complete();

    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('ended', handleEnded);
    video.addEventListener('error', handleError);

    // Fallback so users are never stuck if the file stalls before metadata loads.
    metadataTimer = window.setTimeout(() => {
      if (video.readyState < 1) {
        complete();
      }
    }, METADATA_TIMEOUT_MS);

    // Attempt muted inline autoplay; fall back gracefully if blocked.
    video.muted = true;
    video.playsInline = true;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        complete();
      });
    }

    return () => {
      document.body.style.overflow = prevOverflow;
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('ended', handleEnded);
      video.removeEventListener('error', handleError);
      if (metadataTimer !== null) window.clearTimeout(metadataTimer);
      if (durationWatchdog !== null) window.clearTimeout(durationWatchdog);
    };
  }, [shouldRender]);

  if (!shouldRender) return null;

  return (
    <div
      id="bitparse-intro"
      className={`bp-intro${fading ? ' bp-intro--fading' : ''}`}
      role="presentation"
      aria-hidden={fading}
    >
      <div className="bp-intro-frame">
        <video
          ref={videoRef}
          id="bitparse-intro-video"
          className="bp-intro-video"
          src={videoSrc}
          autoPlay
          muted
          playsInline
          preload="auto"
          disablePictureInPicture
          disableRemotePlayback
          controls={false}
          tabIndex={-1}
        />
      </div>
    </div>
  );
};
