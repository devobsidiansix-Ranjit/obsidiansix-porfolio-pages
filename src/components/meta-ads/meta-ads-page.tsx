'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import './meta-ads.css';
import {
  ANATOMY, AUDIENCES, DELIVERABLES, FUNNEL, MAIL, NAV, PLACEMENTS, REPORT_KPIS, REPORT_LINE, REPORT_ROAS, TEST_PHASES,
} from './meta-ads-data';
import { SPECS, creativeURL } from './scenes/ad-art';
import { createTunnelScene } from './scenes/tunnel-scene';
import { createFunnelScene } from './scenes/funnel-scene';
import { createAudienceScene } from './scenes/audience-scene';
import CaseStudies from '@/components/common/case-studies';

gsap.registerPlugin(ScrollTrigger, SplitText);

const ORANGE = '#0070B8';
const BLUE = '#0070B8';
const WINNERS = [2, 7, 9];
const CTR = [0.42, 0.55, 0.92, 0.38, 0.6, 0.47, 0.33, 0.86, 0.51, 0.95, 0.44, 0.58];

type Lenis = { stop: () => void; start: () => void; scrollTo: (y: number | string | HTMLElement, o?: object) => void };
const getLenis = () => (window as Window & { __lenis?: Lenis }).__lenis;
const clamp01 = gsap.utils.clamp(0, 1);

// Creatives are drawn on canvas in the browser once fonts are ready: no image requests
function useCreatives() {
  const [c, setC] = useState<{ cards: string[]; feed: string; story: string; reel: string; square: string } | null>(null);
  useEffect(() => {
    let off = false;
    document.fonts.ready.then(() => {
      if (off) return;
      setC({
        cards: SPECS.map((s) => creativeURL(s, 320, 400)),
        feed: creativeURL(SPECS[0], 480, 600),
        story: creativeURL(SPECS[2], 450, 800),
        reel: creativeURL(SPECS[6], 450, 800),
        square: creativeURL(SPECS[7], 400, 400),
      });
    });
    return () => {
      off = true;
    };
  }, []);
  return c;
}

function Swap({ text, className = '' }: { text: string; className?: string }) {
  let n = 0;
  return (
    <span className={`block overflow-hidden pb-[0.1em] ${className}`} aria-live="polite">
      <span key={text} className="block">
        {text.split(' ').map((w, wi) => (
          <span key={wi} className="inline-block whitespace-nowrap">
            {w.split('').map((ch) => (
              <span key={n} className="ma-swap-ch" style={{ animationDelay: `${n++ * 14}ms` }}>{ch}</span>
            ))}
            {' '}
          </span>
        ))}
      </span>
    </span>
  );
}

// Cursor: an electric-blue ring that fills and labels itself over [data-cursor] targets
function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return;
    const el = ref.current;
    if (!el) return;
    document.documentElement.classList.add('ma-cursor-on');
    gsap.set(el, { xPercent: -50, yPercent: -50, opacity: 0 });
    const x = gsap.quickTo(el, 'x', { duration: 0.3, ease: 'power3' });
    const y = gsap.quickTo(el, 'y', { duration: 0.3, ease: 'power3' });
    let label = '';
    const move = (e: PointerEvent) => {
      if (!ref.current || !labelRef.current) return;
      x(e.clientX);
      y(e.clientY);
      const t = (e.target as HTMLElement).closest?.('[data-cursor], a, button') as HTMLElement | null;
      const next = t ? t.dataset.cursor ?? '·' : '';
      if (next !== label) {
        label = next;
        labelRef.current.textContent = next === '·' ? '' : next;
        const size = next ? (next === '·' ? 46 : 88) : 18;
        gsap.to(el, {
          width: size, height: size,
          backgroundColor: next && next !== '·' ? BLUE : 'rgba(0, 112, 184,0)',
          borderColor: next === '·' ? ORANGE : BLUE,
          duration: 0.45, ease: 'expo.out',
        });
      }
      gsap.to(el, { opacity: 1, duration: 0.3 });
    };
    const leave = () => gsap.to(el, { opacity: 0, duration: 0.3 });
    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerleave', leave);
    return () => {
      document.documentElement.classList.remove('ma-cursor-on');
      window.removeEventListener('pointermove', move);
      document.removeEventListener('pointerleave', leave);
    };
  }, []);
  return (
    <div ref={ref} aria-hidden className="pointer-events-none fixed left-0 top-0 z-[200] hidden h-[18px] w-[18px] items-center justify-center rounded-full border-2 border-[#0070B8] text-[10px] font-semibold uppercase tracking-[0.14em] text-white mix-blend-normal [@media(pointer:fine)]:flex">
      <span ref={labelRef} />
    </div>
  );
}

// The ad in the thumb-stop: built from real layers so it can come apart in 3D
function AdLayers({ card = false }: { card?: boolean }) {
  return (
    <>
      <div className={`ma-x-layer ma-xl overflow-hidden rounded-[14px] bg-gradient-to-b from-white to-[#FCEBE0] ${card ? 'shadow-[0_40px_80px_-30px_rgba(25,24,58,0.55)] ring-1 ring-[#19183A]/10' : ''}`}>
        <div className="flex items-center gap-2 px-3 pt-3">
          <span className="h-6 w-6 rounded-full bg-brand-grad" />
          <span className="leading-none">
            <span className="block text-[11px] font-bold">yourbrand</span>
            <span className="block text-[9px] text-[#19183A]/60">Sponsored</span>
          </span>
        </div>
      </div>
      <div className="ma-x-layer ma-xl">
        <div className="absolute left-1/2 top-[52%] h-[38%] w-[48%] -translate-x-1/2 -translate-y-1/2">
          <div className="absolute inset-x-[10%] bottom-[-6%] h-[10%] rounded-[50%] bg-[#19183A]/15 blur-[2px]" />
          <div className="absolute inset-0 rounded-[38%] bg-gradient-to-br from-[#0070B8] to-[#052D69] shadow-[inset_-10px_-14px_30px_rgba(0,0,0,0.2)]" />
          <div className="absolute left-[22%] top-[18%] h-[14%] w-[26%] -rotate-[30deg] rounded-full bg-white/50" />
        </div>
      </div>
      <div className="ma-x-layer ma-xl">
        <p className="absolute left-3 right-3 top-[14%] font-display text-[clamp(16px,calc(var(--ph)*0.042),28px)] font-extrabold leading-[1.02] text-[#19183A]">Mornings,<br />sorted.</p>
      </div>
      <div className="ma-x-layer ma-xl">
        <div className="absolute right-[9%] top-[30%] flex h-[19%] w-[24%] rotate-[-12deg] items-center justify-center rounded-full bg-brand-grad text-center text-[clamp(7px,calc(var(--ph)*0.016),11px)] font-bold uppercase leading-tight text-white">Free<br />delivery</div>
      </div>
      <div className="ma-x-layer ma-xl">
        <div className="absolute inset-x-0 bottom-0 flex h-[14%] items-center justify-between bg-white px-3">
          <span className="text-[10px] font-semibold text-[#19183A]/70">yourbrand.com</span>
          <span className="rounded-full bg-brand-grad px-3 py-1.5 text-[10px] font-bold text-white">Shop now</span>
        </div>
      </div>
    </>
  );
}

function OrganicPost({ hue }: { hue: number }) {
  const g = [['#E7F5FD', '#9CC3F5'], ['#FCEBE0', '#F7B58C'], ['#FFFFFF', '#D9CBB0']][hue % 3];
  return (
    <div className="ma-post flex flex-col bg-white">
      <div className="flex items-center gap-2 px-2 py-2">
        <span className="h-5 w-5 rounded-full bg-[#19183A]/15" />
        <span className="h-2 w-16 rounded-full bg-[#19183A]/15" />
      </div>
      <div className="mx-0 flex-1" style={{ background: `linear-gradient(160deg, ${g[0]}, ${g[1]})` }} />
      <div className="space-y-1.5 px-2 py-2">
        <span className="block h-2 w-3/4 rounded-full bg-[#19183A]/12" />
        <span className="block h-2 w-1/2 rounded-full bg-[#19183A]/10" />
      </div>
    </div>
  );
}

export default function MetaAdsPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const heroMount = useRef<HTMLDivElement>(null);
  const funnelMount = useRef<HTMLDivElement>(null);
  const audMount = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [stage, setStage] = useState(0);
  const [phase, setPhase] = useState(0);
  const [aud, setAud] = useState(0);
  const [place, setPlace] = useState(0);
  const cr = useCreatives();
  const ready = !!cr;

  useLayoutEffect(() => {
    if (!ready) return;
    const root = rootRef.current!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const small = window.innerWidth < 768;
    let lockTl: gsap.core.Timeline | null = null;
    const tunnel = heroMount.current
      ? createTunnelScene(heroMount.current, { onFrame: (p) => lockTl?.progress(clamp01((p - 0.78) / 0.14)) })
      : null;
    const funnel = funnelMount.current ? createFunnelScene(funnelMount.current) : null;
    const audScene = audMount.current
      ? createAudienceScene(audMount.current, {
        onLabels: (ls) => ls.forEach((l, i) => {
          const el = labelRefs.current[i];
          if (el) {
            el.style.transform = `translate3d(${l.x}px, ${l.y}px, 0)`;
            el.style.opacity = String(l.o);
          }
        }),
      })
      : null;
    const splits: SplitText[] = [];
    let ctx: gsap.Context | null = null;
    let cancelled = false;
    const html = document.documentElement;
    html.style.overflow = 'hidden';
    requestAnimationFrame(() => getLenis()?.stop());
    window.scrollTo(0, 0);

    document.fonts.ready.then(() => {
      if (cancelled) return;
      ctx = gsap.context(() => {
        const q = gsap.utils.selector(root);
        const pin = !reduced;

        // ---------- Preloader → hero intro ----------
        const hl = new SplitText(q('.ma-hl'), { type: 'chars', charsClass: 'ma-char' });
        splits.push(hl);
        gsap.set(hl.chars, { yPercent: 120, scaleY: 1.6, opacity: 0, transformOrigin: '50% 100%' });
        gsap.set(q('.ma-hero-fade'), { y: 24, opacity: 0 });
        const intro = { v: 0 };
        const counter = { v: 0 };
        const counterEl = root.querySelector('.ma-pre-count') as HTMLElement;
        const load = reduced ? 0.2 : 1.2;
        gsap.timeline()
          .to(counter, { v: 100, duration: load, ease: 'power2.inOut', onUpdate: () => (counterEl.textContent = String(Math.round(counter.v)).padStart(3, '0')) })
          .to(q('.ma-pre-bar'), { scaleX: 1, duration: load, ease: 'power2.inOut' }, 0)
          .to(q('.ma-pre'), { yPercent: -100, skewY: -4, duration: 1, ease: 'expo.inOut' })
          .to(intro, { v: 1, duration: 2.2, ease: 'expo.out', onUpdate: () => tunnel?.setIntro(intro.v) }, '-=0.6')
          .to(hl.chars, { yPercent: 0, scaleY: 1, opacity: 1, duration: 1.2, stagger: 0.03, ease: 'expo.out' }, '<0.1')
          .to(q('.ma-hero-fade'), { y: 0, opacity: 1, duration: 1, stagger: 0.08, ease: 'expo.out' }, '<0.3')
          .add(() => {
            html.style.overflow = '';
            getLenis()?.start();
            gsap.set(q('.ma-pre'), { display: 'none' });
          }, '<');

        // ---------- 1 · Hero: warp through the ad stream, one ad locks centre ----------
        gsap.set(q('.ma-lockframe'), { xPercent: -50, yPercent: -50, scale: 1.3, opacity: 0 });
        gsap.set(q('.ma-lockcap'), { opacity: 0, y: 20 });
        lockTl = gsap.timeline({ paused: true })
          .to(q('.ma-lockframe'), { scale: 1, opacity: 1, duration: 0.6, ease: 'power3.out' }, 0)
          .to(q('.ma-lockcap'), { opacity: 1, y: 0, stagger: 0.15, duration: 0.5, ease: 'power3.out' }, 0.35);
        if (pin) {
          const mid = (hl.chars.length - 1) / 2;
          gsap.timeline({
            scrollTrigger: {
              trigger: '.ma-hero', start: 'top top', end: '+=240%', pin: true, scrub: 0.5,
              onUpdate: (s) => tunnel?.setProgress(s.progress),
            },
          })
            // headline letters fly past the camera like the cards do
            // No blur filter: it is applied before the scale, so it grew into wide smears across the ad.
            // Letters fade out quickly on their own ease while they keep flying outward.
            .to(hl.chars, {
              scale: 2.2, ease: 'power2.in', duration: 0.32,
              x: (i) => (i - mid) * (small ? 18 : 46), yPercent: (i) => (i % 2 ? -40 : 40), stagger: { each: 0.008, from: 'center' },
            }, 0.02)
            .to(hl.chars, { opacity: 0, ease: 'power1.in', duration: 0.16, stagger: { each: 0.008, from: 'center' } }, 0.04)
            .to(q('.ma-hero-out'), { opacity: 0, y: -20, ease: 'none', duration: 0.2 }, 0)
            .to(q('.ma-hero-speed'), { opacity: 1, duration: 0.1 }, 0.08)
            .to(q('.ma-hero-speed'), { opacity: 0, duration: 0.1 }, 0.5)
            .to({}, { duration: 0.4 }, 0.6);
        } else {
          tunnel?.setProgress(1);
          lockTl.progress(1);
        }

        // ---------- 2 · Thumb-stop: feed scrolls, brakes, the ad explodes into its parts ----------
        {
          const screen = root.querySelector('.ma-phone-screen') as HTMLElement;
          const target = root.querySelector('.ma-feed-target') as HTMLElement;
          const feedY = () => -(target.offsetTop + target.offsetHeight / 2 - screen.clientHeight / 2);
          gsap.set(q('.ma-x'), { xPercent: -50, yPercent: -50, opacity: 0 });
          gsap.set(q('.ma-phone'), { xPercent: -50, yPercent: -50 });
          const zs = small ? [0, 30, 70, 100, 130] : [0, 60, 130, 190, 250];
          const xs = small ? [0, 0, 0, 0, 0] : [0, 14, 28, 40, 52];
          const tl = gsap.timeline({
            defaults: { ease: 'power3.inOut' },
            scrollTrigger: pin ? { trigger: '.ma-thumb', start: 'top top', end: '+=280%', pin: true, scrub: 0.6, invalidateOnRefresh: true } : undefined,
          });
          tl.fromTo(q('.ma-feed'), { y: 0 }, { y: feedY, duration: 3, ease: 'power4.out' }, 0)
            .fromTo(q('.ma-freeze'), { opacity: 0, scale: 1.15 }, { opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(2)' }, 2.4)
            .fromTo(q('.ma-tap'), { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.4 }, 2.5)
            .to(q('.ma-tap'), { opacity: 0, scale: 1.8, duration: 0.5 }, 3.0)
            .set(q('.ma-x'), { opacity: 1 }, 3.2)
            .to(q('.ma-freeze'), { opacity: 0, duration: 0.3 }, 3.2)
            .to(q('.ma-phone'), { scale: small ? 0.86 : 0.9, rotationY: small ? 0 : 28, x: small ? 0 : -60, opacity: small ? 0.08 : 0.14, duration: 1.4 }, 3.3)
            .to(q('.ma-x'), {
              scale: small ? 0.92 : 1.12, rotationY: small ? -18 : -30, rotationX: small ? 10 : 14, y: small ? () => -innerHeight * 0.12 : 0, duration: 1.6,
            }, 3.3)
            .to(q('.ma-x .ma-xl'), { z: (i) => zs[i], x: (i) => xs[i], y: (i) => (small ? 0 : -i * 4), duration: 1.6, stagger: 0.05 }, 3.4)
            .fromTo(q('.ma-note'), { opacity: 0, x: small ? 0 : -24, y: small ? 14 : 0 }, { opacity: 1, x: 0, y: 0, duration: 0.6, stagger: 0.4, ease: 'power3.out' }, 4.5)
            .to(q('.ma-x'), { rotationY: small ? -10 : -22, duration: 2, ease: 'none' }, 5.2)
            .to({}, { duration: 0.6 });
          if (!pin) tl.progress(1);
        }

        // ---------- 3 · Funnel: particles flow, camera glides down the stages ----------
        {
          let last = -1;
          const apply = (pr: number) => {
            const s = gsap.utils.clamp(0, 3, pr * 3.5 - 0.15);
            funnel?.setStage(s);
            const i = Math.round(s);
            if (i !== last) {
              last = i;
              setStage(i);
            }
            const bar = root.querySelector('.ma-funnel-bar') as HTMLElement | null;
            if (bar) gsap.set(bar, { scaleY: pr });
          };
          if (pin) ScrollTrigger.create({ trigger: '.ma-funnel', start: 'top top', end: '+=300%', pin: true, scrub: true, onUpdate: (s) => apply(s.progress) });
          else apply(0);
        }

        // ---------- 4 · Creative testing: deal, shuffle, measure, cull, scale ----------
        {
          const grid = root.querySelector('.ma-tgrid') as HTMLElement;
          const cards = q('.ma-tcard');
          const home = () => cards.map((c) => ({ x: c.offsetLeft, y: c.offsetTop, w: c.offsetWidth, h: c.offsetHeight }));
          let H = home();
          const perm = [5, 0, 9, 7, 2, 11, 1, 4, 10, 3, 8, 6];
          const winScale = small ? 1.18 : 1.5;
          const winX = (i: number) => {
            const k = WINNERS.indexOf(i);
            const w = H[i].w * winScale;
            const gap = small ? 10 : 26;
            return grid.clientWidth / 2 + (k - 1) * (w + gap) - (H[i].x + H[i].w / 2);
          };
          const winY = (i: number) => grid.clientHeight / 2 - (H[i].y + H[i].h / 2);
          const tl = gsap.timeline({
            defaults: { ease: 'power3.inOut' },
            scrollTrigger: pin ? {
              trigger: '.ma-test', start: 'top top', end: '+=300%', pin: true, scrub: 0.6, invalidateOnRefresh: true,
              onRefresh: () => (H = home()),
              onUpdate: (s) => {
                const ph = s.progress < 0.22 ? 0 : s.progress < 0.46 ? 1 : s.progress < 0.62 ? 2 : 3;
                setPhase(ph);
              },
            } : undefined,
          });
          tl.from(cards, {
            x: (i) => grid.clientWidth / 2 - (H[i].x + H[i].w / 2),
            y: (i) => grid.clientHeight / 2 - (H[i].y + H[i].h / 2),
            rotation: (i) => ((i * 37) % 40) - 20, scale: 0.7, duration: 1.6, stagger: { each: 0.06, from: 'end' }, ease: 'power3.out',
          }, 0)
            .to(cards, { x: (i) => H[perm[i]].x - H[i].x, y: (i) => H[perm[i]].y - H[i].y, rotation: 0, duration: 1.4, stagger: 0.03 }, 1.9)
            .to(q('.ma-tbar'), { scaleX: (i) => CTR[i], duration: 1.4, stagger: 0.04, ease: 'power2.out' }, 3.4)
            .fromTo(cards.filter((_, i) => !WINNERS.includes(i)), { filter: 'grayscale(0)' }, { opacity: 0.28, filter: 'grayscale(1)', scale: 0.9, duration: 1, stagger: 0.03, immediateRender: false }, 5.2)
            .to(cards.filter((_, i) => WINNERS.includes(i)), { boxShadow: `0 0 0 3px ${ORANGE}, 0 30px 60px -20px rgba(0, 112, 184,0.6)`, duration: 0.8 }, 5.4)
            .to(cards.filter((_, i) => !WINNERS.includes(i)), {
              y: (i) => `+=${innerHeight * (0.7 + (i % 3) * 0.15)}`, rotation: (i) => (i % 2 ? 24 : -24), opacity: 0, duration: 1.6, stagger: 0.04, ease: 'power3.in',
            }, 6.6)
            .to(cards.filter((_, i) => WINNERS.includes(i)), {
              x: (_, el) => winX(cards.indexOf(el as HTMLElement)), y: (_, el) => winY(cards.indexOf(el as HTMLElement)), scale: winScale, duration: 1.6,
            }, 7)
            .fromTo(q('.ma-win'), { opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1, duration: 0.6, stagger: 0.1, ease: 'back.out(2)' }, 8.2)
            .to({}, { duration: 1 });
          if (!pin) {
            tl.progress(1);
            setPhase(3);
          }
        }

        // ---------- 5 · Audiences: the constellation grows outward ----------
        {
          let last = -1;
          const apply = (pr: number) => {
            audScene?.setProgress(pr);
            const i = pr < 0.2 ? 0 : pr < 0.48 ? 1 : pr < 0.74 ? 2 : 3;
            if (i !== last) {
              last = i;
              setAud(i);
            }
          };
          if (pin) ScrollTrigger.create({ trigger: '.ma-aud', start: 'top top', end: '+=260%', pin: true, scrub: true, onUpdate: (s) => apply(s.progress) });
          else apply(1);
        }

        // ---------- 6 · Placements: one screen that morphs between formats ----------
        {
          const shape = (i: number) => {
            const vh = innerHeight;
            const H = small ? Math.min(vh * 0.46, 420) : Math.min(vh * 0.62, 620);
            const shapes = [
              { w: H * 0.72, h: H * 0.9, r: 20 },
              { w: H * 0.5625, h: H, r: 28 },
              { w: H * 0.5625, h: H, r: 28 },
              { w: H * 0.66, h: H * 0.82, r: 44 },
              { w: Math.min(H * 1.25, innerWidth * 0.88), h: Math.min(H * 1.25, innerWidth * 0.88) * 0.62, r: 16 },
            ];
            return shapes[i];
          };
          const scr = q('.ma-screen');
          const layers = q('.ma-pl');
          gsap.set(scr, { xPercent: -50, yPercent: -50, width: () => shape(0).w, height: () => shape(0).h, borderRadius: 20 });
          gsap.set(layers.slice(1), { opacity: 0 });
          [0, 1, 2, 3].forEach((i) => gsap.set(q(`.ma-ghost-${i}`), { xPercent: -50, yPercent: -50, width: () => shape(i).w, height: () => shape(i).h, borderRadius: () => shape(i).r }));
          let last = -1;
          const tl = gsap.timeline({
            defaults: { ease: 'expo.inOut' },
            scrollTrigger: pin ? {
              trigger: '.ma-place', start: 'top top', end: '+=320%', pin: true, scrub: 0.6, invalidateOnRefresh: true,
              onUpdate: (s) => {
                const t = s.animation ? s.animation.time() : 0;
                const i = t < 1.9 ? 0 : t < 3.9 ? 1 : t < 5.9 ? 2 : t < 7.9 ? 3 : 4;
                if (i !== last) {
                  last = i;
                  setPlace(i);
                }
              },
            } : undefined,
          });
          for (let i = 1; i < 5; i++) {
            const at = i * 2 - 0.6;
            const sh = () => shape(i);
            tl.to(scr, { width: () => sh().w, height: () => sh().h, borderRadius: () => sh().r, duration: 1.2 }, at)
              .fromTo(layers[i], { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.7 }, at + 0.2)
              .to(layers[i - 1], { opacity: 0, scale: 1.08, duration: 0.5 }, at + 0.6);
            // Stories → Reels: same shape, so a soft dip and settle marks the switch (a 3D flip read as a skewed smear)
            if (i === 2) {
              tl.to(scr, { scale: 0.93, duration: 0.6, ease: 'power2.inOut' }, at)
                .to(scr, { scale: 1, duration: 0.6, ease: 'power2.out' }, at + 0.6);
            }
            tl.fromTo(q(`.ma-ghost-${i - 1}`), { opacity: 0.7, scale: 1 }, { opacity: 0, scale: 1.25, duration: 1.4, ease: 'power2.out', immediateRender: false }, at);
          }
          tl.to({}, { duration: 1.2 });
          if (!pin) tl.progress(1);
        }

        // ---------- 7 · Reporting: the dashboard unfolds off the table, then fills ----------
        gsap.fromTo(q('.ma-dash'), { rotationX: 62, y: 140, scale: 0.84, transformOrigin: '50% 100%' }, {
          rotationX: 0, y: 0, scale: 1, ease: 'none',
          scrollTrigger: { trigger: '.ma-dash-wrap', start: 'top 100%', end: 'top 30%', scrub: true },
        });
        {
          const tl = gsap.timeline({ scrollTrigger: { trigger: '.ma-dash-wrap', start: 'top 55%', end: 'bottom 75%', scrub: 0.5 } });
          q('.ma-count').forEach((el, i) => {
            const k = REPORT_KPIS[i];
            const o = { v: 0 };
            tl.to(o, { v: k.v, duration: 1, ease: 'power2.out', onUpdate: () => (el.textContent = `${k.pre}${o.v.toFixed(k.dec)}${k.suf}`) }, i * 0.12);
          });
          tl.fromTo(q('.ma-line'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.4, ease: 'power1.inOut' }, 0.2)
            .fromTo(q('.ma-area'), { opacity: 0 }, { opacity: 1, duration: 1 }, 0.8)
            .fromTo(q('.ma-needle'), { rotation: -90 }, { rotation: -90 + (REPORT_ROAS / 6) * 180, duration: 1.4, ease: 'back.out(1.6)', svgOrigin: '100 100' }, 0.4)
            .fromTo(q('.ma-gauge-arc'), { strokeDashoffset: 1 }, { strokeDashoffset: 1 - REPORT_ROAS / 6, duration: 1.4, ease: 'power2.out' }, 0.4)
            .fromTo(q('.ma-rbar'), { scaleX: 0 }, { scaleX: 1, duration: 1, stagger: 0.12, ease: 'power2.out' }, 0.6);
          if (reduced) tl.progress(1);
        }

        // ---------- 8 · Deliverables: rows slide in from alternating sides, skewed by speed ----------
        q('.ma-drow-in').forEach((el, i) => {
          gsap.fromTo(el, { xPercent: i % 2 ? 30 : -30, opacity: 0.1 }, {
            xPercent: 0, opacity: 1, ease: 'power2.out',
            scrollTrigger: { trigger: el, start: 'top 100%', end: 'top 55%', scrub: true },
          });
        });
        {
          const skew = gsap.quickTo(q('.ma-dlist'), 'skewY', { duration: 0.5, ease: 'power3' });
          ScrollTrigger.create({
            trigger: '.ma-deliv', start: 'top bottom', end: 'bottom top',
            onUpdate: (s) => skew(reduced ? 0 : gsap.utils.clamp(-3, 3, s.getVelocity() / -600)),
            onLeave: () => skew(0), onLeaveBack: () => skew(0),
          });
        }

        // ---------- 9 · CTA: an orange circle bursts open from the button, like a tap ----------
        gsap.fromTo(q('.ma-cta-fill'), { clipPath: 'circle(0% at 50% 85%)' }, {
          clipPath: 'circle(142% at 50% 85%)', ease: 'none',
          scrollTrigger: { trigger: '.ma-cta', start: 'top 90%', end: 'top 15%', scrub: true },
        });
        const ctaChars = new SplitText(q('.ma-cta-title'), { type: 'chars,words', charsClass: 'ma-char' });
        splits.push(ctaChars);
        gsap.fromTo(ctaChars.chars, { yPercent: 100, rotation: 12, opacity: 0 }, {
          yPercent: 0, rotation: 0, opacity: 1, stagger: 0.03, ease: 'power3.out',
          scrollTrigger: { trigger: '.ma-cta', start: 'top 55%', end: 'top 10%', scrub: true },
        });

        // Section headings rise out of a mask
        q('.ma-split').forEach((el) => {
          const sp = new SplitText(el, { type: 'lines', mask: 'lines' });
          splits.push(sp);
          gsap.from(sp.lines, {
            yPercent: 110, stagger: 0.1, duration: 1.1, ease: 'expo.out',
            scrollTrigger: { trigger: el, start: 'top 85%' },
          });
        });
        q('.ma-rise').forEach((el) => {
          gsap.from(el, { y: 40, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
        });

        // ---------- Page background: colours blend from section to section with the scroll ----------
        {
          const secs = q('[data-bg]');
          const trigs = secs.map((sec) => ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: 'top 35%' }));
          const lerp = secs.map((sec, i) => (i ? gsap.utils.interpolate(secs[i - 1].dataset.bg!, sec.dataset.bg!) : null));
          const paint = () => {
            let col = secs[0].dataset.bg!;
            const y = window.scrollY;
            trigs.forEach((t, i) => {
              if (i && y >= t.start) col = lerp[i]!(clamp01((y - t.start) / (t.end - t.start || 1)));
            });
            root.style.backgroundColor = col;
          };
          ScrollTrigger.create({ start: 0, end: 'max', onUpdate: paint, onRefresh: paint });
        }

        // Header hides on the way down; progress line along the top
        const header = root.querySelector('.ma-header') as HTMLElement;
        const prog = root.querySelector('.ma-progress') as HTMLElement;
        let hidden = false;
        ScrollTrigger.create({
          start: 0, end: 'max',
          onUpdate: (s) => {
            const hide = s.direction === 1 && s.scroll() > 300;
            if (hide !== hidden) {
              hidden = hide;
              gsap.to(header, { yPercent: hide ? -120 : 0, duration: 0.6, ease: 'power3', overwrite: 'auto' });
            }
            gsap.set(prog, { scaleX: s.progress });
          },
        });

        // Magnetic buttons
        q('[data-magnetic]').forEach((el) => {
          const mx = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3' });
          const my = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3' });
          el.addEventListener('pointermove', (ev) => {
            const e = ev as PointerEvent;
            const r = el.getBoundingClientRect();
            mx((e.clientX - r.left - r.width / 2) * 0.35);
            my((e.clientY - r.top - r.height / 2) * 0.35);
          });
          el.addEventListener('pointerleave', () => gsap.to(el, { x: 0, y: 0, duration: 1, ease: 'elastic.out(1, 0.4)' }));
        });

        ScrollTrigger.refresh();
      }, root);
    });

    return () => {
      cancelled = true;
      html.style.overflow = '';
      getLenis()?.start();
      ctx?.revert();
      splits.forEach((s) => s.revert());
      tunnel?.destroy();
      funnel?.destroy();
      audScene?.destroy();
    };
  }, [ready]);

  const goTo = (sel: string) => {
    setMenuOpen(false);
    const el = document.querySelector(sel) as HTMLElement | null;
    if (!el) return;
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(el, { duration: 1.6 });
    else el.scrollIntoView({ behavior: 'smooth' });
  };

  const label = 'mb-5 font-mono text-[11px] font-semibold uppercase tracking-[0.22em] md:text-xs';
  const h2 = 'font-display font-extrabold leading-[0.95] tracking-[-0.04em]';
  const linePts = REPORT_LINE.map((v, i) => [(i / (REPORT_LINE.length - 1)) * 600, 200 - (v / 55) * 190] as const);
  const lineD = linePts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

  return (
    <div ref={rootRef} className="ma-root relative w-full overflow-x-clip bg-[#19183A] font-sans text-[#19183A]">
      <Cursor />

      {/* Preloader */}
      <div className="ma-pre fixed inset-0 z-[150] flex flex-col justify-between bg-[#19183A] p-6 text-[#FFFFFF] md:p-10">
        <div className="flex items-center justify-between text-sm">
          <span className="text-lg font-semibold">Obsidian<span className="font-serif font-normal italic">Six</span></span>
          <span className="font-mono text-xs uppercase tracking-[0.2em] opacity-60">Meta Ads</span>
        </div>
        <div>
          <div className="mb-6 h-px w-full bg-white/15"><div className="ma-pre-bar h-px origin-left scale-x-0 bg-brand-grad" /></div>
          <div className="flex items-end justify-between gap-6">
            <p className="max-w-xs text-sm opacity-60">Loading the feed…</p>
            <span className="ma-pre-count font-display text-[22vw] font-extrabold leading-[0.8] tracking-[-0.05em] md:text-[11vw]">000</span>
          </div>
        </div>
      </div>

      {/* Header */}
      <div className="ma-progress fixed left-0 top-0 z-[120] h-[3px] w-full origin-left scale-x-0 bg-brand-grad" />
      <header className="ma-header fixed inset-x-0 top-0 z-[110] flex items-center justify-between px-6 py-5 text-white mix-blend-difference md:px-10">
        <Link href="/" className="text-lg font-semibold tracking-tight">Obsidian<span className="font-serif font-normal italic">Six</span></Link>
        <nav className="hidden items-center gap-6 text-sm lg:flex">
          {NAV.map((n) => <Link key={n.href} href={n.href} className="ma-navlink">{n.label}</Link>)}
          <span className="ma-navlink is-active">Meta Ads</span>
          <a href={MAIL} className="ma-navlink">Contact</a>
        </nav>
        <button type="button" className="text-sm font-semibold lg:hidden" onClick={() => setMenuOpen(true)}>Menu</button>
      </header>

      {/* Mobile menu */}
      <div className={`fixed inset-0 z-[130] flex flex-col justify-between bg-[#19183A] p-6 text-[#FFFFFF] transition-[clip-path] duration-700 ease-[cubic-bezier(0.7,0,0.2,1)] lg:hidden ${menuOpen ? '[clip-path:inset(0_0_0_0)]' : 'pointer-events-none [clip-path:inset(0_0_100%_0)]'}`}>
        <div className="flex items-center justify-between">
          <span className="text-lg font-semibold">Obsidian<span className="font-serif font-normal italic">Six</span></span>
          <button type="button" className="text-sm font-semibold" onClick={() => setMenuOpen(false)}>Close</button>
        </div>
        <nav className="flex flex-col gap-2 text-4xl font-semibold tracking-tight">
          {NAV.map((n) => <Link key={n.href} href={n.href} onClick={() => setMenuOpen(false)}>{n.label}</Link>)}
          <span className="font-serif font-normal italic text-[#0070B8]">Meta Ads</span>
        </nav>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm opacity-70">
          {[['Funnel', '.ma-funnel'], ['Testing', '.ma-test'], ['Reporting', '.ma-report'], ['Contact', '.ma-cta']].map(([l, s]) => (
            <button key={s} type="button" onClick={() => goTo(s)}>{l}</button>
          ))}
        </div>
      </div>

      <main className="relative z-[1]">
        {/* 1 — Hero */}
        <section data-bg="#19183A" className="ma-hero relative h-[100svh] overflow-hidden text-white">
          <div ref={heroMount} className="absolute inset-0" aria-hidden />
          <div className="ma-vignette pointer-events-none absolute inset-0" />
          <div className="ma-hero-out pointer-events-none absolute inset-x-0 top-20 z-10 flex justify-between px-6 font-mono text-[11px] uppercase tracking-[0.22em] text-white/70 md:top-24 md:px-10 md:text-xs">
            <span className="ma-hero-fade flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-brand-grad" />Meta Ads · Facebook + Instagram</span>
            <span className="ma-hero-fade hidden md:block">(Paid social)</span>
          </div>
          <h1 className="pointer-events-none absolute inset-x-0 top-1/2 z-10 -translate-y-1/2 text-center font-display text-[16vw] font-black uppercase leading-[0.86] tracking-[-0.05em] md:text-[10.5vw]">
            <span className="ma-hl block">Stop the</span>
            <span className="ma-hl block text-[#0070B8]">scroll.</span>
          </h1>
          <p className="ma-hero-speed pointer-events-none absolute inset-x-0 top-[22%] z-10 text-center font-mono text-xs uppercase tracking-[0.3em] text-[#E7F5FD]/80 opacity-0">Every feed is a blur of ads…</p>
          <div className="ma-lockframe pointer-events-none absolute left-1/2 top-1/2 z-10" aria-hidden />
          <div className="pointer-events-none absolute inset-x-0 top-[calc(50%-31svh-30px)] z-10 -translate-y-full text-center md:inset-x-auto md:left-[11%] md:top-1/2 md:-translate-y-1/2 md:text-left">
            <p className="ma-lockcap font-display text-[6.4vw] font-extrabold leading-[0.95] md:text-[3.4vw]">
              One ad.<span className="mt-2 hidden font-mono text-xs font-normal uppercase tracking-[0.2em] text-white/60 md:block">Built to win the first second</span>
            </p>
          </div>
          <div className="pointer-events-none absolute inset-x-0 top-[calc(50%+31svh+30px)] z-10 text-center md:inset-x-auto md:right-[11%] md:top-1/2 md:-translate-y-1/2 md:text-right">
            <p className="ma-lockcap font-display text-[6.4vw] font-extrabold leading-[0.95] text-[#0070B8] md:text-[3.4vw]">
              Thumb<br className="hidden md:block" /> stopped.
            </p>
          </div>
          <div className="ma-hero-out pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col gap-5 px-6 pb-8 md:flex-row md:items-end md:justify-between md:px-10 md:pb-10">
            <p className="ma-hero-fade max-w-md text-base leading-relaxed text-white/75 md:text-lg">
              Facebook and Instagram ads that people actually stop for. Strategy, creative, targeting and reporting, run by one team.
            </p>
            <div className="ma-hero-fade hidden items-center gap-3 font-mono text-xs uppercase tracking-[0.2em] text-white/70 md:flex">
              <span className="relative block h-10 w-6 rounded-full border border-white/40">
                <span className="ma-scroll-dot absolute left-1/2 top-2 h-2 w-1 -translate-x-1/2 rounded-full bg-brand-grad" />
              </span>
              Scroll to speed up
            </div>
          </div>
        </section>

        {/* 2 — Thumb-stop */}
        <section data-bg="#FCEBE0" className="ma-thumb relative h-[100svh] overflow-hidden [perspective:1400px]">
          <div className="relative z-10 px-6 pt-20 md:absolute md:left-10 md:top-1/2 md:w-[32%] md:-translate-y-1/2 md:px-0 md:pt-0">
            <p className={`${label} text-[#0070B8]`}>(01) The thumb-stop</p>
            <h2 className={`ma-split ${h2} text-[9vw] md:text-[3.6vw]`}>Win the first <span className="text-[#0070B8]">second.</span></h2>
            <p className="ma-rise mt-5 hidden max-w-sm text-base leading-relaxed text-[#19183A]/70 md:block">
              People scroll past most ads in under a second. We design every creative around four parts that make a thumb stop, then read the numbers to see which part is doing the work.
            </p>
          </div>
          <div className="ma-phone absolute left-1/2 top-[56%] md:left-[58%] md:top-1/2" aria-hidden>
            <div className="ma-phone-screen relative h-full w-full overflow-hidden">
              <div className="ma-feed flex flex-col gap-2.5 p-0">
                <OrganicPost hue={0} />
                {cr && <img src={cr.cards[3]} alt="" className="ma-post object-cover" />}
                <OrganicPost hue={1} />
                {cr && <img src={cr.cards[7]} alt="" className="ma-post object-cover" />}
                <OrganicPost hue={2} />
                <div className="ma-post ma-feed-target relative"><AdLayers /></div>
                <OrganicPost hue={0} />
                <OrganicPost hue={1} />
              </div>
              <div className="absolute inset-x-0 top-0 flex h-7 items-center justify-between bg-white/85 px-4 text-[10px] font-semibold backdrop-blur"><span>9:41</span><span className="h-1.5 w-10 rounded-full bg-brand-dark" /><span>●●●</span></div>
              <div className="ma-freeze pointer-events-none absolute inset-x-1 top-1/2 aspect-[4/5] -translate-y-1/2 rounded-[16px] border-[3px] border-[#0070B8] opacity-0" />
              <div className="ma-tap pointer-events-none absolute left-1/2 top-[70%] h-14 w-14 -translate-x-1/2 rounded-full border-2 border-[#0070B8] bg-[#0070B8]/20 opacity-0" />
            </div>
          </div>
          <div className="ma-x pointer-events-none absolute left-1/2 top-[56%] md:left-[58%] md:top-1/2" aria-hidden>
            <AdLayers card />
          </div>
          <ol className="absolute inset-x-6 bottom-6 z-10 grid grid-cols-2 gap-x-4 gap-y-3 md:inset-x-auto md:bottom-auto md:left-[calc(58%+var(--ph)*0.245+5rem)] md:right-8 md:top-1/2 md:max-w-[19rem] md:-translate-y-1/2 md:grid-cols-1 md:gap-7">
            {ANATOMY.map((a, i) => (
              <li key={a.k} className="ma-note relative opacity-0 md:pl-14">
                <span className="absolute left-0 top-[0.55em] hidden h-px w-10 bg-brand-grad md:block" />
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#0070B8] md:text-[11px]">0{i + 1} · {a.k}</span>
                <p className="mt-0.5 text-xs leading-snug text-[#19183A]/70 md:mt-1 md:text-sm">{a.body}</p>
              </li>
            ))}
          </ol>
          <ul className="sr-only">{ANATOMY.map((a) => <li key={a.k}>{a.k}: {a.body}</li>)}</ul>
        </section>

        {/* 3 — Funnel */}
        <section data-bg="#052D69" className="ma-funnel relative h-[100svh] overflow-hidden text-white">
          <div ref={funnelMount} className="absolute inset-x-0 top-0 bottom-[34%] md:inset-y-0 md:left-[34%] md:right-0" aria-hidden data-cursor="Flow" />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_50%_at_65%_50%,rgba(0, 112, 184,0.25),transparent_70%)]" />
          <div className="pointer-events-none relative z-10 flex h-full flex-col justify-between px-6 pb-8 pt-20 md:w-[40%] md:justify-center md:px-10 md:pb-0 md:pt-0">
            <div>
              <p className={`${label} text-[#0070B8]`}>(02) The funnel</p>
              <h2 className={`ma-split ${h2} mb-6 text-[9vw] md:mb-10 md:text-[3.4vw]`}>Four stages. <span className="text-[#7FA4FF]">One system.</span></h2>
            </div>
            <div>
              <div className="flex items-end gap-4">
                <div className="h-[15vw] overflow-hidden font-display text-[15vw] font-black leading-none md:h-[6vw] md:text-[6vw]">
                  <div className="transition-transform duration-700 ease-[cubic-bezier(0.7,0,0.2,1)]" style={{ transform: `translateY(-${(stage * 100) / FUNNEL.length}%)` }}>
                    {FUNNEL.map((_, i) => <div key={i} className="h-[15vw] md:h-[6vw]">0{i + 1}</div>)}
                  </div>
                </div>
                <div className="pb-1">
                  <Swap text={FUNNEL[stage].tag} className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#0070B8]" />
                  <Swap text={FUNNEL[stage].k} className="text-2xl font-semibold md:text-3xl" />
                </div>
              </div>
              <p key={stage} className="ma-fade mt-4 min-h-[4.5em] max-w-sm text-sm leading-relaxed text-white/70 md:text-base">{FUNNEL[stage].body}</p>
              <div className="mt-6 hidden items-center gap-3 md:flex">
                {FUNNEL.map((f, i) => (
                  <span key={f.k} className={`rounded-full border px-3 py-1 text-xs transition-all duration-500 ${i === stage ? 'border-[#0070B8] bg-brand-grad text-white' : 'border-white/25 text-white/60'}`}>{f.k}</span>
                ))}
              </div>
            </div>
          </div>
          <div className="absolute bottom-10 right-6 top-24 hidden w-[2px] bg-white/10 md:right-10 md:block"><div className="ma-funnel-bar h-full origin-top scale-y-0 bg-brand-grad" /></div>
          <ol className="sr-only">{FUNNEL.map((f) => <li key={f.k}>{f.k}: {f.body}</li>)}</ol>
        </section>

        {/* 4 — Creative testing */}
        <section data-bg="#FCEBE0" className="ma-test relative flex h-[100svh] flex-col overflow-hidden px-6 pt-20 md:px-10 md:pt-24">
          <div className="relative z-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className={`${label} text-[#0070B8]`}>(03) Creative testing</p>
              <h2 className={`ma-split ${h2} text-[9vw] md:text-[3.4vw]`}>Test. Learn. <span className="text-[#0070B8]">Scale.</span></h2>
            </div>
            <div className="md:w-[24rem]">
              <div className="mb-2 flex gap-1.5">
                {TEST_PHASES.map((t, i) => (
                  <span key={t.k} className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-all duration-500 md:text-xs ${i === phase ? 'bg-brand-dark text-white' : i < phase ? 'bg-[#19183A]/10 text-[#19183A]/70' : 'bg-transparent text-[#19183A]/40 ring-1 ring-[#19183A]/15'}`}>{t.k}</span>
                ))}
              </div>
              <p key={phase} className="ma-fade min-h-[3em] text-sm leading-relaxed text-[#19183A]/70">{TEST_PHASES[phase].body}</p>
            </div>
          </div>
          <div className="relative flex flex-1 items-center justify-center py-4">
            <div className="ma-tgrid relative grid gap-2.5 md:gap-4">
              {SPECS.map((s, i) => (
                <div key={i} className="ma-tcard relative overflow-hidden rounded-xl bg-white shadow-[0_14px_30px_-18px_rgba(25,24,58,0.5)] ring-1 ring-[#19183A]/8">
                  {cr ? <img src={cr.cards[i]} alt="" className="block aspect-[4/5] w-full object-cover" /> : <div className="aspect-[4/5] w-full" style={{ background: s.bg }} />}
                  <div className="flex items-center gap-1.5 px-1.5 py-1 md:px-2 md:py-1.5">
                    <span className="font-mono text-[8px] font-semibold text-[#19183A]/60 md:text-[10px]">V{String(i + 1).padStart(2, '0')}</span>
                    <span className="h-1 flex-1 overflow-hidden rounded-full bg-[#19183A]/10 md:h-1.5"><span className="ma-tbar block h-full origin-left scale-x-0 rounded-full" style={{ background: WINNERS.includes(i) ? ORANGE : BLUE }} /></span>
                  </div>
                  {WINNERS.includes(i) && (
                    <span className="ma-win absolute left-1.5 top-1.5 rounded-full bg-brand-grad px-2 py-0.5 font-mono text-[8px] font-semibold uppercase tracking-[0.1em] text-white opacity-0 md:text-[10px]">Winner</span>
                  )}
                </div>
              ))}
            </div>
          </div>
          <p className="relative z-10 pb-5 text-center font-mono text-[10px] uppercase tracking-[0.2em] text-[#19183A]/45 md:text-[11px]">Bars show an illustrative read-out, not client data</p>
        </section>

        {/* 5 — Audiences */}
        <section data-bg="#19183A" className="ma-aud relative h-[100svh] overflow-hidden text-white">
          <div ref={audMount} className="absolute inset-0" aria-hidden data-cursor="Look" />
          <div className="pointer-events-none absolute inset-0 z-10" aria-hidden>
            {AUDIENCES.map((a, i) => (
              <div key={a.k} ref={(el) => { labelRefs.current[i] = el; }} className="ma-alabel opacity-0">
                <div className="flex -translate-y-1/2 items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${i === 0 ? 'bg-brand-grad' : i === 2 ? 'bg-brand-grad' : i === 3 ? 'bg-[#A39CB8]' : 'bg-white'}`} />
                  <span className="h-px w-6 bg-white/50 md:w-10" />
                  <span className="whitespace-nowrap rounded-full bg-white/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.16em] backdrop-blur md:text-[11px]">{a.k}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="pointer-events-none relative z-20 px-6 pt-20 md:absolute md:left-10 md:top-24 md:w-[34%] md:px-0 md:pt-0">
            <p className={`${label} text-[#0070B8]`}>(04) Audiences</p>
            <h2 className={`ma-split ${h2} text-[8.4vw] md:text-[3vw]`}>Start with who you know. <span className="text-[#7FA4FF]">Grow from there.</span></h2>
          </div>
          <div className="pointer-events-none absolute bottom-6 left-6 right-6 z-20 md:bottom-10 md:left-auto md:right-10 md:w-[22rem]">
            <Swap text={AUDIENCES[aud].k} className="font-display text-2xl font-extrabold md:text-3xl" />
            <p key={aud} className="ma-fade mt-2 text-sm leading-relaxed text-white/70 md:text-base">{AUDIENCES[aud].body}</p>
            <div className="mt-4 flex gap-1.5">
              {AUDIENCES.map((a, i) => <span key={a.k} className={`h-[3px] flex-1 rounded-full transition-colors duration-500 ${i <= aud ? 'bg-brand-grad' : 'bg-white/15'}`} />)}
            </div>
          </div>
          <ul className="sr-only">{AUDIENCES.map((a) => <li key={a.k}>{a.k}: {a.body}</li>)}</ul>
        </section>

        {/* 6 — Placements */}
        <section data-bg="#E7F5FD" className="ma-place relative h-[100svh] overflow-hidden">
          <div className="pointer-events-none absolute inset-x-0 bottom-[-4vw] select-none text-center font-display text-[34vw] font-black leading-none tracking-[-0.06em] md:bottom-auto md:left-auto md:right-[-2vw] md:top-1/2 md:-translate-y-1/2 md:text-right md:text-[24vw]" aria-hidden>
            <Swap text={PLACEMENTS[place].ratio} className="ma-outline" />
          </div>
          <div className="relative z-10 px-6 pt-20 md:absolute md:left-10 md:top-1/2 md:w-[30%] md:-translate-y-1/2 md:px-0 md:pt-0">
            <p className={`${label} text-[#0070B8]`}>(05) Placements</p>
            <h2 className={`ma-split ${h2} text-[8.4vw] md:text-[3.2vw]`}>One idea, cut for <span className="text-[#0070B8]">every screen.</span></h2>
            <ul className="mt-8 hidden space-y-2 md:block">
              {PLACEMENTS.map((pl, i) => (
                <li key={pl.k} className={`flex items-center gap-3 text-lg font-semibold transition-all duration-500 ${i === place ? 'translate-x-2 text-[#19183A]' : 'text-[#19183A]/35'}`}>
                  <span className={`h-2 w-2 rounded-full transition-colors ${i === place ? 'bg-brand-grad' : 'bg-[#19183A]/20'}`} />{pl.k}
                  <span className="font-mono text-xs font-normal opacity-60">{pl.ratio}</span>
                </li>
              ))}
            </ul>
            <p key={place} className="ma-fade mt-6 hidden max-w-xs text-sm leading-relaxed text-[#19183A]/70 md:block">{PLACEMENTS[place].body}</p>
            <div className="mt-3 md:hidden">
              <Swap text={`${PLACEMENTS[place].k} · ${PLACEMENTS[place].ratio}`} className="text-lg font-semibold" />
            </div>
          </div>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`ma-ghost-${i} pointer-events-none absolute left-1/2 top-[58%] border-2 border-[#0070B8]/60 opacity-0 md:left-[62%] md:top-1/2`} aria-hidden />
          ))}
          <div className="ma-screen absolute left-1/2 top-[58%] overflow-hidden bg-white md:left-[62%] md:top-1/2" aria-hidden>
            {/* Feed */}
            <div className="ma-pl absolute inset-0">{cr && <img src={cr.feed} alt="" className="h-full w-full object-cover" />}</div>
            {/* Stories */}
            <div className="ma-pl absolute inset-0">
              {cr && <img src={cr.story} alt="" className="h-full w-full object-cover" />}
            </div>
            {/* Reels */}
            <div className="ma-pl absolute inset-0">
              {cr && <img src={cr.reel} alt="" className="h-full w-full object-cover" />}
              <span className="absolute right-3 top-3 rounded-full bg-black/40 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-white">0:15</span>
            </div>
            {/* Messenger */}
            <div className="ma-pl absolute inset-0 flex flex-col bg-[#F7F8FC] p-3 text-[11px]">
              <div className="mb-3 flex items-center gap-2 border-b border-[#19183A]/10 pb-2">
                <span className="h-6 w-6 rounded-full bg-brand-grad" /><span className="font-semibold">yourbrand</span><span className="ml-auto h-2 w-2 rounded-full bg-[#0cce6b]" />
              </div>
              <div className="w-[70%] overflow-hidden rounded-2xl rounded-bl-md bg-white shadow-sm">
                {cr && <img src={cr.square} alt="" className="aspect-[16/10] w-full object-cover" />}
                <p className="px-2.5 py-2">Hi! Want to see the new range? Tap below and we will send it over.</p>
              </div>
              <div className="mt-2 self-end rounded-2xl rounded-br-md bg-brand-grad px-3 py-2 text-white">Yes please, in blue?</div>
              <div className="mt-2 w-[60%] rounded-2xl rounded-bl-md bg-white px-3 py-2 shadow-sm">Sending the blue one now.</div>
              <div className="mt-auto flex items-center gap-2 rounded-full bg-white px-3 py-2 text-[#19183A]/40 shadow-sm">Aa<span className="ml-auto text-[#0070B8]">➤</span></div>
            </div>
            {/* Audience Network */}
            <div className="ma-pl absolute inset-0 flex flex-col gap-2 bg-[#FFFFFF] p-3">
              <div className="flex items-center gap-2"><span className="h-4 w-4 rounded bg-[#19183A]/20" /><span className="h-2 w-20 rounded-full bg-[#19183A]/15" /><span className="ml-auto font-mono text-[9px] uppercase text-[#19183A]/40">Partner app</span></div>
              <div className="flex flex-1 items-center gap-3 overflow-hidden rounded-xl bg-white p-2 shadow-sm">
                {cr && <img src={cr.square} alt="" className="h-full max-h-full rounded-lg object-cover" style={{ aspectRatio: '1' }} />}
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-[9px] uppercase text-[#19183A]/40">Sponsored</p>
                  <p className="truncate font-display text-sm font-extrabold md:text-base">Built to last</p>
                  <span className="mt-2 inline-block rounded-full bg-brand-grad px-3 py-1 text-[10px] font-bold text-white">Install</span>
                </div>
              </div>
              <div className="h-2 w-3/4 rounded-full bg-[#19183A]/10" />
            </div>
          </div>
          <ul className="sr-only">{PLACEMENTS.map((pl) => <li key={pl.k}>{pl.k} ({pl.ratio}): {pl.body}</li>)}</ul>
        </section>

        {/* 7 — Reporting */}
        <section data-bg="#FCEBE0" className="ma-report relative px-5 py-[16vh] md:px-10">
          <div className="mx-auto mb-12 flex max-w-6xl flex-col gap-6 md:mb-16 md:flex-row md:items-end md:justify-between">
            <div>
              <p className={`${label} text-[#0070B8]`}>(06) Reporting</p>
              <h2 className={`ma-split ${h2} max-w-[16ch] text-[9vw] md:text-[3.6vw]`}>A weekly report you can read in <span className="text-[#0070B8]">two minutes.</span></h2>
            </div>
            <p className="ma-rise max-w-sm text-base leading-relaxed text-[#19183A]/70">Spend, results and cost per result, what we tested, what we learned and what we will change next week. Plain words, no vanity metrics.</p>
          </div>
          <div className="ma-dash-wrap mx-auto max-w-6xl">
            <div className="ma-dash rounded-[1.75rem] bg-white p-4 shadow-[0_60px_120px_-60px_rgba(25,24,58,0.55)] md:p-8">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="h-3 w-3 rounded-full bg-brand-grad" />
                  <span className="font-semibold">Weekly report</span>
                  <span className="font-mono text-xs text-[#19183A]/50">Week 12</span>
                </div>
                <span className="rounded-full bg-[#0070B8]/12 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#052D69] md:text-[11px]">Example layout · illustrative numbers</span>
              </div>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
                {REPORT_KPIS.map((k) => (
                  <div key={k.k} className="rounded-2xl bg-[#FFFFFF] p-4 md:p-5">
                    <p className="text-xs font-semibold text-[#052D69] md:text-sm">{k.k}</p>
                    <p className="ma-count mt-2 font-display text-2xl font-extrabold tabular-nums md:text-4xl">{k.pre}0{k.suf}</p>
                  </div>
                ))}
              </div>
              <div className="mt-3 grid gap-3 md:mt-4 md:grid-cols-[1.7fr_1fr] md:gap-4">
                <div className="rounded-2xl border border-[#19183A]/8 p-4 md:p-5">
                  <div className="mb-3 flex justify-between text-xs font-semibold md:text-sm"><span>Results per week</span><span className="font-mono text-[#19183A]/45">12 weeks</span></div>
                  <svg viewBox="0 0 600 210" className="h-auto w-full overflow-visible">
                    <defs>
                      <linearGradient id="ma-area-g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={BLUE} stopOpacity="0.25" /><stop offset="1" stopColor={BLUE} stopOpacity="0" /></linearGradient>
                    </defs>
                    {[0, 1, 2, 3].map((i) => <line key={i} x1="0" x2="600" y1={10 + i * 63} y2={10 + i * 63} stroke="#19183A" strokeOpacity="0.07" />)}
                    <path className="ma-area" d={`${lineD} L600,210 L0,210 Z`} fill="url(#ma-area-g)" />
                    <path className="ma-line" d={lineD} fill="none" stroke={BLUE} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1" />
                    {linePts.map(([x, y], i) => i === linePts.length - 1 && <circle key={i} cx={x} cy={y} r="6" fill={ORANGE} />)}
                  </svg>
                </div>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-1 md:gap-4">
                  <div className="flex flex-col items-center rounded-2xl bg-[#19183A] p-4 text-white md:p-5">
                    <span className="self-start text-xs font-semibold md:text-sm">ROAS</span>
                    <svg viewBox="0 0 200 112" className="mt-1 w-full max-w-[200px]">
                      <path d="M20,100 A80,80 0 0 1 180,100" fill="none" stroke="#fff" strokeOpacity="0.12" strokeWidth="14" strokeLinecap="round" />
                      <path className="ma-gauge-arc" d="M20,100 A80,80 0 0 1 180,100" fill="none" stroke={ORANGE} strokeWidth="14" strokeLinecap="round" pathLength={1} strokeDasharray="1" />
                      <line className="ma-needle" x1="100" y1="100" x2="100" y2="34" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
                      <circle cx="100" cy="100" r="6" fill="#fff" />
                    </svg>
                    <span className="font-display text-xl font-extrabold">{REPORT_ROAS}x</span>
                  </div>
                  <div className="rounded-2xl border border-[#19183A]/8 p-4 md:p-5">
                    <p className="mb-3 text-xs font-semibold md:text-sm">Spend by placement</p>
                    {[['Reels', 0.42], ['Feed', 0.31], ['Stories', 0.19], ['Other', 0.08]].map(([n, v]) => (
                      <div key={n as string} className="mb-2 flex items-center gap-2 text-[11px] md:text-xs">
                        <span className="w-12 text-[#19183A]/60">{n}</span>
                        <span className="h-2 flex-1 overflow-hidden rounded-full bg-[#19183A]/8"><span className="ma-rbar block h-full origin-left rounded-full bg-brand-grad" style={{ width: `${(v as number) * 100 * 2}%` }} /></span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 7b — Real data: the dashboard above is illustrative, this links to an actual report */}
        <section data-bg="#19183A" className="ma-real relative overflow-hidden px-6 py-[16vh] text-white md:px-10">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(45%_70%_at_78%_50%,rgba(0,112,184,0.35),transparent_70%)]" />
          <div className="relative mx-auto grid max-w-6xl gap-12 md:grid-cols-[1.3fr_1fr] md:items-center md:gap-16">
            <div>
              <p className={`${label} text-[#7cc4f2]`}>Real data</p>
              <h2 className={`ma-split ${h2} max-w-[16ch] text-[9vw] md:text-[3.6vw]`}>
                Want to read the <span className="text-[#7cc4f2]">real numbers?</span>
              </h2>
              <p className="ma-rise mt-6 max-w-md text-base leading-relaxed text-white/75 md:text-lg">
                The report above uses example numbers. If you want to read real data from a live campaign, with the actual spend, results and cost per result, click the button and open the full report.
              </p>
            </div>
            <div className="ma-rise flex flex-col items-start gap-4 md:items-center">
              <a
                href="https://obsidiansix.com/secure/Task-3.pdf"
                target="_blank"
                rel="noopener noreferrer"
                data-magnetic
                data-cursor="Open"
                className="group relative isolate inline-flex items-center gap-4 rounded-full bg-brand-grad py-2.5 pl-8 pr-2.5 text-lg font-semibold text-white shadow-[0_0_0_6px_rgba(0,112,184,0.25),0_24px_60px_-12px_rgba(0,112,184,0.85)] transition-transform duration-300 hover:scale-[1.04] md:py-3 md:pl-10 md:pr-3 md:text-xl"
              >
                {/* pulsing halo keeps the button highlighted */}
                <span aria-hidden="true" className="ma-real-halo absolute inset-0 -z-10 rounded-full bg-[#0070B8]/50" />
                Read the real report
                <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-[#052D69] transition-transform duration-300 group-hover:rotate-45 md:h-14 md:w-14">
                  <ArrowUpRight className="h-5 w-5 md:h-6 md:w-6" strokeWidth={2.25} />
                </span>
              </a>
            </div>
          </div>
        </section>

        {/* 8 — Deliverables */}
        <section data-bg="#0070B8" className="ma-deliv relative overflow-hidden px-6 py-[16vh] text-white md:px-10">
          <p className={`${label} text-[#19183A]`}>(07) What you get</p>
          <h2 className={`ma-split ${h2} mb-12 text-[9vw] md:mb-16 md:text-[3.6vw]`}>Everything, <span className="text-[#19183A]">under one roof.</span></h2>
          <ul className="ma-dlist border-b border-white/25">
            {DELIVERABLES.map(([t, b], i) => (
              <li key={t} className="border-t border-white/25">
                <div className="ma-drow-in grid gap-2 py-6 md:grid-cols-[4rem_1fr_22rem] md:items-center md:gap-8 md:py-8">
                  <span className="font-mono text-xs text-white/60">0{i + 1}</span>
                  <span className="font-display text-[7vw] font-extrabold leading-[1] tracking-[-0.03em] md:text-[3.4vw]">{t}</span>
                  <span className="text-sm text-white/75 md:text-base">{b}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <CaseStudies current="/meta-ads" />

        {/* 9 — CTA + footer */}
        <section data-bg="#0070B8" className="ma-cta relative min-h-[100svh] overflow-hidden text-white">
          <div className="ma-cta-fill absolute inset-0 bg-brand-grad" style={{ clipPath: 'circle(0% at 50% 85%)' }} />
          <div className="relative flex min-h-[100svh] flex-col justify-between px-6 pb-8 pt-[18vh] md:px-10">
            <div>
              <p className={`${label} text-white/70`}>(08) Ready when you are</p>
              <h2 className="ma-cta-title font-display text-[15vw] font-black uppercase leading-[0.86] tracking-[-0.05em] md:text-[10vw]">Let&apos;s run<br />your ads.</h2>
              <div className="mt-12 flex flex-col items-start gap-8 md:flex-row md:items-center md:justify-between">
                <p className="max-w-md text-lg text-white/85">Tell us what you sell and who buys it. We will reply within one working day with a first plan for your account.</p>
                <a href={MAIL} data-magnetic data-cursor="Hello" className="flex h-40 w-40 items-center justify-center rounded-full bg-white text-center text-base font-semibold text-[#052D69] shadow-[0_24px_60px_-20px_rgba(5,45,105,0.8)] transition-colors hover:bg-[#19183A] hover:text-white md:h-48 md:w-48 md:text-lg">
                  Plan my<br />campaign →
                </a>
              </div>
            </div>
            <footer className="mt-20 flex flex-col gap-6 border-t border-white/25 pt-6 text-sm text-white/80 md:flex-row md:items-center md:justify-between">
              <span>© {new Date().getFullYear()} Obsidian Six</span>
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                {NAV.map((n) => <Link key={n.href} href={n.href} className="ma-navlink hover:text-white">{n.label}</Link>)}
                <a href="mailto:info@obsidiansix.com" className="ma-navlink hover:text-white">info@obsidiansix.com</a>
              </div>
              <button type="button" className="ma-navlink text-left hover:text-white" onClick={() => goTo('.ma-hero')}>Back to top ↑</button>
            </footer>
          </div>
        </section>
      </main>
    </div>
  );
}
