'use client';

import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import './branding.css';
import { ANATOMY, FAMILIES, GLYPHS, HERO_RING, HERO_TUNNEL, MAIL, MANIFESTO, NAV, PROCESS, SWATCHES, TOUCHPOINTS } from './branding-data';
import { createSixScene } from './scenes/six-scene';
import { createAnatomyScene } from './scenes/anatomy-scene';
import { createTouchScene } from './scenes/touch-scene';
import BrandingWork from './work';
import { Cursor, Swap } from './ui';
import Reader from './work/reader';
import { FLYER_ROWS, PROJECTS, type Piece } from './work/work-data';
import CaseStudies from '@/components/common/case-studies';

gsap.registerPlugin(ScrollTrigger, SplitText);

type Lenis = { stop: () => void; start: () => void; scrollTo: (y: number | string | HTMLElement, o?: object) => void };
const getLenis = () => (window as Window & { __lenis?: Lenis }).__lenis;

// Everything we made for the client behind a piece on the hero ring, opened at that piece
function heroWork(i: number): { title: string; pieces: Piece[]; start: number } {
  const { src, open } = HERO_RING[i];
  const project = PROJECTS.find((p) => p.id === open);
  const pieces = project
    ? [...project.art.map(({ src: s, label }) => ({ src: s, label })), ...project.more]
    : FLYER_ROWS.find((r) => r.title === open)!.pieces;
  return { title: project?.name ?? open, pieces, start: Math.max(0, pieces.findIndex((p) => p.src === src)) };
}

// A headline word split into letters; they thin out under the cursor (see the hero effect)
const Letters = ({ text }: { text: string }) => (
  <span className="br-hl-in block" aria-label={text}>
    {text.split('').map((c, i) => <span key={i} className="br-wch" aria-hidden>{c}</span>)}
  </span>
);

const mix = (a: string, b: string, t: number) => gsap.utils.interpolate(a, b, t) as string;

export default function BrandingPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const sixMount = useRef<HTMLDivElement>(null);
  const pieceLabel = useRef<HTMLDivElement>(null);
  const sixScene = useRef<ReturnType<typeof createSixScene>>(null);
  const anatomyMount = useRef<HTMLDivElement>(null);
  const touchMount = useRef<HTMLDivElement>(null);
  const procTrack = useRef<HTMLDivElement>(null);
  const procPath = useRef<SVGPathElement>(null);
  const procSvg = useRef<SVGSVGElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [layer, setLayer] = useState(-1);
  const [family, setFamily] = useState(0);
  const [touch, setTouch] = useState(0);
  const [piece, setPiece] = useState(-1);
  const [view, setView] = useState<ReturnType<typeof heroWork> | null>(null);

  useLayoutEffect(() => {
    const root = rootRef.current!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = window.matchMedia('(pointer: fine)').matches;
    const splits: SplitText[] = [];
    const scenes: { destroy: () => void }[] = [];
    const cleanups: (() => void)[] = [];
    let ctx: gsap.Context | null = null;
    let cancelled = false;

    const html = document.documentElement;
    html.style.overflow = 'hidden';
    requestAnimationFrame(() => getLenis()?.stop());
    window.scrollTo(0, 0);

    const fonts = Promise.all([
      document.fonts.load('900 100px "Unbounded"'),
      document.fonts.load('700 40px "Poppins"'),
      document.fonts.load('500 30px "IBM Plex Mono"'),
    ]).catch(() => null).then(() => document.fonts.ready);

    fonts.then(() => {
      if (cancelled) return;
      ctx = gsap.context(() => {
        const q = gsap.utils.selector(root);

        // ================= 1 · Hero: work circling an obsidian 6 =================
        let capTl: gsap.core.Timeline | null = null;
        const six = sixMount.current
          ? createSixScene(sixMount.current, {
            reduced,
            ring: HERO_RING,
            tunnel: HERO_TUNNEL,
            label: pieceLabel.current,
            onFocus: setPiece,
            onOpen: (i) => setView(heroWork(i)),
            onFrame: (p) => capTl?.progress(gsap.utils.clamp(0, 1, (p - 0.84) / 0.12)),
          })
          : null;
        sixScene.current = six;
        if (six) scenes.push(six);
        const cinematic = !!six && !reduced;
        // The flight ends inside the 6, on the colour the next section starts with
        if (cinematic) (root.querySelector('.br-hero') as HTMLElement).dataset.bgEnd = '#19183A';

        // Intro: the ink curtain lifts, the 6 spins up, work fans out around it, headline rises
        gsap.set(q('.br-hl-in'), { yPercent: 115, rotate: 4 });
        gsap.set(q('.br-hero-fade'), { y: 24, opacity: 0 });
        const intro = { v: reduced ? 1 : 0 };
        gsap.timeline({ defaults: { ease: 'expo.out' } })
          .to(q('.br-curtain-t'), { yPercent: -100, duration: reduced ? 0.01 : 1.1, ease: 'expo.inOut' }, 0.15)
          .to(q('.br-curtain-b'), { yPercent: 100, duration: reduced ? 0.01 : 1.1, ease: 'expo.inOut' }, 0.15)
          .to(q('.br-curtain-mark'), { scale: 0.6, opacity: 0, duration: 0.6, ease: 'power3.in' }, 0)
          .to(intro, { v: 1, duration: reduced ? 0.01 : 2.4, ease: 'power2.out', onUpdate: () => six?.setIntro(intro.v) }, 0.45)
          .to(q('.br-hl-in'), { yPercent: 0, rotate: 0, duration: 1.4, stagger: 0.1 }, 0.75)
          .to(q('.br-hero-fade'), { y: 0, opacity: 1, duration: 1, stagger: 0.08 }, 1.05)
          .add(() => {
            html.style.overflow = '';
            getLenis()?.start();
            gsap.set(q('.br-curtain'), { display: 'none' });
          }, 1.1);

        // Pinned flight: headline leaves, "Look closer." flanks the 6, then the camera goes through it.
        // The closing caption is synced to the scene's smoothed progress so it never covers a piece.
        if (cinematic) {
          gsap.set(q('.br-cap-line'), { yPercent: 115 });
          capTl = gsap.timeline({ paused: true })
            .to(q('.br-cap-line'), { yPercent: 0, stagger: 0.14, duration: 0.7, ease: 'power3.out' }, 0)
            .fromTo(q('.br-cap'), { scale: 0.9 }, { scale: 1, duration: 1, ease: 'power2.out' }, 0);
          // Wrappers, not .br-hl-in / .br-hero-fade, so a scroll during the intro cannot fight it
          gsap.timeline({
            scrollTrigger: {
              trigger: '.br-hero', start: 'top top', end: '+=340%', pin: true, scrub: true,
              onUpdate: (s) => six?.setProgress(s.progress),
            },
          })
            .to(q('.br-hl-line'), { yPercent: -60, opacity: 0, stagger: 0.025, ease: 'power2.in', duration: 0.11 }, 0.01)
            .to(q('.br-hero-out'), { y: -24, autoAlpha: 0, ease: 'none', duration: 0.09 }, 0.01)
            .fromTo(q('.br-look-a'), { x: 60, y: 0, opacity: 0 }, { x: 0, opacity: 1, ease: 'power2.out', duration: 0.1 }, 0.22)
            .fromTo(q('.br-look-b'), { x: -60, y: 0, opacity: 0 }, { x: 0, opacity: 1, ease: 'power2.out', duration: 0.1 }, 0.25)
            .to(q('.br-look-a'), { x: () => -innerWidth * 0.3, opacity: 0, ease: 'power2.in', duration: 0.1 }, 0.42)
            .to(q('.br-look-b'), { x: () => innerWidth * 0.3, opacity: 0, ease: 'power2.in', duration: 0.1 }, 0.42)
            .to({}, { duration: 0.48 }, 0.52);
          gsap.fromTo(q('.br-cap'), { y: 0, opacity: 1 }, {
            y: () => -innerHeight * 0.15, opacity: 0, ease: 'power1.in', immediateRender: false,
            scrollTrigger: { trigger: '.br-manifesto', start: 'top bottom', end: 'top 35%', scrub: true },
          });
        } else {
          gsap.set(q('.br-cap'), { display: 'none' });
        }

        // Headline letters lose weight near the cursor and fill back in as it leaves
        if (fine && !reduced) {
          const hero = root.querySelector('.br-hero') as HTMLElement;
          const letters = q('.br-wch').map((el) => ({ el: el as HTMLElement, x: 0, y: 0, w: 900 }));
          const mouse = { x: -9999, y: -9999 };
          const measure = () => {
            const box = hero.getBoundingClientRect();
            letters.forEach((l) => {
              const r = l.el.getBoundingClientRect();
              l.x = r.left + r.width / 2 - box.left;
              l.y = r.top + r.height / 2 - box.top;
            });
          };
          let measured = false;
          const onMove = (e: PointerEvent) => {
            if (intro.v < 1 || scrollY > innerHeight * 0.3) {
              mouse.x = -9999;
              return;
            }
            if (!measured) {
              measured = true;
              measure();
            }
            mouse.x = e.clientX;
            mouse.y = e.clientY;
          };
          const onResize = () => (measured = false);
          const tick = () => {
            const reach = innerWidth * 0.13;
            letters.forEach((l) => {
              const near = gsap.utils.clamp(0, 1, 1 - Math.hypot(mouse.x - l.x, mouse.y - l.y) / reach);
              const want = 900 - near * near * (3 - 2 * near) * 680;
              if (Math.abs(want - l.w) < 1) return;
              l.w += (want - l.w) * 0.14;
              l.el.style.fontVariationSettings = `"wght" ${l.w.toFixed(0)}`;
            });
          };
          window.addEventListener('pointermove', onMove, { passive: true });
          window.addEventListener('resize', onResize);
          gsap.ticker.add(tick);
          cleanups.push(() => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('resize', onResize);
            gsap.ticker.remove(tick);
          });
        }

        // ================= 2 · Manifesto: liquid fills rising inside outlined words =================
        {
          const words = q('.br-word');
          if (reduced) gsap.set(words, { '--f': 1 });
          else {
            gsap.timeline({ scrollTrigger: { trigger: '.br-manifesto-text', start: 'top 78%', end: 'bottom 55%', scrub: 0.6 } })
              .to(words, { '--f': 1, ease: 'power1.inOut', duration: 1, stagger: 0.35 });
          }
          gsap.from(q('.br-pillar'), {
            y: 40, opacity: 0, stagger: 0.1, duration: 1.1, ease: 'expo.out',
            scrollTrigger: { trigger: '.br-pillars', start: 'top 85%' },
          });
        }

        // ================= 3 · Brand anatomy: exploded 3D layer diagram (pinned) =================
        const labels = q('.br-alabel');
        const anatomy = anatomyMount.current
          ? createAnatomyScene(anatomyMount.current, { labels, reduced, onActive: setLayer })
          : null;
        if (anatomy) scenes.push(anatomy);
        ScrollTrigger.create({ trigger: '.br-anatomy', start: 'top 85%', end: 'top top', scrub: true, onUpdate: (s) => anatomy?.setEnter(s.progress) });
        {
          const bar = root.querySelector('.br-anat-bar') as HTMLElement | null;
          ScrollTrigger.create({
            trigger: '.br-anatomy', start: 'top top', end: '+=340%', pin: true, scrub: true,
            onUpdate: (s) => {
              anatomy?.setProgress(s.progress);
              if (bar) gsap.set(bar, { scaleY: s.progress });
            },
          });
        }

        // ================= 4 · Colour system: swatches travel, each floods the screen =================
        {
          const sec = root.querySelector('.br-colour') as HTMLElement;
          const track = root.querySelector('.br-ctrack') as HTMLElement;
          const cards = q('.br-swatch');
          const floods = q('.br-flood');
          let W = 1;
          let step = 1;
          let cy = 0;
          let startX = 0;
          let endX = 0;
          let ink = '';
          const measure = () => {
            W = cards[0].offsetWidth;
            step = cards[1].offsetLeft - cards[0].offsetLeft;
            cy = track.offsetTop; // the track is centred on its top with translateY(-50%)
            const vw = sec.clientWidth;
            startX = vw * 0.78 - W / 2; // first swatch enters just right of centre
            endX = vw * 0.12 - W / 2 - (cards.length - 1) * step; // last one finishes far left
          };
          measure();
          const render = (p: number) => {
            const vw = sec.clientWidth;
            const vh = sec.clientHeight;
            const x = gsap.utils.interpolate(startX, endX, p);
            gsap.set(track, { x });
            const H = cards[0].offsetHeight;
            const rad = vw < 768 ? 24 : 32;
            let top = -1;
            cards.forEach((card, i) => {
              const cx = x + i * step + W / 2;
              const k = gsap.utils.clamp(0, 1, (vw * 0.5 - cx) / (vw * 0.36));
              const ty = -k * 18;
              // The swatch's own rectangle grows until it fills the screen
              const e = k * k * (3 - 2 * k);
              const l = (cx - W / 2) * (1 - e);
              const r = (vw - cx - W / 2) * (1 - e);
              const t = (cy - H / 2 + ty) * (1 - e);
              const b = (vh - cy - H / 2 - ty) * (1 - e);
              floods[i].style.clipPath = k <= 0
                ? 'inset(50% 50% 50% 50%)'
                : `inset(${t.toFixed(1)}px ${r.toFixed(1)}px ${b.toFixed(1)}px ${l.toFixed(1)}px round ${(rad * (1 - e)).toFixed(1)}px)`;
              card.style.transform = `translateY(${ty.toFixed(1)}px) rotate(${((1 - k) * (i % 2 ? 2 : -2)).toFixed(2)}deg)`;
              if (k > 0.45) top = i;
            });
            const next = top >= 0 ? SWATCHES[top].text : '#19183A';
            if (next !== ink) {
              ink = next;
              sec.style.setProperty('--br-cink', next);
            }
          };
          render(0);
          ScrollTrigger.create({
            trigger: sec, start: 'top top', end: `+=${SWATCHES.length * 70}%`, pin: true, scrub: reduced ? true : 0.4,
            onRefresh: (s) => {
              measure();
              render(s.progress);
            },
            onUpdate: (s) => render(s.progress),
          });
        }

        // ================= 5 · Typography: specimen rolls through families, bends with scroll speed =================
        {
          const roll = root.querySelector('.br-roll') as HTMLElement;
          let lastFam = -1;
          ScrollTrigger.create({
            trigger: '.br-type', start: 'top top', end: '+=200%', pin: true, scrub: true,
            onUpdate: (s) => {
              const f = s.progress * (FAMILIES.length - 1);
              // Eased hop between families, each held for a moment
              const base = Math.floor(f);
              const frac = f - base;
              const hop = gsap.parseEase('expo.inOut')(gsap.utils.clamp(0, 1, (frac - 0.35) / 0.5));
              gsap.set(roll, { yPercent: (-(Math.min(base + hop, FAMILIES.length - 1)) * 100) / FAMILIES.length });
              const fam = Math.round(f);
              if (fam !== lastFam) {
                lastFam = fam;
                setFamily(fam);
              }
            },
          });
          gsap.fromTo(q('.br-aa-wrap'), { scale: 0.7, opacity: 0.2 }, {
            scale: 1, opacity: 1, ease: 'none',
            scrollTrigger: { trigger: '.br-type', start: 'top bottom', end: 'top top', scrub: true },
          });
          // Scroll velocity skews and stretches the specimen; it springs back when you stop
          if (!reduced) {
            const vel = root.querySelector('.br-vel') as HTMLElement;
            const state = { target: 0, cur: 0 };
            const vt = ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => (state.target = gsap.utils.clamp(-1, 1, s.getVelocity() / 2500)) });
            const tick = () => {
              state.cur += (state.target - state.cur) * 0.12;
              state.target *= 0.9;
              const c = state.cur;
              vel.style.transform = `skewX(${(-c * 16).toFixed(2)}deg) scale(${(1 - Math.abs(c) * 0.08).toFixed(3)}, ${(1 + Math.abs(c) * 0.28).toFixed(3)})`;
            };
            gsap.ticker.add(tick);
            cleanups.push(() => {
              gsap.ticker.remove(tick);
              vt.kill();
            });
          }
          // Glyph grid flips in from the centre outward
          gsap.fromTo(q('.br-glyph'), { rotationX: -95, opacity: 0, transformPerspective: 600, transformOrigin: '50% 0%' }, {
            rotationX: 0, opacity: 1, duration: 0.9, ease: 'back.out(1.6)',
            stagger: { each: 0.025, grid: 'auto', from: 'center' },
            scrollTrigger: { trigger: '.br-glyphs', start: 'top 75%', toggleActions: 'play none none reverse' },
          });
        }

        // ================= 6 · Touchpoints: a turntable of branded objects (pinned) =================
        const touchScene = touchMount.current ? createTouchScene(touchMount.current, { reduced, onActive: setTouch }) : null;
        if (touchScene) scenes.push(touchScene);
        ScrollTrigger.create({ trigger: '.br-touch', start: 'top 85%', end: 'top top', scrub: true, onUpdate: (s) => touchScene?.setEnter(s.progress) });
        {
          const bar = root.querySelector('.br-touch-bar') as HTMLElement | null;
          ScrollTrigger.create({
            trigger: '.br-touch', start: 'top top', end: '+=300%', pin: true, scrub: true,
            onUpdate: (s) => {
              touchScene?.setProgress(s.progress);
              if (bar) gsap.set(bar, { scaleX: s.progress });
            },
          });
        }

        // ================= 7 · Process: a path draws itself from step to step =================
        {
          const trackEl = procTrack.current!;
          const path = procPath.current!;
          const svg = procSvg.current!;
          const dot = root.querySelector('.br-pdot') as HTMLElement;
          const steps = q('.br-step');
          const nodes = q('.br-node');
          let total = 1;
          let h = 1;
          let nodeY: number[] = [];
          const build = () => {
            const w = trackEl.clientWidth;
            h = trackEl.clientHeight;
            const narrow = w < 768;
            svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
            const pts = PROCESS.map((_, i) => {
              const y = h * ((i + 0.5) / PROCESS.length);
              const x = narrow ? (i % 2 ? 34 : 18) : w * (i % 2 ? 0.74 : 0.26);
              return [x, y];
            });
            nodeY = pts.map((pt) => pt[1]);
            const sx = narrow ? 18 : w * 0.5;
            let d = `M ${sx} 0`;
            let prev = [sx, 0];
            [...pts, [narrow ? 26 : w * 0.5, h]].forEach(([x, y]) => {
              const dy = (y - prev[1]) * 0.55;
              d += ` C ${prev[0]} ${prev[1] + dy}, ${x} ${y - dy}, ${x} ${y}`;
              prev = [x, y];
            });
            path.setAttribute('d', d);
            total = path.getTotalLength();
            pts.forEach(([x, y], i) => {
              nodes[i].style.left = `${x}px`;
              nodes[i].style.top = `${y}px`;
            });
          };
          // Length along the path at a given height (the path always descends)
          const lengthAtY = (y: number) => {
            let lo = 0;
            let hi = total;
            for (let k = 0; k < 18; k++) {
              const mid = (lo + hi) / 2;
              if (path.getPointAtLength(mid).y < y) lo = mid;
              else hi = mid;
            }
            return lo;
          };
          const draw = (p: number) => {
            const y = p * h;
            const L = p >= 1 ? total : lengthAtY(y);
            path.style.strokeDasharray = `${total}`;
            path.style.strokeDashoffset = `${total - L}`;
            const pt = path.getPointAtLength(L);
            dot.style.transform = `translate(${pt.x}px, ${pt.y}px) translate(-50%, -50%)`;
            steps.forEach((s, i) => {
              const on = y >= nodeY[i] - 4;
              s.classList.toggle('is-on', on);
              nodes[i].classList.toggle('is-on', on);
            });
          };
          build();
          draw(0);
          ScrollTrigger.create({
            trigger: trackEl, start: 'top 62%', end: 'bottom 62%', scrub: reduced ? true : 0.5,
            onRefresh: (s) => {
              build();
              draw(s.progress);
            },
            onUpdate: (s) => draw(s.progress),
          });
        }

        // ================= 8 · CTA: letters tumble up into place =================
        {
          const cta = new SplitText(q('.br-cta-title'), { type: 'words,chars', charsClass: 'br-char' });
          splits.push(cta);
          if (!reduced) {
            gsap.fromTo(cta.chars, {
              yPercent: () => 90 + Math.random() * 80,
              rotate: () => gsap.utils.random(-35, 35),
              opacity: 0,
            }, {
              yPercent: 0, rotate: 0, opacity: 1, ease: 'power2.out', stagger: { each: 0.03, from: 'random' },
              scrollTrigger: { trigger: '.br-cta', start: 'top 85%', end: 'top 15%', scrub: 0.6 },
            });
          }
        }

        // Section headings rise line by line out of a mask
        q('.br-split').forEach((el) => {
          const sp = new SplitText(el, { type: 'lines', mask: 'lines' });
          splits.push(sp);
          gsap.from(sp.lines, {
            yPercent: 115, stagger: 0.1, duration: 1.2, ease: 'expo.out',
            scrollTrigger: { trigger: el, start: 'top 85%' },
          });
        });
        q('.br-rise').forEach((el) => {
          gsap.from(el, { y: 50, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } });
        });

        // ================= Page-wide: background morphs continuously between sections =================
        // Blend from the current section's colour (data-bg-end if it ends on a different one) into the
        // next one's as the next section climbs from the bottom of the screen to the middle.
        {
          const secs = q('[data-bg]');
          let lastBg = '';
          const update = () => {
            const vh = innerHeight;
            let cur = 0;
            secs.forEach((s, i) => {
              if (s.getBoundingClientRect().top <= vh * 0.5) cur = i;
            });
            const a = secs[cur];
            const b = secs[cur + 1];
            let t = 0;
            if (b) t = gsap.utils.clamp(0, 1, (vh - b.getBoundingClientRect().top) / (vh * 0.5));
            const from = t > 0 ? a.dataset.bgEnd ?? a.dataset.bg! : a.dataset.bg!;
            const col = b && t > 0 ? mix(from, b.dataset.bg!, t) : from;
            if (col !== lastBg) {
              lastBg = col;
              root.style.backgroundColor = col;
            }
          };
          ScrollTrigger.create({ start: 0, end: 'max', onUpdate: update, onRefresh: update });
          update();
        }

        // Header hides on the way down, returns on the way up; progress line along the top
        {
          const header = root.querySelector('.br-header') as HTMLElement;
          const progress = root.querySelector('.br-progress') as HTMLElement;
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
        }

        // Magnetic buttons
        if (fine && !reduced) {
          q('[data-magnetic]').forEach((el) => {
            const mx = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3' });
            const my = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3' });
            const inner = el.querySelector('[data-magnetic-inner]') as HTMLElement | null;
            const ix = inner ? gsap.quickTo(inner, 'x', { duration: 0.6, ease: 'power3' }) : null;
            const iy = inner ? gsap.quickTo(inner, 'y', { duration: 0.6, ease: 'power3' }) : null;
            const move = (e: Event) => {
              const ev = e as PointerEvent;
              const r = el.getBoundingClientRect();
              const dx = ev.clientX - r.left - r.width / 2;
              const dy = ev.clientY - r.top - r.height / 2;
              mx(dx * 0.35);
              my(dy * 0.35);
              ix?.(dx * 0.15);
              iy?.(dy * 0.15);
            };
            const leave = () => {
              gsap.to(el, { x: 0, y: 0, duration: 1, ease: 'elastic.out(1, 0.4)' });
              if (inner) gsap.to(inner, { x: 0, y: 0, duration: 1, ease: 'elastic.out(1, 0.4)' });
            };
            el.addEventListener('pointermove', move);
            el.addEventListener('pointerleave', leave);
            cleanups.push(() => {
              el.removeEventListener('pointermove', move);
              el.removeEventListener('pointerleave', leave);
            });
          });
        }

        ScrollTrigger.refresh();
      }, root);
    });

    return () => {
      cancelled = true;
      html.style.overflow = '';
      getLenis()?.start();
      cleanups.forEach((f) => f());
      ctx?.revert();
      splits.forEach((s) => s.revert());
      scenes.forEach((s) => s.destroy());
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

  const label = 'mb-5 font-mono text-[11px] font-medium uppercase tracking-[0.22em] md:text-xs';
  const brand = (
    <>Obsidian<span className="font-serif font-normal italic">Six</span></>
  );

  return (
    <div ref={rootRef} className="br-root relative w-full overflow-x-clip bg-[#FCEBE0] font-sans text-[#19183A]">
      <Cursor />

      {/* Intro curtain: two ink halves part to reveal the 6 */}
      <div className="br-curtain pointer-events-none fixed inset-0 z-[150]" aria-hidden>
        <div className="br-curtain-t absolute inset-x-0 top-0 h-1/2 bg-[#19183A]" />
        <div className="br-curtain-b absolute inset-x-0 bottom-0 h-1/2 bg-[#19183A]" />
        <div className="br-curtain-mark absolute inset-0 flex items-center justify-center font-display text-[18vw] font-black leading-none text-[#FFFFFF] md:text-[9vw]">
          O<span className="text-[#4FB2EA]">6</span>
        </div>
      </div>

      {/* Header */}
      <div className="br-progress fixed left-0 top-0 z-[120] h-[3px] w-full origin-left scale-x-0 bg-brand-grad" />
      <header className="br-header fixed inset-x-0 top-0 z-[110] flex items-center justify-between px-5 py-5 text-white mix-blend-difference md:px-10">
        <Link href="/" className="text-lg font-semibold tracking-tight">{brand}</Link>
        <nav className="hidden items-center gap-6 text-[13px] xl:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="br-navlink">{n.label}</Link>
          ))}
          <span className="br-navlink is-active">Branding</span>
          <a href={MAIL} className="br-navlink">Contact</a>
        </nav>
        <button type="button" className="text-sm font-semibold xl:hidden" onClick={() => setMenuOpen(true)}>Menu</button>
      </header>

      {/* Menu (below xl) */}
      <div className={`fixed inset-0 z-[130] flex flex-col justify-between bg-[#19183A] p-6 text-[#FFFFFF] transition-[clip-path] duration-700 ease-[cubic-bezier(0.7,0,0.2,1)] xl:hidden ${menuOpen ? '[clip-path:inset(0_0_0_0)]' : 'pointer-events-none [clip-path:inset(0_0_100%_0)]'}`}>
        <div className="flex items-center justify-between">
          <span className="text-lg font-semibold">{brand}</span>
          <button type="button" className="text-sm font-semibold" onClick={() => setMenuOpen(false)}>Close</button>
        </div>
        <nav className="flex flex-col gap-2 text-4xl font-semibold tracking-tight md:text-6xl">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setMenuOpen(false)}>{n.label}</Link>
          ))}
          <span className="font-serif font-normal italic text-[#4FB2EA]">Branding</span>
        </nav>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm opacity-70">
          {[['Projects', '.br-projects'], ['Company profiles', '.br-profiles'], ['Magazines', '.br-mags'], ['Flyers', '.br-flyers'], ['Process', '.br-process'], ['Contact', '.br-cta']].map(([l, s]) => (
            <button key={s} type="button" onClick={() => goTo(s)}>{l}</button>
          ))}
        </div>
      </div>

      <main className="relative z-[1]">
        {/* 1 — Hero: client work circling an obsidian 6 */}
        <section data-bg="#FCEBE0" className="br-hero relative h-[100svh] overflow-hidden">
          <div className="absolute inset-0 bg-brand-hero" aria-hidden />
          <div ref={sixMount} className="absolute inset-0 touch-pan-y select-none" aria-hidden data-cursor="" />
          <div ref={pieceLabel} className="br-piece pointer-events-none absolute left-0 top-0 z-20 whitespace-nowrap rounded-full bg-[#19183A] px-4 py-2 text-sm text-white opacity-0" aria-hidden>
            {piece >= 0 && <><span className="font-semibold">{HERO_RING[piece].client}</span><span className="ml-2 text-white/70">{HERO_RING[piece].label}</span></>}
          </div>
          <div className="pointer-events-none relative z-10 flex h-full flex-col justify-end px-5 pb-7 md:px-10 md:pb-7">
            <h1 className="font-display text-[14.5vw] font-black uppercase leading-[0.9] tracking-[-0.04em] md:text-[min(8vw,15vh)]">
              <span className="br-hl-line block overflow-hidden pb-[0.04em]"><Letters text="Brands" /></span>
              <span className="br-hl-line block overflow-hidden pb-[0.04em]"><Letters text="people" /></span>
              <span className="br-hl-line block overflow-hidden pb-[0.06em]">
                <span className="br-hl-in block font-serif font-normal normal-case italic tracking-[-0.03em] text-[#0070B8]">remember.</span>
              </span>
            </h1>
            <div className="br-hero-out mt-5 flex flex-col gap-5 md:mt-6 md:max-w-[38vw]">
              <p className="br-hero-fade max-w-md text-base leading-relaxed text-[#19183A]/80 md:text-lg">
                We shape scattered ideas into one clear identity: a strategy, a mark and a system that hold together everywhere.
              </p>
              <div className="br-hero-fade">
                <button type="button" data-magnetic onClick={() => goTo('.br-kit')} className="pointer-events-auto w-fit rounded-full bg-[#19183A] px-7 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#0070B8]">See the projects</button>
              </div>
            </div>
            <ul className="br-hero-out br-index pointer-events-auto mt-8 hidden justify-between border-t border-[#19183A]/20 pt-3 lg:flex" aria-label="Clients" onPointerLeave={() => sixScene.current?.ask(-1)}>
              {HERO_RING.map((c, i) => (
                <li key={c.client} className="br-hero-fade">
                  <button
                    type="button" data-on={piece === i || undefined}
                    onPointerEnter={() => sixScene.current?.ask(i)} onFocus={(e) => e.currentTarget.matches(':focus-visible') && sixScene.current?.ask(i)} onBlur={() => sixScene.current?.ask(-1)}
                    onClick={() => setView(heroWork(i))}
                  >
                    {c.client}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <p className="pointer-events-none absolute inset-0 z-10 font-serif text-[15vw] italic leading-none text-[#0070B8] md:text-[4.2vw]">
            <span className="br-look-a absolute inset-x-0 top-[27%] text-center opacity-0 md:inset-x-auto md:right-[66.5%] md:top-1/2 md:-mt-[0.55em]">Look</span>{' '}
            <span className="br-look-b absolute inset-x-0 bottom-[29%] text-center opacity-0 md:inset-x-auto md:bottom-auto md:left-[66.5%] md:top-1/2 md:-mt-[0.55em]">closer.</span>
          </p>
          <div className="br-cap pointer-events-none absolute inset-x-0 top-1/2 z-10 -translate-y-1/2 px-5 text-center font-display text-[10vw] font-black uppercase leading-[1] tracking-[-0.03em] text-white md:text-[6vw]">
            <span className="block overflow-hidden pb-[0.06em]"><span className="br-cap-line block">Noise in.</span></span>
            <span className="block overflow-hidden pb-[0.08em]"><span className="br-cap-line block font-serif font-normal normal-case italic text-[#4FB2EA]">Character out.</span></span>
          </div>
        </section>

        {/* 2 — Manifesto */}
        <section data-bg="#19183A" className="br-manifesto relative px-5 py-[20vh] text-[#FFFFFF] md:px-10">
          <p className={`${label} text-[#4FB2EA]`}>(01) What we believe</p>
          <p className="br-manifesto-text font-display text-[9.4vw] font-black uppercase leading-[1.06] tracking-[-0.03em] md:text-[5.4vw]">
            {MANIFESTO.map((m, i) => (
              <span key={i}>
                <span className="br-word">
                  <span className="br-word-o">{m.w}</span>
                  <span className={`br-word-f ${m.a ? 'is-accent' : ''}`} aria-hidden>{m.w}</span>
                </span>{' '}
              </span>
            ))}
          </p>
          <div className="br-pillars mt-20 grid gap-8 md:mt-28 md:grid-cols-3">
            {[
              ['Strategy', 'Positioning, audience and a single brand idea that guides every decision.'],
              ['Identity', 'Mark, colour, type and imagery that make you recognisable at a glance.'],
              ['System', 'Guidelines, templates and assets so the brand stays consistent as you grow.'],
            ].map(([t, b], i) => (
              <div key={t} className="br-pillar border-t border-[#FFFFFF]/15 pt-6">
                <span className="font-mono text-xs text-[#4FB2EA]">0{i + 1}</span>
                <h3 className="mb-2 mt-3 text-2xl font-bold">{t}</h3>
                <p className="text-[#FFFFFF]/65">{b}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 3 — Brand anatomy: exploded 3D view (pinned) */}
        <section data-bg="#E7F5FD" className="br-anatomy relative h-[100svh] overflow-hidden">
          <div ref={anatomyMount} className="absolute inset-x-0 bottom-0 top-[34%] md:inset-y-0 md:left-[30%] md:right-0" aria-hidden data-cursor="Layers">
            <div className="pointer-events-none absolute inset-0 z-10">
              {ANATOMY.map((a, i) => (
                <div key={a.title} className="br-alabel">
                  <div className="flex items-center gap-2 whitespace-nowrap">
                    <span className="block h-px w-6 bg-[#19183A]/50 md:w-12" />
                    <span className={`rounded-full px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em] md:text-[11px] ${layer === i ? 'bg-brand-grad text-white' : 'bg-white/80 text-[#19183A]'}`}>
                      0{i + 1} {a.title}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="pointer-events-none relative z-10 flex h-full flex-col px-5 pt-20 md:w-[36%] md:justify-center md:px-10 md:pt-0">
            <p className={`${label} text-[#052D69]`}>(02) Brand anatomy</p>
            <h2 className="br-split mb-5 font-display text-[9vw] font-black uppercase leading-[0.95] tracking-[-0.03em] md:mb-8 md:text-[3.4vw]">
              Six layers. <span className="font-serif font-normal normal-case italic text-[#0070B8]">One brand.</span>
            </h2>
            <div className="flex gap-5">
              <div className="relative hidden w-px bg-[#19183A]/15 md:block"><div className="br-anat-bar absolute inset-0 origin-top scale-y-0 bg-brand-grad" /></div>
              <div className="min-h-[7.5rem] md:min-h-[9rem]">
                <Swap text={layer < 0 ? 'Pulled apart' : `0${layer + 1} ${ANATOMY[layer].title}`} className="text-xl font-bold md:text-3xl" />
                <p key={layer} className="br-fade-up mt-2 max-w-sm text-sm leading-relaxed text-[#19183A]/70 md:text-base">
                  {layer < 0 ? 'Every strong brand is a stack of decisions. Scroll to take ours apart, one layer at a time.' : ANATOMY[layer].body}
                </p>
              </div>
            </div>
          </div>
          <ul className="sr-only">{ANATOMY.map((a) => <li key={a.title}>{a.title}: {a.body}</li>)}</ul>
        </section>

        {/* 4 — Colour system: horizontal swatch track, floods recolour the screen (pinned) */}
        <section data-bg="#FCEBE0" data-bg-end="#19183A" className="br-colour relative h-[100svh] overflow-hidden bg-[#FCEBE0]">
          {SWATCHES.map((s) => <div key={s.hex} className="br-flood" style={{ backgroundColor: s.hex }} aria-hidden />)}
          <div className="br-colour-ink pointer-events-none relative z-10 flex items-start justify-between gap-6 px-5 pt-20 md:px-10 md:pt-24">
            <div>
              <p className={label}>(03) Colour system</p>
              <h2 className="font-display text-[9vw] font-black uppercase leading-[0.95] tracking-[-0.03em] md:text-[3.6vw]">
                Colour that <span className="font-serif font-normal normal-case italic">means</span> something.
              </h2>
            </div>
            <p className="hidden max-w-xs pt-8 text-sm leading-relaxed opacity-75 md:block">
              We give every colour a job: canvas, action, trust. Then we test each pairing for contrast, so the palette works as hard as it looks.
            </p>
          </div>
          <div className="br-ctrack absolute left-0 top-[56%] z-[5] flex -translate-y-1/2 gap-[4vw] md:top-[60%] md:gap-[2vw]">
            {SWATCHES.map((s, i) => (
              <div
                key={s.hex}
                className={`br-swatch flex h-[46svh] w-[62vw] flex-col justify-between rounded-[1.5rem] p-5 md:h-[52vh] md:w-[22vw] md:rounded-[2rem] md:p-7 ${i < 3 ? 'ring-1 ring-inset ring-[#19183A]/10' : ''}`}
                style={{ backgroundColor: s.hex, color: s.text }}
              >
                <div className="flex items-start justify-between font-mono text-xs uppercase tracking-[0.16em]">
                  <span>0{i + 1}</span>
                  <span>{s.role}</span>
                </div>
                <div>
                  <p className="font-display text-[8vw] font-black uppercase leading-none tracking-[-0.03em] md:text-[2.4vw]">{s.name}</p>
                  <p className="mt-3 font-mono text-sm">{s.hex}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="br-colour-ink pointer-events-none absolute bottom-6 left-5 z-10 font-mono text-[11px] uppercase tracking-[0.2em] opacity-70 md:bottom-8 md:left-10">
            Scroll to pour each colour
          </p>
        </section>

        {/* 5 — Typography: specimen + glyph grid */}
        <section data-bg="#19183A" className="br-typewrap relative text-[#FFFFFF]">
          <div className="br-type relative flex h-[100svh] flex-col overflow-hidden px-5 pt-20 md:flex-row md:items-center md:px-10 md:pt-0">
            <div className="relative z-10 md:w-[34%]">
              <p className={`${label} text-[#4FB2EA]`}>(04) Typography</p>
              <h2 className="br-split mb-6 font-display text-[9vw] font-black uppercase leading-[0.95] tracking-[-0.03em] md:text-[3.4vw]">
                Type with a <span className="font-serif font-normal normal-case italic text-[#4FB2EA]">point of view.</span>
              </h2>
              <div className="flex items-end gap-6 border-t border-[#FFFFFF]/15 pt-4">
                <div className="min-w-0 flex-1">
                  <Swap text={FAMILIES[family].name} className="text-xl font-bold md:text-2xl" />
                  <p key={family} className="br-fade-up font-mono text-xs uppercase tracking-[0.16em] text-[#FFFFFF]/60">
                    {FAMILIES[family].role} · {FAMILIES[family].weights}
                  </p>
                </div>
                <span className="font-mono text-xs text-[#FFFFFF]/60">0{family + 1} / 0{FAMILIES.length}</span>
              </div>
            </div>
            <div className="br-aa-wrap relative flex flex-1 items-center justify-center">
              <div className="br-vel relative h-[46vw] w-full overflow-hidden md:h-[30vw]" style={{ transformOrigin: '50% 60%' }}>
                <div className="br-roll absolute inset-x-0 top-0" style={{ height: `${FAMILIES.length * 100}%` }}>
                  {FAMILIES.map((f, i) => (
                    <div key={f.name} className={`flex items-center justify-center leading-none ${f.cls} ${i % 2 ? 'text-[#4FB2EA]' : 'text-[#FFFFFF]'}`} style={{ height: `${100 / FAMILIES.length}%` }}>
                      <span className="text-[40vw] leading-[0.8] tracking-[-0.04em] md:text-[24vw]">Aa</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div className="br-glyphs px-5 pb-[16vh] pt-[8vh] md:px-10">
            <div className="mb-8 flex items-end justify-between gap-6">
              <p className="br-rise max-w-md text-[#FFFFFF]/70">Every character drawn, spaced and tested at the sizes you use. Hover to try a few.</p>
              <span className="font-mono text-xs uppercase tracking-[0.16em] text-[#FFFFFF]/50">Glyph set</span>
            </div>
            <div className="grid grid-cols-5 border-l border-t border-[#FFFFFF]/15 md:grid-cols-10">
              {GLYPHS.map((g, i) => (
                <div key={g} className={`br-glyph flex aspect-square items-center justify-center border-b border-r border-[#FFFFFF]/15 text-[9vw] leading-none md:text-[3.6vw] ${i % 7 === 3 ? 'font-serif italic' : 'font-display font-black'}`}>
                  {g}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6 — Touchpoints: 3D turntable (pinned) */}
        <section data-bg="#FCEBE0" className="br-touch relative h-[100svh] overflow-hidden">
          <div ref={touchMount} className="absolute inset-x-0 bottom-[14%] top-[22%] md:inset-y-0" aria-hidden data-cursor="Turn" />
          <div className="pointer-events-none relative z-10 flex flex-col gap-4 px-5 pt-20 md:flex-row md:items-start md:justify-between md:px-10 md:pt-24">
            <div>
              <p className={`${label} text-[#052D69]`}>(05) Touchpoints</p>
              <h2 className="br-split font-display text-[9vw] font-black uppercase leading-[0.95] tracking-[-0.03em] md:text-[3.6vw]">
                One identity. <span className="font-serif font-normal normal-case italic text-[#0070B8]">Everywhere.</span>
              </h2>
            </div>
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 grid gap-2 px-5 pb-7 md:grid-cols-[1fr_1fr_auto] md:items-end md:gap-12 md:px-10 md:pb-10">
            <Swap text={TOUCHPOINTS[touch].title} className="font-display text-[7vw] font-black uppercase leading-none md:text-[2.6vw]" />
            <p key={touch} className="br-fade-up hidden max-w-md text-base leading-relaxed text-[#19183A]/70 md:block">{TOUCHPOINTS[touch].body}</p>
            <div className="flex items-center gap-4">
              <span className="font-mono text-sm tabular-nums text-[#0070B8]">0{touch + 1}</span>
              <div className="h-[2px] w-32 bg-[#19183A]/15 md:w-40"><div className="br-touch-bar h-full origin-left scale-x-0 bg-brand-grad" /></div>
              <span className="font-mono text-sm text-[#19183A]/50">0{TOUCHPOINTS.length}</span>
            </div>
          </div>
          <ul className="sr-only">{TOUCHPOINTS.map((t) => <li key={t.title}>{t.title}: {t.body}</li>)}</ul>
        </section>

        {/* 7 — The real work: kit, projects, profiles, magazines, flyers, profile setup */}
        <BrandingWork />
        {view && <Reader {...view} onClose={() => setView(null)} />}

        {/* 8 — Process: a self-drawing path through five steps */}
        <section data-bg="#052D69" className="br-process relative px-5 pb-[18vh] pt-[18vh] text-white md:px-10">
          <div className="mb-16 md:mb-10 md:text-center">
            <p className={`${label} text-[#4FB2EA]`}>(12) Process</p>
            <h2 className="br-split mx-auto max-w-4xl font-display text-[9vw] font-black uppercase leading-[0.95] tracking-[-0.03em] md:text-[4.6vw]">
              From noise <span className="font-serif font-normal normal-case italic text-[#4FB2EA]">to name.</span>
            </h2>
          </div>
          <div ref={procTrack} className="relative h-[230vh] md:h-[260vh]">
            <svg ref={procSvg} className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden>
              <path ref={procPath} fill="none" stroke="#4FB2EA" strokeWidth="3" strokeLinecap="round" />
            </svg>
            <div className="br-pdot pointer-events-none absolute left-0 top-0 z-10 h-5 w-5 rounded-full bg-brand-grad shadow-[0_0_0_8px_rgba(0, 112, 184,0.2)]" aria-hidden />
            {PROCESS.map((s, i) => (
              <div key={s.title}>
                <div className="br-node absolute z-[5] h-4 w-4 rounded-full border-2 border-[#4FB2EA] bg-[#052D69]" aria-hidden />
                <div
                  className={`br-step absolute left-14 right-0 md:w-[36%] ${i % 2 ? 'md:left-auto md:right-[32%] md:text-right' : 'md:left-[32%] md:right-auto'}`}
                  style={{ top: `${((i + 0.5) / PROCESS.length) * 100}%`, marginTop: '-1.6rem' }}
                >
                  <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#4FB2EA]">Step 0{i + 1} · {s.out}</span>
                  <h3 className="mt-2 font-display text-[9vw] font-black uppercase leading-none md:text-[3.4vw]">{s.title}</h3>
                  <p className={`mt-3 max-w-sm text-white/70 ${i % 2 ? 'md:ml-auto' : ''}`}>{s.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <CaseStudies current="/branding" />

        {/* 9 — CTA + footer */}
        <section data-bg="#FCEBE0" className="br-cta relative flex min-h-[100svh] flex-col justify-between overflow-hidden px-5 pb-8 pt-[18vh] md:px-10">
          <div>
            <p className={`${label} text-[#19183A]`}>(13) Ready when you are</p>
            <h2 className="br-cta-title font-display text-[13.5vw] font-black uppercase leading-[0.88] tracking-[-0.04em] md:text-[9.4vw]">
              Let&apos;s build your brand.
            </h2>
            <div className="mt-12 flex flex-col items-start gap-8 md:flex-row md:items-center md:justify-between">
              <p className="max-w-md text-lg text-[#19183A]/80">
                Tell us where your brand is today and where you want it to go. We reply within one working day with next steps.
              </p>
              <a href={MAIL} data-magnetic data-cursor="Hello" className="flex h-40 w-40 items-center justify-center rounded-full bg-[#19183A] text-center text-base font-semibold text-[#FFFFFF] transition-colors hover:bg-white hover:text-[#19183A] md:h-52 md:w-52 md:text-lg">
                <span data-magnetic-inner>Start a<br />brand →</span>
              </a>
            </div>
          </div>
          <footer className="mt-20 flex flex-col gap-6 border-t border-[#19183A]/20 pt-6 text-sm text-[#19183A]/75 md:flex-row md:items-center md:justify-between">
            <span>© {new Date().getFullYear()} Obsidian Six</span>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              {NAV.map((n) => <Link key={n.href} href={n.href} className="br-navlink hover:text-[#19183A]">{n.label}</Link>)}
              <a href="mailto:info@obsidiansix.com" className="br-navlink hover:text-[#19183A]">info@obsidiansix.com</a>
            </div>
            <button type="button" className="br-navlink text-left hover:text-[#19183A]" onClick={() => goTo('.br-hero')}>Back to top ↑</button>
          </footer>
        </section>
      </main>
    </div>
  );
}
