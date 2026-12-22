'use client';

import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { ArrowUpRight, AtSign, Briefcase, Camera, Clapperboard, Mic, Newspaper, PenLine, Play, UserRound, type LucideIcon } from 'lucide-react';
import {
  DELIVERABLES, GROWTH, MAIL, MARQUEE_A, MARQUEE_B, NAV, PILLARS, PLATFORMS, POSITION_ROWS, POSITION_SENTENCE,
} from './pb-data';
import { createPortraitScene } from './scenes/portrait-scene';
import { createRingScene } from './scenes/ring-scene';
import './personal-branding.css';
import CaseStudies from '@/components/common/case-studies';

gsap.registerPlugin(ScrollTrigger, SplitText);

const ORANGE = '#0070B8';
// Spotlight radius as a share of the viewport's short side (shared with the particle disc)
const discRatio = () => (window.innerWidth < 768 ? 0.2 : 0.13);

const ICONS: Record<string, LucideIcon> = {
  briefcase: Briefcase, camera: Camera, play: Play, at: AtSign, mic: Mic,
  pen: PenLine, user: UserRound, clapper: Clapperboard, news: Newspaper,
};

// Growth path nodes, in % of the path box: desktop climbs left → right, mobile snakes downward
const NODES = [
  { x: 4, y: 86, mx: 8, my: 3 },
  { x: 35, y: 63, mx: 8, my: 34 },
  { x: 65, y: 40, mx: 8, my: 64 },
  { x: 95, y: 13, mx: 8, my: 95 },
];
const PATH_D = 'M4 86 C 16 86, 22 63, 35 63 S 52 40, 65 40 S 84 13, 95 13';
const PATH_M = 'M8 3 C 1 13, 1 24, 8 34 C 15 44, 15 54, 8 64 C 1 74, 1 85, 8 95';

// Spotlight route across the giant words (x%, y%), traced with a Catmull-Rom curve
const SPOT_X = [50, 50, 26, 70, 34, 62, 50];
const SPOT_Y = [50, 50, 32, 42, 66, 58, 50];

type Lenis = { scrollTo: (y: number | string | HTMLElement, o?: object) => void };
const getLenis = () => (window as Window & { __lenis?: Lenis }).__lenis;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const catmull = (pts: number[], t: number) => {
  const n = pts.length - 1;
  const s = clamp01(t) * n;
  const i = Math.min(n - 1, Math.floor(s));
  const u = s - i;
  const p0 = pts[Math.max(0, i - 1)];
  const p1 = pts[i];
  const p2 = pts[i + 1];
  const p3 = pts[Math.min(n, i + 2)];
  return 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
};

// Letter scramble between two strings, fully determined by t (so it scrubs both ways)
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz#%&*+/<>=';
const hash = (a: number, b: number) => {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
function scrambleAt(a: string, b: string, t: number, salt: number) {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const L = Math.max(a.length, b.length);
  const frame = Math.floor(t * 26);
  let out = '';
  for (let i = 0; i < L; i++) {
    const local = (t - (i / L) * 0.55) / 0.45;
    if (local <= 0) out += a[i] ?? '';
    else if (local >= 1) out += b[i] ?? '';
    else if (b[i] === ' ') out += ' ';
    else if (b[i] === undefined && local > 0.5) out += '';
    else out += GLYPHS[Math.floor(hash(i + salt * 31, frame) * GLYPHS.length)];
  }
  return out;
}

// Text that re-animates letter by letter whenever it changes (keyed by its content)
function Swap({ text, className = '' }: { text: string; className?: string }) {
  let n = 0;
  return (
    <span className={`block overflow-hidden pb-[0.12em] ${className}`} aria-live="polite">
      <span key={text} className="block">
        {text.split(' ').map((w, wi) => (
          <span key={wi} className="inline-block whitespace-nowrap">
            {w.split('').map((ch) => (
              <span key={n} className="pb-swap-ch" style={{ animationDelay: `${n++ * 18}ms` }}>{ch}</span>
            ))}
            {' '}
          </span>
        ))}
      </span>
    </span>
  );
}

// Cursor: a small orange dot that swells into a labelled disc over [data-cursor] elements
function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return;
    const el = ref.current!;
    document.documentElement.classList.add('pb-cursor-on');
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
      document.documentElement.classList.remove('pb-cursor-on');
      window.removeEventListener('pointermove', move);
      document.removeEventListener('pointerleave', leave);
    };
  }, []);
  return (
    <div ref={ref} aria-hidden className="pointer-events-none fixed left-0 top-0 z-[200] hidden h-3 w-3 items-center justify-center rounded-full bg-[#0070B8] text-[11px] font-semibold uppercase tracking-[0.14em] text-white [@media(pointer:fine)]:flex">
      <span ref={labelRef} />
    </div>
  );
}

// The giant words of the spotlight layer (rendered twice: outline underneath, lit on top)
function SpotWords({ lit }: { lit: boolean }) {
  return (
    <div className={`pb-spot-words select-none text-center font-display font-black uppercase leading-[0.9] tracking-[-0.03em] text-[17vw] md:text-[11.5vw] ${lit ? 'text-[#19183A]' : 'pb-outline'}`}>
      <span className="block">You <br className="md:hidden" />are</span>
      <span className={`block font-serif font-normal lowercase italic tracking-[-0.02em] ${lit ? 'text-[#0070B8]' : ''}`}>the</span>
      <span className="block">brand.</span>
    </div>
  );
}

export default function PersonalBrandingPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const heroMount = useRef<HTMLDivElement>(null);
  const ringMount = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pillar, setPillar] = useState(0);
  const [platform, setPlatform] = useState(-1);

  useLayoutEffect(() => {
    const root = rootRef.current!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const small = window.innerWidth < 768;
    const portrait = heroMount.current ? createPortraitScene(heroMount.current, { reduced, discRatio: discRatio() }) : null;
    let ring: ReturnType<typeof createRingScene> = null;
    const splits: SplitText[] = [];
    let ctx: gsap.Context | null = null;
    let cancelled = false;
    let tickFn: (() => void) | null = null;
    let refreshFn: (() => void) | null = null;
    let pathFn: (() => void) | null = null;

    document.fonts.ready.then(() => {
      if (cancelled) return;
      ctx = gsap.context(() => {
        const q = gsap.utils.selector(root);

        // ---------- Intro: the portrait assembles, the headline rises ----------
        const heroChars = new SplitText(q('.pb-hl'), { type: 'chars,words', charsClass: 'pb-char' });
        splits.push(heroChars);
        const intro = { v: 0 };
        if (reduced) {
          portrait?.setIntro(1);
        } else {
          gsap.timeline({ defaults: { ease: 'expo.out' } })
            .to(intro, { v: 1, duration: 3, ease: 'power3.inOut', onUpdate: () => portrait?.setIntro(intro.v) }, 0)
            .from(heroChars.chars, { yPercent: 110, opacity: 0, filter: 'blur(10px)', duration: 1.4, stagger: 0.03 }, 0.5)
            .from(q('.pb-hero-fade'), { y: 24, opacity: 0, duration: 1.1, stagger: 0.1 }, 0.9);
        }

        // ---------- Hero → "You are the brand": one pin, two acts ----------
        // Act 1 (0–0.42): the particle head dissolves to dust, then gathers into a disc in the centre.
        // Act 2 (0.38–1): the disc becomes a DOM spotlight of the same size that wanders across the giant
        // words, lighting them up, then opens to fill the screen in cream for the next section.
        const introSec = root.querySelector('.pb-intro') as HTMLElement;
        const setSpot = (P: number) => {
          const w = introSec.clientWidth;
          const h = introSec.clientHeight;
          const r0 = discRatio() * Math.min(window.innerWidth, window.innerHeight);
          const k = smooth(0.39, 0.86, P);
          const e = smooth(0.85, 0.97, P);
          let x = catmull(SPOT_X, k);
          let y = catmull(SPOT_Y, k);
          let r = r0 * (1 + 0.55 * Math.sin(k * Math.PI) + 0.15 * k);
          r += (Math.hypot(w, h) * 0.75 - r) * e;
          x += (50 - x) * e;
          y += (50 - y) * e;
          introSec.style.setProperty('--x', `${x}%`);
          introSec.style.setProperty('--y', `${y}%`);
          introSec.style.setProperty('--r', `${r}px`);
        };
        setSpot(0);
        gsap.timeline({
          scrollTrigger: {
            trigger: introSec, start: 'top top', end: small ? '+=380%' : '+=440%', pin: true, scrub: true,
            onUpdate: (s) => {
              portrait?.setProgress(s.progress);
              setSpot(s.progress);
            },
            onRefresh: (s) => setSpot(s.progress),
          },
        })
          .fromTo(heroChars.chars, { yPercent: 0, opacity: 1, filter: 'blur(0px)', letterSpacing: '0em' }, {
            yPercent: -70, opacity: 0, filter: 'blur(14px)', ease: 'power1.in', duration: 0.09,
            stagger: { each: 0.0025, from: 'random' }, immediateRender: false,
          }, 0.005)
          .fromTo(q('.pb-hero-fade'), { y: 0, opacity: 1 }, { y: -30, opacity: 0, duration: 0.07, ease: 'none', immediateRender: false }, 0)
          .fromTo(q('.pb-spot-base'), { opacity: 0 }, { opacity: 1, duration: 0.12, ease: 'none' }, 0.24)
          .fromTo(q('.pb-spot-lit'), { opacity: 0 }, { opacity: 1, duration: 0.025, ease: 'none' }, 0.36)
          .fromTo(q('.pb-spot-ring'), { opacity: 0 }, { opacity: 1, duration: 0.03, ease: 'none' }, 0.385)
          .to(q('.pb-spot-ring'), { opacity: 0, duration: 0.04, ease: 'none' }, 0.85)
          .fromTo(q('.pb-spot-words'), { scale: 1.1 }, { scale: 1, duration: 0.6, ease: 'none' }, 0.3)
          .fromTo(q('.pb-spot-cap'), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.05, ease: 'none' }, 0.42)
          .to(q('.pb-spot-cap'), { opacity: 0, duration: 0.04, ease: 'none' }, 0.84)
          .fromTo(q('.pb-spot-sub > *'), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.05, stagger: 0.015, ease: 'power2.out' }, 0.91)
          .to({}, { duration: 1 }, 0);

        // ---------- Positioning: who / what / why scramble, then fold into one sentence ----------
        {
          const slots = q('.pb-slot');
          const phs = q('.pb-ph');
          let lastP = -1;
          const scramble = (P: number) => {
            if (P === lastP) return;
            lastP = P;
            const u = clamp01(P / 0.6);
            POSITION_ROWS.forEach((row, r) => {
              const k = row.options.length - 1;
              const s = clamp01((u - r * 0.07) / 0.86) * k;
              const i = Math.min(k - 1, Math.floor(s));
              const t = smooth(0.3, 1, s - i);
              const txt = reduced ? row.options[k] : scrambleAt(row.options[i], row.options[i + 1], t, r + i * 7);
              if (slots[r].textContent !== txt) slots[r].textContent = txt;
            });
          };
          scramble(0);
          const offset = (i: number) => {
            const s = slots[i].getBoundingClientRect();
            const p = phs[i].getBoundingClientRect();
            return {
              x: p.left - (s.left - (gsap.getProperty(slots[i], 'x') as number)),
              y: p.top - (s.top - (gsap.getProperty(slots[i], 'y') as number)),
            };
          };
          const ratio = (i: number) => parseFloat(getComputedStyle(phs[i]).fontSize) / parseFloat(getComputedStyle(slots[i]).fontSize);
          gsap.from(q('.pb-pos-row'), {
            y: 80, opacity: 0, stagger: 0.08, ease: 'power2.out',
            scrollTrigger: { trigger: '.pb-pos', start: 'top 85%', end: 'top 15%', scrub: true },
          });
          gsap.timeline({
            scrollTrigger: {
              trigger: '.pb-pos', start: 'top top', end: '+=300%', pin: true, scrub: true, invalidateOnRefresh: true,
              onUpdate: (s) => scramble(s.progress),
            },
          })
            .to(q('.pb-pos-bar'), { scaleX: 1, duration: 0.6, ease: 'none' }, 0)
            .to(q('.pb-pos-label'), { opacity: 0, x: -40, duration: 0.07, stagger: 0.015, ease: 'power2.in' }, 0.62)
            .to(slots, {
              x: (i) => offset(i).x, y: (i) => offset(i).y, scale: (i) => ratio(i),
              duration: 0.22, stagger: 0.03, ease: 'power3.inOut',
            }, 0.65)
            .fromTo(q('.pb-fill'), { opacity: 0, y: 24, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.1, stagger: 0.025, ease: 'power2.out' }, 0.76)
            .to(slots[2], { color: ORANGE, duration: 0.05, ease: 'none' }, 0.9)
            .fromTo(q('.pb-pos-note'), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.06, ease: 'power2.out' }, 0.9)
            .to({}, { duration: 1 }, 0);
        }

        // ---------- Content pillars: a ring of curved cards turns with the scroll ----------
        ring = ringMount.current ? createRingScene(ringMount.current, { reduced }) : null;
        if (ring) {
          const r = ring;
          r.onActive(setPillar);
          const bar = root.querySelector('.pb-pil-bar') as HTMLElement | null;
          ScrollTrigger.create({ trigger: '.pb-pillars', start: 'top bottom', end: 'top top', scrub: true, onUpdate: (st) => r.setEnter(st.progress) });
          ScrollTrigger.create({
            trigger: '.pb-pillars', start: 'top top', end: `+=${PILLARS.length * 70}%`, pin: true, scrub: true,
            onUpdate: (st) => {
              r.setProgress(st.progress);
              if (bar) gsap.set(bar, { scaleX: st.progress });
            },
          });
        }
        gsap.from(q('.pb-pil-title .pb-word'), {
          yPercent: 110, stagger: 0.07, duration: 1.1, ease: 'expo.out',
          scrollTrigger: { trigger: '.pb-pillars', start: 'top 60%' },
        });

        // ---------- Platforms: a hand of cards fans out, then each one is played ----------
        {
          const cards = q('.pb-card');
          const n = cards.length;
          const mid = (n - 1) / 2;
          const fanR = (i: number) => (i - mid) * (small ? 8 : 12);
          const fanX = (i: number) => (i - mid) * (small ? 4 : 34);
          const fanY = (i: number) => Math.abs(i - mid) * (small ? 8 : 16);
          const lift = small ? 46 : 80;
          gsap.set(cards, { xPercent: -50, x: 0, y: (i) => -i * 3, rotation: (i) => (i - mid) * 1.2 });
          gsap.fromTo(q('.pb-hand'), { y: () => innerHeight * 0.5 }, {
            y: 0, ease: 'power2.out',
            scrollTrigger: { trigger: '.pb-plat', start: 'top bottom', end: 'top top', scrub: true },
          });
          let lastA = -2;
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: '.pb-plat', start: 'top top', end: '+=320%', pin: true, scrub: true,
              onUpdate: (s) => {
                const a = s.progress < 0.26 ? -1 : Math.min(n - 1, Math.floor((s.progress - 0.26) / 0.135));
                if (a !== lastA) {
                  lastA = a;
                  setPlatform(a);
                  cards.forEach((c, i) => (c.style.zIndex = String(i === a ? 20 : i)));
                }
              },
            },
          });
          tl.to(cards, { rotation: (i) => fanR(i), x: (i) => fanX(i), y: (i) => fanY(i), duration: 0.2, ease: 'power2.inOut', stagger: 0.012 }, 0.03);
          cards.forEach((c, i) => {
            const t0 = 0.27 + i * 0.135;
            tl.to(c, { y: fanY(i) - lift, scale: 1.08, rotation: fanR(i) * 0.3, duration: 0.05, ease: 'power2.out' }, t0);
            if (i < n - 1) tl.to(c, { y: fanY(i), scale: 1, rotation: fanR(i), duration: 0.05, ease: 'power2.inOut' }, t0 + 0.105);
          });
          tl.to({}, { duration: 1 }, 0);
        }

        // ---------- Growth path: a line draws itself, milestones pop, the room warms up ----------
        {
          const path = root.querySelector(small ? '.pb-path-m' : '.pb-path-d') as SVGPathElement;
          const head = root.querySelector('.pb-path-head') as HTMLElement;
          const roll = root.querySelector('.pb-roll') as HTMLElement;
          const box = root.querySelector('.pb-path-box') as HTMLElement;
          // Paths are authored in % of the box; rebuild them in pixels so strokes and dashes stay true
          let W = 1;
          let H = 1;
          let total = 1;
          const layoutPath = () => {
            W = box.clientWidth || 1;
            H = box.clientHeight || 1;
            q('.pb-path-svg').forEach((svg) => svg.setAttribute('viewBox', `0 0 ${W} ${H}`));
            q<SVGPathElement>('.pb-path-svg path').forEach((pth) => {
              let k = 0;
              pth.setAttribute('d', (pth.dataset.d || '').replace(/-?\d*\.?\d+/g, (m) => ((k++ % 2 ? H : W) * +m / 100).toFixed(2)));
            });
            total = path.getTotalLength();
          };
          layoutPath();
          // Where along the path each node sits (0..1)
          const pts = Array.from({ length: 301 }, (_, k) => path.getPointAtLength((k / 300) * total));
          const thr = NODES.map((nd) => {
            const nx = ((small ? nd.mx : nd.x) * W) / 100;
            const ny = ((small ? nd.my : nd.y) * H) / 100;
            let best = 0;
            let bd = Infinity;
            pts.forEach((pt, k) => {
              const d = (pt.x - nx) ** 2 + (pt.y - ny) ** 2;
              if (d < bd) {
                bd = d;
                best = k / 300;
              }
            });
            return best;
          });
          const A = 0.08;
          const B = 0.86;
          let lastP = 0;
          const draw = (P: number) => {
            lastP = P;
            const f = clamp01((P - A) / (B - A));
            const pt = path.getPointAtLength(f * total);
            head.style.left = `${(pt.x / W) * 100}%`;
            head.style.top = `${(pt.y / H) * 100}%`;
            let s = 0;
            for (let k = 0; k < thr.length - 1; k++) {
              if (f >= thr[k]) s = k + clamp01((f - thr[k]) / (thr[k + 1] - thr[k]));
            }
            roll.style.transform = `translate3d(0, ${(-s * 100) / GROWTH.length}%, 0)`;
          };
          pathFn = () => {
            layoutPath();
            draw(lastP);
          };
          ScrollTrigger.addEventListener('refreshInit', pathFn);
          draw(0);
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: '.pb-growth', start: 'top top', end: '+=300%', pin: true, scrub: true,
              onUpdate: (s) => draw(s.progress),
            },
          });
          tl.fromTo(q('.pb-path-draw'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: B - A, ease: 'none' }, A);
          q('.pb-node').forEach((nd, i) => {
            const t = A + thr[i] * (B - A);
            tl.fromTo(nd.querySelector('.pb-node-dot'), { scale: 0 }, { scale: 1, duration: 0.04, ease: 'back.out(3)' }, Math.max(0, t - 0.02))
              .fromTo(nd.querySelector('.pb-node-label'), { opacity: 0, y: 24, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.06, ease: 'power2.out' }, Math.max(0, t - 0.01));
          });
          tl.to({}, { duration: 1 }, 0);
        }

        // ---------- What we do: velocity-reactive dual marquee + cards that flip down ----------
        {
          const ta = root.querySelector('.pb-mq-a') as HTMLElement;
          const tb = root.querySelector('.pb-mq-b') as HTMLElement;
          const rows = q('.pb-mq-row');
          const skew = rows.map((r) => gsap.quickTo(r, 'skewX', { duration: 0.5, ease: 'power3' }));
          let xa = 0;
          let xb = -50;
          let dir = 1;
          let boost = 0;
          const wrap = gsap.utils.wrap(-50, 0);
          if (!reduced) {
            tickFn = () => {
              const v = pageST?.getVelocity() ?? 0;
              if (Math.abs(v) > 20) dir = v > 0 ? 1 : -1;
              boost += (Math.min(Math.abs(v) / 250, 10) - boost) * 0.1;
              const dt = gsap.ticker.deltaRatio(60);
              const sp = (0.035 + boost * 0.06) * dt * dir;
              xa = wrap(xa - sp);
              xb = wrap(xb + sp);
              ta.style.transform = `translate3d(${xa}%,0,0)`;
              tb.style.transform = `translate3d(${xb}%,0,0)`;
              const sk = gsap.utils.clamp(-10, 10, -v / 180);
              skew.forEach((f) => f(sk));
            };
            gsap.ticker.add(tickFn);
          }
          q('.pb-deliv').forEach((el, i) => {
            gsap.fromTo(el, { rotationX: -80, opacity: 0, transformOrigin: '50% 0%', transformPerspective: 900 }, {
              rotationX: 0, opacity: 1, ease: 'power2.out',
              scrollTrigger: { trigger: el, start: `top ${96 - (i % 3) * 4}%`, end: `top ${64 - (i % 3) * 4}%`, scrub: true },
            });
          });
        }

        // ---------- CTA: scattered letters gather into the line ----------
        const cta = new SplitText(q('.pb-cta-title'), { type: 'chars,words', charsClass: 'pb-char' });
        splits.push(cta);
        gsap.fromTo(cta.chars, {
          x: () => gsap.utils.random(-260, 260), y: () => gsap.utils.random(-180, 220),
          rotation: () => gsap.utils.random(-50, 50), opacity: 0, scale: 0.6,
        }, {
          x: 0, y: 0, rotation: 0, opacity: 1, scale: 1, ease: 'power2.out', stagger: { each: 0.02, from: 'random' },
          scrollTrigger: { trigger: '.pb-cta', start: 'top 85%', end: 'top 15%', scrub: true },
        });

        // Section headings rise line by line out of a mask
        q('.pb-split').forEach((el) => {
          const sp = new SplitText(el, { type: 'lines', mask: 'lines' });
          splits.push(sp);
          gsap.from(sp.lines, {
            yPercent: 115, rotate: 3, transformOrigin: '0% 100%', stagger: 0.1, duration: 1.2, ease: 'expo.out',
            scrollTrigger: { trigger: el, start: 'top 85%' },
          });
        });
        q('.pb-rise').forEach((el) => {
          gsap.from(el, { y: 50, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } });
        });

        // ---------- Page-wide: background colour morphs continuously with the scroll ----------
        // Each [data-bg] section lists colours with optional positions ("#hex@0.5"); positions map onto
        // the stretch of scroll where the section fills the screen (its pinned run, if any).
        let stops: { y: number; c: string }[] = [];
        const buildStops = () => {
          const vh = window.innerHeight;
          stops = [];
          q('[data-bg]').forEach((sec) => {
            const box = sec.parentElement?.classList.contains('pin-spacer') ? sec.parentElement : sec;
            const top = box.getBoundingClientRect().top + window.scrollY;
            const span = Math.max(1, box.offsetHeight - vh);
            const list = (sec.dataset.bg || '').split(' ').filter(Boolean);
            list.forEach((tok, i) => {
              const [c, f] = tok.split('@');
              const frac = f !== undefined ? parseFloat(f) : list.length === 1 ? 0 : i / (list.length - 1);
              // Ends are nudged outward so hand-offs happen briskly mid-entry, never as a long muddy blend
              const edge = (fr: number) => (fr <= 0 ? -0.3 * vh : fr >= 1 ? 0.3 * vh : 0);
              stops.push({ y: top + frac * span + edge(frac), c });
              if (list.length === 1) stops.push({ y: top + span + 0.3 * vh, c });
            });
          });
          stops.sort((a, b) => a.y - b.y);
        };
        const paint = (scroll: number) => {
          if (!stops.length) return;
          let c = stops[0].c;
          if (scroll >= stops[stops.length - 1].y) c = stops[stops.length - 1].c;
          else {
            for (let i = 0; i < stops.length - 1; i++) {
              const a = stops[i];
              const b = stops[i + 1];
              if (scroll >= a.y && scroll < b.y) {
                c = gsap.utils.interpolate(a.c, b.c, (scroll - a.y) / Math.max(1, b.y - a.y)) as string;
                break;
              }
            }
          }
          root.style.backgroundColor = c;
        };
        refreshFn = () => {
          buildStops();
          paint(window.scrollY);
        };
        ScrollTrigger.addEventListener('refresh', refreshFn);

        // Header hides on the way down, returns on the way up; progress bar; background paint
        const header = root.querySelector('.pb-header') as HTMLElement;
        const progress = root.querySelector('.pb-progress') as HTMLElement;
        let hidden = false;
        const pageST = ScrollTrigger.create({
          start: 0, end: 'max',
          onUpdate: (s) => {
            const hide = s.direction === 1 && s.scroll() > 300;
            if (hide !== hidden) {
              hidden = hide;
              gsap.to(header, { yPercent: hide ? -120 : 0, duration: 0.6, ease: 'power3', overwrite: 'auto' });
            }
            gsap.set(progress, { scaleX: s.progress });
            paint(s.scroll());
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
      if (tickFn) gsap.ticker.remove(tickFn);
      if (refreshFn) ScrollTrigger.removeEventListener('refresh', refreshFn);
      if (pathFn) ScrollTrigger.removeEventListener('refreshInit', pathFn);
      ctx?.revert();
      splits.forEach((s) => s.revert());
      portrait?.destroy();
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

  const label = 'mb-5 text-xs font-semibold uppercase tracking-[0.2em] md:text-sm';
  const plat = platform >= 0 ? PLATFORMS[platform] : null;

  return (
    <div ref={rootRef} className="pb-root relative w-full overflow-x-clip bg-[#19183A] font-sans text-[#19183A]">
      <Cursor />

      {/* Header */}
      <div className="pb-progress fixed left-0 top-0 z-[120] h-[3px] w-full origin-left scale-x-0 bg-brand-grad" />
      <header className="pb-header fixed inset-x-0 top-0 z-[110] flex items-center justify-between px-6 py-5 text-white mix-blend-difference md:px-10">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          Obsidian<span className="font-serif font-normal italic">Six</span>
        </Link>
        <nav className="hidden items-center gap-6 text-sm lg:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="pb-navlink">{n.label}</Link>
          ))}
          <span className="pb-navlink is-active">Personal brand</span>
          <a href={MAIL} className="pb-navlink">Contact</a>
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
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setMenuOpen(false)}>{n.label}</Link>
          ))}
          <span className="font-serif font-normal italic text-[#0070B8]">Personal brand</span>
        </nav>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm opacity-70">
          {[['Positioning', '.pb-pos'], ['Pillars', '.pb-pillars'], ['Platforms', '.pb-plat'], ['Contact', '.pb-cta']].map(([l, s]) => (
            <button key={s} type="button" onClick={() => goTo(s)}>{l}</button>
          ))}
        </div>
      </div>

      <main className="relative z-[1]">
        {/* 1+2 — Hero portrait → spotlight on "You are the brand" (one pin) */}
        <section data-bg="#19183A@0 #19183A@0.9 #FFFFFF@1" className="pb-intro relative h-[100svh] overflow-hidden bg-[#19183A] text-[#FFFFFF]">
          <div className="pb-grain pointer-events-none absolute inset-0" aria-hidden />
          <div className="pb-spot absolute inset-0" aria-hidden>
            <div className="pb-spot-base absolute inset-0 flex items-center justify-center opacity-0">
              <SpotWords lit={false} />
            </div>
          </div>
          <div ref={heroMount} className="absolute inset-0 z-[2]" aria-hidden />
          <div className="pb-spot pointer-events-none absolute inset-0 z-[3]">
            <div className="pb-spot-lit absolute inset-0 flex items-center justify-center bg-[#FFFFFF] opacity-0">
              <SpotWords lit />
              <div className="pb-spot-sub absolute inset-x-0 bottom-0 flex flex-col gap-4 px-6 pb-8 text-[#19183A] md:flex-row md:items-end md:justify-between md:px-10 md:pb-12">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#052D69] md:text-sm">(00) The idea</p>
                <p className="max-w-xl text-base leading-relaxed text-[#19183A]/80 md:text-xl">
                  People don&apos;t follow logos. They follow <span className="font-serif italic text-[#0070B8]">people</span>. Your voice, your story and your face are already your strongest marketing. We help you use them on purpose.
                </p>
              </div>
            </div>
            <div className="pb-spot-ring absolute rounded-full border border-[#0070B8] opacity-0" />
            <p className="pb-spot-cap absolute left-1/2 top-[14%] -translate-x-1/2 whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.25em] text-[#0070B8] opacity-0 md:top-[12%] md:text-xs">
              Step into the light — scroll
            </p>
          </div>
          {/* Hero copy */}
          <div className="pointer-events-none relative z-10 flex h-full flex-col justify-between px-6 pb-8 pt-24 md:px-10 md:pb-12 md:pt-28">
            <p className="pb-hero-fade flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#FFFFFF]/80 md:text-sm">
              <span className="h-2 w-2 rounded-full bg-brand-grad" /> Personal branding
            </p>
            <div>
              <h1 className="text-[15.5vw] font-semibold leading-[0.9] tracking-[-0.05em] md:text-[8.4vw]">
                <span className="pb-hl block">Be known</span>
                <span className="pb-hl block">for what</span>
                <span className="pb-hl block">you <span className="font-serif font-normal italic tracking-[-0.02em] text-[#0070B8]">know.</span></span>
              </h1>
              <div className="mt-6 flex flex-col gap-6 md:mt-10 md:flex-row md:items-end md:justify-between">
                <p className="pb-hero-fade max-w-md text-sm leading-relaxed text-[#FFFFFF]/70 md:text-lg">
                  Strategy, content and production for founders, creators and executives who want a reputation people can find, follow and trust.
                </p>
                <div className="pb-hero-fade hidden items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#FFFFFF]/70 md:flex">
                  <span className="relative block h-10 w-6 rounded-full border border-[#FFFFFF]/40">
                    <span className="pb-scroll-dot absolute left-1/2 top-2 h-2 w-1 -translate-x-1/2 rounded-full bg-brand-grad" />
                  </span>
                  Scroll
                </div>
              </div>
            </div>
          </div>
          <p className="pb-hero-fade pointer-events-none absolute right-6 top-1/2 z-10 hidden origin-right -translate-y-1/2 rotate-90 font-mono text-[11px] uppercase tracking-[0.25em] text-[#FFFFFF]/45 md:right-10 md:block">
            Fig. 01 — a portrait, in points
          </p>
        </section>

        {/* 3 — Positioning */}
        <section data-bg="#FCEBE0" className="pb-pos relative flex h-[100svh] flex-col justify-center overflow-hidden px-6 md:px-10">
          <div className="mx-auto w-full max-w-7xl">
            <div className="mb-8 flex items-start justify-between gap-8 md:mb-14">
              <div>
                <p className={`${label} text-[#052D69]`}>(01) Positioning</p>
                <div className="h-[2px] w-40 bg-[#19183A]/10"><div className="pb-pos-bar h-full origin-left scale-x-0 bg-brand-grad" /></div>
              </div>
              <p className="hidden max-w-xs text-sm text-[#19183A]/65 md:block">
                Positioning is the sentence people say about you when you are not in the room. We write it first.
              </p>
            </div>
            <div className="relative">
              <div className="flex flex-col gap-3 md:gap-5">
                {POSITION_ROWS.map((row, i) => (
                  <div key={row.label} className="pb-pos-row flex flex-col gap-1 md:flex-row md:items-baseline md:gap-10">
                    <p className="pb-pos-label shrink-0 md:w-56 font-mono text-[11px] uppercase tracking-[0.18em] text-[#052D69] md:text-xs">
                      0{i + 1} — {row.label} <span className="text-[#19183A]/45">{row.q}</span>
                    </p>
                    <span className="pb-slot text-[10vw] font-semibold leading-[1.08] tracking-[-0.045em] md:text-[6vw]">{row.options[0]}</span>
                  </div>
                ))}
              </div>
              <p className="pb-pos-sentence pointer-events-none absolute inset-x-0 top-0 text-[8.4vw] font-semibold leading-[1.08] tracking-[-0.045em] md:text-[4.4vw]" aria-hidden>
                {POSITION_SENTENCE.map((part, i) => {
                  const m = part.match(/^\{(\d)\}$/);
                  if (m) {
                    const row = POSITION_ROWS[+m[1]];
                    return <span key={i} className="pb-ph invisible">{row.options[row.options.length - 1]}</span>;
                  }
                  return <span key={i} className="pb-fill font-serif font-normal italic tracking-[-0.02em] text-[#19183A]/55">{part}</span>;
                })}
              </p>
            </div>
            <p className="pb-pos-note mt-10 max-w-md text-sm text-[#19183A]/65 opacity-0 md:mt-16 md:text-base">
              Three honest answers become one line. Every post, bio and talk after that points back to it.
            </p>
            <p className="sr-only">
              {POSITION_ROWS.map((r) => r.options[r.options.length - 1]).join(', ')}
            </p>
          </div>
        </section>

        {/* 4 — Content pillars: a 3D ring */}
        <section data-bg="#052D69" className="pb-pillars relative h-[100svh] overflow-hidden text-white">
          <div ref={ringMount} className="absolute inset-0" aria-hidden data-cursor="Scroll" />
          <div className="pointer-events-none relative z-10 px-6 pt-20 md:px-10 md:pt-24">
            <p className={`${label} text-[#0070B8]`}>(02) Content pillars</p>
            <h2 className="pb-pil-title max-w-[18ch] text-[9vw] font-semibold leading-[0.95] tracking-[-0.045em] md:text-[3.6vw]">
              {['Five', 'pillars.'].map((w) => (
                <span key={w} className="inline-block overflow-hidden pb-[0.08em] align-bottom"><span className="pb-word inline-block">{w}&nbsp;</span></span>
              ))}
              <span className="inline-block overflow-hidden pb-[0.08em] align-bottom"><span className="pb-word inline-block font-serif font-normal italic text-[#0070B8]">One voice.</span></span>
            </h2>
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 grid gap-3 px-6 pb-7 md:grid-cols-[1.1fr_1fr_auto] md:items-end md:gap-12 md:px-10 md:pb-10">
            <Swap text={PILLARS[pillar].title} className="text-[7vw] font-semibold leading-none tracking-[-0.03em] md:text-[2.6vw]" />
            <p key={pillar} className="pb-fade-up hidden max-w-md text-base leading-relaxed text-white/70 md:block">{PILLARS[pillar].body}</p>
            <div className="flex items-center gap-4">
              <span className="text-sm font-semibold tabular-nums text-[#0070B8]">0{pillar + 1}</span>
              <div className="h-[2px] w-32 bg-white/15 md:w-40"><div className="pb-pil-bar h-full origin-left scale-x-0 bg-brand-grad" /></div>
              <span className="text-sm font-semibold text-white/50">0{PILLARS.length}</span>
            </div>
          </div>
          <ul className="sr-only">{PILLARS.map((p) => <li key={p.title}>{p.title}: {p.body}</li>)}</ul>
        </section>

        {/* 5 — Platforms: a hand of cards */}
        <section data-bg="#FCEBE0" className="pb-plat relative h-[100svh] overflow-hidden">
          <div className="relative z-10 flex h-full flex-col px-6 pt-20 md:w-[42%] md:justify-center md:px-10 md:pt-0">
            <p className={`${label} text-[#052D69]`}>(03) Platforms</p>
            <h2 className="pb-split mb-5 text-[10vw] font-semibold leading-[0.92] tracking-[-0.045em] md:mb-8 md:text-[4.2vw]">
              Show up where <span className="font-serif font-normal italic text-[#0070B8]">your people are.</span>
            </h2>
            <div className="min-h-[7.5rem] md:min-h-[13rem]">
              {plat ? (
                <div key={platform}>
                  <p className="pb-fade-up mb-1 font-mono text-[11px] uppercase tracking-[0.2em] text-[#052D69] md:text-xs">0{platform + 1} — {plat.role}</p>
                  <Swap text={plat.name} className="text-2xl font-semibold tracking-[-0.03em] md:text-5xl" />
                  <p className="pb-fade-up max-w-md text-sm leading-relaxed text-[#19183A]/70 md:text-lg">{plat.body}</p>
                  <div className="pb-fade-up mt-3 hidden flex-wrap gap-2 md:flex">
                    {plat.formats.map((f) => <span key={f} className="rounded-full border border-[#19183A]/20 px-3 py-1 text-xs font-semibold">{f}</span>)}
                  </div>
                </div>
              ) : (
                <p className="pb-fade-up max-w-md text-sm leading-relaxed text-[#19183A]/70 md:text-base">
                  You don&apos;t need to be everywhere. We pick the two or three channels where your audience already spends time, and give each one its own role.
                </p>
              )}
            </div>
          </div>
          <div className="pb-hand pointer-events-none absolute bottom-[7vh] left-1/2 h-0 w-0 md:bottom-[16vh] md:left-[70%]">
            {PLATFORMS.map((p, i) => {
              const Icon = ICONS[p.icon];
              return (
                <div
                  key={p.name}
                  className="pb-card absolute bottom-0 left-0 flex aspect-[3/4] w-[42vw] flex-col justify-between rounded-[1.4rem] p-4 shadow-[0_30px_60px_-30px_rgba(25,24,58,0.55)] md:w-[17vw] md:rounded-[1.8rem] md:p-6"
                  style={{ background: p.bg, color: p.ink, zIndex: i }}
                >
                  <div className="flex items-start justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full md:h-12 md:w-12" style={{ background: p.accent, color: p.bg === '#FFFFFF' || p.bg === '#FFFFFF' ? '#FFFFFF' : p.bg }}>
                      <Icon className="h-4 w-4 md:h-6 md:w-6" strokeWidth={2} />
                    </span>
                    <span className="font-mono text-[10px] opacity-60 md:text-xs">0{i + 1}</span>
                  </div>
                  <ul className="hidden flex-col gap-1 text-sm font-medium opacity-75 md:flex">
                    {p.formats.map((f) => <li key={f} className="border-b pb-1" style={{ borderColor: 'color-mix(in srgb, currentColor 18%, transparent)' }}>{f}</li>)}
                  </ul>
                  <div>
                    <p className="mb-1 font-mono text-[9px] uppercase tracking-[0.18em] opacity-60 md:text-[11px]">{p.role}</p>
                    <p className="text-xl font-semibold leading-none tracking-[-0.03em] md:text-[2vw]">{p.name}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 6 — Growth path */}
        <section data-bg="#E7F5FD@0.05 #FCEBE0@0.5 #FFC9A0@0.95" className="pb-growth relative h-[100svh] overflow-hidden">
          <div className="pointer-events-none absolute inset-x-0 top-1/2 h-[0.9em] -translate-y-1/2 overflow-hidden text-center [mask-image:linear-gradient(transparent,black_22%,black_78%,transparent)] font-display text-[13vw] font-black uppercase leading-[0.9] tracking-[-0.04em] md:text-[11vw]" aria-hidden>
            <div className="pb-roll will-change-transform">
              {GROWTH.map((g) => <div key={g.stage} className="pb-outline-ink h-[0.9em] whitespace-nowrap">{g.stage.replace('Go-to name', 'Go-to')}</div>)}
            </div>
          </div>
          <div className="relative z-10 px-6 pt-20 md:px-10 md:pt-24">
            <p className={`${label} text-[#052D69]`}>(04) Growth path</p>
            <h2 className="pb-split max-w-[16ch] text-[10vw] font-semibold leading-[0.92] tracking-[-0.045em] md:text-[4vw]">
              From unknown to <span className="font-serif font-normal italic text-[#0070B8]">the go-to name.</span>
            </h2>
          </div>
          <div className="pb-path-box absolute inset-x-6 bottom-[5%] top-[34%] z-10 md:inset-x-10 md:bottom-[9%] md:top-[30%]">
            <svg viewBox="0 0 100 100" className="pb-path-svg absolute inset-0 hidden h-full w-full overflow-visible md:block" aria-hidden>
              <path data-d={PATH_D} d={PATH_D} fill="none" stroke="rgba(25,24,58,0.18)" strokeWidth="1.5" strokeDasharray="3 7" />
              <path data-d={PATH_D} d={PATH_D} pathLength={1} fill="none" stroke="#19183A" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="1 1" strokeDashoffset="1" className="pb-path-draw pb-path-d" />
            </svg>
            <svg viewBox="0 0 100 100" className="pb-path-svg absolute inset-0 h-full w-full overflow-visible md:hidden" aria-hidden>
              <path data-d={PATH_M} d={PATH_M} fill="none" stroke="rgba(25,24,58,0.18)" strokeWidth="1.5" strokeDasharray="3 7" />
              <path data-d={PATH_M} d={PATH_M} pathLength={1} fill="none" stroke="#19183A" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="1 1" strokeDashoffset="1" className="pb-path-draw pb-path-m" />
            </svg>
            <span className="pb-path-head absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-grad shadow-[0_0_0_6px_rgba(0, 112, 184,0.25)]" aria-hidden />
            {GROWTH.map((g, i) => {
              const nd = NODES[i];
              return (
                <div
                  key={g.stage}
                  className="pb-node absolute"
                  style={{ '--x': `${nd.x}%`, '--y': `${nd.y}%`, '--mx': `${nd.mx}%`, '--my': `${nd.my}%` } as React.CSSProperties}
                >
                  <span className="pb-node-dot absolute block h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#19183A] bg-[#FFFFFF] md:h-7 md:w-7">
                    <span className="absolute inset-[5px] rounded-full bg-[#19183A]" />
                  </span>
                  <div className={`pb-node-label absolute w-[62vw] max-w-[260px] md:w-[22vw] ${i === 3 ? 'left-7 -top-3 md:left-auto md:right-6 md:top-auto md:bottom-4 md:text-right' : 'left-7 -top-3 md:left-[-12px] md:top-8'}`}>
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#052D69] md:text-xs">Stage 0{i + 1}</p>
                    <p className="text-xl font-semibold tracking-[-0.03em] md:text-3xl">{g.stage}</p>
                    <p className="mt-1 text-xs leading-relaxed text-[#19183A]/70 md:text-sm">{g.body}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 7 — What we do */}
        <section data-bg="#19183A" className="pb-what relative overflow-hidden py-[16vh] text-[#FFFFFF]">
          <div className="px-6 md:px-10">
            <p className={`${label} text-[#0070B8]`}>(05) What we do</p>
            <h2 className="pb-split mb-12 max-w-[18ch] text-[10vw] font-semibold leading-[0.92] tracking-[-0.045em] md:mb-16 md:text-[4.6vw]">
              Everything a name <span className="font-serif font-normal italic text-[#0070B8]">needs to travel.</span>
            </h2>
          </div>
          <div className="flex flex-col gap-2 md:gap-4" aria-hidden>
            {[{ cls: 'pb-mq-a', items: MARQUEE_A, outline: false }, { cls: 'pb-mq-b', items: MARQUEE_B, outline: true }].map((row) => (
              <div key={row.cls} className="pb-mq-row overflow-hidden whitespace-nowrap">
                <div className={`pb-marquee-track ${row.cls}`}>
                  {[0, 1].map((k) => (
                    <div key={k} className="flex shrink-0 items-center">
                      {row.items.map((it) => (
                        <span key={it} className="flex items-center font-display text-[12vw] font-extrabold uppercase leading-[1.05] tracking-[-0.03em] md:text-[7vw]">
                          <span className={row.outline ? 'font-serif font-normal normal-case italic tracking-[-0.02em] text-transparent [-webkit-text-stroke:1.5px_rgba(255, 255, 255,0.7)]' : ''}>{it}</span>
                          <span className="mx-[0.35em] font-serif text-[0.7em] font-normal normal-case italic text-[#0070B8]">/</span>
                        </span>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-16 grid gap-px px-6 md:mt-24 md:grid-cols-3 md:px-10">
            {DELIVERABLES.map((d) => {
              const Icon = ICONS[d.icon];
              return (
                <div key={d.title} className="pb-deliv group relative overflow-hidden border-t border-[#FFFFFF]/15 py-7 md:px-6 md:py-10">
                  <span className="absolute inset-0 origin-bottom scale-y-0 bg-brand-grad transition-transform duration-500 ease-[cubic-bezier(0.7,0,0.2,1)] group-hover:scale-y-100" aria-hidden />
                  <div className="relative flex items-start gap-5 transition-colors duration-500 group-hover:text-[#19183A]">
                    <Icon className="mt-1 h-6 w-6 shrink-0 text-[#0070B8] transition-colors duration-500 group-hover:text-[#19183A]" strokeWidth={1.6} />
                    <div>
                      <h3 className="mb-2 text-xl font-semibold tracking-[-0.02em] md:text-2xl">{d.title}</h3>
                      <p className="text-sm leading-relaxed opacity-70 md:text-base">{d.body}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <CaseStudies current="/personal-branding" />

        {/* 8 — CTA + footer */}
        <section data-bg="#0070B8" className="pb-cta relative flex min-h-[100svh] flex-col justify-between px-6 pb-8 pt-[18vh] text-[#19183A] md:px-10">
          <div>
            <p className={`${label} text-[#19183A]`}>(06) Your turn</p>
            <h2 className="pb-cta-title text-[19vw] font-semibold leading-[0.88] tracking-[-0.06em] md:text-[13vw]">
              Your name, <span className="font-serif font-normal italic text-white">next.</span>
            </h2>
            <div className="mt-12 flex flex-col items-start gap-8 md:flex-row md:items-center md:justify-between">
              <p className="max-w-md text-lg text-[#19183A]/80">
                Tell us who you are and who you want to reach. We will come back within one working day with a first take on your positioning.
              </p>
              <a href={MAIL} data-magnetic data-cursor="Hello" className="flex h-40 w-40 items-center justify-center rounded-full bg-[#19183A] text-center text-base font-semibold text-[#FFFFFF] transition-colors hover:bg-white hover:text-[#19183A] md:h-48 md:w-48 md:text-lg">
                Start your<br />brand <ArrowUpRight className="ml-1 inline h-5 w-5" />
              </a>
            </div>
          </div>
          <footer className="mt-20 flex flex-col gap-6 border-t border-[#19183A]/20 pt-6 text-sm text-[#19183A]/75 md:flex-row md:items-center md:justify-between">
            <span>© {new Date().getFullYear()} Obsidian Six</span>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              {NAV.map((n) => <Link key={n.href} href={n.href} className="pb-navlink hover:text-[#19183A]">{n.label}</Link>)}
              <a href="mailto:info@obsidiansix.com" className="pb-navlink hover:text-[#19183A]">info@obsidiansix.com</a>
            </div>
            <button type="button" className="pb-navlink text-left hover:text-[#19183A]" onClick={() => goTo('.pb-intro')}>Back to top ↑</button>
          </footer>
        </section>
      </main>
    </div>
  );
}
