'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { CAROUSEL_CLUSTER, CAROUSEL_SETS, type CarouselSlide } from '@/lib/graphic-design-showcase';
import type { WorkGalleryItem } from '@/components/graphic-design/works-gallery-3d';

type Props = { onSelect: (item: WorkGalleryItem) => void };

// Strip height: tall enough to read, never wider than the phone screen for a 4:5 slide
const STRIP_H = 'min(64svh, 640px, calc(86vw * 1.25))';

/**
 * Instagram carousels shown the way they are designed: one post at a time, every slide in order
 * on one horizontal strip. Connected designs sit edge to edge so the artwork flows across the seams.
 * Native horizontal scrolling (trackpad, touch swipe), mouse drag, arrow buttons and arrow keys.
 * Nothing moves on its own.
 */
export default function CarouselStoryStrip({ onSelect }: Props) {
  const [setId, setSetId] = useState(CAROUSEL_SETS[0].id);
  const [progress, setProgress] = useState(0);
  const [current, setCurrent] = useState(0);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef({ active: false, moved: false, x: 0, left: 0 });

  const set = CAROUSEL_SETS.find((s) => s.id === setId) ?? CAROUSEL_SETS[0];
  const slideCount = set.panorama ? estimatePanoramaSlides(set.slides[0]) : set.slides.length;

  const measure = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setProgress(max > 0 ? el.scrollLeft / max : 0);
    // the slide whose left edge is nearest the strip's left edge
    const track = trackRef.current;
    const slideW = track ? track.scrollWidth / slideCount : el.clientWidth;
    const atEnd = max > 0 && el.scrollLeft >= max - 2;
    setCurrent(atEnd ? slideCount - 1 : Math.min(slideCount - 1, Math.round(el.scrollLeft / slideW)));
  }, [slideCount]);

  // New post: back to the first slide, fade the strip in
  useEffect(() => {
    const el = scrollerRef.current;
    if (el) el.scrollLeft = 0;
    measure();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (trackRef.current && !reduced) {
      gsap.fromTo(trackRef.current, { autoAlpha: 0, x: 40 }, { autoAlpha: 1, x: 0, duration: 0.55, ease: 'power3.out' });
    }
  }, [setId, measure]);

  useEffect(() => {
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure]);

  const step = (dir: 1 | -1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const track = trackRef.current;
    const slideW = track ? track.scrollWidth / slideCount : el.clientWidth * 0.8;
    el.scrollTo({ left: Math.max(0, (current + dir) * slideW), behavior: 'smooth' });
  };

  // Mouse drag (touch and trackpads already scroll natively)
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || !scrollerRef.current) return;
    dragRef.current = { active: true, moved: false, x: e.clientX, left: scrollerRef.current.scrollLeft };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d.active || !scrollerRef.current) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 4) {
      if (!d.moved) scrollerRef.current.setPointerCapture(e.pointerId);
      d.moved = true;
    }
    scrollerRef.current.scrollLeft = d.left - dx;
  };
  const endDrag = () => {
    dragRef.current.active = false;
  };

  const open = (s: CarouselSlide) => {
    if (dragRef.current.moved) {
      dragRef.current.moved = false;
      return;
    }
    onSelect({ cluster: CAROUSEL_CLUSTER, artwork: s.artwork });
  };

  return (
    <div>
      {/* post index */}
      <div className="gd-no-scrollbar -mx-5 mb-6 flex gap-2 overflow-x-auto px-5 sm:-mx-10 sm:px-10">
        {CAROUSEL_SETS.map((s) => {
          const on = s.id === setId;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setSetId(s.id)}
              aria-pressed={on}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 font-mono text-[10px] tracking-[0.08em] transition-colors ${on ? 'border-transparent bg-white text-[#1B1B1B]' : 'border-white/15 text-white/60 hover:text-white'}`}
            >
              {s.client.toUpperCase()} · {s.panorama ? 'PANORAMA' : `${s.slides.length} SLIDES`}
            </button>
          );
        })}
      </div>

      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] tracking-[0.14em] text-white/50">{set.client.toUpperCase()}</p>
          <p className="mt-1 max-w-2xl text-xl font-medium leading-tight tracking-[-0.02em] text-white sm:text-2xl">
            {set.title}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] tabular-nums tracking-[0.1em] text-white/60" aria-live="polite">
            {String(current + 1).padStart(2, '0')} / {String(slideCount).padStart(2, '0')}
          </span>
          {([-1, 1] as const).map((dir) => (
            <button
              key={dir}
              type="button"
              onClick={() => step(dir)}
              aria-label={dir < 0 ? 'Previous slide' : 'Next slide'}
              className="grid h-10 w-10 place-items-center rounded-full border border-white/20 text-white transition-colors hover:border-transparent hover:bg-white hover:text-[#1B1B1B]"
            >
              <span aria-hidden="true">{dir < 0 ? '←' : '→'}</span>
            </button>
          ))}
        </div>
      </div>

      {/* the strip */}
      <div
        ref={scrollerRef}
        role="region"
        aria-label={`${set.client}: ${set.title}. Scroll sideways to read every slide.`}
        tabIndex={0}
        onScroll={measure}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
          if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={endDrag}
        className={`gd-no-scrollbar -mx-5 cursor-grab overflow-x-auto overscroll-x-contain px-5 outline-none active:cursor-grabbing focus-visible:ring-1 focus-visible:ring-white/40 sm:-mx-10 sm:px-10 ${set.panorama || set.seamless ? '' : 'snap-x snap-proximity'}`}
      >
        {/* fixed height so switching to a shorter panorama never shifts the page below */}
        <div className="flex items-center" style={{ minHeight: STRIP_H }}>
        <div ref={trackRef} className={`flex w-max ${set.seamless ? 'gap-0' : 'gap-2 sm:gap-3'}`}>
          {set.slides.map((s, i) => {
            // never upscale past the file's own pixels (the panoramas are small files)
            const height = set.panorama ? `min(${STRIP_H}, ${s.h}px)` : STRIP_H;
            const isFirst = i === 0;
            const isLast = i === set.slides.length - 1;
            const radius = set.seamless
              ? `${isFirst ? '10px' : '0'} ${isLast ? '10px' : '0'} ${isLast ? '10px' : '0'} ${isFirst ? '10px' : '0'}`
              : '10px';
            return (
              <button
                key={s.artwork.id}
                type="button"
                onClick={() => open(s)}
                aria-label={`Open slide ${i + 1} of ${set.title}`}
                className="relative shrink-0 snap-start overflow-hidden bg-white/5"
                style={{ height, aspectRatio: `${s.w} / ${s.h}`, borderRadius: radius }}
              >
                {s.artwork.previewSrc ? (
                  <video
                    src={s.artwork.previewSrc}
                    poster={s.artwork.fullSrc}
                    muted
                    loop
                    playsInline
                    autoPlay
                    className="pointer-events-none h-full w-full object-contain"
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={s.artwork.fullSrc}
                    alt={`${set.client}, ${set.title}, slide ${i + 1}`}
                    loading={i < 3 ? 'eager' : 'lazy'}
                    draggable={false}
                    className="pointer-events-none h-full w-full select-none object-contain"
                  />
                )}
              </button>
            );
          })}
        </div>
        </div>
      </div>

      {/* progress, Instagram style */}
      <div className="mt-5 flex items-center gap-4">
        <div className="relative h-px flex-1 bg-white/15">
          <div className="absolute inset-y-0 left-0 bg-white" style={{ width: `${Math.max(4, progress * 100)}%` }} />
        </div>
        <div className="flex gap-1.5" aria-hidden="true">
          {Array.from({ length: Math.min(slideCount, 12) }, (_, i) => (
            <span key={i} className={`h-1.5 w-1.5 rounded-full transition-colors ${i === current ? 'bg-[#5fb3e6]' : 'bg-white/25'}`} />
          ))}
        </div>
      </div>
      <p className="mt-3 font-mono text-[10px] tracking-[0.1em] text-white/40">
        <span className="hidden sm:inline">DRAG, SCROLL SIDEWAYS OR USE ← → · CLICK A SLIDE TO VIEW IT FULL SIZE</span>
        <span className="sm:hidden">SWIPE TO READ · TAP A SLIDE TO VIEW IT FULL SIZE</span>
      </p>
    </div>
  );
}

/** A panorama file holds square-ish slides side by side; count them from its proportions. */
function estimatePanoramaSlides(s: CarouselSlide) {
  return Math.max(1, Math.round(s.w / (s.h * 0.8)));
}
