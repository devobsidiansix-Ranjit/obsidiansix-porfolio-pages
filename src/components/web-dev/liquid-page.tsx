'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import type { LiquidJob, LiquidMaps } from './liquid-worker';

// The liquid ripple from the reference page (motionsites "liquid-ripple-agency"), bending the whole live page.
// Every mouse move drops a soft ripple that grows and fades; where ripples overlap the page swirls like water.
// The ripple shape, timing and strength are the reference's own. A worker computes how far each part of the page
// moves, and an SVG filter bends the live text, images and video with it.
// Desktop Chrome and Edge only: other browsers cannot bend live page content, so there the page stays as it is.

const LIFE = 2.6, FADE = 0.33, GROW = 0.9, D0 = 190, D1 = 600, MAX = 160, AMOUNT = 150; // as in the reference
const CELL = 4; // screen pixels per pixel of the displacement map
// An image holds only 256 steps, too coarse for big swirls and clean letter edges at once. So there are two maps:
// one for the whole range, and a finer one laid over it wherever pixels move less than this
const FINE = 64;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export default function LiquidPage() {
  const ref = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const ok = window.matchMedia('(pointer: fine) and (min-width: 1024px)').matches
      && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      && /Chrome\//.test(navigator.userAgent);
    if (!ok) return;
    const el = ref.current!;
    const filters = Array.from(svgRef.current!.querySelectorAll('filter'));
    const images = filters.map((f) => Array.from(f.querySelectorAll('feImage')));
    const bends = filters.map((f) => Array.from(f.querySelectorAll('feDisplacementMap')));
    const urls: string[][] = filters.map(() => []);
    const worker = new Worker(new URL('./liquid-worker.ts', import.meta.url));

    let w = 0;
    let h = 0;
    let scale = 1;
    const resize = () => {
      w = Math.ceil(window.innerWidth / CELL);
      h = Math.ceil(window.innerHeight / CELL);
      scale = Math.min(1.8, Math.max(0.45, Math.min(window.innerWidth / 1440, window.innerHeight / 900)));
      [...filters, ...images.flat()].forEach((n) => {
        n.setAttribute('width', String(w * CELL));
        n.setAttribute('height', String(h * CELL));
      });
      el.style.width = `${w * CELL}px`;
      el.style.height = `${h * CELL}px`;
    };
    resize();

    let ripples: { x: number; y: number; t: number; a: number }[] = [];
    let px = -99;
    let py = -99;
    let last = -99;
    let spin = 0;
    let slot = 0;
    let jobs = 0; // maps being computed or loaded. Two at once: the next is worked out while the last goes on screen
    let computing = false;
    let alive = true;

    // One ripple per pointer move over 1 px, at most 60 a second
    const move = (e: PointerEvent) => {
      const now = performance.now();
      if (e.pointerType !== 'mouse' || Math.hypot(e.clientX - px, e.clientY - py) <= 1 || now - last < 15) return;
      px = e.clientX;
      py = e.clientY;
      last = now;
      spin += 2.4;
      if (ripples.length >= MAX) ripples.shift();
      ripples.push({ x: px, y: py, t: now, a: spin });
    };

    const compute = () => {
      if (computing || jobs > 1 || !ripples.length) return;
      computing = true;
      jobs++;
      const now = performance.now();
      const data = new Float32Array(ripples.length * 5);
      ripples.forEach((r, i) => {
        const t = Math.max(0, now - r.t) / 1000;
        const radius = ((D1 - (D1 - D0) * Math.exp(-t / GROW)) / 2) * scale;
        data.set([r.x, r.y, radius, r.a + t * 0.5, Math.exp(-t / FADE) * (1 - smooth(LIFE - 0.6, LIFE, t)) * 0.5], i * 5);
      });
      const job: LiquidJob = { w, h, cell: CELL, amount: AMOUNT * scale, fine: FINE, ripples: data };
      worker.postMessage(job, [data.buffer]);
    };

    const tick = () => {
      if (!ripples.length || document.hidden) return;
      const now = performance.now();
      ripples = ripples.filter((r) => now - r.t < LIFE * 1000);
      if (ripples.length) compute();
      else el.style.display = 'none';
    };

    // Fill a filter that is off screen, then switch to it once its pictures are ready, so nothing flickers
    worker.onmessage = async ({ data }: MessageEvent<LiquidMaps>) => {
      computing = false;
      compute();
      slot = (slot + 1) % filters.length;
      const spare = slot;
      await Promise.all(data.urls.map((src) => {
        const img = new Image();
        img.src = src;
        return img.decode().catch(() => {});
      }));
      urls[spare].forEach((u) => URL.revokeObjectURL(u));
      urls[spare] = data.urls;
      data.urls.forEach((src, i) => {
        images[spare][i].setAttribute('href', src);
        bends[spare][i].setAttribute('scale', String(data.reaches[i] * 2));
      });
      await new Promise((r) => requestAnimationFrame(r));
      jobs--;
      if (!alive || !ripples.length) return;
      el.style.backdropFilter = `url(#wd-liquid-${spare})`;
      el.style.display = 'block';
    };

    gsap.ticker.add(tick);
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('resize', resize);
    return () => {
      alive = false;
      worker.terminate();
      urls.flat().forEach((u) => URL.revokeObjectURL(u));
      gsap.ticker.remove(tick);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <>
      <svg ref={svgRef} aria-hidden width="0" height="0" className="absolute">
        {[0, 1, 2].map((i) => (
          <filter key={i} id={`wd-liquid-${i}`} x="0" y="0" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
            <feImage x="0" y="0" preserveAspectRatio="none" result="map" />
            <feImage x="0" y="0" preserveAspectRatio="none" result="fineCells" />
            {/* Melt the map's cells together, so letter edges bend in clean curves */}
            <feGaussianBlur in="fineCells" stdDeviation={CELL * 0.6} result="fineMap" />
            <feDisplacementMap in="SourceGraphic" in2="map" scale="0" xChannelSelector="R" yChannelSelector="G" result="swirl" />
            <feDisplacementMap in="SourceGraphic" in2="fineMap" scale="0" xChannelSelector="R" yChannelSelector="G" result="fine" />
            {/* Blue becomes the mask; anything short of fully in range is left to the wide map */}
            <feColorMatrix in="fineMap" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 20 0 -19" result="mask" />
            <feComposite in="fine" in2="mask" operator="in" result="fineOnly" />
            <feComposite in="fineOnly" in2="swirl" operator="over" />
          </filter>
        ))}
      </svg>
      <div ref={ref} aria-hidden className="wd-liquid pointer-events-none fixed left-0 top-0 z-[200] hidden" />
    </>
  );
}
