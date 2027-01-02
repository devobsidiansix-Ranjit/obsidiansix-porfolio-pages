'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { img, thumb, type Piece } from './work-data';

type Lenis = { stop: () => void; start: () => void };

// Full-screen viewer for documents and project pieces: arrows, swipe, keyboard and a thumbnail strip
export default function Reader({ title, pieces, start, onClose }: { title: string; pieces: Piece[]; start: number; onClose: () => void }) {
  const [at, setAt] = useState(start);
  const strip = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  const n = pieces.length;
  const go = (d: number) => setAt((v) => Math.min(n - 1, Math.max(0, v + d)));

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const lenis = (window as Window & { __lenis?: Lenis }).__lenis;
    const html = document.documentElement;
    lenis?.stop();
    html.style.overflow = 'hidden';
    dialog.current?.querySelector('button')?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current();
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'Tab') {
        const f = Array.from(dialog.current!.querySelectorAll<HTMLElement>('button:not(:disabled)'));
        const edge = e.shiftKey ? f[0] : f[f.length - 1];
        if (document.activeElement === edge) {
          e.preventDefault();
          (e.shiftKey ? f[f.length - 1] : f[0]).focus();
        }
      }
    };
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('keydown', key);
      html.style.overflow = '';
      lenis?.start();
      before?.focus({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const s = strip.current!;
    const t = s.children[at] as HTMLElement;
    s.scrollTo({ left: t.offsetLeft - s.clientWidth / 2 + t.clientWidth / 2, behavior: 'smooth' });
    if (pieces[at + 1]) new Image().src = img(pieces[at + 1].src);
  }, [at, pieces]);

  const down = useRef<number | null>(null);
  const arrow = 'absolute top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-[#19183A] text-xl text-white ring-1 ring-white/50 transition-opacity disabled:opacity-25 md:h-14 md:w-14';
  return createPortal(
    <div ref={dialog} role="dialog" aria-modal="true" aria-label={title} data-lenis-prevent className="br-reader fixed inset-0 z-[180] flex flex-col bg-[#0E0D24]/95 font-sans text-white">
      <div className="flex items-center justify-between gap-4 px-5 py-4 md:px-10">
        <div className="min-w-0">
          <p className="truncate text-base font-semibold md:text-lg">{title}</p>
          <p className="font-mono text-xs text-white/60" aria-live="polite">{pieces[at].label} · {at + 1} of {n}</p>
        </div>
        <button type="button" onClick={onClose} className="shrink-0 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#19183A]">Close</button>
      </div>
      <div
        className="relative min-h-0 flex-1 touch-pan-y px-3 md:px-28"
        onPointerDown={(e) => (down.current = e.clientX)}
        onPointerUp={(e) => {
          const d = down.current === null ? 0 : e.clientX - down.current;
          down.current = null;
          if (Math.abs(d) > 50) go(d < 0 ? 1 : -1);
        }}
      >
        <button type="button" aria-label="Previous" disabled={at === 0} onClick={() => go(-1)} className={`${arrow} left-3 md:left-8`}>←</button>
        <img key={at} src={img(pieces[at].src)} alt={`${title}, ${pieces[at].label}`} draggable={false} className="br-reader-img h-full w-full select-none object-contain" />
        <button type="button" aria-label="Next" disabled={at === n - 1} onClick={() => go(1)} className={`${arrow} right-3 md:right-8`}>→</button>
      </div>
      <div ref={strip} className="relative flex shrink-0 gap-2 overflow-x-auto px-5 py-4 [scrollbar-width:none] md:px-10">
        {pieces.map((p, i) => (
          <button key={p.src} type="button" aria-label={`Show ${p.label}, ${i + 1}`} aria-current={i === at} onClick={() => setAt(i)} className={`h-14 shrink-0 overflow-hidden rounded-md bg-white/10 transition-opacity md:h-16 ${i === at ? 'ring-2 ring-white' : 'opacity-50 hover:opacity-100'}`}>
            <img src={thumb(p.src)} alt="" loading="lazy" draggable={false} className="h-full w-auto" />
          </button>
        ))}
      </div>
    </div>,
    document.body,
  );
}
