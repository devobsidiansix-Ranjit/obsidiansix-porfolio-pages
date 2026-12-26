'use client';

import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import type Lenis from 'lenis';
import { ArrowUpRight, Play, Volume2 } from 'lucide-react';
import FullscreenVideoPlayer from '@/components/common/fullscreen-video-player';
import { createSpiralScene } from './scenes/spiral-scene';
import {
  AI_REELS, CHAPTERS, GRAPHIC_MOTION, GRAPHIC_MOTION_MORE, MAIL, MOTION_CLIPS, NAV,
  TALKING_HEAD, TRENDING, YOUTUBE_VIDEO, fmtDur, type LocalReel,
} from './reels-data';
import './reels.css';

gsap.registerPlugin(ScrollTrigger, SplitText);

const getLenis = () => (window as Window & { __lenis?: Lenis }).__lenis;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

type Playing = { src: string; poster?: string; title: string } | null;


/** Link text that rolls up to a second copy of itself on hover (inside a .group). */
function Roll({ t }: { t: string }) {
  return <span className="rl-roll"><span data-t={t}>{t}</span></span>;
}

/** A reel as a tile: its cover, the muted preview on hover, opening the full video with sound. */
function ReelTile({ reel, onOpen, className = '' }: { reel: LocalReel; onOpen: (r: LocalReel) => void; className?: string }) {
  const v = useRef<HTMLVideoElement>(null);
  const fit = reel.land ? 'object-contain' : 'object-cover';
  return (
    <button
      type="button"
      onClick={() => onOpen(reel)}
      onMouseEnter={() => v.current?.play().catch(() => {})}
      onMouseLeave={() => v.current?.pause()}
      className={`group relative block aspect-[9/16] overflow-hidden rounded-[1.4rem] bg-[#10163a] text-left text-white ${className}`}
    >
      <img src={reel.poster} alt="" loading="lazy" className={`absolute inset-0 h-full w-full ${fit}`} />
      <video ref={v} src={reel.preview} muted loop playsInline preload="none" className={`absolute inset-0 h-full w-full ${fit} opacity-0 transition-opacity duration-300 group-hover:opacity-100`} />
      <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
      <span className="absolute left-3 top-3 rounded-full bg-black/45 px-2.5 py-1 font-mono text-[10px] backdrop-blur-sm">{fmtDur(reel.dur)}</span>
      <span className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white text-[#19183A] opacity-0 transition-opacity duration-300 group-hover:opacity-100"><Play className="ml-0.5 h-4 w-4" /></span>
      <span className="absolute inset-x-0 bottom-0 p-3.5">
        <span className="block text-[11px] text-white/60">{reel.client}</span>
        <span className="block text-sm font-semibold leading-snug">{reel.title}</span>
      </span>
    </button>
  );
}

export default function ReelsPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const spiralMount = useRef<HTMLDivElement>(null);
  const talkVideos = useRef<(HTMLVideoElement | null)[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [aiActive, setAiActive] = useState(0);
  const [aiHover, setAiHover] = useState<number | null>(null);
  // First section can show the reels as the spiral or as the original list
  const [view, setView] = useState<'spiral' | 'list'>('spiral');
  const switching = useRef(false);
  const spiralRef = useRef<ReturnType<typeof createSpiralScene>>(null);
  const placeListRef = useRef<() => void>(() => {});
  const [stack, setStack] = useState<{ key: string; poster: string }[]>([]);
  const cursorEl = useRef<HTMLDivElement>(null);
  const cursorTarget = useRef({ x: 0, y: 0, init: false });
  const [talkActive, setTalkActive] = useState(0);
  const [chapter, setChapter] = useState(-1);
  const [railFlash, setRailFlash] = useState(false);
  useEffect(() => {
    if (chapter < 0) return;
    setRailFlash(true);
    const t = setTimeout(() => setRailFlash(false), 1800);
    return () => clearTimeout(t);
  }, [chapter]);
  const [playing, setPlaying] = useState<Playing>(null);
  const overlay = Boolean(playing);

  // Loader: the enter buttons show once its animation has played; entering is wired up in the main effect
  const [loaderReady, setLoaderReady] = useState(false);
  const enterRef = useRef<(withSound: boolean) => void>(() => {});

  // Ambient sound, started by "enter with sound"; it pauses while a reel plays and while the tab is hidden
  const [soundOn, setSoundOn] = useState(false);
  const ambientRef = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    const a = new Audio('/sounds/ambient.ogg');
    a.loop = true;
    a.volume = 0.3;
    a.preload = 'auto';
    ambientRef.current = a;
    return () => { a.pause(); a.src = ''; ambientRef.current = null; };
  }, []);
  useEffect(() => {
    const a = ambientRef.current;
    if (!a) return;
    const sync = () => (soundOn && !overlay && !document.hidden ? a.play().catch(() => {}) : a.pause());
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, [soundOn, overlay]);

  const open = (r: LocalReel) => setPlaying({ src: r.src, poster: r.poster, title: `${r.client} · ${r.title}` });

  // Only the talking-head card in the middle of the track plays
  useEffect(() => {
    talkVideos.current.forEach((v, i) => {
      if (!v) return;
      if (i === talkActive) v.play().catch(() => {});
      else v.pause();
    });
  }, [talkActive]);

  // List view: the poster stack trails the pointer, easing in as a row is hovered
  useEffect(() => {
    if (view !== 'list') return;
    const t = cursorTarget.current;
    const cur = { x: t.x, y: t.y, s: 0.85 };
    let raf = 0;
    const tick = () => {
      cur.x += (t.x - cur.x) * 0.14;
      cur.y += (t.y - cur.y) * 0.14;
      cur.s += ((aiHover !== null ? 1 : 0.85) - cur.s) * 0.16;
      if (cursorEl.current) cursorEl.current.style.transform = `translate3d(${cur.x}px, ${cur.y}px, 0) translate(-25%, -75%) scale(${cur.s})`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [view, aiHover]);

  useLayoutEffect(() => {
    const root = rootRef.current!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const spiral = spiralMount.current
      ? createSpiralScene(spiralMount.current, AI_REELS, { onActive: setAiActive, onHover: setAiHover, onSelect: (i) => open(AI_REELS[i]) })
      : null;
    spiralRef.current = spiral;
    const splits: SplitText[] = [];
    const observers: IntersectionObserver[] = [];
    const offs: (() => void)[] = [];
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
        const one = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector(s) as T;

        // ---------- Loader (the original reels loader) → spiral ----------
        // A blue dot rises and drops into a box, the box turns into the smiley while the copy runs
        // "hey !" → "we're ObsidianSix" → "motion & sound studio by ObsidianSix"; then the enter buttons
        gsap.set(q('.rl-sp-fade'), { y: 24, opacity: 0 });
        const pct = one('.rl-pre-pct');
        const cnt = { v: 0 };
        gsap.to(cnt, { v: 100, duration: reduced ? 0.2 : 2.3, ease: 'power2.out', onUpdate: () => (pct.textContent = String(Math.round(cnt.v))) });
        const lt = gsap.timeline()
          .set('.loader-dot', { y: 42, scaleX: 0.2, scaleY: 0.2, opacity: 0 })
          .set('.loader-box', { scaleX: 0.25, scaleY: 0.45, opacity: 0, borderRadius: '14px' })
          .set('.loader-smiley', { scale: 0.35, y: 14, opacity: 0 })
          .set('.loader-text-hey', { yPercent: 100, opacity: 0 })
          .set('.loader-text-brand', { yPercent: 100, opacity: 0 })
          .set('.loader-final-line', { yPercent: -100, opacity: 0 })
          .to('.loader-dot', { y: -92, scaleY: 1.25, scaleX: 0.85, opacity: 1, duration: 0.42, ease: 'power3.out' })
          .to('.loader-text-hey', { yPercent: 0, opacity: 1, duration: 0.28, ease: 'power3.out' }, '<0.12')
          .to('.loader-dot', { y: 0, scaleY: 0.72, scaleX: 1.25, duration: 0.22, ease: 'power2.in' })
          .to('.loader-dot', { scale: 0.2, opacity: 0, duration: 0.14, ease: 'power2.in' }, '>-0.03')
          .to('.loader-box', { scaleX: 1.06, scaleY: 1.04, opacity: 1, duration: 0.24, ease: 'power3.out' }, '<')
          .to('.loader-box', { scaleX: 1, scaleY: 1, duration: 0.18, ease: 'power2.out' })
          .to('.loader-text-hey', { yPercent: -100, opacity: 0, duration: 0.18, ease: 'power2.in' }, '<')
          .to('.loader-text-brand', { yPercent: 0, opacity: 1, duration: 0.28, ease: 'power3.out' }, '<0.08')
          .to('.loader-box', { scaleX: 0.55, scaleY: 0.78, borderRadius: '9999px', opacity: 0, duration: 0.28, ease: 'power2.inOut' }, '>0.15')
          .to('.loader-smiley', { scale: 1, y: 0, opacity: 1, duration: 0.52, ease: 'elastic.out(1, 0.52)' }, '<0.06')
          .to('.loader-text-brand', { yPercent: -100, opacity: 0, duration: 0.2, ease: 'power2.in' }, '<')
          .call(() => setLoaderReady(true))
          .to('.loader-final-line', { yPercent: 0, opacity: 1, stagger: { each: 0.09 }, duration: 0.55, ease: 'power1.out' }, '-=0.3');
        if (reduced) lt.progress(1);

        // Entering slides the loader away and turns the spiral in
        let entering = false;
        enterRef.current = (withSound) => {
          if (entering) return;
          entering = true;
          if (withSound) setSoundOn(true);
          setLoaderReady(false);
          gsap.timeline()
            .to(q('.rl-pre-stage'), { opacity: 0, duration: 0.3 }, 0)
            .to(q('.rl-pre'), { yPercent: 100, duration: 0.5, ease: 'power2.inOut' }, 0)
            .add(() => spiral?.reveal(), 0.15)
            .to(q('.rl-sp-fade'), { y: 0, opacity: 1, duration: 1, stagger: 0.08, ease: 'expo.out' }, 0.3)
            .add(() => {
              html.style.overflow = '';
              getLenis()?.start();
              gsap.set(q('.rl-pre'), { display: 'none' });
            }, 0.5);
        };

        // ---------- 01 AI reels: the spiral, pinned one step per reel ----------
        // The list view rides the same scroll: the active title is held in the middle of the screen
        let aiProgress = 0;
        const listTrack = one('.rl-list-track');
        const listRows = q('.rl-list-row');
        const placeList = () => {
          const rowH = listRows[0]?.offsetHeight ?? 0;
          const at = aiProgress * (AI_REELS.length - 1);
          gsap.set(listTrack, { y: window.innerHeight / 2 - (at + 0.5) * rowH });
          listRows.forEach((r, i) => gsap.set(r, { opacity: Math.max(0.16, 1 - Math.abs(i - at) * 0.3) }));
        };
        placeListRef.current = placeList;
        ScrollTrigger.create({
          trigger: '.rl-ai', start: 'top top', end: `+=${AI_REELS.length * 45}%`, pin: true, scrub: true,
          // Scrolling comes to rest with a reel square in front
          snap: { snapTo: 1 / (AI_REELS.length - 1), duration: { min: 0.25, max: 0.7 }, delay: 0.12, ease: 'power2.inOut' },
          onUpdate: (s) => {
            aiProgress = s.progress;
            spiral?.setProgress(s.progress);
            gsap.set('.rl-ai-bar', { scaleX: s.progress });
            placeList();
          },
          onRefresh: () => placeList(),
        });

        // ---------- 02 Talking head: a horizontal track, the middle card speaks ----------
        {
          const track = one('.rl-talk-track');
          const cards = q('.rl-talk-card');
          const dist = () => track.scrollWidth - window.innerWidth;
          let last = -1;
          gsap.to(track, {
            x: () => -dist(),
            ease: 'none',
            scrollTrigger: {
              trigger: '.rl-talk', start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true,
              onUpdate: () => {
                const mid = window.innerWidth / 2;
                let best = 0;
                let bestD = Infinity;
                cards.forEach((c, i) => {
                  const r = c.getBoundingClientRect();
                  const d = Math.abs(r.left + r.width / 2 - mid);
                  const k = clamp01(1 - d / (window.innerWidth * 0.55));
                  gsap.set(c, { scale: 0.86 + k * 0.14, opacity: 0.45 + k * 0.55 });
                  if (d < bestD) {
                    bestD = d;
                    best = i;
                  }
                });
                if (best !== last) {
                  last = best;
                  setTalkActive(best);
                }
              },
            },
          });
        }

        // ---------- 03 Motion clips: the deck fans out from a single stack ----------
        // Phones: the stack opens into a wheel and the scroll turns it, bringing each clip to the centre
        if (window.innerWidth < 768) {
          const deck = q('.rl-deck-card');
          const n = deck.length;
          const st = { open: 0, k: 0 };
          gsap.set(deck, { xPercent: -50, yPercent: -50, transformOrigin: '50% 420%' });
          const render = () => deck.forEach((c, i) => {
            const d = i - st.k;
            const a = Math.min(Math.abs(d), 3);
            gsap.set(c, {
              rotation: d * 9 * st.open + (1 - st.open) * (i % 2 ? 3 : -3) * (i / n),
              scale: 1 - a * 0.08 * st.open,
              y: -i * 3 * (1 - st.open),
              opacity: 1 - gsap.utils.clamp(0, 1, Math.abs(d) - 1.2) * st.open,
              zIndex: 100 - Math.round(Math.abs(d) * 2),
            });
          });
          render();
          gsap.timeline({
            onUpdate: render,
            scrollTrigger: {
              trigger: '.rl-motion', start: 'top top', end: `+=${n * 45}%`, pin: true, scrub: 0.6, invalidateOnRefresh: true,
              // settle on one clip at a time: clip k is centred at timeline time 1 + k of n + 0.3
              snap: { snapTo: [0, ...deck.map((_, k) => (1 + k) / (n + 0.3)), 1], duration: { min: 0.2, max: 0.6 }, delay: 0.1 },
            },
          })
            .to(st, { open: 1, duration: 1, ease: 'power3.inOut' })
            .fromTo(q('.rl-motion-copy'), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.4 }, 0.5)
            .to(st, { k: n - 1, duration: n - 1, ease: 'none' })
            .to({}, { duration: 0.3 });
          const vids = q('.rl-deck-card video') as HTMLVideoElement[];
          const io = new IntersectionObserver(([e]) => vids.forEach((v) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause())), { rootMargin: '10% 0px' });
          io.observe(one('.rl-motion'));
          observers.push(io);
        } else {
          const deck = q('.rl-deck-card');
          const mid = (deck.length - 1) / 2;
          const spread = () => Math.min(window.innerWidth * 0.11, 150);
          gsap.set(deck, { xPercent: -50, yPercent: -50, rotation: (i) => (i % 2 ? 3 : -3) * (i / deck.length), x: 0, y: (i) => -i * 3 });
          gsap.timeline({
            scrollTrigger: { trigger: '.rl-motion', start: 'top top', end: '+=130%', pin: true, scrub: 0.8, invalidateOnRefresh: true },
          })
            .to(deck, {
              x: (i) => (i - mid) * spread(),
              y: (i) => Math.abs(i - mid) * Math.abs(i - mid) * 7,
              rotation: (i) => (i - mid) * 7,
              duration: 1,
              ease: 'power3.inOut',
              stagger: { each: 0.04, from: 'center' },
            })
            .fromTo(q('.rl-motion-copy'), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.4 }, 0.5)
            .to({}, { duration: 0.3 });
          const vids = q('.rl-deck-card video') as HTMLVideoElement[];
          const io = new IntersectionObserver(([e]) => vids.forEach((v) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause())), { rootMargin: '10% 0px' });
          io.observe(one('.rl-motion'));
          observers.push(io);
        }

        // ---------- 04 Graphic motion: kinetic type, featured clip, two counter-scrolling rails ----------
        // Two lines of type and two rails of reels run as endless loops in opposite directions, driven
        // frame by frame so speed and direction always ease (no jumps). Scrolling speeds them up and,
        // past a threshold, turns them with the scroll direction. Rails can be dragged (with inertia)
        // and stop while hovered. Letters rise in as they arrive; the type leans with the scroll speed.
        {
          const lines = q('.rl-gm-line');
          type Loop = { el: HTMLElement; set: (v: number) => void; x: number; w: number; dir: number; speed: number; hold: number; holdTo: number; vx: number; dragging: boolean };
          const loops: Loop[] = [];
          const add = (el: HTMLElement, dir: number, speed: number) => {
            const l: Loop = { el, set: gsap.quickSetter(el, 'x', 'px') as (v: number) => void, x: 0, w: 0, dir, speed, hold: 0, holdTo: 0, vx: 0, dragging: false };
            loops.push(l);
            return l;
          };
          lines.forEach((el, i) => add(el, i % 2 ? 1 : -1, 60));
          const rails = q('.rl-rail').map((el, i) => add(el, i % 2 ? 1 : -1, 38));
          const measure = () => loops.forEach((l) => { l.w = (l.el.children[0] as HTMLElement).offsetWidth; });
          measure();
          ScrollTrigger.addEventListener('refresh', measure);
          offs.push(() => ScrollTrigger.removeEventListener('refresh', measure));

          let flow = 1, flowTo = 1, boost = 0, boostTo = 0;
          const tick = (_t: number, dtMs: number) => {
            const dt = Math.min(dtMs, 50) / 1000;
            const k = 1 - Math.pow(0.001, dt); // frame-rate independent easing
            boostTo *= Math.pow(0.02, dt);
            boost += (boostTo - boost) * k;
            flow += (flowTo - flow) * k * 0.6;
            loops.forEach((l) => {
              l.hold += (l.holdTo - l.hold) * k;
              if (!l.dragging) {
                l.vx *= Math.pow(0.04, dt);
                l.x += (l.dir * l.speed * flow * (1 + boost) * (1 - l.hold) + l.vx) * dt;
              }
              if (l.w) l.x = gsap.utils.wrap(-l.w, 0, l.x);
              l.set(l.x);
            });
          };
          ScrollTrigger.create({
            trigger: '.rl-graphic', start: 'top bottom', end: 'bottom top',
            onToggle: (st) => (st.isActive ? gsap.ticker.add(tick) : gsap.ticker.remove(tick)),
            onUpdate: (st) => {
              const v = st.getVelocity();
              boostTo = Math.max(boostTo, gsap.utils.clamp(0, 4, Math.abs(v) / 600));
              if (Math.abs(v) > 250) flowTo = st.direction;
            },
          });
          offs.push(() => gsap.ticker.remove(tick));

          rails.forEach((l) => {
            const el = l.el;
            let lastX = 0, lastT = 0, moved = 0, suppress = false;
            const move = (e: PointerEvent) => {
              const now = performance.now();
              const dx = e.clientX - lastX;
              l.x += dx;
              moved += Math.abs(dx);
              l.vx = l.vx * 0.5 + (dx / Math.max(now - lastT, 8)) * 1000 * 0.5;
              lastX = e.clientX; lastT = now;
            };
            const up = () => {
              l.dragging = false;
              l.vx = gsap.utils.clamp(-2500, 2500, l.vx);
              suppress = moved > 6;
              el.classList.remove('is-dragging');
              window.removeEventListener('pointermove', move);
              window.removeEventListener('pointerup', up);
              window.removeEventListener('pointercancel', up);
            };
            const down = (e: PointerEvent) => {
              if (e.button !== 0) return;
              l.dragging = true; l.vx = 0; moved = 0; suppress = false;
              lastX = e.clientX; lastT = performance.now();
              el.classList.add('is-dragging');
              window.addEventListener('pointermove', move);
              window.addEventListener('pointerup', up);
              window.addEventListener('pointercancel', up);
            };
            // a drag must not also open the reel it started on
            const click = (e: MouseEvent) => { if (suppress) { e.preventDefault(); e.stopPropagation(); suppress = false; } };
            const noDrag = (e: DragEvent) => e.preventDefault();
            const enter = (e: PointerEvent) => { if (e.pointerType === 'mouse') l.holdTo = 1; };
            const leave = () => { l.holdTo = 0; };
            el.addEventListener('pointerdown', down);
            el.addEventListener('click', click, true);
            el.addEventListener('dragstart', noDrag);
            el.addEventListener('pointerenter', enter);
            el.addEventListener('pointerleave', leave);
            offs.push(() => {
              up();
              el.removeEventListener('pointerdown', down);
              el.removeEventListener('click', click, true);
              el.removeEventListener('dragstart', noDrag);
              el.removeEventListener('pointerenter', enter);
              el.removeEventListener('pointerleave', leave);
            });
          });
          const chars = new SplitText(q('.rl-gm-word'), { type: 'chars', mask: 'chars' });
          splits.push(chars);
          gsap.from(chars.chars, {
            yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: { each: 0.012, from: 'start' },
            scrollTrigger: { trigger: '.rl-gm-lines', start: 'top 85%' },
          });
          const skew = gsap.quickTo(lines, 'skewX', { duration: 0.5, ease: 'power3' });
          const settle = gsap.delayedCall(0.15, () => skew(0)).pause();
          ScrollTrigger.create({
            trigger: '.rl-gm-lines', start: 'top bottom', end: 'bottom top',
            onUpdate: (st) => {
              skew(gsap.utils.clamp(-8, 8, st.getVelocity() / -260));
              settle.restart(true);
            },
            onLeave: () => skew(0), onLeaveBack: () => skew(0),
          });
        }
        gsap.fromTo(q('.rl-gm-feature'), { yPercent: 10, rotation: -4 }, {
          yPercent: -10, rotation: 2, ease: 'none',
          scrollTrigger: { trigger: '.rl-gm-feature-wrap', start: 'top bottom', end: 'bottom top', scrub: true },
        });
        {
          const v = one<HTMLVideoElement>('.rl-gm-video');
          const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()));
          io.observe(v);
          observers.push(io);
        }

        // ---------- 05 Trending: tiles flip up in batches ----------
        gsap.set(q('.rl-trend-tile'), { y: 80, rotationX: -25, opacity: 0, transformPerspective: 900 });
        ScrollTrigger.batch(q('.rl-trend-tile'), {
          start: 'top 90%',
          onEnter: (els) => gsap.to(els, { y: 0, rotationX: 0, opacity: 1, duration: 1.1, stagger: 0.08, ease: 'expo.out', overwrite: true }),
        });

        // ---------- 06 YouTube: a small frame opens to full bleed ----------
        gsap.timeline({
          scrollTrigger: { trigger: '.rl-long', start: 'top top', end: '+=140%', pin: true, scrub: true },
        })
          .fromTo(q('.rl-long-frame'), { clipPath: 'inset(22% 28% 22% 28% round 28px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'power2.inOut', duration: 1 })
          .fromTo(q('.rl-long-head'), { opacity: 1, y: 0 }, { opacity: 0, y: -40, duration: 0.4, immediateRender: false }, 0)
          .fromTo(q('.rl-long-cap'), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.35 }, 0.7)
          .to({}, { duration: 0.3 });
        {
          const v = one<HTMLVideoElement>('.rl-long-video');
          const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()));
          io.observe(v);
          observers.push(io);
        }

        // ---------- Footer CTA: the title's letters tumble in with the scroll ----------
        const ctaChars = new SplitText(q('.rl-cta-title'), { type: 'chars,words', charsClass: 'rl-char' });
        splits.push(ctaChars);
        gsap.fromTo(ctaChars.chars, { yPercent: 100, rotation: 12, opacity: 0 }, {
          yPercent: 0, rotation: 0, opacity: 1, stagger: 0.03, ease: 'power3.out',
          scrollTrigger: { trigger: '.rl-foot', start: 'top 85%', end: 'top 25%', scrub: true },
        });

        // ---------- Footer ----------
        // Slides up over the last section; the columns rise in, the wordmark is sized to
        // the full width and its letters rise; a blue light follows the pointer across it
        {
          const mark = one('.rl-foot-mark');
          const words = q('.rl-foot-word');
          const fit = () => words.forEach((w) => {
            w.style.fontSize = '100px';
            w.style.fontSize = `${Math.floor((100 * mark.clientWidth) / w.offsetWidth * 10) / 10}px`;
          });
          fit();
          ScrollTrigger.addEventListener('refreshInit', fit);
          offs.push(() => ScrollTrigger.removeEventListener('refreshInit', fit));
          gsap.fromTo(q('.rl-foot-inner'), { yPercent: -15 }, {
            yPercent: 0, ease: 'none',
            scrollTrigger: { trigger: '.rl-foot', start: 'top bottom', end: 'bottom bottom', scrub: true },
          });
          gsap.from(q('.rl-foot-cols > div'), { y: 40, opacity: 0, duration: 1, stagger: 0.08, ease: 'expo.out', scrollTrigger: { trigger: '.rl-foot-cols', start: 'top 88%' } });
          words.forEach((w) => {
            const sp = new SplitText(w, { type: 'chars' });
            splits.push(sp);
            gsap.from(sp.chars, { yPercent: 105, duration: 1.4, stagger: 0.045, ease: 'expo.out', scrollTrigger: { trigger: mark, start: 'top 98%' } });
          });
          const glow = one('.rl-foot-glow');
          const pos = { x: 50, y: 60 };
          const paintGlow = () => {
            const m = `radial-gradient(circle min(26vw, 340px) at ${pos.x}% ${pos.y}%, #000 0%, rgba(0,0,0,0.35) 45%, transparent 75%)`;
            glow.style.maskImage = m;
            glow.style.setProperty('-webkit-mask-image', m);
          };
          paintGlow();
          const foot = one('.rl-foot');
          const onMove = (e: PointerEvent) => {
            const r = mark.getBoundingClientRect();
            gsap.to(pos, { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100, duration: 0.8, ease: 'power3', overwrite: true, onUpdate: paintGlow });
          };
          foot.addEventListener('pointermove', onMove);
          offs.push(() => foot.removeEventListener('pointermove', onMove));
        }

        // Headings rise out of a mask, body copy fades up
        q('.rl-split').forEach((el) => {
          const sp = new SplitText(el, { type: 'lines', mask: 'lines' });
          splits.push(sp);
          gsap.from(sp.lines, { yPercent: 110, stagger: 0.1, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 85%' } });
        });
        q('.rl-rise').forEach((el) => {
          gsap.from(el, { y: 40, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
        });

        // Chapter indicator follows the section in view
        CHAPTERS.forEach((c, i) => {
          ScrollTrigger.create({
            trigger: c.sel, start: 'top 55%', end: 'bottom 45%',
            onToggle: (s) => s.isActive && setChapter(i),
          });
        });
        ScrollTrigger.create({ trigger: '.rl-foot', start: 'top 55%', onToggle: (s) => s.isActive && setChapter(-1) });

        // Page background blends from section to section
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
        const header = one('.rl-header');
        const prog = one('.rl-progress');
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
      observers.forEach((o) => o.disconnect());
      offs.forEach((f) => f());
      ctx?.revert();
      splits.forEach((s) => s.revert());
      spiral?.destroy();
      spiralRef.current = null;
    };
  }, []);

  // Studio clock in the footer (India time); empty on the server so hydration matches
  const [now, setNow] = useState('');
  useEffect(() => {
    const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const t = () => setNow(f.format(new Date()));
    t();
    const id = window.setInterval(t, 1000);
    return () => clearInterval(id);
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
  const ai = AI_REELS[aiHover ?? aiActive];

  const switchView = (next: 'spiral' | 'list') => {
    if (next === view || switching.current) return;
    switching.current = true;
    setAiHover(null);
    const rows = rootRef.current!.querySelectorAll('.rl-list-in');
    if (next === 'list') {
      spiralRef.current?.setHidden(true);
      setView('list');
      placeListRef.current();
      gsap.fromTo(rows, { yPercent: 60, scaleY: 0.5, opacity: 0 }, {
        yPercent: 0, scaleY: 1, opacity: 1, duration: 0.7, stagger: 0.04, ease: 'expo.out', delay: 0.15,
        onComplete: () => { switching.current = false; },
      });
    } else {
      gsap.to(rows, {
        yPercent: 60, scaleY: 0.5, opacity: 0, duration: 0.3, stagger: 0.03, ease: 'power3.out',
        onComplete: () => {
          setView('spiral');
          spiralRef.current?.setHidden(false);
          switching.current = false;
        },
      });
    }
  };

  const hoverRow = (i: number) => {
    setAiHover(i);
    setStack((prev) => {
      if (prev[prev.length - 1]?.poster === AI_REELS[i].poster) return prev;
      return [...prev, { key: `${i}-${Date.now()}`, poster: AI_REELS[i].poster }].slice(-5);
    });
  };
  const deck = MOTION_CLIPS;

  return (
    <div ref={rootRef} className="rl-root relative w-full overflow-x-clip bg-[#19183A] font-sans text-white">
      {/* Loader: the original reels loader (blue dot → box → smiley, then enter with or without sound) */}
      <div
        className="rl-pre fixed inset-0 z-[150] flex flex-col items-center justify-center bg-[#000000] px-[20px] text-center text-[#fafafa]"
        style={{ fontFamily: "'Indivisible Variable', 'Indivisible', 'Poppins', 'Helvetica Neue', Arial, sans-serif", letterSpacing: '-0.04em' }}
      >
        <div className="rl-pre-stage relative mb-[24px] flex h-[88px] w-[140px] items-center justify-center">
          <div className="loader-dot absolute h-[44px] w-[44px] translate-y-8 scale-0 rounded-full bg-[#0018ff] opacity-0 shadow-[0_0_28px_rgba(0,24,255,0.55)]" />
          <div className="loader-box absolute h-[68px] w-[124px] overflow-hidden rounded-[14px] bg-[#0d1042] opacity-0 shadow-2xl">
            <div className="absolute -left-2 -top-2 h-12 w-12 rounded-full bg-[#06092e]" />
            <div className="absolute right-0 top-0 h-full w-[58%] bg-[#2234ff]" />
            <div className="absolute right-6 top-0 h-5 w-8 rounded-b-full bg-brand-grad" />
            <div className="absolute bottom-0 right-0 h-10 w-14 bg-[#ff4b2b]" style={{ clipPath: 'polygon(100% 0, 0 100%, 100% 100%)' }} />
          </div>
          <div
            className="loader-smiley absolute grid h-[80px] w-[80px] place-items-center rounded-full opacity-0 shadow-[0_0_32px_rgba(0,112,184,0.3)]"
            style={{ background: 'radial-gradient(circle at 35% 28%, #e7f5fd 0%, #0070b8 34%, #052d69 72%, #050505 100%)' }}
          >
            <svg viewBox="0 0 32 32" className="h-12 w-12 text-[#052e2b]" fill="none">
              <ellipse cx="11.5" cy="12" rx="2.1" ry="2.7" fill="currentColor" />
              <ellipse cx="20.5" cy="12" rx="2.1" ry="2.7" fill="currentColor" />
              <path d="M8.8 17.4C11.2 22.2 20.8 22.2 23.2 17.4" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        <div className="rl-pre-stage relative mb-[32px] h-[58px] w-full max-w-[320px] overflow-hidden text-[24px] font-medium leading-[1.2] tracking-[-0.04em]">
          <p className="loader-text-hey absolute inset-x-0 top-0 m-0 opacity-0">hey !</p>
          <p className="loader-text-brand absolute inset-x-0 top-0 m-0 opacity-0">we&apos;re ObsidianSix</p>
          <p className="m-0 flex flex-col items-center">
            <span className="block overflow-hidden"><span className="loader-final-line block opacity-0">motion &amp; sound studio</span></span>
            <span className="block overflow-hidden"><span className="loader-final-line block opacity-0">by ObsidianSix</span></span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => enterRef.current(true)}
          className={`group inline-flex items-center whitespace-nowrap rounded-[50px] bg-[#fafafa] px-[18px] py-[14px] text-[18px] font-medium leading-none text-[#1b1b1b] transition-all duration-300 hover:scale-[1.04] ${loaderReady ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'}`}
        >
          <span className="inline-flex items-center">
            {'enter with sound'.split('').map((ch, idx) => (
              <span key={idx} className="inline-block transition-transform duration-200 group-hover:-translate-y-0.5" style={{ transitionDelay: `${idx * 12}ms` }}>
                {ch === ' ' ? '\u00A0' : ch}
              </span>
            ))}
          </span>
          <span aria-hidden="true" className="ml-[8px] inline-block h-[6px] w-[6px] rounded-full bg-[#000000]" />
        </button>

        <button
          type="button"
          onClick={() => enterRef.current(false)}
          className={`group absolute bottom-[30px] cursor-pointer text-[14px] font-normal tracking-[-0.02em] text-[#fafafa] transition-all duration-300 ${loaderReady ? 'pointer-events-auto translate-y-0 opacity-70 hover:opacity-100' : 'pointer-events-none translate-y-[20px] opacity-0'}`}
        >
          enter without sound
          <span className="block h-[1px] w-full origin-right scale-x-0 bg-[#fafafa] transition-transform duration-150 ease-in-out group-hover:origin-left group-hover:scale-x-100" />
        </button>

        <p className={`rl-pre-pct pointer-events-none fixed bottom-[30px] left-[30px] m-0 text-[18px] font-medium tabular-nums text-[#fafafa] transition-opacity duration-300 ${loaderReady ? 'opacity-0' : 'opacity-70'}`}>0</p>
      </div>

      {/* Header */}
      <div className={`rl-progress fixed left-0 top-0 z-[120] h-[3px] w-full origin-left scale-x-0 bg-brand-grad transition-opacity ${overlay ? 'opacity-0' : ''}`} />
      <header className={`rl-header fixed inset-x-0 top-0 z-[110] flex items-center justify-between px-6 py-5 text-white mix-blend-difference transition-opacity duration-300 md:px-10 ${overlay ? 'pointer-events-none opacity-0' : ''}`}>
        <Link href="/" className="text-lg font-semibold tracking-tight">Obsidian<span className="font-serif font-normal italic">Six</span></Link>
        <nav className="hidden items-center gap-6 whitespace-nowrap text-sm xl:flex">
          {NAV.slice(0, 1).map((n) => <Link key={n.href} href={n.href} className="rl-navlink">{n.label}</Link>)}
          <span className="rl-navlink is-active">Reels</span>
          {NAV.slice(1).map((n) => <Link key={n.href} href={n.href} className="rl-navlink">{n.label}</Link>)}
          <a href={MAIL} className="rl-navlink">Contact</a>
        </nav>
        <button type="button" className="text-sm font-semibold xl:hidden" onClick={() => setMenuOpen(true)}>Menu</button>
      </header>

      {/* Sound on / off, as on the original page: the cream button in the bottom-right corner */}
      <div className={`rl-sp-fade fixed bottom-5 right-5 z-[105] transition-opacity duration-300 sm:bottom-7 sm:right-8 ${overlay || menuOpen ? 'pointer-events-none !opacity-0' : ''}`}>
      <button
        type="button"
        onClick={() => setSoundOn((v) => !v)}
        aria-pressed={soundOn}
        aria-label={soundOn ? 'Mute audio' : 'Unmute audio'}
        className="grid h-11 w-11 place-items-center rounded-full bg-[#f5f5f5] text-[#1b1b1b] shadow-lg transition-transform hover:scale-105"
      >
        {soundOn ? (
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M11 5L6 9H2v6h4l5 4V5z" />
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M11 5L6 9H2v6h4l5 4V5z" />
            <line x1="23" y1="9" x2="17" y2="15" />
            <line x1="17" y1="9" x2="23" y2="15" />
          </svg>
        )}
      </button>
      </div>

      {/* Mobile menu */}
      <div className={`fixed inset-0 z-[130] flex flex-col justify-between bg-[#19183A] p-6 text-white transition-[clip-path] duration-700 ease-[cubic-bezier(0.7,0,0.2,1)] xl:hidden ${menuOpen ? '[clip-path:inset(0_0_0_0)]' : 'pointer-events-none [clip-path:inset(0_0_100%_0)]'}`}>
        <div className="flex items-center justify-between">
          <span className="text-lg font-semibold">Obsidian<span className="font-serif font-normal italic">Six</span></span>
          <button type="button" className="text-sm font-semibold" onClick={() => setMenuOpen(false)}>Close</button>
        </div>
        <nav className="flex flex-col gap-2 text-4xl font-semibold tracking-tight">
          {NAV.map((n) => <Link key={n.href} href={n.href} onClick={() => setMenuOpen(false)}>{n.label}</Link>)}
          <span className="font-serif font-normal italic text-[#0070B8]">Reels</span>
        </nav>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm opacity-70">
          {CHAPTERS.map((c) => <button key={c.id} type="button" onClick={() => goTo(c.sel)}>{c.label}</button>)}
        </div>
      </div>

      {/* Chapter rail: one tick per category on the right edge; the active one grows and names itself */}
      <nav
        aria-label="Categories"
        className={`fixed right-3 top-1/2 z-[100] -translate-y-1/2 mix-blend-difference transition-opacity duration-500 md:right-6 ${chapter >= 0 && !overlay ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
      >
        <ul className="flex flex-col items-end gap-3.5">
          {CHAPTERS.map((c, i) => (
            <li key={c.sel}>
              <button type="button" onClick={() => goTo(c.sel)} className="group flex items-center gap-3 text-white" aria-label={c.label} aria-current={i === chapter ? 'true' : undefined}>
                <span className={`hidden whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.2em] transition-all duration-500 md:inline ${i === chapter && railFlash ? 'translate-x-0 opacity-100' : 'translate-x-2 opacity-0 group-hover:translate-x-0 group-hover:opacity-80'}`}>
                  {String(i + 1).padStart(2, '0')} {c.label}
                </span>
                <span className={`block h-[2px] rounded-full bg-white transition-all duration-500 ${i === chapter ? 'w-8 opacity-100' : 'w-3 opacity-40 group-hover:w-5 group-hover:opacity-80'}`} />
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <main className="relative z-[1]">
        {/* ── 01 AI reels: the original spiral, now walked by the pinned scroll ── */}
        <section data-bg="#050505" className="rl-ai relative h-[100svh] select-none overflow-hidden">
          <div ref={spiralMount} className={`absolute inset-0 ${view === 'list' ? 'pointer-events-none' : ''}`} />

          {/* List view: the original centred index of titles, with posters trailing the pointer */}
          <div
            className={`rl-list absolute inset-0 z-10 ${view === 'list' ? '' : 'pointer-events-none'}`}
            onMouseMove={(e) => {
              const t = cursorTarget.current;
              t.x = e.clientX;
              t.y = e.clientY;
              t.init = true;
            }}
            onMouseLeave={() => setAiHover(null)}
          >
            <div className="rl-list-mask absolute inset-0 overflow-hidden">
            <ul className="rl-list-track flex flex-col items-center text-center">
              {AI_REELS.map((r, i) => (
                <li key={r.src} className="rl-list-row">
                  <button
                    type="button"
                    tabIndex={view === 'list' ? 0 : -1}
                    onMouseEnter={() => hoverRow(i)}
                    onFocus={() => hoverRow(i)}
                    onClick={() => open(r)}
                    className={`rl-list-in block origin-top py-2 text-[32px] font-medium leading-[1.05] tracking-[-0.04em] opacity-0 transition-colors duration-300 sm:text-[56px] ${aiHover !== null && aiHover !== i ? 'text-white/35' : 'text-[#fafafa]'}`}
                  >
                    {r.title}
                  </button>
                </li>
              ))}
            </ul>
            </div>
            <div
              ref={cursorEl}
              aria-hidden
              className={`pointer-events-none fixed left-0 top-0 z-[-1] hidden aspect-[9/16] w-[190px] transition-opacity duration-300 md:block ${view === 'list' && aiHover !== null ? 'opacity-100' : 'opacity-0'}`}
              style={{ willChange: 'transform' }}
            >
              {stack.map((it) => (
                <img key={it.key} src={it.poster} alt="" className="list-cursor-image absolute inset-0 h-full w-full rounded-[12px] bg-black object-cover shadow-2xl" />
              ))}
            </div>
          </div>

          {/* View switch, as in the original: spiral • list */}
          <div role="group" aria-label="Reels view" className="rl-sp-fade absolute bottom-[10.5rem] left-1/2 z-30 flex -translate-x-1/2 items-center gap-3 rounded-full bg-black/40 px-4 py-2 text-xs tracking-wide backdrop-blur md:bottom-auto md:top-28 md:bg-transparent md:p-0 md:backdrop-blur-none">
            <button type="button" onClick={() => switchView('spiral')} aria-pressed={view === 'spiral'} className={`transition-colors ${view === 'spiral' ? 'font-medium text-white' : 'text-zinc-500 hover:text-zinc-300'}`}>spiral</button>
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_8px_#fff]" />
            <button type="button" onClick={() => switchView('list')} aria-pressed={view === 'list'} className={`transition-colors ${view === 'list' ? 'font-medium text-white' : 'text-zinc-500 hover:text-zinc-300'}`}>list</button>
          </div>
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_60%_at_50%_50%,rgba(0,112,184,0.16),transparent_70%)]" />
          <h1 className="sr-only">Obsidian Six reels</h1>
          <div className="rl-sp-fade pointer-events-none absolute left-6 top-24 z-10 max-w-[15rem] md:left-10 md:top-28">
            <p className={`${label} text-[#4fa3e0]`}>(01) AI reels</p>
            <p className="text-sm leading-relaxed text-white/60">Directed by people, rendered by AI. {view === 'spiral' ? 'Scroll to turn the spiral' : 'Scroll through the list'}, tap a reel to watch it with sound.</p>
          </div>
          <div className="rl-sp-fade pointer-events-none absolute right-12 top-24 z-10 text-right font-mono text-xs text-white/60 md:right-20 md:top-28">
            <span className="text-white">{String(aiActive + 1).padStart(2, '0')}</span> / {String(AI_REELS.length).padStart(2, '0')}
          </div>

          {/* The reel in front (or under the pointer), as the original spiral's floating pill */}
          <div className="rl-sp-fade absolute inset-x-0 bottom-[5.5rem] z-20 flex justify-center px-4 md:bottom-[60px]">
            <button
              type="button"
              onClick={() => open(ai)}
              className="group flex max-w-[calc(100vw-32px)] items-center gap-4 rounded-[14px] bg-[#fafafa] p-1.5 pr-2 text-left text-[#1b1b1b] shadow-2xl transition-transform duration-300 hover:scale-[1.02]"
            >
              <img key={ai.poster} src={ai.poster} alt="" className="h-12 w-12 shrink-0 rounded-[9px] bg-black object-cover" />
              <span className="min-w-0">
                <span className="block truncate font-mono text-[10px] uppercase tracking-[0.18em] text-[#1b1b1b]/50">{ai.client} · {fmtDur(ai.dur)}</span>
                <span className="block truncate text-[17px] font-medium tracking-[-0.03em]">{ai.title}</span>
              </span>
              <span className="ml-2 grid h-10 w-10 shrink-0 place-items-center rounded-[10px] bg-brand-grad text-white transition-transform duration-300 group-hover:scale-105"><Volume2 className="h-4 w-4" /></span>
            </button>
          </div>
          <div className="rl-sp-fade pointer-events-none absolute bottom-6 left-1/2 z-20 h-[3px] w-24 -translate-x-1/2 overflow-hidden rounded-full bg-white/15">
            <div className="rl-ai-bar h-full origin-left scale-x-0 bg-brand-grad" />
          </div>
        </section>

        {/* ── 02 Talking head ── */}
        <section data-bg="#FCEBE0" className="rl-talk relative h-[100svh] overflow-hidden text-[#19183A]">
          <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-6 px-6 pt-24 md:px-10 md:pt-28">
            <div className="max-w-lg">
              <p className={`${label} text-[#0070B8]`}>(02) Talking head</p>
              <h2 className={`rl-split ${h2} text-[9vw] md:text-[3.6vw]`}>A face, a voice, <span className="font-serif font-normal italic tracking-[-0.02em] text-[#0070B8]">one clear idea.</span></h2>
            </div>
            <span className="rl-outline hidden font-display text-[8vw] font-black leading-none text-[#19183A]/25 md:block">{String(talkActive + 1).padStart(2, '0')}</span>
          </div>
          <div className="rl-talk-track absolute bottom-[7vh] left-0 flex items-end gap-5 pl-[8vw] pr-[21vw] md:gap-8 md:pl-[38vw] md:pr-[40.5vw]">
            {TALKING_HEAD.map((r, i) => (
              <button
                key={r.src}
                type="button"
                onClick={() => open(r)}
                className="rl-talk-card group relative w-[58vw] shrink-0 origin-bottom overflow-hidden rounded-[1.6rem] bg-[#19183A] text-left text-white shadow-[0_40px_80px_-40px_rgba(25,24,58,0.7)] md:w-[19vw]"
                style={{ aspectRatio: '9 / 16', maxHeight: 'min(62vh, calc(100svh - 300px))' }}
              >
                <video
                  ref={(el) => { talkVideos.current[i] = el; }}
                  src={r.preview}
                  poster={r.poster}
                  muted
                  loop
                  playsInline
                  preload="none"
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20" />
                <span className="absolute left-3 top-3 rounded-full bg-black/45 px-2.5 py-1 font-mono text-[10px] backdrop-blur-sm">{fmtDur(r.dur)}</span>
                <span className="absolute bottom-0 left-0 right-0 p-4">
                  <span className={`rl-wave mb-3 flex h-6 items-center gap-[3px] ${i === talkActive ? 'is-on' : ''}`} aria-hidden>
                    {Array.from({ length: 14 }, (_, k) => <span key={k} style={{ animationDelay: `${(k * 0.13) % 0.9}s` }} />)}
                  </span>
                  <span className="block text-xs text-white/60">{r.client}</span>
                  <span className="block font-semibold">{r.title}</span>
                </span>
                <span className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white text-[#19183A] opacity-0 transition-opacity duration-300 group-hover:opacity-100"><Play className="ml-0.5 h-4 w-4" /></span>
              </button>
            ))}
          </div>
        </section>

        {/* ── 03 Motion clips ── */}
        <section data-bg="#0070B8" className="rl-motion relative h-[100svh] overflow-hidden">
          <div className="absolute inset-x-0 top-0 z-10 px-6 pt-24 text-center md:px-10 md:pt-28">
            <p className={`${label} text-white/70`}>(03) Motion clips</p>
            <h2 className={`rl-split ${h2} mx-auto max-w-[18ch] text-[9vw] md:text-[3.6vw]`}>Every frame <span className="font-serif font-normal italic tracking-[-0.02em] text-[#19183A]">earns its cut.</span></h2>
            <p className="rl-motion-copy mx-auto mt-3 max-w-xs text-sm leading-snug text-white/80 md:hidden">
              Short, loopable motion: festive greetings, product moments and brand stings built to play without sound.
            </p>
          </div>
          <div className="absolute inset-x-0 top-[calc(50%+5.5rem)] h-0 md:top-[54%]">
            {deck.map((d, i) => (
              <div key={i} className="rl-deck-card absolute left-1/2 top-0 [--cut:450px] [--w:56vw] md:[--cut:380px] md:[--w:15vw]" style={{ width: 'min(var(--w), 230px, calc((100svh - var(--cut)) * 0.5625))', zIndex: deck.length - Math.abs(i - (deck.length - 1) / 2) * 2 }}>
                <button type="button" onClick={() => open(d)} className="group relative block w-full overflow-hidden rounded-[1.3rem] bg-[#19183A] shadow-[0_30px_60px_-25px_rgba(5,20,60,0.8)] ring-1 ring-white/20" style={{ aspectRatio: '9 / 16' }}>
                    <video src={d.preview} poster={d.poster} muted loop playsInline preload="none" className="absolute inset-0 h-full w-full object-cover" />
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3 text-left text-xs">
                      <span className="block text-white/60">{d.client}</span>
                      <span className="block font-semibold text-white">{d.title}</span>
                    </span>
                    <span className="absolute right-2.5 top-2.5 grid h-8 w-8 place-items-center rounded-full bg-white text-[#19183A] opacity-0 transition-opacity group-hover:opacity-100"><Play className="ml-0.5 h-3.5 w-3.5" /></span>
                  </button>
              </div>
            ))}
          </div>
          <p className="rl-motion-copy absolute inset-x-0 bottom-8 z-10 mx-auto hidden max-w-md px-6 text-center text-base text-white/80 md:block">
            Short, loopable motion: festive greetings, product moments and brand stings built to play without sound.
          </p>
        </section>

        {/* ── 04 Graphic motion ── */}
        <section data-bg="#E7F5FD" className="rl-graphic relative overflow-hidden py-[14vh] text-[#19183A]">
          {/* Kinetic type: each line repeats its phrase so it always spans the screen while it slides */}
          <div className="rl-gm-lines flex flex-col gap-[1.5vw] whitespace-nowrap font-display font-black uppercase leading-[0.9] tracking-[-0.05em]" aria-hidden>
            <div className="rl-gm-line flex w-max text-[15vw] will-change-transform md:text-[9.5vw]">
              {[0, 1, 2].map((k) => (
                <span key={k} className="flex items-center gap-[3vw] pr-[3vw]">
                  <span className="rl-gm-word">Graphic</span>
                  <span className="rl-gm-word font-serif font-normal normal-case italic tracking-[-0.03em] text-[#0070B8]">motion</span>
                  <span className="text-[#0070B8]">✦</span>
                </span>
              ))}
            </div>
            <div className="rl-gm-line flex w-max text-[15vw] will-change-transform md:text-[9.5vw]">
              {[0, 1, 2].map((k) => (
                <span key={k} className="flex items-center gap-[3vw] pr-[3vw]">
                  <span className="rl-gm-word font-serif font-normal normal-case italic tracking-[-0.03em] text-[#0070B8]">type</span>
                  <span className="rl-gm-word">in motion</span>
                  <span className="text-[#0070B8]">✦</span>
                </span>
              ))}
            </div>
          </div>
          <div className="rl-gm-feature-wrap mx-auto mt-[8vh] grid max-w-6xl items-center gap-12 px-6 md:grid-cols-[0.9fr_1.1fr] md:px-10">
            <button type="button" onClick={() => open(GRAPHIC_MOTION)} className="rl-gm-feature group relative mx-auto block w-[68vw] max-w-[340px] overflow-hidden rounded-[2rem] bg-[#19183A] shadow-[0_60px_120px_-50px_rgba(25,24,58,0.6)]" style={{ aspectRatio: '9 / 16' }}>
              <video className="rl-gm-video absolute inset-0 h-full w-full object-cover" src={GRAPHIC_MOTION.src} poster={GRAPHIC_MOTION.poster} muted loop playsInline preload="none" />
              <span className="absolute bottom-4 left-4 grid h-12 w-12 place-items-center rounded-full bg-white text-[#19183A] transition-transform duration-300 group-hover:scale-110"><Play className="ml-0.5 h-5 w-5" /></span>
            </button>
            <div>
              <p className={`${label} text-[#0070B8]`}>(04) Graphic motion</p>
              <h2 className={`rl-split ${h2} text-[9vw] md:text-[3.6vw]`}>Design that <span className="font-serif font-normal italic tracking-[-0.02em] text-[#0070B8]">moves the message.</span></h2>
              <p className="rl-rise mt-6 max-w-md text-[#19183A]/70">Kinetic type, animated layouts and branded templates that turn a static post into a reel. Below, more from the reel: hover to preview, tap to watch with sound.</p>
            </div>
          </div>
          <div className="mt-[10vh] flex flex-col gap-5">
            {[GRAPHIC_MOTION_MORE.slice(0, 6), GRAPHIC_MOTION_MORE.slice(6)].map((row, ri) => (
              <div key={ri} className="rl-rail flex w-max cursor-grab touch-pan-y select-none will-change-transform [&.is-dragging]:cursor-grabbing">
                {[0, 1].map((k) => (
                  <div key={k} className="flex shrink-0 gap-5 pr-5" aria-hidden={k === 1 || undefined} inert={k === 1 || undefined}>
                    {row.map((r) => <ReelTile key={r.src} reel={r} onOpen={open} className="w-[46vw] shrink-0 md:w-[15vw]" />)}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </section>

        {/* ── 05 Trending ── */}
        <section data-bg="#19183A" className="rl-trend relative overflow-hidden pb-[14vh] pt-[12vh]">
          <div className="overflow-hidden border-y border-white/15 py-4" aria-hidden>
            <div className="rl-ticker font-display text-4xl font-extrabold uppercase tracking-[-0.03em] md:text-6xl">
              {[0, 1].map((k) => (
                <span key={k} className="flex shrink-0 items-center">
                  {Array.from({ length: 4 }, (_, j) => (
                    <span key={j} className="flex items-center gap-6 pr-6">
                      Trending now <span className="text-[#4fa3e0]">▲</span> <span className="font-serif font-normal normal-case italic text-[#4fa3e0]">on the For You page</span> <span className="text-[#4fa3e0]">▲</span>
                    </span>
                  ))}
                </span>
              ))}
            </div>
          </div>
          <div className="mx-auto mt-[10vh] max-w-6xl px-6 md:px-10">
            <div className="mb-12 grid gap-6 md:grid-cols-2 md:items-end">
              <div>
                <p className={`${label} text-[#4fa3e0]`}>(05) Trending reels</p>
                <h2 className={`rl-split ${h2} text-[9vw] md:text-[3.6vw]`}>Ride the trend, <span className="font-serif font-normal italic tracking-[-0.02em] text-[#4fa3e0]">keep the brand.</span></h2>
              </div>
              <p className="rl-rise max-w-md text-white/70 md:justify-self-end">Trending sounds and formats, picked fast and made on-brand, so the reach comes with recognition.</p>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-14 pt-6 md:grid-cols-4 md:gap-x-6 md:gap-y-28 md:pt-8">
              {TRENDING.map((r, i) => (
                <div key={r.src} className={`rl-trend-tile relative ${i % 2 ? 'md:translate-y-16' : ''}`}>
                  <span className="rl-outline pointer-events-none absolute -left-1 -top-6 z-10 font-display text-4xl font-black leading-none text-white/70 md:-left-2 md:-top-8 md:text-6xl">#{String(i + 1).padStart(2, '0')}</span>
                  <ReelTile reel={r} onOpen={open} className="w-full ring-1 ring-white/10 transition-transform duration-500 hover:-translate-y-2" />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── 06 YouTube ── */}
        <section data-bg="#050505" className="rl-long relative h-[100svh] overflow-hidden">
          <div className="rl-long-frame absolute inset-0 bg-black">
            <video className="rl-long-video h-full w-full object-cover" src={YOUTUBE_VIDEO.src} poster={YOUTUBE_VIDEO.poster} muted loop playsInline preload="none" />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-black/40" />
          </div>
          <div className="rl-long-head pointer-events-none absolute inset-x-0 top-0 z-10 px-6 pt-24 text-center md:px-10 md:pt-28">
            <p className={`${label} text-[#4fa3e0]`}>(06) YouTube</p>
            <h2 className={`${h2} mx-auto max-w-[16ch] text-[9vw] md:text-[3.6vw]`}>When the story <span className="font-serif font-normal italic tracking-[-0.02em] text-[#4fa3e0]">needs a minute.</span></h2>
          </div>
          <div className="rl-long-cap absolute inset-x-0 bottom-0 z-10 flex flex-col gap-6 px-6 pb-20 md:flex-row md:items-end md:justify-between md:px-10 md:pb-24">
            <div className="max-w-xl">
              <p className="mb-2 font-mono text-xs uppercase tracking-[0.2em] text-white/60">{YOUTUBE_VIDEO.client} · {fmtDur(YOUTUBE_VIDEO.dur)}</p>
              <p className="font-display text-3xl font-extrabold leading-[1.05] tracking-[-0.03em] md:text-5xl">{YOUTUBE_VIDEO.title}</p>
            </div>
            <button type="button" data-magnetic onClick={() => open(YOUTUBE_VIDEO)} className="group inline-flex shrink-0 items-center gap-3 self-start whitespace-nowrap rounded-full bg-white py-2 pl-6 pr-2 text-sm font-semibold text-[#19183A] md:self-auto">
              Watch the full video
              <span className="grid h-10 w-10 place-items-center rounded-full bg-brand-grad text-white transition-transform duration-300 group-hover:scale-110"><Play className="ml-0.5 h-4 w-4" /></span>
            </button>
          </div>
        </section>

        {/* ── Footer: the call to action, links and the wordmark in one panel ── */}
        <footer className="rl-foot relative z-10 -mt-10 overflow-hidden rounded-t-[2rem] bg-[#050505] text-white md:-mt-12 md:rounded-t-[3rem]">
          <div className="pointer-events-none absolute -top-[30%] left-1/2 h-[70%] w-[90%] -translate-x-1/2 rounded-full bg-[#0070B8]/25 blur-[120px]" aria-hidden />
          <div className="rl-foot-inner relative px-6 pt-24 md:px-10 md:pt-32">
            <p className={`${label} text-[#4fa3e0]`}>(07) Your turn</p>
            <h2 className="rl-cta-title font-display text-[15vw] font-black uppercase leading-[0.86] tracking-[-0.05em] md:text-[10vw]">Let&apos;s make<br /><span className="text-[#0070B8]">your reels.</span></h2>
            <div className="mt-12 flex flex-col items-start gap-8 md:flex-row md:items-center md:justify-between">
              <p className="max-w-md text-lg text-white/75">Tell us your brand, your audience and the format you have in mind. We will come back with a first content plan within one working day.</p>
              <a href={MAIL} data-magnetic className="group flex h-40 w-40 shrink-0 flex-col items-center justify-center gap-2 rounded-full bg-white text-center text-base font-semibold text-[#052D69] shadow-[0_24px_60px_-20px_rgba(0,112,184,0.7)] transition-colors duration-500 hover:bg-[#0070B8] hover:text-white md:h-48 md:w-48 md:text-lg">
                Start a reel
                <ArrowUpRight className="h-5 w-5 transition-transform duration-300 group-hover:rotate-45" />
              </a>
            </div>

            <div className="rl-foot-cols mt-20 grid grid-cols-2 gap-x-6 gap-y-12 border-t border-white/10 pt-10 md:mt-28 md:grid-cols-4 lg:grid-cols-5">
              <div>
                <p className={`${label} text-white/40`}>Services</p>
                <ul className="space-y-2.5 text-[15px]">
                  {NAV.map((n) => <li key={n.href}><Link href={n.href} className="group inline-block text-white/75 transition-colors hover:text-white"><Roll t={n.label} /></Link></li>)}
                </ul>
              </div>
              <div>
                <p className={`${label} text-white/40`}>On this page</p>
                <ul className="space-y-2.5 text-[15px]">
                  {CHAPTERS.map((c, i) => (
                    <li key={c.id}>
                      <button type="button" onClick={() => goTo(c.sel)} className="group inline-flex items-baseline gap-2 text-left text-white/75 transition-colors hover:text-white">
                        <span className="font-mono text-[10px] text-white/35">0{i + 1}</span><Roll t={c.label} />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className={`${label} text-white/40`}>Studio</p>
                <p className="text-[15px] leading-relaxed text-white/75">Mumbai · Bhopal<br />India</p>
              </div>
              <div>
                <p className={`${label} text-white/40`}>Local time</p>
                <p className="flex items-center gap-2 font-mono text-[15px] tabular-nums text-white/75">
                  <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#0070B8] opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-[#0070B8]" /></span>
                  {now || '--:--:--'} IST
                </p>
              </div>
              <div className="col-span-2 md:col-span-4 lg:col-span-1">
                <p className={`${label} text-white/40`}>Contact</p>
                <a href="mailto:info@obsidiansix.com" className="group inline-flex items-center gap-2 text-[15px] text-white/75 transition-colors hover:text-white">
                  <Roll t="info@obsidiansix.com" />
                  <ArrowUpRight className="h-4 w-4 text-[#0070B8] transition-transform duration-500 group-hover:rotate-45" />
                </a>
              </div>
            </div>

            <div className="mt-16 flex flex-col gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-white/40 md:mt-24 md:flex-row md:items-center md:justify-between md:text-[11px]">
              <span>© {new Date().getFullYear()} Obsidian Six</span>
              <span>Reels made in Mumbai &amp; Bhopal</span>
              <button type="button" onClick={() => goTo('.rl-ai')} className="group self-start text-left uppercase transition-colors hover:text-white md:self-auto"><Roll t="Back to top ↑" /></button>
            </div>

            <div className="rl-foot-mark relative mt-6 select-none overflow-hidden" aria-hidden>
              <p className="rl-foot-word w-max whitespace-nowrap pt-[0.04em] font-display font-black uppercase leading-[0.86] tracking-[-0.05em] text-white/[0.08]">Obsidian Six</p>
              <p className="rl-foot-word rl-foot-glow pointer-events-none absolute left-0 top-0 w-max whitespace-nowrap pt-[0.04em] font-display font-black uppercase leading-[0.86] tracking-[-0.05em] text-[#0070B8]">Obsidian Six</p>
            </div>
          </div>
        </footer>
      </main>

      <FullscreenVideoPlayer
        open={Boolean(playing)}
        src={playing?.src ?? ''}
        poster={playing?.poster}
        title={playing?.title}
        thumbs={[AI_REELS[0], TALKING_HEAD[0], MOTION_CLIPS[0], AI_REELS[1]].map((r) => r.poster)}
        initialMuted={false}
        onClose={() => setPlaying(null)}
      />
    </div>
  );
}
