import { useEffect, useId, useRef, useState } from 'react';
import { FiLoader, FiPlay, FiRefreshCw } from 'react-icons/fi';

const ACTIVE_VIDEO_EVENT = 'tassar:craft-video-play';

interface CraftVideoCardProps {
  src: string;
  poster?: string;
  indexLabel: string;
  eyebrow: string;
  title: string;
  caption: string;
  tone?: 'dark' | 'light';
}

export default function CraftVideoCard({
  src,
  poster,
  indexLabel,
  eyebrow,
  title,
  caption,
  tone = 'dark',
}: CraftVideoCardProps) {
  const instanceId = useId();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hasStarted, setHasStarted] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [hasError, setHasError] = useState(false);

  const isDark = tone === 'dark';

  // Ensure only one weaving video plays at a time so mobile devices stay smooth
  useEffect(() => {
    const handleOtherVideoPlay = (event: Event) => {
      const custom = event as CustomEvent<string>;
      if (custom.detail !== instanceId && videoRef.current && !videoRef.current.paused) {
        videoRef.current.pause();
      }
    };
    window.addEventListener(ACTIVE_VIDEO_EVENT, handleOtherVideoPlay);
    return () => {
      window.removeEventListener(ACTIVE_VIDEO_EVENT, handleOtherVideoPlay);
    };
  }, [instanceId]);

  const handleStart = () => {
    setHasError(false);
    setHasStarted(true);
    setIsBuffering(true);
    window.dispatchEvent(new CustomEvent<string>(ACTIVE_VIDEO_EVENT, { detail: instanceId }));

    const el = videoRef.current;
    if (!el) return;
    el.muted = false;
    el.play().catch(() => {
      // Retry muted if browser policy blocks unmuted playback
      el.muted = true;
      void el.play().catch(() => {
        setIsBuffering(false);
      });
    });
  };

  const handleRetry = () => {
    const el = videoRef.current;
    setHasError(false);
    if (el) {
      el.load();
    }
    handleStart();
  };

  return (
    <article
      className={`group flex flex-col border transition-colors ${
        isDark
          ? 'bg-white/[0.04] border-tassar-raw/30 hover:border-tassar-deepGold/70'
          : 'bg-white border-tassar-raw/50 hover:border-tassar-earth'
      }`}
    >
      {/* Top editorial bar */}
      <div
        className={`flex items-center justify-between gap-3 px-4 py-3 border-b ${
          isDark ? 'border-white/10' : 'border-tassar-raw/30'
        }`}
      >
        <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.2em] min-w-0">
          <span
            className={`font-bold tabular-nums shrink-0 ${
              isDark ? 'text-tassar-deepGold' : 'text-tassar-madderRed'
            }`}
          >
            {indexLabel}
          </span>
          <span aria-hidden="true" className={isDark ? 'text-white/30' : 'text-neutral-400'}>
            ·
          </span>
          <span className={`truncate ${isDark ? 'text-tassar-raw' : 'text-neutral-600'}`}>
            {eyebrow}
          </span>
        </div>
        <span
          className={`text-[10px] font-mono uppercase tracking-widest shrink-0 ${
            isDark ? 'text-tassar-cream/60' : 'text-neutral-500'
          }`}
        >
          Video
        </span>
      </div>

      {/* 9:16 Vertical Video Frame */}
      <div className="p-3 sm:p-4">
        <div
          className={`relative w-full aspect-[9/16] overflow-hidden border bg-black ${
            isDark ? 'border-white/15' : 'border-tassar-raw/40'
          }`}
        >
          <video
            ref={videoRef}
            src={src}
            poster={poster}
            controls={hasStarted && !hasError}
            playsInline
            preload="none"
            aria-label={title}
            onPlay={() => {
              setHasStarted(true);
              window.dispatchEvent(
                new CustomEvent<string>(ACTIVE_VIDEO_EVENT, { detail: instanceId }),
              );
            }}
            onWaiting={() => setIsBuffering(true)}
            onCanPlay={() => setIsBuffering(false)}
            onPlaying={() => {
              setIsBuffering(false);
              setHasError(false);
            }}
            onError={() => {
              setIsBuffering(false);
              setHasError(true);
            }}
            className="w-full h-full object-cover"
          />

          {/* Poster + Play Button (zero video bytes downloaded until tapped) */}
          {!hasStarted && !hasError && (
            <button
              type="button"
              onClick={handleStart}
              aria-label={`Play video: ${title}`}
              className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-gradient-to-t from-black/70 via-black/25 to-black/20 hover:bg-black/35 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-tassar-deepGold"
            >
              <span className="w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-full bg-tassar-deepGold text-tassar-earth flex items-center justify-center shadow-xl group-hover:scale-105 transition-transform">
                <FiPlay aria-hidden="true" className="text-2xl ml-1 fill-current" />
              </span>
              <span className="mt-4 text-[11px] font-mono uppercase tracking-[0.22em] text-white/95 font-semibold">
                Tap to Watch
              </span>
            </button>
          )}

          {/* Subtle buffering indicator */}
          {hasStarted && isBuffering && !hasError && (
            <div
              aria-live="polite"
              className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/35"
            >
              <span className="inline-flex items-center gap-2 px-3 py-2 bg-black/75 text-tassar-cream text-[11px] font-mono uppercase tracking-wider border border-white/15">
                <FiLoader aria-hidden="true" className="animate-spin text-tassar-deepGold" />
                Loading
              </span>
            </div>
          )}

          {/* Clean retry state on network error */}
          {hasError && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-5 text-center bg-black/85 text-tassar-cream gap-3">
              <p className="text-xs leading-relaxed text-tassar-cream/85">
                Video could not load right now. Please check your connection and try again.
              </p>
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex min-h-[44px] items-center gap-2 px-4 py-2 bg-tassar-deepGold text-tassar-earth text-xs font-bold font-mono uppercase tracking-wider hover:bg-white transition-colors"
              >
                <FiRefreshCw aria-hidden="true" />
                Retry Video
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Caption */}
      <div className="px-4 pb-5 sm:px-5 mt-auto space-y-2 text-left">
        <h3
          className={`font-display text-lg sm:text-xl font-bold leading-snug ${
            isDark ? 'text-white' : 'text-neutral-900'
          }`}
        >
          {title}
        </h3>
        <p
          className={`text-xs sm:text-sm leading-relaxed ${
            isDark ? 'text-tassar-cream/80' : 'text-neutral-600'
          }`}
        >
          {caption}
        </p>
      </div>
    </article>
  );
}
