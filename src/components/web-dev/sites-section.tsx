'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { SITES, TECHS, type Site, type Tech } from './sites-data';

// One website: a browser frame playing its scroll loop. The video loads and plays only while the card is on screen.
function SiteCard({ site, copy, big }: { site: Site; copy: boolean; big: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = videoRef.current!;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    v.muted = true;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        if (!v.src) v.src = `/websites/${site.id}.mp4`;
        v.play().catch(() => {});
      } else v.pause();
    }, { threshold: 0.5 });
    io.observe(v);
    return () => io.disconnect();
  }, [site.id]);

  return (
    <a
      href={site.url}
      target="_blank"
      rel="noopener noreferrer"
      draggable={false}
      aria-label={copy ? undefined : `${site.name}, ${site.niche}, built with ${site.tech}. Opens in a new tab`}
      aria-hidden={copy || undefined}
      tabIndex={copy ? -1 : undefined}
      className={`wd-site group block shrink-0 select-none ${big ? 'w-[72vw] md:w-[44vw]' : 'w-[72vw] md:w-[27vw]'}`}
    >
      <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-white/15 transition-transform duration-500 ease-out group-hover:-translate-y-1.5">
        <div className="flex h-9 items-center gap-1.5 px-4">
          {[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 rounded-full bg-[#19183A]/15" />)}
          <span className="ml-3 truncate text-xs text-[#19183A]/60">{new URL(site.url).hostname.replace('www.', '')}</span>
        </div>
        <div className="relative aspect-[16/10] bg-[#19183A]/5">
          <img src={`/websites/${site.id}.webp`} alt="" loading="lazy" draggable={false} className="absolute inset-0 h-full w-full object-cover" />
          <video
            ref={videoRef}
            loop
            muted
            playsInline
            preload="none"
            onPlaying={(e) => (e.currentTarget.style.opacity = '1')}
            className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-300"
          />
        </div>
      </div>
      <div className="flex h-16 items-center justify-between gap-4 px-1">
        <div className="min-w-0">
          <p className="truncate text-base font-semibold leading-tight">{site.name} <span aria-hidden className="inline-block transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5">↗</span></p>
          <p className="truncate text-sm text-white/65">{site.niche}</p>
        </div>
        <span className="shrink-0 rounded-full border border-white/30 px-3 py-1 text-xs font-semibold text-white">{site.tech}</span>
      </div>
    </a>
  );
}

// A row that loops without a seam: it drifts by itself, runs faster with the page scroll, and can be dragged or swiped.
// When its sites already fit on the screen it simply stays centred.
function Row({ sites, dir, big }: { sites: Site[]; dir: 1 | -1; big: boolean }) {
  const wrap = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [copies, setCopies] = useState(1);
  const [still, setStill] = useState(false); // reduced motion: a plain scrollable row

  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setStill(true);
      return;
    }
    const measure = () => {
      const set = track.current!.firstElementChild as HTMLElement;
      const vw = wrap.current!.clientWidth;
      setCopies(set.offsetWidth > vw ? 1 + Math.ceil(vw / set.offsetWidth) : 1);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(wrap.current!);
    return () => ro.disconnect();
  }, []);

  const loop = copies > 1;
  useEffect(() => {
    const el = track.current!;
    const box = wrap.current!;
    if (!loop) {
      el.style.transform = '';
      return;
    }
    let setW = (el.firstElementChild as HTMLElement).offsetWidth;
    let x = dir === 1 ? 0 : -setW / 2;
    let speed = 1; // eases to 0 while hovered or focused
    let hold = false;
    let glide = 0; // px per second left over from a drag
    let drag: { id: number; x: number; from: number; moved: boolean; t: number } | null = null;
    let suppress = false;
    let visible = false;
    let lastY = window.scrollY;

    const tick = (_: number, ms: number) => {
      const y = window.scrollY;
      const dy = gsap.utils.clamp(-90, 90, y - lastY);
      lastY = y;
      if (!visible) return;
      const dt = Math.min(ms / 1000, 0.05);
      if (!drag) {
        speed += ((hold ? 0 : 1) - speed) * (1 - Math.exp(-dt * 6));
        glide *= Math.exp(-dt * 3.5);
        x -= dir * (45 * dt * speed + Math.abs(dy) * 0.22);
        x += glide * dt;
      }
      x = gsap.utils.wrap(-setW, 0, x);
      el.style.transform = `translate3d(${x}px,0,0)`;
    };
    gsap.ticker.add(tick);

    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(box);
    const ro = new ResizeObserver(() => (setW = (el.firstElementChild as HTMLElement).offsetWidth));
    ro.observe(el);

    const enter = (e: PointerEvent) => { if (e.pointerType === 'mouse') hold = true; };
    const leave = () => { hold = false; };
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      suppress = false;
      glide = 0;
      drag = { id: e.pointerId, x: e.clientX, from: e.clientX, moved: false, t: e.timeStamp };
    };
    const move = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved && Math.abs(e.clientX - drag.from) > 6) {
        drag.moved = true;
        box.setPointerCapture(e.pointerId);
      }
      const d = e.clientX - drag.x;
      const dt = Math.max(e.timeStamp - drag.t, 1) / 1000;
      if (drag.moved) {
        x += d;
        glide = glide * 0.6 + gsap.utils.clamp(-2200, 2200, d / dt) * 0.4;
      }
      drag.x = e.clientX;
      drag.t = e.timeStamp;
    };
    const up = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      suppress = drag.moved; // a drag must not open the site under the pointer
      if (e.timeStamp - drag.t > 90) glide = 0;
      drag = null;
    };
    const click = (e: MouseEvent) => {
      if (suppress && e.detail !== 0) {
        e.preventDefault();
        e.stopPropagation();
      }
      suppress = false;
    };
    // Tabbing to a card stops the row and brings that card into view
    const focus = (e: FocusEvent) => {
      const card = e.target as HTMLElement;
      if (!card.matches(':focus-visible')) return;
      hold = true;
      box.scrollLeft = 0;
      x = -((card.offsetLeft - 24 + setW) % setW);
    };

    box.addEventListener('pointerenter', enter);
    box.addEventListener('pointerleave', leave);
    box.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    box.addEventListener('click', click, true);
    box.addEventListener('focusin', focus);
    box.addEventListener('focusout', leave);
    return () => {
      gsap.ticker.remove(tick);
      io.disconnect();
      ro.disconnect();
      box.removeEventListener('pointerenter', enter);
      box.removeEventListener('pointerleave', leave);
      box.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      box.removeEventListener('click', click, true);
      box.removeEventListener('focusin', focus);
      box.removeEventListener('focusout', leave);
    };
  }, [loop, dir]);

  return (
    <div ref={wrap} className={`wd-site-row w-full py-2 ${still ? 'overflow-x-auto' : 'touch-pan-y overflow-hidden'}`}>
      <div ref={track} className={`relative flex w-max ${loop || still ? '' : 'mx-auto'}`}>
        {Array.from({ length: copies }, (_, c) => (
          <div key={c} className="flex shrink-0">
            {sites.map((s) => (
              <div key={s.id} className="shrink-0 px-2 md:px-3"><SiteCard site={s} copy={c > 0} big={big} /></div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function SitesSection({ label }: { label: string }) {
  const [tech, setTech] = useState<Tech | 'All'>('All');
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const on = () => setPhone(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  const list = tech === 'All' ? SITES : SITES.filter((s) => s.tech === tech);
  const two = phone ? list.length > 1 : list.length > 8;
  const rows = two ? [list.filter((_, i) => i % 2 === 0), list.filter((_, i) => i % 2 === 1)] : [list];

  return (
    <section data-bg="#000000" className="wd-sites relative overflow-hidden py-[14vh] text-white">
      <div className="px-6 md:px-10">
        <p className={`${label} text-[#5BB4EA]`}>(02) Our websites</p>
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <h2 className="wd-split max-w-[14ch] text-[11vw] font-semibold leading-[1.12] tracking-[-0.045em] md:text-[4.6vw]">
            Built by us, <span className="font-serif font-normal italic text-[#5BB4EA]">live today.</span>
          </h2>
          <p className="wd-rise max-w-sm text-base leading-relaxed text-white/75 md:text-lg">Pick a technology, watch each site scroll, and click to visit the real one.</p>
        </div>
        <div className="mt-8 flex flex-wrap gap-2 md:mt-10" role="group" aria-label="Filter websites by technology">
          {[{ tech: 'All' as const, count: SITES.length }, ...TECHS].map((t) => (
            <button
              key={t.tech}
              type="button"
              aria-pressed={tech === t.tech}
              onClick={() => setTech(t.tech)}
              className={`min-h-11 rounded-full border px-4 text-sm font-semibold transition-colors duration-300 md:px-5 ${tech === t.tech ? 'border-white bg-white text-black' : 'border-white/25 bg-white/5 text-white hover:border-white'}`}
            >
              {t.tech} <span className="ml-1 tabular-nums opacity-65">{t.count}</span>
            </button>
          ))}
        </div>
      </div>
      {/* The height stays that of two rows for every filter, so the pinned sections below never shift */}
      <div key={`${tech}-${phone}`} className="wd-fade-up mt-8 flex min-h-[calc(90vw+16rem)] flex-col gap-4 md:mt-10 md:min-h-[calc(33.75vw+15.5rem)]">
        {rows.map((r, i) => <Row key={i} sites={r} dir={i ? -1 : 1} big={!two && !phone} />)}
      </div>
    </section>
  );
}
