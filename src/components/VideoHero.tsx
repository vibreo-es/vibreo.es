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

import { useState, type ReactNode } from 'react';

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

// A blocked autoplay or a missing clip should leave the artwork in place.
function HeroBackground({
  videoSrc,
  backgroundLayerClassName,
  fallbackClassName,
  fallbackMedia,
}: Pick<VideoHeroProps, 'videoSrc' | 'backgroundLayerClassName' | 'fallbackClassName' | 'fallbackMedia'>) {
  const [status, setStatus] = useState<'waiting' | 'playing' | 'failed'>('waiting');

  return (
    <>
      <div
        className={`${backgroundLayerClassName} overflow-hidden ${fallbackClassName} transition-opacity duration-700 ${
          status === 'playing' ? 'opacity-0' : 'opacity-100'
        }`}
        aria-hidden="true"
      >
        {fallbackMedia}
      </div>
      {videoSrc && status !== 'failed' && (
        <video
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          className={`${backgroundLayerClassName} object-cover transition-opacity duration-700 ${
            status === 'playing' ? 'opacity-100' : 'opacity-0'
          }`}
          aria-hidden="true"
          tabIndex={-1}
          onPlaying={() => setStatus('playing')}
          onError={() => setStatus('failed')}
          src={videoSrc}
        />
      )}
    </>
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
  return (
    <section
      aria-label={label}
      className={`relative ${allowOverflow ? 'overflow-visible' : 'overflow-hidden'} ${VIDEO_HERO_BOTTOM_FADE_CLASS} ${className}`}
    >
      <HeroBackground
        key={videoSrc}
        videoSrc={videoSrc}
        backgroundLayerClassName={backgroundLayerClassName}
        fallbackClassName={fallbackClassName}
        fallbackMedia={fallbackMedia}
      />

      {/* ── Dark gradient overlay, shared by video and placeholder states ── */}
      <div
        className={`${backgroundLayerClassName} ${overlayClassName} pointer-events-none`}
        aria-hidden="true"
      />

      {/* ── Content ───────────────────────────────────────────── */}
      <div className="relative z-10">{children}</div>
    </section>
  );
}
