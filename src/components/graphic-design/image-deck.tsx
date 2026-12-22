'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { IMAGE_CLUSTER, IMAGE_CREATIVES } from '@/lib/graphic-design-showcase';
import type { WorkGalleryItem } from '@/components/graphic-design/works-gallery-3d';

gsap.registerPlugin(ScrollTrigger);

type Props = { onSelect: (item: WorkGalleryItem) => void };

/**
 * Photo-led social creatives arrive as one stacked deck, like prints dropped on a table,
 * and deal out into a readable grid as the section scrolls up. The motion is tied to scroll,
 * so it can be paused or reversed at any point, and it ends on a plain grid.
 */
export default function ImageDeck({ onSelect }: Props) {
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>('[data-deck]');
      const n = cards.length;
      // offset from each card's grid slot to the centre of the grid
      const toCentre = (el: HTMLElement, axis: 'x' | 'y') => {
        const g = grid.getBoundingClientRect();
        const r = el.getBoundingClientRect();
        // remove any transform already applied so we measure the grid slot itself
        const tx = Number(gsap.getProperty(el, axis)) || 0;
        return axis === 'x'
          ? g.left + g.width / 2 - (r.left + r.width / 2 - tx)
          : g.top + Math.min(g.height, window.innerHeight * 0.9) / 2 - (r.top + r.height / 2 - tx);
      };

      // one tween per card (a staggered fromTo only renders the first card's start state);
      // later cards leave the deck slightly later, so the deal reads as one card after another
      cards.forEach((el, i) => {
        gsap.fromTo(
          el,
          {
            x: () => toCentre(el, 'x'),
            y: () => toCentre(el, 'y'),
            rotation: (i - (n - 1) / 2) * 5,
            scale: 0.82,
          },
          {
            x: 0,
            y: 0,
            rotation: 0,
            scale: 1,
            ease: 'power2.inOut',
            immediateRender: true,
            scrollTrigger: {
              trigger: grid,
              start: `top ${78 - i * 3}%`,
              end: `center ${58 - i * 3}%`,
              scrub: 0.6,
              invalidateOnRefresh: true,
            },
          }
        );
      });
    }, grid);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={gridRef} className="relative mx-auto grid max-w-6xl grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3 lg:gap-8">
      {IMAGE_CREATIVES.map((c, i) => (
        <button
          key={c.artwork.id}
          type="button"
          data-deck
          onClick={() => onSelect({ cluster: IMAGE_CLUSTER, artwork: c.artwork })}
          aria-label={`Open ${c.client} image creative full size`}
          className="group relative block self-center overflow-hidden rounded-[10px] bg-white p-1.5 shadow-[0_30px_60px_-28px_rgba(0,0,0,0.8)] sm:p-2"
          style={{ zIndex: IMAGE_CREATIVES.length - i }}
        >
          <span className="block overflow-hidden rounded-[6px]" style={{ aspectRatio: `${c.w} / ${c.h}` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={c.artwork.fullSrc}
              alt={`${c.client} image creative`}
              loading="lazy"
              draggable={false}
              className="h-full w-full object-contain transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
          </span>
          <span className="flex items-center justify-between px-1 pb-0.5 pt-2 font-mono text-[9px] tracking-[0.12em] text-[#5D5D5D]">
            <span>{c.client.toUpperCase()}</span>
            <span>{String(i + 1).padStart(2, '0')}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
