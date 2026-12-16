'use client';

import { useEffect, useRef, useState } from 'react';

type FullscreenVideoPlayerProps = {
  open: boolean;
  src: string;
  poster?: string;
  thumbs: string[];
  title?: string;
  initialMuted?: boolean;
  onClose: () => void;
  onControlClick?: () => void;
};

export default function FullscreenVideoPlayer({
  open,
  src,
  poster,
  thumbs,
  title = 'Video player',
  initialMuted = false,
  onClose,
  onControlClick,
}: FullscreenVideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const closeTagElRef = useRef<HTMLDivElement>(null);
  const targetPosRef = useRef({ x: 0, y: 0, initialized: false });
  const currentPosRef = useRef({ x: 0, y: 0 });

  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(initialMuted);
  const [progress, setProgress] = useState(0);
  const [closeTagVisible, setCloseTagVisible] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPlaying(true);
    setMuted(initialMuted);
    setProgress(0);
    targetPosRef.current.initialized = false;
  }, [open, initialMuted, src]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    const lenis = (window as Window & { __lenis?: { stop: () => void; start: () => void } }).__lenis;
    lenis?.stop();
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      lenis?.start();
    };
  }, [open, onClose]);

  // Smooth 60fps lerped cursor tracking for the floating "close" pill
  useEffect(() => {
    if (!open) return;
    let raf = 0;
    const tick = () => {
      const target = targetPosRef.current;
      const cur = currentPosRef.current;
      cur.x += (target.x - cur.x) * 0.16;
      cur.y += (target.y - cur.y) * 0.16;
      if (closeTagElRef.current) {
        closeTagElRef.current.style.transform = `translate3d(${cur.x}px, ${cur.y}px, 0) translate(-50%, -150%)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [open]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      data-lenis-prevent
      onWheel={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
      onMouseMove={(e) => {
        if (!targetPosRef.current.initialized) {
          currentPosRef.current.x = e.clientX;
          currentPosRef.current.y = e.clientY;
          targetPosRef.current.initialized = true;
        }
        targetPosRef.current.x = e.clientX;
        targetPosRef.current.y = e.clientY;
        if (!closeTagVisible) setCloseTagVisible(true);
      }}
      onMouseLeave={() => setCloseTagVisible(false)}
      onClick={onClose}
      className="fixed inset-0 z-50 cursor-pointer bg-black"
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        autoPlay
        loop
        muted={muted}
        playsInline
        onTimeUpdate={(e) => {
          const v = e.currentTarget;
          if (v.duration > 0) setProgress(v.currentTime / v.duration);
        }}
        className="h-full w-full object-contain"
      />

      {/* Floating #21ffc0 green "close" cursor pill */}
      <div
        ref={closeTagElRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-40 hidden sm:block"
        style={{ willChange: 'transform' }}
      >
        <div
          className={`whitespace-nowrap rounded-[50px] bg-[#21ffc0] px-[16px] py-[8px] text-[24px] font-medium leading-none text-[#0a0a0a] shadow-xl transition-[transform,opacity] duration-300 ${
            closeTagVisible ? 'scale-100 opacity-100' : 'scale-0 opacity-0'
          }`}
          style={{ transitionTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)' }}
        >
          close
        </div>
      </div>

      {/* Mobile fallback close button */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        aria-label="Close video player"
        className="absolute right-4 top-4 z-50 flex h-11 w-11 items-center justify-center rounded-full bg-[#21ffc0] text-[#0a0a0a] shadow-lg sm:hidden"
      >
        ✕
      </button>

      {/* Bottom .controls white pill bar */}
      <div
        onClick={(e) => e.stopPropagation()}
        onMouseEnter={() => setCloseTagVisible(false)}
        className="controls pointer-events-none absolute bottom-[30px] left-0 right-0 z-50 flex items-center justify-center"
      >
        <div className="inner pointer-events-auto mx-[16px] flex items-center gap-[4px] rounded-[20px] bg-[#fafafa] p-[8px] shadow-2xl sm:mx-[20px] sm:p-[10px]">
          {/* Play / Pause circular dark button */}
          <button
            type="button"
            aria-label={playing ? 'Pause video' : 'Play video'}
            onClick={() => {
              onControlClick?.();
              const v = videoRef.current;
              if (!v) return;
              if (v.paused) {
                v.play().catch(() => {});
                setPlaying(true);
              } else {
                v.pause();
                setPlaying(false);
              }
            }}
            className="button group relative flex h-[40px] w-[40px] shrink-0 cursor-pointer items-center justify-center rounded-full text-[#fafafa] sm:h-[48px] sm:w-[48px]"
          >
            <span className="background absolute inset-0 rounded-full bg-[#0a0a0a] transition-transform duration-150 ease-out group-hover:scale-90" />
            {playing ? (
              <svg viewBox="0 0 24 24" className="relative h-4 w-4 fill-current">
                <rect x="6" y="5" width="4" height="14" rx="1" />
                <rect x="14" y="5" width="4" height="14" rx="1" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="relative ml-0.5 h-4 w-4 fill-current">
                <path d="M8 5.14v14l11-7-11-7z" />
              </svg>
            )}
          </button>

          {/* Mute / Unmute circular dark button */}
          <button
            type="button"
            aria-label={muted ? 'Unmute video' : 'Mute video'}
            onClick={() => {
              onControlClick?.();
              const nextMuted = !muted;
              setMuted(nextMuted);
              if (videoRef.current) videoRef.current.muted = nextMuted;
            }}
            className="button group relative flex h-[40px] w-[40px] shrink-0 cursor-pointer items-center justify-center rounded-full text-[#fafafa] sm:h-[48px] sm:w-[48px]"
          >
            <span className="background absolute inset-0 rounded-full bg-[#0a0a0a] transition-transform duration-150 ease-out group-hover:scale-90" />
            {muted ? (
              <svg
                viewBox="0 0 24 24"
                className="relative h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            ) : (
              <svg
                viewBox="0 0 24 24"
                className="relative h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </svg>
            )}
          </button>

          {/* 4-frame filmstrip progress scrubber */}
          <div
            role="slider"
            aria-label="Video timeline"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
            tabIndex={0}
            onClick={(e) => {
              const v = videoRef.current;
              if (!v || !v.duration) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
              v.currentTime = ratio * v.duration;
              setProgress(ratio);
            }}
            className="progress-thumbs relative ml-[8px] grid cursor-pointer grid-cols-4 overflow-hidden rounded-[10px] sm:ml-[12px]"
          >
            {thumbs.slice(0, 4).map((thumbSrc, idx) => (
              <div key={idx} className="thumb overflow-hidden">
                <img
                  src={thumbSrc}
                  alt=""
                  className="block h-[40px] w-[42px] object-cover object-center sm:h-[48px] sm:w-[74px]"
                />
              </div>
            ))}
            <div
              className="progress-overlay pointer-events-none absolute inset-0 origin-right border-l-[3px] border-[#fafafa] bg-[#0a0a0a]/60 transition-transform duration-200 ease-out"
              style={{ transform: `scaleX(${Math.max(0, 1 - progress)})` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
