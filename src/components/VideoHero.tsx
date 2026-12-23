'use client';

/**
 * VideoHero — Reusable video background hero component.
 *
 * Shows a looping, muted, autoplaying video as an ambient background.
 * Falls back gracefully to a gradient if no video is provided or if the
 * browser can't play the video.
 *
 * Usage:
 *   <VideoHero videoSrc="/videos/hero-babydoll.mp4">
 *     <h1>Your overlay content</h1>
 *   </VideoHero>
 */

import { useRef, useState, useEffect, type ReactNode } from 'react';
import { Play, X } from 'lucide-react';

export const VIDEO_HERO_BOTTOM_FADE_CLASS = "after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:z-[5] after:h-36 after:bg-gradient-to-b after:from-transparent after:via-zinc-950/75 after:to-zinc-950 after:content-[''] md:after:h-48";

interface VideoHeroProps {
  /** Path to the MP4 video file (relative to /public, e.g. "/videos/hero-babydoll.mp4") */
  videoSrc?: string | null;
  /**
   * Tailwind gradient classes for the dark overlay between video and content.
   * Defaults to a standard dark-to-transparent gradient.
   */
  overlayClassName?: string;
  /**
   * Fallback background classes applied when no video is present or video fails.
   * Defaults to a dark zinc gradient matching the HeroSpotlight component.
   */
  fallbackClassName?: string;
  /** Overlay content rendered on top of the video */
  children?: ReactNode;
  /** Media rendered behind content when the video is absent, loading, or failed */
  fallbackMedia?: ReactNode;
  /** Extra classes applied to the outer wrapper */
  className?: string;
  /** Classes applied to the non-layout background media layers */
  backgroundLayerClassName?: string;
  /** Allow popovers inside the hero to escape the section bounds */
  allowOverflow?: boolean;
  /** aria-label for the section element */
  label?: string;
}

// Keep the source tied to this exact track. Never substitute a different song
// by the same artist when the MP4 is missing or cannot be decoded.
function SourcePlayer({ videoId }: { videoId: string }) {
  const [open, setOpen] = useState(false);
  const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;

  return (
    <div className="relative z-10 mx-auto max-w-3xl px-4 pb-5">
      {open ? (
        <div className="overflow-hidden rounded-xl border border-zinc-800 bg-black">
          <div className="flex items-center justify-between px-4 py-2 text-sm text-zinc-200">
            <a href={watchUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">
              Open on YouTube
            </a>
            <button type="button" aria-label="Close video" className="rounded-full p-2 hover:bg-zinc-800"
              onClick={() => setOpen(false)}>
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <iframe
            title="YouTube music video"
            className="aspect-video min-h-[200px] w-full border-0"
            src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&playsinline=1`}
            referrerPolicy="strict-origin-when-cross-origin"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        </div>
      ) : (
        <button type="button" onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/50 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800">
          <Play size={15} fill="currentColor" aria-hidden="true" /> Watch on YouTube
        </button>
      )}
    </div>
  );
}

export function VideoHero({
  videoSrc,
  overlayClassName = 'bg-gradient-to-b from-black/60 via-black/40 to-zinc-950',
  fallbackClassName = 'bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-800',
  children,
  fallbackMedia,
  className = '',
  backgroundLayerClassName = 'absolute inset-0 h-full w-full',
  allowOverflow = false,
  label,
}: VideoHeroProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoStatus, setVideoStatus] = useState<{
    src: string | null;
    failed: boolean;
    ready: boolean;
  }>({ src: null, failed: false, ready: false });

  const currentVideoSrc = videoSrc ?? null;
  const statusMatchesCurrentSrc = videoStatus.src === currentVideoSrc;
  const videoFailed = statusMatchesCurrentSrc ? videoStatus.failed : false;
  const videoReady = statusMatchesCurrentSrc ? videoStatus.ready : false;

  // Fade the video in once it's loaded enough to play
  useEffect(() => {
    if (!currentVideoSrc) return;
    const vid = videoRef.current;
    if (!vid) return;

    const handleReady = () => {
      setVideoStatus({ src: currentVideoSrc, failed: false, ready: true });
      vid.play().catch(() => {}); // Ensure play starts
    };
    const handleError = () => setVideoStatus({ src: currentVideoSrc, failed: true, ready: false });

    vid.addEventListener('canplaythrough', handleReady);
    vid.addEventListener('loadeddata', handleReady);
    vid.addEventListener('error', handleError);

    // If already ready (e.g. hot reload), update on the next frame to avoid
    // cascading a synchronous render from inside the effect body.
    let readyFrame: number | null = null;
    if (vid.error) {
      readyFrame = requestAnimationFrame(handleError);
    } else if (vid.readyState >= 3) {
      readyFrame = requestAnimationFrame(handleReady);
    }

    return () => {
      if (readyFrame !== null) cancelAnimationFrame(readyFrame);
      vid.removeEventListener('canplaythrough', handleReady);
      vid.removeEventListener('loadeddata', handleReady);
      vid.removeEventListener('error', handleError);
    };
  }, [currentVideoSrc]);

  const hasVideo = !!videoSrc && !videoFailed;
  const sourceId = videoFailed && videoSrc
    ? /^\/api-proxy\/hero-video\/[A-Za-z0-9]+\?v=([A-Za-z0-9_-]{11})$/.exec(videoSrc)?.[1]
    : undefined;

  return (
    <section
      aria-label={label}
      className={`relative ${allowOverflow ? 'overflow-visible' : 'overflow-hidden'} ${VIDEO_HERO_BOTTOM_FADE_CLASS} ${className}`}
    >
      {/* ── Background layer ──────────────────────────────────── */}
      {/* Fallback gradient — always rendered, hidden by video once ready */}
      <div
        className={`${backgroundLayerClassName} overflow-hidden ${fallbackClassName} transition-opacity duration-700 ${
          hasVideo && videoReady ? 'opacity-0' : 'opacity-100'
        }`}
        aria-hidden="true"
      >
        {fallbackMedia}
      </div>

      {/* Video background */}
      {hasVideo && (
        <video
          ref={videoRef}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          className={`${backgroundLayerClassName} object-cover transition-opacity duration-700 ${
            videoReady ? 'opacity-100' : 'opacity-0'
          }`}
          aria-hidden="true"
          tabIndex={-1}
          src={videoSrc!}
        />
      )}

      {/* ── Dark gradient overlay, shared by video and placeholder states ── */}
      <div
        className={`${backgroundLayerClassName} ${overlayClassName} pointer-events-none`}
        aria-hidden="true"
      />

      {/* ── Content ───────────────────────────────────────────── */}
      <div className="relative z-10">{children}</div>
      {sourceId && <SourcePlayer key={sourceId} videoId={sourceId} />}
    </section>
  );
}
