import { useEffect, useRef, type RefObject } from 'react';
import gsap from 'gsap';

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
export const out3 = (u: number) => 1 - Math.pow(1 - u, 3);

// Calls back with the section's position whenever it moves while on (or near) screen.
// These sections use CSS sticky rather than GSAP pins: no pin spacers, and nothing to re-measure on phones.
// scrolled: px scrolled past the section's top (negative while it is still arriving); vh: viewport height.
export function useSectionScroll(ref: RefObject<HTMLElement | null>, cb: (s: { scrolled: number; height: number; vh: number }) => void) {
  const fn = useRef(cb);
  fn.current = cb;
  useEffect(() => {
    const el = ref.current!;
    let visible = false;
    let key = '';
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { rootMargin: '30% 0px' });
    io.observe(el);
    const tick = () => {
      if (!visible) return;
      const r = el.getBoundingClientRect();
      const k = `${r.top.toFixed(1)}|${r.height}|${r.width}`;
      if (k === key) return;
      key = k;
      fn.current({ scrolled: -r.top, height: r.height, vh: window.innerHeight });
    };
    gsap.ticker.add(tick);
    return () => {
      io.disconnect();
      gsap.ticker.remove(tick);
    };
  }, [ref]);
}

// Sections that sit on the page like a sheet laid over the one before
export const SHEET = 'relative z-[1] -mt-10 rounded-t-[2.5rem]';
export const LABEL = 'mb-5 font-mono text-[11px] font-medium uppercase tracking-[0.22em] md:text-xs';
export const H2 = 'font-display text-[9vw] font-black uppercase leading-[1.12] tracking-[-0.03em] md:text-[3.6vw]';
export const ACCENT = 'font-serif font-normal normal-case italic';
