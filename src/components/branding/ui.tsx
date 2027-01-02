'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';

const BLUE = '#0070B8';

// Text that re-animates letter by letter whenever it changes
export function Swap({ text, className = '' }: { text: string; className?: string }) {
  let n = 0;
  return (
    <span className={`block overflow-hidden pb-[0.12em] ${className}`} aria-live="polite">
      <span key={text} className="block">
        {text.split(' ').map((w, wi) => (
          <span key={wi} className="inline-block whitespace-nowrap">
            {w.split('').map((ch) => (
              <span key={n} className="br-swap-ch inline-block" style={{ animationDelay: `${n++ * 18}ms` }}>{ch}</span>
            ))}
            {' '}
          </span>
        ))}
      </span>
    </span>
  );
}

// Cursor: a ring that trails the pointer and fills with a label over [data-cursor] elements
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return;
    const el = ref.current!;
    document.documentElement.classList.add('br-cursor-on');
    gsap.set(el, { xPercent: -50, yPercent: -50, opacity: 0 });
    const x = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power3' });
    const y = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power3' });
    let label = '';
    let under: HTMLElement | null = null;
    const move = (e: PointerEvent) => {
      x(e.clientX);
      y(e.clientY);
      under = e.target as HTMLElement;
      relabel();
      gsap.to(el, { opacity: 1, duration: 0.3 });
    };
    const relabel = () => {
      const t = under?.closest?.('[data-cursor], a, button') as HTMLElement | null;
      const next = t ? t.dataset.cursor ?? '·' : '';
      if (next !== label) {
        label = next;
        if (labelRef.current) labelRef.current.textContent = next === '·' ? '' : next;
        const size = next ? (next === '·' ? 46 : 96) : 18;
        gsap.to(el, {
          width: size, height: size,
          backgroundColor: next && next !== '·' ? BLUE : 'rgba(0, 112, 184,0)',
          borderColor: next && next !== '·' ? 'rgba(0, 112, 184,0)' : BLUE,
          duration: 0.45, ease: 'expo.out',
        });
      }
    };
    const leave = () => gsap.to(el, { opacity: 0, duration: 0.3 });
    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerleave', leave);
    window.addEventListener('br-cursor', relabel);
    return () => {
      document.documentElement.classList.remove('br-cursor-on');
      window.removeEventListener('pointermove', move);
      document.removeEventListener('pointerleave', leave);
      window.removeEventListener('br-cursor', relabel);
    };
  }, []);
  return (
    <div ref={ref} aria-hidden className="pointer-events-none fixed left-0 top-0 z-[200] hidden h-[18px] w-[18px] items-center justify-center rounded-full border-[1.5px] border-[#0070B8] font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-white [@media(pointer:fine)]:flex">
      <span ref={labelRef} />
    </div>
  );
}
