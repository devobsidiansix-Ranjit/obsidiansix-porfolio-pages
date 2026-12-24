'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { PRINT_CLUSTER, PRINT_PIECES, type PrintPiece } from '@/lib/graphic-design-showcase';
import type { WorkGalleryItem } from '@/components/graphic-design/works-gallery-3d';
import BillboardScene from '@/components/graphic-design/billboard-scene';

gsap.registerPlugin(ScrollTrigger);

type Props = { onSelect: (item: WorkGalleryItem) => void };

// Static class names so Tailwind keeps them
const LG_SPAN: Record<PrintPiece['span'], string> = {
  2: 'lg:col-span-2',
  3: 'lg:col-span-3',
  4: 'lg:col-span-4',
  6: 'lg:col-span-6',
  8: 'lg:col-span-8',
  9: 'lg:col-span-9',
};
const span = (p: PrintPiece) => `${p.w / p.h >= 1.5 ? 'sm:col-span-12' : 'sm:col-span-6'} ${LG_SPAN[p.span]}`;

/**
 * Web & print work on a proofing wall. Web pieces sit in a browser frame, print pieces are pinned
 * paper proofs. Hovering a piece with a mouse shows a close-up loupe of the full-size file, so the
 * small type and finishing details can be read; clicking opens the full viewer.
 */
export default function PrintBoard({ onSelect }: Props) {
  const boardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const board = boardRef.current;
    if (!board || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-piece]').forEach((el, i) => {
        gsap.fromTo(
          el,
          { y: 34, rotation: i % 2 ? 1.6 : -1.6, autoAlpha: 0 },
          {
            y: 0,
            rotation: 0,
            autoAlpha: 1,
            duration: 0.8,
            ease: 'power3.out',
            scrollTrigger: { trigger: el, start: 'top 92%', once: true },
          }
        );
      });
    }, board);
    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={boardRef}
      className="gd-grain relative -mx-5 rounded-none bg-[#F5F5F5] px-5 py-10 text-[#1B1B1B] sm:-mx-0 sm:rounded-[1.25rem] sm:px-8 sm:py-12 lg:px-12 lg:py-16"
    >
      <div className="grid grid-cols-1 items-start gap-x-6 gap-y-12 sm:grid-cols-12 lg:gap-x-10 lg:gap-y-16">
        {PRINT_PIECES.map((p) => (
          <figure key={p.artwork.id} data-piece className={`col-span-1 ${span(p)}`}>
            {p.medium === 'web' ? (
              <BrowserFrame piece={p} onOpen={() => onSelect({ cluster: PRINT_CLUSTER, artwork: p.artwork })} />
            ) : p.medium === 'billboard' ? (
              <BillboardScene piece={p} onOpen={() => onSelect({ cluster: PRINT_CLUSTER, artwork: p.artwork })} />
            ) : (
              <PaperProof piece={p} onOpen={() => onSelect({ cluster: PRINT_CLUSTER, artwork: p.artwork })} />
            )}
            <figcaption className="mt-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <span className="text-sm font-medium tracking-[-0.01em]">{p.client}</span>
              <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#5D5D5D]">
                {p.format} · {p.medium}
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

function BrowserFrame({ piece, onOpen }: { piece: PrintPiece; onOpen: () => void }) {
  return (
    <div className="overflow-hidden rounded-[10px] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.08),0_18px_40px_-18px_rgba(25,24,58,0.35)] ring-1 ring-black/5">
      <div className="flex items-center gap-1.5 border-b border-black/5 bg-[#F5F5F5] px-3 py-2" aria-hidden="true">
        <span className="h-2 w-2 rounded-full bg-[#1B1B1B]/15" />
        <span className="h-2 w-2 rounded-full bg-[#1B1B1B]/15" />
        <span className="h-2 w-2 rounded-full bg-[#1B1B1B]/15" />
        <span className="ml-3 h-4 flex-1 rounded-full bg-white" />
      </div>
      <Loupe piece={piece} onOpen={onOpen} />
    </div>
  );
}

function PaperProof({ piece, onOpen }: { piece: PrintPiece; onOpen: () => void }) {
  return (
    <div className="relative">
      {/* masking tape */}
      <span
        aria-hidden="true"
        className="absolute -top-2.5 left-1/2 z-10 h-5 w-16 -translate-x-1/2 -rotate-2 bg-[#cfe3f2]/85 shadow-sm"
      />
      <div className="bg-white p-2 shadow-[0_1px_1px_rgba(0,0,0,0.06),0_14px_30px_-14px_rgba(0,0,0,0.35)] sm:p-2.5">
        <Loupe piece={piece} onOpen={onOpen} />
      </div>
    </div>
  );
}

/** The artwork itself, with a magnifier that follows a mouse pointer */
function Loupe({ piece, onOpen }: { piece: PrintPiece; onOpen: () => void }) {
  const [lens, setLens] = useState<{ x: number; y: number; bx: number; by: number; bw: number; bh: number } | null>(null);
  const src = piece.artwork.fullSrc ?? piece.artwork.imageSrc;
  const ZOOM = 2.4;
  const SIZE = 168;

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Open ${piece.client} ${piece.format} full size`}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return;
        const r = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        // cap the close-up at the file's own pixel density so it never shows upscaled blur
        const zoom = Math.min(ZOOM, Math.max(1.2, piece.w / r.width));
        const bw = r.width * zoom;
        const bh = r.height * zoom;
        setLens({ x, y, bw, bh, bx: -(x * zoom - SIZE / 2), by: -(y * zoom - SIZE / 2) });
      }}
      onPointerLeave={() => setLens(null)}
      className="relative block w-full cursor-zoom-in overflow-hidden"
      style={{ aspectRatio: `${piece.w} / ${piece.h}` }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={`${piece.client}, ${piece.format}`} loading="lazy" draggable={false} className="h-full w-full object-contain" />
      {lens && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute z-10 rounded-full border-2 border-white shadow-[0_10px_30px_rgba(0,0,0,0.35)]"
          style={{
            width: SIZE,
            height: SIZE,
            left: lens.x - SIZE / 2,
            top: lens.y - SIZE / 2,
            backgroundImage: `url(${src})`,
            backgroundRepeat: 'no-repeat',
            backgroundSize: `${lens.bw}px ${lens.bh}px`,
            backgroundPosition: `${lens.bx}px ${lens.by}px`,
          }}
        />
      )}
    </button>
  );
}
