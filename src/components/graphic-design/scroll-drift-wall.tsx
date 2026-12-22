'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MIXED_CLUSTER, MIXED_GRAPHICS, type ShowcaseItem } from '@/lib/graphic-design-showcase';
import type { WorkGalleryItem } from '@/components/graphic-design/works-gallery-3d';

gsap.registerPlugin(ScrollTrigger);

type Props = { onSelect: (item: WorkGalleryItem) => void };

const TILE_H = 'min(46svh, 420px, calc(58vw * 4 / 3))';

/**
 * A mixed bag of topical posts as two continuous rows that drift in opposite directions,
 * driven only by the page scroll: stop scrolling and they stop, so every post can be read.
 * Each row travels exactly far enough for all of its posts to pass through the screen.
 * Reduced motion: two rows that scroll sideways by hand.
 */
export default function ScrollDriftWall({ onSelect }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const rows = [MIXED_GRAPHICS.slice(0, 9), MIXED_GRAPHICS.slice(9)];

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-row]').forEach((row, i) => {
        const travel = () => Math.max(0, row.scrollWidth - wrap.clientWidth);
        const forward = i % 2 === 0;
        gsap.fromTo(
          row,
          { x: () => (forward ? 0 : -travel()) },
          {
            x: () => (forward ? -travel() : 0),
            ease: 'none',
            scrollTrigger: { trigger: wrap, start: 'top bottom', end: 'bottom top', scrub: 0.8, invalidateOnRefresh: true },
          }
        );
      });
    }, wrap);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={wrapRef} className="-mx-5 flex flex-col gap-4 overflow-hidden py-6 sm:-mx-10 sm:gap-6">
      {rows.map((row, r) => (
        <div key={r} className="gd-no-scrollbar overflow-x-auto motion-safe:overflow-visible">
          <div data-row className="flex w-max gap-4 px-5 will-change-transform sm:gap-6 sm:px-10">
            {row.map((g) => (
              <Tile key={g.artwork.id} item={g} onOpen={() => onSelect({ cluster: MIXED_CLUSTER, artwork: g.artwork })} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function Tile({ item, onOpen }: { item: ShowcaseItem; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Open ${item.artwork.label} full size`}
      className="group relative shrink-0 overflow-hidden rounded-[10px] bg-white/5 ring-1 ring-white/10"
      style={{ height: TILE_H, aspectRatio: `${item.w} / ${item.h}` }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={item.artwork.fullSrc}
        alt={item.artwork.label}
        loading="lazy"
        draggable={false}
        className="h-full w-full object-contain transition-transform duration-700 ease-out group-hover:scale-[1.04]"
      />
      <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
    </button>
  );
}
