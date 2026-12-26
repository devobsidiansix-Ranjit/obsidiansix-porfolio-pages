'use client';

import Link from 'next/link';
import { ArrowUpRight, FileText } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import './google-ads.css';
import {
  BIDDERS, CAMPAIGNS, HERO_QUERIES, INTENT, LOOP, MAIL, NAV, REPORT_KPIS, REPORT_SERIES, REPORT_TERMS, TRACK_NODES,
} from './google-ads-data';
import { createTerrainScene } from './scenes/terrain-scene';
import { createRingScene } from './scenes/ring-scene';
import CaseStudies from '@/components/common/case-studies';

gsap.registerPlugin(ScrollTrigger, SplitText);

const ORANGE = '#0070B8';
const INK = '#19183A';

type Lenis = { stop: () => void; start: () => void; scrollTo: (y: number | string | HTMLElement, o?: object) => void };
const getLenis = () => (window as Window & { __lenis?: Lenis }).__lenis;
const clamp01 = gsap.utils.clamp(0, 1);

// Scroll-scrubbed scramble: characters resolve left to right as t goes 0 → 1, with a band of
// random glyphs between the old and the new text. Deterministic, so it reverses cleanly.
const GLYPHS = 'abcdefghijklmnopqrstuvwxyz#%&*+=?/<>';
function scrambleMix(a: string, b: string, t: number) {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const len = Math.max(a.length, b.length);
  const frame = Math.floor(t * 36);
  let out = '';
  for (let i = 0; i < len; i++) {
    const k = i / len;
    if (t >= k * 0.7 + 0.3) out += b[i] ?? '';
    else if (t >= k * 0.7) out += (a[i] === ' ' && b[i] === ' ') ? ' ' : GLYPHS[(i * 7 + frame * 13) % GLYPHS.length];
    else out += a[i] ?? '';
  }
  return out.replace(/\s+$/, '');
}

// Types queries into an element, one after another, forever
function startTyper(el: HTMLElement, queries: string[], onQuery: (i: number) => void, opts: { loop?: boolean } = {}) {
  let q = 0;
  let c = 0;
  let deleting = false;
  let timer = 0;
  let stopped = false;
  onQuery(0);
  const step = () => {
    if (stopped) return;
    const text = queries[q];
    if (!deleting) {
      c++;
      el.textContent = text.slice(0, c);
      if (c >= text.length) {
        if (opts.loop === false && q === queries.length - 1) return;
        deleting = true;
        timer = window.setTimeout(step, 1700);
        return;
      }
      timer = window.setTimeout(step, 45 + Math.random() * 55);
    } else {
      c--;
      el.textContent = text.slice(0, c);
      if (c <= 0) {
        deleting = false;
        q = (q + 1) % queries.length;
        onQuery(q);
        timer = window.setTimeout(step, 320);
        return;
      }
      timer = window.setTimeout(step, 22);
    }
  };
  timer = window.setTimeout(step, 200);
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}

// Text that re-animates letter by letter whenever it changes
function Swap({ text, className = '' }: { text: string; className?: string }) {
  let n = 0;
  return (
    <span className={`block overflow-hidden pb-[0.12em] ${className}`} aria-live="polite">
      <span key={text} className="block">
        {text.split(' ').map((w, wi) => (
          <span key={wi} className="inline-block whitespace-nowrap">
            {w.split('').map((ch) => (
              <span key={n} className="ga-swap-ch inline-block" style={{ animationDelay: `${n++ * 14}ms` }}>{ch}</span>
            ))}
            {' '}
          </span>
        ))}
      </span>
    </span>
  );
}

function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return;
    const el = ref.current!;
    document.documentElement.classList.add('ga-cursor-on');
    gsap.set(el, { xPercent: -50, yPercent: -50, opacity: 0 });
    const x = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3' });
    const y = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3' });
    let label = '';
    const move = (e: PointerEvent) => {
      x(e.clientX);
      y(e.clientY);
      const t = (e.target as HTMLElement).closest?.('[data-cursor], a, button') as HTMLElement | null;
      const next = t ? t.dataset.cursor ?? '·' : '';
      if (next !== label) {
        label = next;
        if (labelRef.current) labelRef.current.textContent = next === '·' ? '' : next;
        const size = next ? (next === '·' ? 44 : 92) : 12;
        gsap.to(el, { width: size, height: size, backgroundColor: next === '·' ? 'rgba(0, 112, 184,0.3)' : ORANGE, duration: 0.45, ease: 'expo.out' });
      }
      gsap.to(el, { opacity: 1, duration: 0.3 });
    };
    const leave = () => gsap.to(el, { opacity: 0, duration: 0.3 });
    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerleave', leave);
    return () => {
      document.documentElement.classList.remove('ga-cursor-on');
      window.removeEventListener('pointermove', move);
      document.removeEventListener('pointerleave', leave);
    };
  }, []);
  return (
    <div ref={ref} aria-hidden className="pointer-events-none fixed left-0 top-0 z-[200] hidden h-3 w-3 items-center justify-center rounded-full bg-[#0070B8] font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-white [@media(pointer:fine)]:flex">
      <span ref={labelRef} />
    </div>
  );
}

function SearchIcon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.6-3.6" />
    </svg>
  );
}

// Each campaign panel gets its own little object
function CampaignObject({ k }: { k: string }) {
  if (k === 'search') {
    return (
      <div className="ga-o-search w-full max-w-[300px] space-y-3">
        <div className="flex items-center gap-2 rounded-full bg-white px-4 py-2.5 shadow-[0_10px_30px_-18px_rgba(25,24,58,0.6)]">
          <SearchIcon className="h-4 w-4 text-[#19183A]/50" />
          <span className="font-mono text-xs text-[#19183A]/70">plumber near me</span>
        </div>
        {[0, 1, 2].map((i) => (
          <div key={i} className={`ga-o-res rounded-2xl p-3 ${i === 0 ? 'bg-[#19183A] text-white' : 'bg-white'}`}>
            <span className={`mb-2 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] ${i === 0 ? 'text-[#0070B8]' : 'text-[#19183A]/40'}`}>{i === 0 ? 'Sponsored' : 'Result'}</span>
            <span className={`ga-o-line block h-2 origin-left rounded-full ${i === 0 ? 'bg-white/80' : 'bg-[#19183A]/15'}`} style={{ width: `${[86, 70, 62][i]}%` }} />
            <span className={`ga-o-line mt-1.5 block h-2 origin-left rounded-full ${i === 0 ? 'bg-white/30' : 'bg-[#19183A]/10'}`} style={{ width: `${[64, 52, 58][i]}%` }} />
          </div>
        ))}
      </div>
    );
  }
  if (k === 'pmax') {
    const faces = [['Search', '#19183A', '#FFFFFF'], ['YouTube', '#0070B8', '#19183A'], ['Display', '#052D69', '#FFFFFF'], ['Maps', '#FFFFFF', '#19183A'], ['Gmail', '#FCEBE0', '#19183A'], ['Discover', '#E7F5FD', '#052D69']];
    return (
      <div className="relative h-[150px] w-[150px] [perspective:800px] md:h-[180px] md:w-[180px]">
        <div className="ga-cube absolute inset-0 [--h:75px] md:[--h:90px]">
          {faces.map(([n, bg, fg]) => <div key={n} style={{ background: bg, color: fg, border: '1px solid rgba(25,24,58,0.12)' }}>{n}</div>)}
        </div>
      </div>
    );
  }
  if (k === 'shopping') {
    return (
      <div className="relative h-[200px] w-[260px]">
        {['₹2,499', '₹3,199', '₹1,899'].map((price, i) => (
          <div key={price} className="ga-o-prod absolute bottom-0 left-1/2 -ml-[70px] w-[140px] origin-bottom rounded-2xl bg-white p-3 shadow-[0_18px_40px_-24px_rgba(25,24,58,0.6)]">
            <div className="mb-3 aspect-square rounded-xl" style={{ background: ['#FCEBE0', '#E7F5FD', '#FFFFFF'][i] }}>
              <div className="flex h-full items-center justify-center">
                <div className="h-10 w-16 rounded-[40%_60%_30%_30%] bg-[#19183A]" style={{ transform: `rotate(${-12 + i * 10}deg)` }} />
              </div>
            </div>
            <span className="block h-1.5 w-4/5 rounded-full bg-[#19183A]/15" />
            <span className="mt-2 block font-mono text-sm font-semibold text-[#19183A]">{price}</span>
            <span className="block font-mono text-[10px] text-[#19183A]/50">Sample store</span>
          </div>
        ))}
      </div>
    );
  }
  if (k === 'youtube') {
    const C = 2 * Math.PI * 46;
    return (
      <div className="relative flex aspect-video w-full max-w-[300px] items-center justify-center overflow-hidden rounded-2xl bg-[#19183A]">
        <div className="absolute inset-0 bg-[radial-gradient(60%_80%_at_30%_30%,rgba(0, 112, 184,0.35),transparent)]" />
        <div className="relative h-24 w-24">
          <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
            <circle cx="50" cy="50" r="46" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="4" />
            <circle className="ga-o-yt-ring" cx="50" cy="50" r="46" fill="none" stroke={ORANGE} strokeWidth="4" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C} />
          </svg>
          <div className="ga-o-yt-play absolute inset-[18px] flex items-center justify-center rounded-full bg-brand-grad">
            <div className="ml-1 h-0 w-0 border-y-[11px] border-l-[18px] border-y-transparent border-l-[#19183A]" />
          </div>
        </div>
        <span className="absolute bottom-3 right-3 rounded bg-black/50 px-2 py-1 font-mono text-[10px] text-white">Skip ad in <span className="ga-o-yt-n">5</span></span>
        <div className="absolute inset-x-0 bottom-0 h-1 bg-white/10"><div className="ga-o-yt-bar h-full origin-left scale-x-0 bg-brand-grad" /></div>
      </div>
    );
  }
  if (k === 'display') {
    const bans = [
      { c: 'col-span-2 row-span-1', bg: '#19183A' },
      { c: 'col-span-1 row-span-2', bg: '#0070B8' },
      { c: 'col-span-1 row-span-1', bg: '#E7F5FD' },
      { c: 'col-span-1 row-span-1', bg: '#FCEBE0' },
      { c: 'col-span-2 row-span-1', bg: '#052D69' },
      { c: 'col-span-1 row-span-1', bg: '#FFFFFF' },
    ];
    return (
      <div className="grid h-[190px] w-[260px] grid-cols-3 grid-rows-3 gap-2">
        {bans.map((b, i) => (
          <div key={i} className={`ga-o-ban rounded-xl border border-[#19183A]/10 ${b.c}`} style={{ background: b.bg }}>
            <span className={`m-2 block h-1.5 w-1/2 rounded-full ${['#19183A', '#052D69', '#0070B8'].includes(b.bg) ? 'bg-white/50' : 'bg-[#19183A]/20'}`} />
          </div>
        ))}
      </div>
    );
  }
  // demand gen: a feed scrolling in a phone
  return (
    <div className="relative h-[230px] w-[130px] overflow-hidden rounded-[26px] border-[5px] border-[#19183A] bg-[#FFFFFF]">
      <div className="ga-o-feed space-y-2 p-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="rounded-xl p-1.5" style={{ background: i % 3 === 1 ? '#0070B8' : '#FFFFFF' }}>
            <div className="mb-1.5 aspect-[4/3] rounded-lg" style={{ background: ['#E7F5FD', '#19183A', '#FCEBE0'][i % 3] }} />
            <span className="block h-1 w-3/4 rounded-full bg-[#19183A]/20" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function GoogleAdsPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const terrainMount = useRef<HTMLDivElement>(null);
  const ringMount = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [stage, setStage] = useState(0);
  const [task, setTask] = useState(0);

  useLayoutEffect(() => {
    const root = rootRef.current!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const terrain = terrainMount.current ? createTerrainScene(terrainMount.current, { reduced }) : null;
    let ring: ReturnType<typeof createRingScene> = null;
    const splits: SplitText[] = [];
    const stops: (() => void)[] = [];
    const tickers: gsap.TickerCallback[] = [];
    let ctx: gsap.Context | null = null;
    let cancelled = false;

    const html = document.documentElement;
    html.style.overflow = 'hidden';
    requestAnimationFrame(() => getLenis()?.stop());
    window.scrollTo(0, 0);

    document.fonts.ready.then(() => {
      if (cancelled) return;
      ring = ringMount.current ? createRingScene(ringMount.current, { reduced, onActive: setTask }) : null;
      ctx = gsap.context(() => {
        const q = gsap.utils.selector(root);
        const one = <T extends HTMLElement = HTMLElement>(sel: string) => root.querySelector(sel) as T;

        // ---------- Preloader → hero intro ----------
        const heroChars = new SplitText(q('.ga-hl'), { type: 'chars,words', charsClass: 'ga-char', mask: 'words' });
        splits.push(heroChars);
        gsap.set(heroChars.chars, { yPercent: 120 });
        gsap.set(q('.ga-hero-fade'), { y: 24, opacity: 0 });
        gsap.set(q('.ga-search'), { scaleX: 0.2, opacity: 0 });
        gsap.set(q('.ga-res'), { y: 40, opacity: 0 });
        const typed = one('.ga-typed');
        const intro = { v: reduced ? 1 : 0 };
        const dots = one('.ga-pre-dots');
        const dotState = { v: 0 };
        gsap.timeline({ defaults: { ease: 'expo.inOut' } })
          .to(dotState, { v: 1, duration: reduced ? 0.1 : 1.1, ease: 'none', onUpdate: () => (dots.textContent = '.'.repeat(1 + (Math.floor(dotState.v * 9) % 3))) })
          .to(q('.ga-pre-bar'), { scaleX: 1, duration: reduced ? 0.1 : 1.1, ease: 'power2.inOut' }, 0)
          .to(q('.ga-pre'), { clipPath: 'inset(0% 0% 100% 0%)', duration: 1 })
          .to(intro, { v: 1, duration: 2.2, ease: 'power2.out', onUpdate: () => terrain?.setIntro(intro.v) }, '-=0.6')
          .to(heroChars.chars, { yPercent: 0, duration: 1.2, stagger: 0.022, ease: 'expo.out' }, '<')
          .to(q('.ga-search'), { scaleX: 1, opacity: 1, duration: 1, ease: 'expo.out' }, '<0.35')
          .to(q('.ga-res'), { y: 0, opacity: 1, duration: 0.9, stagger: 0.09, ease: 'expo.out' }, '<0.35')
          .to(q('.ga-hero-fade'), { y: 0, opacity: 1, duration: 0.9, stagger: 0.06, ease: 'expo.out' }, '<')
          .add(() => {
            html.style.overflow = '';
            getLenis()?.start();
            gsap.set(q('.ga-pre'), { display: 'none' });
            if (reduced) {
              typed.textContent = HERO_QUERIES[0];
              terrain?.setActive(0);
            } else stops.push(startTyper(typed, HERO_QUERIES, (i) => terrain?.setActive(i)));
          }, '<');

        // ---------- 1 Hero: results fall away, camera dives into the keyword terrain ----------
        const searchEl = one('.ga-search');
        gsap.set(q('.ga-cap-line'), { yPercent: 110 });
        gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: '.ga-hero', start: 'top top', end: '+=230%', pin: true, scrub: true, invalidateOnRefresh: true,
            onUpdate: (s) => terrain?.setProgress(s.progress),
          },
        })
          // fromTo with an explicit start: this timeline is built while the intro still has the cards
          // hidden (y: 40, opacity: 0), and a plain .to() at time 0 would record that hidden state as its
          // start, so the first card vanished on the first scroll and never came back on the way up
          .fromTo(q('.ga-res'), { y: 0, rotation: 0, xPercent: 0, opacity: 1 }, {
            y: (i) => innerHeight * (0.85 + i * 0.18), rotation: (i) => [-14, 11, -7][i] ?? 0, xPercent: (i) => [-12, 16, -4][i] ?? 0,
            opacity: 0, ease: 'power2.in', duration: 3, stagger: 0.35, immediateRender: false,
          }, 0)
          .fromTo(q('.ga-hl-wrap'), { yPercent: 0, opacity: 1 }, { yPercent: -35, opacity: 0, duration: 2.4, ease: 'power1.in', immediateRender: false }, 0.2)
          .fromTo(q('.ga-hero-out'), { y: 0, opacity: 1 }, { y: -24, opacity: 0, duration: 1.6, immediateRender: false }, 0)
          .to(searchEl, {
            // offsetTop ignores transforms, so this is stable across refreshes
            y: () => -(searchEl.offsetTop - (innerWidth < 768 ? 72 : 84)),
            scale: innerWidth < 768 ? 0.92 : 0.78, duration: 2.6, ease: 'power2.inOut',
          }, 1.2)
          .to(q('.ga-cap-line'), { yPercent: 0, stagger: 0.3, duration: 1.4, ease: 'power3.out' }, 5.6)
          .to({}, { duration: 3 });
        // Hand-off: terrain dims, search bar and caption lift away as the intent section arrives
        ScrollTrigger.create({
          trigger: '.ga-intent', start: 'top bottom', end: 'top 55%', scrub: true,
          onUpdate: (s) => terrain?.setFade(1 - s.progress),
        });
        gsap.fromTo([searchEl, one('.ga-hero-cap')], { opacity: 1 }, {
          opacity: 0, y: () => -innerHeight * 0.1, ease: 'power1.in', immediateRender: false,
          scrollTrigger: { trigger: '.ga-intent', start: 'top bottom', end: 'top 40%', scrub: true },
        });

        // ---------- 2 Intent: the query decodes from browse → compare → buy, heat rises ----------
        {
          const qEl = one('.ga-intent-q');
          const fill = one('.ga-meter-fill');
          const knob = one('.ga-meter-knob');
          const heat = one('.ga-heat');
          let lastStage = -1;
          const render = (p: number) => {
            // holds at 0–0.18, 0.42–0.58, 0.82–1; decodes in between
            const t1 = clamp01((p - 0.18) / 0.24);
            const t2 = clamp01((p - 0.58) / 0.24);
            qEl.textContent = t2 > 0 ? scrambleMix(INTENT[1].query, INTENT[2].query, t2) : scrambleMix(INTENT[0].query, INTENT[1].query, t1);
            const st = t2 > 0.5 ? 2 : t1 > 0.5 ? 1 : 0;
            if (st !== lastStage) {
              lastStage = st;
              setStage(st);
            }
            const m = 0.08 + p * 0.92;
            gsap.set(fill, { scaleX: m });
            gsap.set(knob, { left: `${m * 100}%` });
            gsap.set(heat, { scale: 0.25 + p * 1.5, opacity: 0.15 + p * 0.85 });
          };
          render(0);
          ScrollTrigger.create({ trigger: '.ga-intent', start: 'top top', end: '+=260%', pin: true, scrub: true, onUpdate: (s) => render(s.progress) });
        }

        // ---------- 3 Campaign types: horizontal track with velocity skew ----------
        const track = one('.ga-track');
        const dist = () => Math.max(0, track.scrollWidth - innerWidth);
        let campVel = 0;
        let skew = 0;
        const panelsIn = q('.ga-panel-in');
        const hTween = gsap.to(track, {
          x: () => -dist(), ease: 'none',
          scrollTrigger: {
            trigger: '.ga-camp', start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: 1, invalidateOnRefresh: true,
            onUpdate: (s) => {
              campVel = s.getVelocity();
              gsap.set(one('.ga-camp-bar'), { scaleX: s.progress });
            },
          },
        });
        if (!reduced) {
          const skewTick = () => {
            const target = gsap.utils.clamp(-9, 9, -campVel / 260);
            campVel *= 0.88;
            const next = skew + (target - skew) * 0.14;
            if (Math.abs(next - skew) > 0.005 || Math.abs(next) > 0.01) {
              skew = Math.abs(next) < 0.01 ? 0 : next;
              gsap.set(panelsIn, { skewX: skew });
            }
          };
          gsap.ticker.add(skewTick);
          tickers.push(skewTick);
        }
        const inPanel = (sel: string, vars: gsap.TweenVars, from: gsap.TweenVars) => {
          const el = one(sel);
          if (!el) return;
          const panel = el.closest('.ga-panel');
          gsap.fromTo(q(sel), from, {
            ...vars, ease: 'none',
            scrollTrigger: { trigger: panel, containerAnimation: hTween, start: 'left 95%', end: 'center 55%', scrub: true },
          });
        };
        inPanel('.ga-o-line', { scaleX: 1, stagger: 0.1 }, { scaleX: 0.15 });
        inPanel('.ga-o-res', { y: 0, stagger: 0.12 }, { y: (i: number) => 30 + i * 30 });
        inPanel('.ga-cube', { rotateY: 300, rotateX: -24 }, { rotateY: -60, rotateX: 18 });
        inPanel('.ga-o-prod', { rotation: (i: number) => (i - 1) * 16, x: (i: number) => (i - 1) * 70, y: (i: number) => (i === 1 ? -14 : 0) }, { rotation: 0, x: 0, y: 0 });
        inPanel('.ga-o-yt-ring', { strokeDashoffset: 0 }, { strokeDashoffset: 2 * Math.PI * 46 });
        inPanel('.ga-o-yt-bar', { scaleX: 1 }, { scaleX: 0 });
        inPanel('.ga-o-yt-play', { scale: 1, rotation: 0 }, { scale: 0.6, rotation: -90 });
        inPanel('.ga-o-ban', { x: 0, y: 0, rotation: 0, opacity: 1, stagger: 0.06 }, {
          x: (i: number) => [-80, 90, -60, 70, -90, 60][i], y: (i: number) => [-60, -40, 70, 50, 80, -70][i], rotation: (i: number) => [-20, 16, 12, -14, 8, -10][i], opacity: 0.4,
        });
        inPanel('.ga-o-feed', { yPercent: -48 }, { yPercent: 0 });
        {
          const n = one('.ga-o-yt-n');
          const o = { v: 5 };
          if (n) gsap.to(o, {
            v: 0, ease: 'none', onUpdate: () => (n.textContent = String(Math.ceil(o.v))),
            scrollTrigger: { trigger: n.closest('.ga-panel'), containerAnimation: hTween, start: 'left 95%', end: 'center 55%', scrub: true },
          });
        }

        // ---------- 4 Auction: bids race, quality fills, the ranks re-sort ----------
        {
          const final = [...BIDDERS].map((b, i) => ({ i, r: b.bid * b.qs })).sort((a, b) => b.r - a.r);
          const slotOf = BIDDERS.map((_, i) => final.findIndex((f) => f.i === i));
          const qsC = 2 * Math.PI * 15;
          const tl = gsap.timeline({
            defaults: { ease: 'power2.out' },
            scrollTrigger: { trigger: '.ga-auction', start: 'top top', end: '+=260%', pin: true, scrub: 0.6 },
          });
          tl.fromTo(q('.ga-bid'), { scaleX: 0.04 }, { scaleX: 1, stagger: 0.25, duration: 2.2 }, 0)
            .fromTo(q('.ga-phase'), { opacity: 0.3 }, { opacity: 1, duration: 0.3, stagger: 3 }, 0);
          q('.ga-bid-n').forEach((el, i) => {
            const o = { v: 0 };
            tl.to(o, { v: BIDDERS[i].bid, duration: 2.2, onUpdate: () => (el.textContent = `₹${Math.round(o.v)}`) }, i * 0.25);
          });
          tl.fromTo(q('.ga-qs-arc'), { strokeDashoffset: qsC }, { strokeDashoffset: (i: number) => qsC * (1 - BIDDERS[i].qs / 10), stagger: 0.2, duration: 2 }, 3);
          q('.ga-qs-n').forEach((el, i) => {
            const o = { v: 0 };
            tl.to(o, { v: BIDDERS[i].qs, duration: 2, onUpdate: () => (el.textContent = String(Math.round(o.v))) }, 3 + i * 0.2);
          });
          q('.ga-rank').forEach((el, i) => {
            const o = { v: 0 };
            tl.fromTo(el, { opacity: 0.25 }, { opacity: 1, duration: 0.6 }, 5.4);
            tl.to(o, { v: BIDDERS[i].bid * BIDDERS[i].qs, duration: 1.2, onUpdate: () => (el.textContent = String(Math.round(o.v))) }, 5.4);
          });
          tl.to(q('.ga-row'), { yPercent: (i: number) => (slotOf[i] - i) * 100, duration: 2, ease: 'power3.inOut' }, 7)
            .to(q('.ga-slot'), { yPercent: (i: number) => (slotOf[i] - i) * 100, duration: 2, ease: 'power3.inOut' }, 7.2)
            .to(q('.ga-row.is-you .ga-row-card'), { backgroundColor: ORANGE, backgroundImage: 'linear-gradient(135deg, #052D69 0%, #0070B8 100%)', color: '#FFFFFF', duration: 0.8 }, 8.4)
            .to(q('.ga-slot.is-you .ga-slot-card'), { backgroundColor: ORANGE, backgroundImage: 'linear-gradient(135deg, #052D69 0%, #0070B8 100%)', color: '#FFFFFF', scale: 1.04, duration: 0.8 }, 8.6)
            .fromTo(q('.ga-auction-win'), { yPercent: 100 }, { yPercent: 0, duration: 1 }, 8.6)
            .to({}, { duration: 1.4 });
        }

        // ---------- 5 Tracking: a path draws click → CRM, pulses travel along it ----------
        {
          const flow = one('.ga-flow');
          const svg = one<HTMLElement>('.ga-flow-svg') as unknown as SVGSVGElement;
          const segs = q('.ga-seg') as unknown as SVGPathElement[];
          const nodes = q('.ga-node');
          const pulses = q('.ga-pulse') as unknown as SVGCircleElement[];
          let lens: number[] = [];
          let drawn = 0;
          let visible = false;
          const layout = () => {
            const fr = flow.getBoundingClientRect();
            svg.setAttribute('viewBox', `0 0 ${fr.width} ${fr.height}`);
            const pts = nodes.map((n) => {
              const r = n.getBoundingClientRect();
              return [r.left + r.width / 2 - fr.left, r.top + r.height / 2 - fr.top];
            });
            lens = segs.map((seg, i) => {
              const [x0, y0] = pts[i];
              const [x1, y1] = pts[i + 1];
              const horiz = Math.abs(x1 - x0) > Math.abs(y1 - y0);
              const d = horiz
                ? `M${x0},${y0} C${x0 + (x1 - x0) * 0.55},${y0} ${x1 - (x1 - x0) * 0.55},${y1} ${x1},${y1}`
                : `M${x0},${y0} C${x0},${y0 + (y1 - y0) * 0.55} ${x1},${y1 - (y1 - y0) * 0.55} ${x1},${y1}`;
              seg.setAttribute('d', d);
              const L = seg.getTotalLength();
              seg.style.strokeDasharray = `${L}`;
              return L;
            });
            draw(drawn);
          };
          const draw = (d: number) => {
            drawn = d;
            segs.forEach((seg, i) => (seg.style.strokeDashoffset = `${(lens[i] ?? 0) * (1 - clamp01(d - i))}`));
            nodes.forEach((n, i) => n.classList.toggle('is-on', d >= i - 0.02));
          };
          layout();
          ScrollTrigger.addEventListener('refresh', layout);
          stops.push(() => ScrollTrigger.removeEventListener('refresh', layout));
          gsap.timeline({
            scrollTrigger: {
              trigger: '.ga-track-sec', start: 'top top', end: '+=220%', pin: true, scrub: true,
              onUpdate: (s) => draw(clamp01(s.progress / 0.78) * 4),
              onToggle: (s) => (visible = s.isActive),
            },
          })
            .fromTo(q('.ga-flow-cap'), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1, ease: 'none' }, 7.6)
            .to({}, { duration: 1.4 }, 8.6);
          // also visible a little before/after the pin, so pulses don't pop
          ScrollTrigger.create({ trigger: '.ga-track-sec', start: 'top bottom', end: 'bottom top', onToggle: (s) => (visible = s.isActive) });
          if (!reduced) {
            let t = 0;
            const pulseTick = (_time: number, dms: number) => {
              if (!visible) return;
              t += dms / 1000;
              pulses.forEach((c, k) => {
                if (drawn < 0.05) {
                  c.style.opacity = '0';
                  return;
                }
                const u = ((t * 0.22 + k / pulses.length) % 1) * drawn;
                const i = Math.min(segs.length - 1, Math.floor(u));
                const pt = segs[i].getPointAtLength((u - i) * (lens[i] ?? 0));
                c.setAttribute('cx', String(pt.x));
                c.setAttribute('cy', String(pt.y));
                c.style.opacity = '1';
              });
            };
            gsap.ticker.add(pulseTick);
            tickers.push(pulseTick);
          }
        }

        // ---------- 6 Optimisation loop: the 3D ring of weekly tasks turns ----------
        ScrollTrigger.create({
          trigger: '.ga-loop', start: 'top top', end: '+=300%', pin: true, scrub: true,
          onUpdate: (s) => {
            ring?.setProgress(s.progress);
            gsap.set(one('.ga-loop-bar'), { scaleX: s.progress });
          },
        });
        ScrollTrigger.create({ trigger: '.ga-loop', start: 'top bottom', end: 'top top', scrub: true, onUpdate: (s) => gsap.set(one('.ga-loop-canvas'), { opacity: s.progress, scale: 0.85 + s.progress * 0.15 }) });

        // ---------- 7 Reporting: the dashboard unfolds toward you, numbers count up ----------
        gsap.fromTo(q('.ga-dash'), { rotateX: 42, y: 140, scale: 0.88 }, {
          rotateX: 0, y: 0, scale: 1, ease: 'none',
          scrollTrigger: { trigger: '.ga-report', start: 'top bottom', end: 'top 12%', scrub: true },
        });
        q('.ga-kpi-n').forEach((el, i) => {
          const o = { v: 0 };
          const k = REPORT_KPIS[i];
          el.textContent = k.fmt(0);
          gsap.to(o, {
            v: k.v, ease: 'none', onUpdate: () => (el.textContent = k.fmt(o.v)),
            scrollTrigger: { trigger: '.ga-dash', start: 'top 85%', end: 'top 25%', scrub: true },
          });
        });
        {
          const line = one<HTMLElement>('.ga-chart-line') as unknown as SVGPathElement;
          const L = line.getTotalLength();
          gsap.fromTo(line, { strokeDasharray: L, strokeDashoffset: L }, {
            strokeDashoffset: 0, ease: 'none',
            scrollTrigger: { trigger: '.ga-dash', start: 'top 75%', end: 'top 15%', scrub: true },
          });
          gsap.fromTo(q('.ga-chart-area'), { opacity: 0 }, { opacity: 1, ease: 'none', scrollTrigger: { trigger: '.ga-dash', start: 'top 40%', end: 'top 15%', scrub: true } });
          gsap.fromTo(q('.ga-term-bar'), { scaleX: 0 }, { scaleX: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: '.ga-dash', start: 'top 70%', end: 'top 20%', scrub: true } });
        }

        // ---------- 8 CTA: the search bar finds us; letters drop into place ----------
        {
          const ctaTyped = one('.ga-cta-typed');
          let started = false;
          ScrollTrigger.create({
            trigger: '.ga-cta', start: 'top 60%',
            onEnter: () => {
              if (started) return;
              started = true;
              if (reduced) ctaTyped.textContent = 'google ads agency that reports weekly';
              else stops.push(startTyper(ctaTyped, ['google ads agency that reports weekly'], () => {}, { loop: false }));
            },
          });
          const cta = new SplitText(q('.ga-cta-title'), { type: 'words,chars', charsClass: 'ga-char' });
          splits.push(cta);
          gsap.fromTo(cta.chars, { yPercent: -130, rotation: (i: number) => ((i * 37) % 50) - 25, opacity: 0 }, {
            yPercent: 0, rotation: 0, opacity: 1, stagger: 0.04, ease: 'none',
            scrollTrigger: { trigger: '.ga-cta', start: 'top 80%', end: 'top 15%', scrub: true },
          });
          gsap.fromTo(q('.ga-cta-ad'), { y: 60, rotateX: -30, opacity: 0 }, {
            y: 0, rotateX: 0, opacity: 1, ease: 'none', transformPerspective: 900,
            scrollTrigger: { trigger: '.ga-cta', start: 'top 55%', end: 'top 10%', scrub: true },
          });
        }

        // Section headings rise line by line out of a mask
        q('.ga-split').forEach((el) => {
          const sp = new SplitText(el, { type: 'lines', mask: 'lines' });
          splits.push(sp);
          gsap.from(sp.lines, {
            yPercent: 115, stagger: 0.1, duration: 1.1, ease: 'expo.out',
            scrollTrigger: { trigger: el, start: 'top 88%' },
          });
        });

        // ---------- Page-wide: background colour morphs, scrubbed, section to section ----------
        const secs = q('[data-bg]');
        secs.forEach((sec, i) => {
          if (i === 0) return;
          gsap.fromTo(root, { backgroundColor: secs[i - 1].dataset.bg }, {
            backgroundColor: sec.dataset.bg, ease: 'none', immediateRender: false,
            scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top 25%', scrub: true },
          });
        });

        // Header hides on the way down, returns on the way up; progress bar along the top
        const header = one('.ga-header');
        const progress = one('.ga-progress');
        let hidden = false;
        ScrollTrigger.create({
          start: 0, end: 'max',
          onUpdate: (s) => {
            const hide = s.direction === 1 && s.scroll() > 300;
            if (hide !== hidden) {
              hidden = hide;
              gsap.to(header, { yPercent: hide ? -120 : 0, duration: 0.6, ease: 'power3', overwrite: 'auto' });
            }
            gsap.set(progress, { scaleX: s.progress });
          },
        });

        // Magnetic buttons
        q('[data-magnetic]').forEach((el) => {
          const mx = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3' });
          const my = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3' });
          el.addEventListener('pointermove', (ev) => {
            const e = ev as PointerEvent;
            const r = el.getBoundingClientRect();
            mx((e.clientX - r.left - r.width / 2) * 0.3);
            my((e.clientY - r.top - r.height / 2) * 0.3);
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
      stops.forEach((s) => s());
      tickers.forEach((t) => gsap.ticker.remove(t));
      ctx?.revert();
      splits.forEach((s) => s.revert());
      terrain?.destroy();
      ring?.destroy();
    };
  }, []);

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
  const qsC = 2 * Math.PI * 15;

  // sample chart geometry
  const CW = 600;
  const CH = 200;
  const max = Math.max(...REPORT_SERIES) * 1.15;
  const pts = REPORT_SERIES.map((v, i) => [(i / (REPORT_SERIES.length - 1)) * CW, CH - (v / max) * CH]);
  const lineD = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const areaD = `${lineD} L${CW},${CH} L0,${CH} Z`;

  return (
    <div ref={rootRef} className="ga-root relative w-full overflow-x-clip bg-[#19183A] font-sans text-[#19183A]">
      <Cursor />

      {/* Preloader */}
      <div className="ga-pre fixed inset-0 z-[150] flex flex-col justify-between bg-[#19183A] p-6 text-[#FFFFFF] md:p-10" style={{ clipPath: 'inset(0% 0% 0% 0%)' }}>
        <div className="flex items-center justify-between text-sm">
          <span className="text-lg font-semibold">Obsidian<span className="font-serif font-normal italic">Six</span></span>
          <span className="font-mono text-xs uppercase tracking-[0.2em] opacity-60">Google Ads</span>
        </div>
        <div>
          <p className="mb-6 font-display text-[11vw] font-extrabold leading-none tracking-[-0.04em] md:text-[6vw]">Searching<span className="ga-pre-dots text-[#0070B8]">.</span></p>
          <div className="h-px w-full bg-white/15"><div className="ga-pre-bar h-px origin-left scale-x-0 bg-brand-grad" /></div>
        </div>
      </div>

      {/* Header */}
      <div className="ga-progress fixed left-0 top-0 z-[120] h-[3px] w-full origin-left scale-x-0 bg-brand-grad" />
      <header className="ga-header fixed inset-x-0 top-0 z-[110] flex items-center justify-between px-6 py-5 text-white mix-blend-difference md:px-10">
        <Link href="/" className="text-lg font-semibold tracking-tight">Obsidian<span className="font-serif font-normal italic">Six</span></Link>
        <nav className="hidden items-center gap-6 text-sm xl:flex">
          {NAV.map((n) => <Link key={n.href} href={n.href} className="ga-navlink">{n.label}</Link>)}
          <span className="ga-navlink is-active">Google ads</span>
          <a href={MAIL} className="ga-navlink">Contact</a>
        </nav>
        <button type="button" className="text-sm font-semibold xl:hidden" onClick={() => setMenuOpen(true)}>Menu</button>
      </header>

      {/* Menu */}
      <div className={`fixed inset-0 z-[130] flex flex-col justify-between bg-[#19183A] p-6 text-[#FFFFFF] transition-[clip-path] duration-700 ease-[cubic-bezier(0.7,0,0.2,1)] xl:hidden ${menuOpen ? '[clip-path:inset(0_0_0_0)]' : 'pointer-events-none [clip-path:inset(0_0_100%_0)]'}`}>
        <div className="flex items-center justify-between">
          <span className="text-lg font-semibold">Obsidian<span className="font-serif font-normal italic">Six</span></span>
          <button type="button" className="text-sm font-semibold" onClick={() => setMenuOpen(false)}>Close</button>
        </div>
        <nav className="flex flex-col gap-2 text-4xl font-semibold tracking-tight">
          {NAV.map((n) => <Link key={n.href} href={n.href} onClick={() => setMenuOpen(false)}>{n.label}</Link>)}
          <span className="font-serif font-normal italic text-[#0070B8]">Google ads</span>
        </nav>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm opacity-70">
          {[['Campaigns', '.ga-camp'], ['Auction', '.ga-auction'], ['Reporting', '.ga-report'], ['Contact', '.ga-cta']].map(([l, s]) => (
            <button key={s} type="button" onClick={() => goTo(s)}>{l}</button>
          ))}
        </div>
      </div>

      <main className="relative z-[1]">
        {/* 1 — Hero */}
        <section data-bg="#19183A" className="ga-hero relative h-[100svh] overflow-hidden text-[#FFFFFF]">
          <div ref={terrainMount} className="absolute inset-0" aria-hidden />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_42%,rgba(25,24,58,0.72),rgba(25,24,58,0)_75%)]" />
          <div className="relative z-10 mx-auto flex h-full max-w-6xl flex-col items-center justify-center px-5 pt-10 text-center md:px-10">
            <div className="ga-hero-out">
              <p className={`ga-hero-fade ${label} flex items-center justify-center gap-3 text-[#E7F5FD]`}>
                <span className="h-2 w-2 rounded-full bg-brand-grad" /> Google Ads management
              </p>
            </div>
            <h1 className="ga-hl-wrap font-display text-[10.5vw] font-extrabold leading-[0.98] tracking-[-0.045em] md:text-[5.8vw]">
              <span className="ga-hl block">Be the answer</span>
              <span className="ga-hl block font-serif font-normal italic tracking-[-0.02em] text-[#0070B8]">they&apos;re searching for.</span>
            </h1>
            <div className="ga-search relative z-20 mt-8 flex w-full max-w-[640px] items-center gap-3 rounded-full border border-white/15 bg-[#FFFFFF] py-2 pl-5 pr-2 text-left text-[#19183A] shadow-[0_30px_60px_-30px_rgba(0,0,0,0.7)] md:mt-10">
              <SearchIcon className="h-5 w-5 shrink-0 text-[#19183A]/50" />
              <span className="min-w-0 flex-1 truncate font-mono text-sm md:text-lg"><span className="ga-typed" /><span className="ga-caret" /></span>
              <span className="rounded-full bg-brand-grad px-4 py-2 text-xs font-semibold md:px-5 md:text-sm">Search</span>
            </div>
            <div className="ga-results mt-3 w-full max-w-[640px] space-y-2 text-left">
              <div className="ga-res rounded-2xl border border-[#0070B8]/60 bg-[#19183A]/80 p-4 backdrop-blur md:p-5">
                <div className="mb-1 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#0070B8] md:text-[11px]">
                  <span className="rounded bg-brand-grad px-1.5 py-0.5 font-semibold text-white">Sponsored</span> yourbusiness.in
                </div>
                <p className="text-base font-semibold md:text-xl">Your business, first. Book in two taps.</p>
                <div className="mt-2 hidden gap-2 md:flex">
                  {['Call now', 'Prices', 'Reviews', 'Directions'].map((s) => <span key={s} className="rounded-full border border-white/20 px-3 py-1 text-xs text-white/75">{s}</span>)}
                </div>
              </div>
              {[0, 1].map((i) => (
                <div key={i} className="ga-res rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-sm">
                  <span className="block h-2 w-1/3 rounded-full bg-white/20" />
                  <span className="mt-2 block h-3 w-3/4 rounded-full bg-white/15" />
                  <span className="mt-2 block h-2 w-2/3 rounded-full bg-white/10" />
                </div>
              ))}
            </div>
          </div>
          <div className="ga-hero-out pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-end justify-between px-6 pb-6 md:px-10 md:pb-8">
            <p className="ga-hero-fade max-w-xs text-sm text-white/65">Search, Shopping, YouTube and Performance Max campaigns, built and managed weekly.</p>
            <div className="ga-hero-fade hidden items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-white/70 md:flex">
              <span className="relative block h-10 w-6 rounded-full border border-white/40"><span className="ga-scroll-dot absolute left-1/2 top-2 h-2 w-1 rounded-full bg-brand-grad" /></span>
              Scroll to dive in
            </div>
          </div>
          <div className="ga-hero-cap pointer-events-none absolute inset-x-0 bottom-[12%] z-10 px-6 text-center font-display text-[7.6vw] font-extrabold leading-[1.04] tracking-[-0.04em] md:bottom-[10%] md:text-[3.9vw]">
            <span className="block overflow-hidden"><span className="ga-cap-line block">Every peak is a search</span></span>
            <span className="block overflow-hidden"><span className="ga-cap-line block font-serif font-normal italic tracking-[-0.02em] text-[#0070B8]">with money behind it.</span></span>
          </div>
        </section>

        {/* 2 — Intent */}
        <section data-bg="#FCEBE0" className="ga-intent relative flex h-[100svh] flex-col justify-center overflow-hidden px-5 md:px-10">
          <div className="ga-heat pointer-events-none absolute bottom-[-55vmax] left-1/2 h-[110vmax] w-[110vmax] -translate-x-1/2 rounded-full" style={{ transform: 'translateX(-50%) scale(0.25)', opacity: 0.15 }} />
          <div className="relative mx-auto w-full max-w-6xl">
            <p className={`${label} text-[#052D69]`}>(02) Intent</p>
            <h2 className={`ga-split mb-8 max-w-[18ch] text-balance text-[8vw] md:max-w-none md:mb-12 md:text-[3.4vw] ${h2}`}>Not every search is worth a click.</h2>
            <div className="mb-8 rounded-[1.5rem] border border-[#19183A]/10 bg-white/70 p-4 backdrop-blur md:mb-12 md:rounded-full md:px-8 md:py-6">
              <div className="flex items-center gap-3 md:gap-5">
                <SearchIcon className="h-5 w-5 shrink-0 text-[#19183A]/40 md:h-8 md:w-8" />
                <p className="ga-intent-q min-h-[2.5em] flex-1 font-mono text-[5.4vw] font-medium leading-tight md:min-h-0 md:text-[2.6vw]">{INTENT[0].query}</p>
              </div>
            </div>
            <div className="grid gap-8 md:grid-cols-[1.2fr_1fr] md:items-end md:gap-16">
              <div>
                <div className="mb-3 flex justify-between font-mono text-[11px] font-semibold uppercase tracking-[0.18em]">
                  {INTENT.map((s, i) => <span key={s.stage} className={`transition-colors duration-500 ${i <= stage ? 'text-[#19183A]' : 'text-[#19183A]/35'}`}>{s.stage}</span>)}
                </div>
                <div className="relative h-3 rounded-full bg-[#19183A]/10">
                  <div className="ga-meter-fill absolute inset-0 origin-left rounded-full bg-gradient-to-r from-[#052D69] via-[#0070B8] to-[#0070B8]" style={{ transform: 'scaleX(0.08)' }} />
                  <div className="ga-meter-knob absolute top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-[#FFFFFF] bg-[#19183A]" style={{ left: '8%' }} />
                </div>
                <p className="mt-4 font-mono text-xs text-[#19183A]/60">Intent meter · how close this search is to a sale</p>
              </div>
              <div className="min-h-[170px]">
                <Swap text={INTENT[stage].title} className="font-display text-2xl font-extrabold tracking-[-0.03em] md:text-3xl" />
                <p key={stage} className="ga-fade-up mt-2 text-[15px] leading-relaxed text-[#19183A]/75 md:text-base">{INTENT[stage].body}</p>
                <span key={`m${stage}`} className="ga-fade-up mt-4 inline-block rounded-full bg-brand-dark px-4 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FFFFFF]">{INTENT[stage].match}</span>
              </div>
            </div>
          </div>
        </section>

        {/* 3 — Campaign types: horizontal */}
        <section data-bg="#E7F5FD" className="ga-camp relative h-[100svh] overflow-hidden">
          <div className="ga-track flex h-full w-max items-center gap-5 pl-5 pr-[10vw] md:gap-8 md:pl-10">
            <div className="flex w-[82vw] shrink-0 flex-col justify-center md:w-[38vw]">
              <p className={`${label} text-[#052D69]`}>(03) Campaign types</p>
              <h2 className={`text-[12vw] md:text-[5.4vw] ${h2}`}>Six ways <span className="font-serif font-normal italic tracking-[-0.02em] text-[#0070B8]">to show up.</span></h2>
              <p className="mt-6 max-w-sm text-[#19183A]/70">We pick the mix from your goal and budget, not from a template. Most accounts start with Search and grow from there.</p>
              <div className="mt-8 flex items-center gap-4">
                <div className="h-[2px] w-40 bg-[#19183A]/10"><div className="ga-camp-bar h-full origin-left scale-x-0 bg-brand-grad" /></div>
                <span className="font-mono text-xs text-[#19183A]/60">Scroll →</span>
              </div>
            </div>
            {CAMPAIGNS.map((c, i) => (
              <article key={c.key} className="ga-panel h-[74svh] w-[84vw] shrink-0 md:h-[72vh] md:w-[30vw] md:min-w-[380px]" data-cursor={c.name.split(' ')[0]}>
                <div className={`ga-panel-in flex h-full flex-col justify-between rounded-[2rem] p-6 md:p-8 ${i === 1 ? 'bg-[#19183A] text-white' : i === 3 ? 'bg-brand-light' : 'bg-white'}`}>
                  <span className="font-mono text-xs font-semibold text-[#0070B8]">0{i + 1} / 0{CAMPAIGNS.length}</span>
                  <div className="flex flex-1 items-center justify-center py-4"><CampaignObject k={c.key} /></div>
                  <div>
                    <h3 className="font-display text-2xl font-extrabold tracking-[-0.03em] md:text-3xl">{c.name}</h3>
                    <p className={`mt-2 text-sm leading-relaxed md:text-[15px] ${i === 1 ? 'text-white/70' : 'text-[#19183A]/70'}`}>{c.line}</p>
                    <p className={`mt-3 border-t pt-3 font-mono text-[10px] uppercase tracking-[0.16em] md:text-[11px] ${i === 1 ? 'border-white/15 text-white/55' : 'border-[#19183A]/10 text-[#19183A]/50'}`}>Best for · {c.best}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 4 — Auction */}
        <section data-bg="#052D69" className="ga-auction relative flex h-[100svh] items-center overflow-hidden px-5 text-white md:px-10">
          <div className="mx-auto grid w-full max-w-6xl gap-6 md:grid-cols-[1.25fr_1fr] md:gap-14">
            <div>
              <p className={`${label} text-[#0070B8]`}>(04) The auction</p>
              <h2 className={`ga-split mb-3 text-[8.4vw] md:text-[3.3vw] ${h2}`}>An auction runs on every search.</h2>
              <p className="mb-5 max-w-lg text-sm text-white/65 md:mb-8 md:text-base">The highest bid doesn&apos;t automatically win. Ad Rank weighs your bid against ad quality, so a sharper ad and landing page can take the top spot for less.</p>
              <div className="mb-3 flex gap-4 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] md:text-[11px]">
                <span className="ga-phase">① Bid</span><span className="ga-phase">② Quality</span><span className="ga-phase">③ Ad rank</span>
              </div>
              <div className="ga-rows relative">
                {BIDDERS.map((b) => (
                  <div key={b.name} className={`ga-row h-[58px] py-1 md:h-[72px] ${b.you ? 'is-you relative z-10' : ''}`}>
                    <div className={`ga-row-card flex h-full items-center gap-3 rounded-2xl px-3 md:gap-4 md:px-4 ${b.you ? 'bg-white text-[#19183A]' : 'bg-white/[0.07]'}`}>
                      <span className="w-[74px] shrink-0 text-xs font-semibold md:w-[104px] md:text-sm">{b.name}</span>
                      <div className="flex flex-1 items-center gap-2">
                        <div className="h-2 flex-1 rounded-full" style={{ background: 'rgba(127,127,160,0.22)' }}>
                          <div className={`ga-bid h-full origin-left rounded-full ${b.you ? 'bg-[#19183A]' : 'bg-brand-grad'}`} style={{ width: `${b.bid}%` }} />
                        </div>
                        <span className="ga-bid-n w-9 text-right font-mono text-[11px] md:text-xs">₹0</span>
                      </div>
                      <div className="relative h-9 w-9 shrink-0" title="Quality score">
                        <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
                          <circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="3" />
                          <circle className="ga-qs-arc" cx="18" cy="18" r="15" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray={qsC} strokeDashoffset={qsC} />
                        </svg>
                        <span className="ga-qs-n absolute inset-0 flex items-center justify-center font-mono text-[11px] font-semibold">0</span>
                      </div>
                      <span className="ga-rank w-10 text-right font-mono text-sm font-semibold md:w-12 md:text-base">0</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-3 overflow-hidden">
                <p className="ga-auction-win font-mono text-xs text-[#0070B8] md:text-sm">→ Position 1 with the third-highest bid. Illustrative, simplified auction.</p>
              </div>
            </div>
            <div className="hidden md:block">
              <div className="rounded-[2rem] bg-[#FFFFFF] p-5 text-[#19183A] shadow-[0_40px_80px_-40px_rgba(0,0,0,0.6)]">
                <div className="mb-4 flex items-center gap-2 rounded-full bg-white px-4 py-2.5">
                  <SearchIcon className="h-4 w-4 text-[#19183A]/50" />
                  <span className="font-mono text-sm">teeth whitening near me</span>
                </div>
                <div className="relative">
                  {BIDDERS.map((b) => (
                    <div key={b.name} className={`ga-slot h-[92px] py-1 ${b.you ? 'is-you relative z-10' : ''}`}>
                      <div className="ga-slot-card h-full rounded-2xl bg-white p-3">
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] opacity-60">Sponsored · {b.you ? 'yourbusiness.in' : b.name.toLowerCase().replace(' ', '') + '.com'}</span>
                        <p className="mt-1 text-sm font-semibold">{b.you ? 'Same-day whitening · Book online' : `${b.name}: whitening offers`}</p>
                        <span className="mt-2 block h-1.5 w-3/4 rounded-full bg-current opacity-15" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5 — Landing page + tracking */}
        <section data-bg="#FCEBE0" className="ga-track-sec relative flex h-[100svh] flex-col overflow-hidden px-5 pb-6 pt-20 md:px-10 md:pb-10 md:pt-24">
          <div className="mx-auto w-full max-w-6xl md:flex md:items-end md:justify-between md:gap-10">
            <div>
              <p className={`${label} text-[#052D69]`}>(05) Landing page &amp; tracking</p>
              <h2 className={`ga-split text-[8.4vw] md:text-[3.3vw] ${h2}`}>From click to customer, <span className="font-serif font-normal italic tracking-[-0.02em] text-[#0070B8]">tracked.</span></h2>
            </div>
            <p className="mt-3 max-w-sm text-sm text-[#19183A]/65 md:mt-0 md:text-base">We build or fix the page the ad lands on, then wire GA4, conversion tags and your CRM so every lead traces back to its keyword.</p>
          </div>
          <div className="ga-flow relative mx-auto mt-4 w-full max-w-6xl flex-1 md:mt-6">
            <svg className="ga-flow-svg absolute inset-0 h-full w-full overflow-visible" aria-hidden>
              {TRACK_NODES.slice(1).map((n) => (
                <g key={n.k}>
                  <path className="ga-seg" fill="none" stroke={ORANGE} strokeWidth="2.5" strokeLinecap="round" />
                </g>
              ))}
              {Array.from({ length: 6 }).map((_, i) => <circle key={i} className="ga-pulse" r="5" fill={ORANGE} style={{ opacity: 0 }} />)}
            </svg>
            {TRACK_NODES.map((n, i) => (
              <div key={n.k} className="ga-node z-10 w-[40vw] max-w-[200px] md:w-[17vw]">
                <div className="ga-node-card rounded-2xl border-2 border-[#19183A]/10 bg-white p-3 md:p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="ga-node-dot h-2.5 w-2.5 rounded-full bg-[#19183A]/20 transition-colors duration-500" />
                    <span className="font-mono text-[10px] text-[#19183A]/40">0{i + 1}</span>
                  </div>
                  {n.k === 'tag' ? (
                    <code className="mb-2 block truncate rounded-lg bg-[#19183A] px-2 py-1.5 font-mono text-[9px] text-[#0070B8] md:text-[10px]">event: &apos;conversion&apos;</code>
                  ) : n.k === 'form' ? (
                    <div className="mb-2 space-y-1"><span className="block h-2 rounded bg-[#19183A]/10" /><span className="block h-2 rounded bg-[#19183A]/10" /><span className="block h-2 w-1/2 rounded bg-brand-grad" /></div>
                  ) : n.k === 'page' ? (
                    <div className="mb-2 grid grid-cols-3 gap-1"><span className="col-span-3 h-5 rounded bg-brand-light" /><span className="h-3 rounded bg-[#19183A]/10" /><span className="h-3 rounded bg-[#19183A]/10" /><span className="h-3 rounded bg-brand-grad" /></div>
                  ) : null}
                  <p className="text-sm font-semibold md:text-base">{n.title}</p>
                  <p className="text-[11px] text-[#19183A]/60 md:text-xs">{n.body}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="ga-flow-cap mx-auto mt-2 w-full max-w-6xl text-center font-display text-lg font-extrabold tracking-[-0.03em] md:text-2xl" style={{ opacity: 0 }}>
            Every lead, traced back to the search <span className="font-serif font-normal italic text-[#0070B8]">that brought it.</span>
          </p>
        </section>

        {/* 6 — Optimisation loop */}
        <section data-bg="#19183A" className="ga-loop relative h-[100svh] overflow-hidden text-white">
          <div ref={ringMount} className="ga-loop-canvas absolute inset-x-0 bottom-[22%] top-[14%] md:inset-y-0 md:left-[34%] md:right-0" aria-hidden data-cursor="Weekly" />
          <div className="pointer-events-none relative z-10 flex h-full flex-col justify-between px-6 pb-8 pt-20 md:w-[40%] md:justify-center md:px-10 md:pb-0 md:pt-0">
            <div>
              <p className={`${label} text-[#0070B8]`}>(06) Optimisation</p>
              <h2 className={`ga-split mb-4 text-[9vw] md:mb-10 md:text-[3.6vw] ${h2}`}>Every week, <span className="font-serif font-normal italic tracking-[-0.02em] text-[#0070B8]">the loop turns.</span></h2>
            </div>
            <div>
              <div className="flex items-end gap-4">
                <span className="font-display text-[14vw] font-extrabold leading-none tracking-[-0.06em] md:text-[6vw]">{String(task + 1).padStart(2, '0')}</span>
                <div className="pb-1 md:pb-2">
                  <span className="font-mono text-xs text-[#0070B8]">{LOOP[task].day}</span>
                  <Swap text={LOOP[task].title} className="text-xl font-semibold md:text-2xl" />
                </div>
              </div>
              <p key={task} className="ga-fade-up mt-2 max-w-sm text-sm text-white/65 md:text-base">{LOOP[task].body}</p>
              <div className="mt-5 h-[2px] w-48 bg-white/10"><div className="ga-loop-bar h-full origin-left scale-x-0 bg-brand-grad" /></div>
            </div>
          </div>
          <ol className="sr-only">{LOOP.map((l) => <li key={l.title}>{l.day}: {l.title}. {l.body}</li>)}</ol>
        </section>

        {/* 7 — Reporting */}
        <section data-bg="#FCEBE0" className="ga-report relative px-5 py-[16vh] md:px-10">
          <div className="mx-auto max-w-6xl">
            <div className="mb-10 grid gap-6 md:mb-14 md:grid-cols-2 md:items-end">
              <div>
                <p className={`${label} text-[#052D69]`}>(07) Reporting</p>
                <h2 className={`ga-split text-[9vw] md:text-[3.6vw] ${h2}`}>Numbers you can read <span className="font-serif font-normal italic tracking-[-0.02em] text-[#0070B8]">on a Monday.</span></h2>
              </div>
              <p className="max-w-md text-[#19183A]/70 md:justify-self-end">One page every week: what we spent, what it brought in, what we changed and what&apos;s next. Plus a live dashboard you can open any time.</p>
            </div>
            <div className="[perspective:1400px]">
              <div className="ga-dash origin-[50%_0%] rounded-[2rem] bg-white p-4 shadow-[0_50px_100px_-50px_rgba(25,24,58,0.55)] md:p-8">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-display text-lg font-extrabold tracking-[-0.02em] md:text-xl">Weekly report</p>
                    <p className="font-mono text-[11px] text-[#19183A]/50">Example layout of the report you receive</p>
                  </div>
                  <span className="rounded-full border border-[#0070B8] bg-brand-light px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#19183A]">Sample data · not a client result</span>
                </div>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
                  {REPORT_KPIS.map((k) => (
                    <div key={k.k} className="rounded-2xl bg-[#FFFFFF] p-4 md:p-5">
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#19183A]/55 md:text-[11px]">{k.k}</p>
                      <p className="ga-kpi-n mt-2 font-display text-2xl font-extrabold tabular-nums tracking-[-0.03em] md:text-4xl">0</p>
                    </div>
                  ))}
                </div>
                <div className="mt-3 grid gap-3 md:mt-4 md:grid-cols-[1.6fr_1fr] md:gap-4">
                  <div className="rounded-2xl border border-[#19183A]/10 p-4 md:p-5">
                    <p className="mb-4 text-sm font-semibold">Leads per week <span className="font-normal text-[#19183A]/50">(sample)</span></p>
                    <svg viewBox={`0 -10 ${CW} ${CH + 20}`} className="h-auto w-full overflow-visible" role="img" aria-label="Sample line chart of leads per week">
                      <defs>
                        <linearGradient id="ga-area" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={ORANGE} stopOpacity="0.22" />
                          <stop offset="100%" stopColor={ORANGE} stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      {[0, 0.25, 0.5, 0.75, 1].map((g) => <line key={g} x1="0" x2={CW} y1={CH * g} y2={CH * g} stroke={INK} strokeOpacity="0.07" />)}
                      <path className="ga-chart-area" d={areaD} fill="url(#ga-area)" />
                      <path className="ga-chart-line" d={lineD} fill="none" stroke={ORANGE} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
                      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="5" fill={ORANGE} stroke="#fff" strokeWidth="2" />
                    </svg>
                    <div className="mt-2 flex justify-between font-mono text-[10px] text-[#19183A]/45"><span>Week 1</span><span>Week 12</span></div>
                  </div>
                  <div className="rounded-2xl border border-[#19183A]/10 p-4 md:p-5">
                    <p className="mb-4 text-sm font-semibold">Top search terms <span className="font-normal text-[#19183A]/50">(sample)</span></p>
                    <div className="space-y-3">
                      {REPORT_TERMS.map((t) => (
                        <div key={t.t}>
                          <p className="mb-1 font-mono text-[11px] text-[#19183A]/70">{t.t}</p>
                          <div className="h-2 rounded-full bg-[#19183A]/[0.06]"><div className="ga-term-bar h-full origin-left rounded-full bg-[#052D69]" style={{ width: `${t.v * 100}%` }} /></div>
                        </div>
                      ))}
                    </div>
                    <p className="mt-5 border-t border-[#19183A]/10 pt-3 text-xs text-[#19183A]/65"><span className="font-semibold text-[#19183A]">Changed this week:</span> 14 negatives added, bids raised on two converting terms, new headline test live.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 7b — Real data: the report above is an example layout, this links to an actual report */}
        <section data-bg="#FCEBE0" className="ga-real relative px-5 pb-[16vh] text-[#19183A] md:px-10">
          <div className="mx-auto max-w-6xl">
            <div className="relative grid gap-10 overflow-hidden rounded-[2rem] bg-white p-6 shadow-[0_50px_100px_-50px_rgba(25,24,58,0.55)] md:grid-cols-[1.25fr_1fr] md:items-center md:gap-12 md:p-12">
              <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-light blur-2xl" />
              <div className="relative">
                <span className="mb-5 inline-block rounded-full border border-[#0070B8] bg-brand-light px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#19183A]">Real data · live account</span>
                <h2 className={`ga-split max-w-[16ch] text-[9vw] md:text-[3.2vw] ${h2}`}>
                  Want to read the <span className="font-serif font-normal italic tracking-[-0.02em] text-[#0070B8]">real numbers?</span>
                </h2>
                <p className="mt-5 max-w-md text-[#19183A]/70">
                  The report above is an example layout. If you want to read real data from a live Google Ads account, with the actual spend, clicks, conversions and cost per conversion, click the button and open the full report.
                </p>
              </div>

              <div className="relative flex flex-col items-start gap-5 md:items-center">
                {/* the report as a file card */}
                <div className="flex w-full max-w-sm items-center gap-4 rounded-2xl border border-[#19183A]/10 bg-[#FCEBE0]/60 p-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-grad text-white">
                    <FileText className="h-6 w-6" strokeWidth={2} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-semibold">Google Ads × Obsidian Six</p>
                    <p className="font-mono text-[11px] text-[#19183A]/55">PDF report · opens in a new tab</p>
                  </div>
                </div>
                <a
                  href="https://obsidiansix.com/secure/GOOGLE_ADS_X_OBS.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  data-magnetic
                  data-cursor="Open"
                  className="group relative isolate inline-flex items-center gap-4 rounded-full bg-brand-grad py-2.5 pl-8 pr-2.5 text-lg font-semibold text-white shadow-[0_0_0_6px_rgba(0,112,184,0.18),0_24px_50px_-14px_rgba(0,112,184,0.8)] transition-transform duration-300 hover:scale-[1.04] md:py-3 md:pl-10 md:pr-3 md:text-xl"
                >
                  {/* pulsing halo keeps the button highlighted */}
                  <span aria-hidden="true" className="ga-real-halo absolute inset-0 -z-10 rounded-full bg-[#0070B8]/50" />
                  Read the real report
                  <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-[#052D69] transition-transform duration-300 group-hover:rotate-45 md:h-14 md:w-14">
                    <ArrowUpRight className="h-5 w-5 md:h-6 md:w-6" strokeWidth={2.25} />
                  </span>
                </a>
              </div>
            </div>
          </div>
        </section>

        <CaseStudies current="/google-ads" />

        {/* 8 — CTA + footer */}
        <section data-bg="#E7F5FD" className="ga-cta relative bg-brand-light flex min-h-[100svh] flex-col justify-between px-5 pb-8 pt-[16vh] text-[#19183A] md:px-10">
          <div className="mx-auto w-full max-w-6xl">
            <p className={`${label} text-[#19183A]`}>(08) Ready when they are</p>
            <h2 className="ga-cta-title font-display text-[15vw] font-extrabold leading-[0.9] tracking-[-0.06em] md:text-[11vw]">Get found.</h2>
            <div className="mt-10 max-w-2xl md:mt-14">
              <div className="flex items-center gap-3 rounded-full bg-white py-2 pl-5 pr-2 shadow-[0_24px_50px_-30px_rgba(25,24,58,0.7)]">
                <SearchIcon className="h-5 w-5 shrink-0 text-[#19183A]/50" />
                <span className="min-w-0 flex-1 truncate font-mono text-sm md:text-lg"><span className="ga-cta-typed" /><span className="ga-caret" /></span>
                <span className="rounded-full bg-brand-dark px-4 py-2 text-xs font-semibold text-white md:text-sm">Search</span>
              </div>
              <a href={MAIL} data-magnetic data-cursor="Hello" className="ga-cta-ad mt-3 block rounded-[1.5rem] bg-brand-dark p-5 text-white transition-opacity hover:opacity-95 md:p-7">
                <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#0070B8] md:text-[11px]">
                  <span className="rounded bg-brand-grad px-1.5 py-0.5 font-semibold text-white">Sponsored</span> obsidiansix.com
                </span>
                <span className="mt-2 block font-display text-xl font-extrabold tracking-[-0.03em] md:text-3xl">Obsidian Six · Google Ads, managed weekly</span>
                <span className="mt-2 block text-sm text-white/70 md:text-base">Free account audit · Clear weekly reports · Reply within one working day</span>
                <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-grad px-5 py-2.5 text-sm font-semibold text-white">info@obsidiansix.com →</span>
              </a>
            </div>
          </div>
          <footer className="mx-auto mt-20 flex w-full max-w-6xl flex-col gap-6 border-t border-[#19183A]/20 pt-6 text-sm text-[#19183A]/75 md:flex-row md:items-center md:justify-between">
            <span>© {new Date().getFullYear()} Obsidian Six</span>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              {NAV.map((n) => <Link key={n.href} href={n.href} className="ga-navlink hover:text-[#19183A]">{n.label}</Link>)}
              <a href="mailto:info@obsidiansix.com" className="ga-navlink hover:text-[#19183A]">info@obsidiansix.com</a>
            </div>
            <button type="button" className="ga-navlink text-left hover:text-[#19183A]" onClick={() => goTo('.ga-hero')}>Back to top ↑</button>
          </footer>
        </section>
      </main>
    </div>
  );
}
