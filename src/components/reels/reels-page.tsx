'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { REEL_PROJECTS, type ReelProject } from '@/lib/reels-projects';
import ReelsSpiralCanvas, { createReelPosterDataUrl } from '@/components/reels/reels-spiral-canvas';
import FullscreenVideoPlayer from '@/components/common/fullscreen-video-player';
import CaseStudies from '@/components/common/case-studies';

gsap.registerPlugin(ScrollTrigger);

type SoundKey =
  | 'ambient'
  | 'hover'
  | 'click'
  | 'longclick'
  | 'spiral'
  | 'list'
  | 'tick'
  | 'switch'
  | 'close'
  | 'menuhome'
  | 'menuabout'
  | 'smiley';

const SOUND_CONFIG: Record<Exclude<SoundKey, 'smiley'>, { src: string; volume: number; loop?: boolean }> = {
  ambient: { src: '/sounds/ambient.ogg', volume: 0.3, loop: true },
  hover: { src: '/sounds/hover.ogg', volume: 0.85 },
  click: { src: '/sounds/click.ogg', volume: 0.5 },
  spiral: { src: '/sounds/spiral.ogg', volume: 0.4 },
  list: { src: '/sounds/list.ogg', volume: 0.4 },
  tick: { src: '/sounds/tick.ogg', volume: 0.2 },
  longclick: { src: '/sounds/longclick.ogg', volume: 0.5 },
  switch: { src: '/sounds/switch.ogg', volume: 0.5 },
  close: { src: '/sounds/close.ogg', volume: 0.7 },
  menuhome: { src: '/sounds/menu/homelink.ogg', volume: 0.25 },
  menuabout: { src: '/sounds/menu/aboutlink.ogg', volume: 0.25 },
};

const SMILEY_SOUNDS = [
  '/sounds/smiley/smiley1.ogg',
  '/sounds/smiley/smiley2.ogg',
  '/sounds/smiley/smiley3.ogg',
  '/sounds/smiley/smiley4.ogg',
];

function useRealAudioEngine() {
  const audioMapRef = useRef<Record<string, HTMLAudioElement>>({});
  const smileyIdxRef = useRef(0);
  const [soundOn, setSoundOn] = useState(false);
  const soundOnRef = useRef(false);
  const videoMutedRef = useRef(false);

  const startAudio = useCallback(() => {
    const amb = audioMapRef.current.ambient;
    if (amb && !videoMutedRef.current) {
      amb.muted = false;
      amb.play().catch(() => { });
    }
    soundOnRef.current = true;
    setSoundOn(true);
  }, []);

  const stopAudio = useCallback(() => {
    const amb = audioMapRef.current.ambient;
    if (amb) amb.pause();
    soundOnRef.current = false;
    setSoundOn(false);
  }, []);

  const setAmbientSuppressed = useCallback((suppressed: boolean) => {
    videoMutedRef.current = suppressed;
    const amb = audioMapRef.current.ambient;
    if (!amb) return;
    if (suppressed) {
      amb.pause();
      amb.muted = true;
    } else if (soundOnRef.current) {
      amb.muted = false;
      amb.play().catch(() => { });
    }
  }, []);

  useEffect(() => {
    const map: Record<string, HTMLAudioElement> = {};
    Object.entries(SOUND_CONFIG).forEach(([key, cfg]) => {
      const el = new Audio(cfg.src);
      el.volume = cfg.volume;
      el.loop = Boolean(cfg.loop);
      el.preload = 'auto';
      map[key] = el;
    });
    SMILEY_SOUNDS.forEach((src, i) => {
      const el = new Audio(src);
      el.volume = 0.2;
      el.preload = 'auto';
      map[`smiley${i}`] = el;
    });
    audioMapRef.current = map;

    const pauseAllOnLeave = () => {
      const amb = map.ambient;
      if (amb) amb.pause();
      Object.values(map).forEach((el) => {
        el.muted = true;
      });
    };

    const resumeOnReturn = () => {
      if (document.hidden) return;
      Object.values(map).forEach((el) => {
        el.muted = false;
      });
      if (soundOnRef.current && !videoMutedRef.current) {
        const amb = map.ambient;
        if (amb) amb.play().catch(() => { });
      }
    };

    const onVis = () => {
      if (document.hidden) pauseAllOnLeave();
      else resumeOnReturn();
    };

    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', pauseAllOnLeave);
    window.addEventListener('pageshow', resumeOnReturn);
    window.addEventListener('blur', pauseAllOnLeave);
    window.addEventListener('focus', resumeOnReturn);

    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pagehide', pauseAllOnLeave);
      window.removeEventListener('pageshow', resumeOnReturn);
      window.removeEventListener('blur', pauseAllOnLeave);
      window.removeEventListener('focus', resumeOnReturn);
      Object.values(map).forEach((el) => {
        el.pause();
        el.muted = true;
        el.currentTime = 0;
        el.src = '';
      });
    };
  }, []);

  const toggleSound = useCallback(() => {
    if (soundOn) stopAudio();
    else startAudio();
  }, [soundOn, startAudio, stopAudio]);

  const playSound = useCallback(
    (key: SoundKey) => {
      if (!soundOn) return;
      if (key === 'smiley') {
        const idx = smileyIdxRef.current % SMILEY_SOUNDS.length;
        smileyIdxRef.current += 1;
        const el = audioMapRef.current[`smiley${idx}`];
        if (el) {
          el.currentTime = 0;
          el.play().catch(() => { });
        }
        return;
      }
      const el = audioMapRef.current[key];
      if (el) {
        if (key === 'ambient') {
          el.play().catch(() => { });
          return;
        }
        const sfx = el.cloneNode(true) as HTMLAudioElement;
        sfx.volume = el.volume;
        sfx.play().catch(() => { });
      }
    },
    [soundOn]
  );

  return { soundOn, startAudio, toggleSound, playSound, setAmbientSuppressed };
}

export default function ReelsPage() {
  const [entered, setEntered] = useState(false);
  const [loaderStage, setLoaderStage] = useState<0 | 1 | 2>(0);
  const [loaderLeaving, setLoaderLeaving] = useState(false);
  const [loadPct, setLoadPct] = useState(0);
  const [viewMode, setViewMode] = useState<'spiral' | 'list'>('spiral');
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeReel, setActiveReel] = useState<ReelProject>(REEL_PROJECTS[0]);
  const [hoveredSpiralReel, setHoveredSpiralReel] = useState<ReelProject | null>(null);
  const [selectedReel, setSelectedReel] = useState<ReelProject | null>(null);
  const [hoveredListReel, setHoveredListReel] = useState<ReelProject | null>(null);
  const [listCursorStack, setListCursorStack] = useState<Array<ReelProject & { cursorId: string }>>([]);
  const listCursorElRef = useRef<HTMLDivElement>(null);
  const listCursorTargetRef = useRef({ x: 0, y: 0, initialized: false });
  const listCursorCurrentRef = useRef({ x: 0, y: 0, scale: 0.85 });

  // Preview video floating "play !" lerped cursor tag
  const [playTagVisible, setPlayTagVisible] = useState(false);
  const playTagElRef = useRef<HTMLDivElement>(null);
  const playTagTargetRef = useRef({ x: 0, y: 0, initialized: false });
  const playTagCurrentRef = useRef({ x: 0, y: 0 });

  // Reusable FullscreenVideoPlayer state (used by both Showreel & #project-infos)
  const [activeFullscreenVideo, setActiveFullscreenVideo] = useState<{
    title: string;
    src: string;
    poster?: string;
  } | null>(null);

  const mainRef = useRef<HTMLElement>(null);
  const loaderRef = useRef<HTMLDivElement>(null);
  const listWrapperRef = useRef<HTMLDivElement>(null);
  const listLeavingRef = useRef(false);
  const projectInfosRef = useRef<HTMLDivElement>(null);
  const nextImgRef = useRef<HTMLImageElement>(null);
  const progressFillRef = useRef<HTMLDivElement>(null);
  const [progressBarHeight, setProgressBarHeight] = useState(269);
  const nextTriggerLockRef = useRef(false);
  const previewVideoRef = useRef<HTMLVideoElement>(null);
  const { soundOn, startAudio, toggleSound, playSound, setAmbientSuppressed } = useRealAudioEngine();

  useEffect(() => {
    setAmbientSuppressed(Boolean(activeFullscreenVideo));
  }, [activeFullscreenVideo, setAmbientSuppressed]);

  useEffect(() => {
    if (entered || !loaderRef.current) return;
    const obj = { val: 0 };
    const ctx = gsap.context(() => {
      gsap.to(obj, {
        val: 100,
        duration: 2.3,
        ease: 'power2.out',
        onUpdate: () => setLoadPct(Math.round(obj.val)),
      });

      const tl = gsap.timeline();
      // Continuous single-flow physics:
      // 1. Blue dot rises from below with fade+scale -> shoots UP -> drops DOWN INTO box + "hey !"
      tl.set('.loader-dot', { y: 42, scaleX: 0.2, scaleY: 0.2, opacity: 0 })
        .set('.loader-box', { scaleX: 0.25, scaleY: 0.45, opacity: 0, borderRadius: '14px' })
        .set('.loader-smiley', { scale: 0.35, y: 14, opacity: 0 })
        .set('.loader-text-hey', { yPercent: 100, opacity: 0 })
        .set('.loader-text-brand', { yPercent: 100, opacity: 0 })
        .set('.loader-final-line', { yPercent: -100, opacity: 0 })
        // Dot rises from below with fade + scale
        .to('.loader-dot', {
          y: -92,
          scaleY: 1.25,
          scaleX: 0.85,
          opacity: 1,
          duration: 0.42,
          ease: 'power3.out',
        })
        .to('.loader-text-hey', { yPercent: 0, opacity: 1, duration: 0.28, ease: 'power3.out' }, '<0.12')
        // Dot falls down straight into the box
        .to('.loader-dot', { y: 0, scaleY: 0.72, scaleX: 1.25, duration: 0.22, ease: 'power2.in' })
        // Impact! Dot gets absorbed inside box while box bursts outward from impact
        .to('.loader-dot', { scale: 0.2, opacity: 0, duration: 0.14, ease: 'power2.in' }, '>-0.03')
        .to(
          '.loader-box',
          { scaleX: 1.06, scaleY: 1.04, opacity: 1, duration: 0.24, ease: 'power3.out' },
          '<'
        )
        .to('.loader-box', { scaleX: 1, scaleY: 1, duration: 0.18, ease: 'power2.out' })
        .to('.loader-text-hey', { yPercent: -100, opacity: 0, duration: 0.18, ease: 'power2.in' }, '<')
        .to(
          '.loader-text-brand',
          { yPercent: 0, opacity: 1, duration: 0.28, ease: 'power3.out' },
          '<0.08'
        )
        // 3. Box contracts/morphs while smiley sphere pops OUT from inside the box!
        .to(
          '.loader-box',
          { scaleX: 0.55, scaleY: 0.78, borderRadius: '9999px', opacity: 0, duration: 0.28, ease: 'power2.inOut' },
          '>0.15'
        )
        .to(
          '.loader-smiley',
          { scale: 1, y: 0, opacity: 1, duration: 0.52, ease: 'elastic.out(1, 0.52)' },
          '<0.06'
        )
        .to('.loader-text-brand', { yPercent: -100, opacity: 0, duration: 0.2, ease: 'power2.in' }, '<')
        .call(() => setLoaderStage(2))
        .to(
          '.loader-final-line',
          {
            yPercent: 0,
            opacity: 1,
            stagger: { each: 0.09 },
            duration: 0.55,
            ease: 'power1.out',
          },
          '-=0.3'
        );
    }, loaderRef);

    return () => ctx.revert();
  }, [entered]);

  // Exact pacomepertant.com ProjectList enter animation (y: -30, opacity: 0, scaleY: 0.5 -> 0, 1, 1)
  useEffect(() => {
    if (viewMode !== 'list' || selectedReel || !listWrapperRef.current) return;
    listLeavingRef.current = false;
    const projects = listWrapperRef.current.querySelectorAll('.project');
    if (!projects.length) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        projects,
        { y: -30, opacity: 0, scaleY: 0.5 },
        {
          y: 0,
          opacity: 1,
          scaleY: 1,
          duration: 0.5,
          ease: 'power3.out',
          stagger: 0.05,
          delay: 0.2,
        }
      );
    }, listWrapperRef);

    return () => ctx.revert();
  }, [viewMode, selectedReel]);

  const switchViewMode = useCallback(
    (target: 'spiral' | 'list') => {
      if (target === viewMode) {
        playSound(target);
        return;
      }
      playSound(target);
      if (viewMode === 'list' && target === 'spiral' && listWrapperRef.current && !selectedReel) {
        if (listLeavingRef.current) return;
        listLeavingRef.current = true;
        setHoveredListReel(null);
        const projects = listWrapperRef.current.querySelectorAll('.project');
        if (projects.length) {
          gsap.fromTo(
            projects,
            { y: 0, opacity: 1, scaleY: 1 },
            {
              y: 50,
              opacity: 0,
              scaleY: 0.5,
              duration: 0.3,
              ease: 'power3.out',
              stagger: 0.05,
              onComplete: () => {
                listLeavingRef.current = false;
                setViewMode('spiral');
              },
            }
          );
          return;
        }
      }
      setViewMode(target);
    },
    [viewMode, selectedReel, playSound]
  );

  // Smooth lerped cursor card tracking in List View (exact UiCursorImage transform)
  useEffect(() => {
    if (viewMode !== 'list' || selectedReel) return;
    let raf = 0;
    const tick = () => {
      const target = listCursorTargetRef.current;
      const cur = listCursorCurrentRef.current;
      cur.x += (target.x - cur.x) * 0.14;
      cur.y += (target.y - cur.y) * 0.14;
      const targetScale = hoveredListReel ? 1 : 0.85;
      cur.scale += (targetScale - cur.scale) * 0.16;
      if (listCursorElRef.current) {
        listCursorElRef.current.style.transform = `translate3d(${cur.x}px, ${cur.y}px, 0) translate(-25%, -75%) scale(${cur.scale})`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [viewMode, selectedReel, hoveredListReel]);

  const handleListHover = useCallback(
    (reel: ReelProject) => {
      setHoveredListReel(reel);
      playSound('hover');
      setListCursorStack((prev) => {
        if (prev[prev.length - 1]?.id === reel.id) return prev;
        const next = [...prev, { ...reel, cursorId: `${reel.id}-${Date.now()}-${Math.random()}` }];
        if (next.length > 5) next.shift();
        return next;
      });
    },
    [playSound]
  );

  const posters = useMemo(() => {
    if (typeof document === 'undefined') return {} as Record<string, string>;
    const map: Record<string, string> = {};
    REEL_PROJECTS.forEach((r) => {
      map[r.id] = r.posterSrc ?? createReelPosterDataUrl(r);
    });
    return map;
  }, []);

  // Smooth 60fps lerped cursor tracking for #project-infos "play !" pill
  useEffect(() => {
    if (!selectedReel) return;
    playTagTargetRef.current.initialized = false;
    let raf = 0;
    const tick = () => {
      const target = playTagTargetRef.current;
      const cur = playTagCurrentRef.current;
      cur.x += (target.x - cur.x) * 0.16;
      cur.y += (target.y - cur.y) * 0.16;
      if (playTagElRef.current) {
        playTagElRef.current.style.transform = `translate3d(${cur.x}px, ${cur.y}px, 0) translate(-50%, -150%)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [selectedReel]);

  // Exact pacomepertant.com #project-infos + .styleframes + .next-project GSAP animations
  useEffect(() => {
    if (!selectedReel || !mainRef.current) return;
    nextTriggerLockRef.current = false;

    const lenis = (
      window as Window & {
        __lenis?: {
          scrollTo: (target: number, opts?: { immediate?: boolean; force?: boolean }) => void;
          resize: () => void;
        };
      }
    ).__lenis;

    if (lenis) {
      lenis.scrollTo(0, { immediate: true, force: true });
    }
    window.scrollTo({ top: 0 });

    const nextIdx = REEL_PROJECTS.findIndex((r) => r.id === selectedReel.id);
    const upcomingReel = REEL_PROJECTS[(nextIdx + 1) % REEL_PROJECTS.length];

    const ctx = gsap.context(() => {
      // 1. Wrapper .project-enter-from -> to
      if (projectInfosRef.current) {
        gsap.fromTo(
          projectInfosRef.current,
          { opacity: 0, y: 80, scale: 0.96 },
          { opacity: 1, y: 0, scale: 1, duration: 0.65, delay: 0.15, ease: 'power4.out' }
        );
      }

      // 2. .infos .line masked reveal
      const lines = mainRef.current!.querySelectorAll('.infos .line-inner');
      if (lines.length) {
        gsap.fromTo(
          lines,
          { yPercent: 105, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.75,
            stagger: 0.04,
            delay: 0.25,
            ease: 'power4.out',
          }
        );
      }

      // 3. .styleframes scale(0.5)->1 & inner img scale(1.5)->1 (from _slug_.css)
      const frames = mainRef.current!.querySelectorAll<HTMLElement>('.styleframe');
      frames.forEach((frame) => {
        const img = frame.querySelector('img');
        gsap.fromTo(
          frame,
          { scale: 0.5, opacity: 0 },
          {
            scale: 1,
            opacity: 1,
            duration: 0.9,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: frame,
              start: 'top 90%',
              once: true,
            },
          }
        );
        if (img) {
          gsap.fromTo(
            img,
            { scale: 1.5 },
            {
              scale: 1,
              duration: 1.0,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: frame,
                start: 'top 90%',
                once: true,
              },
            }
          );
        }
      });

      // 4. .next-project elastic tag reveals & image scale (triggered by #project-infos)
      const nextImg = mainRef.current!.querySelector('.next-project-img');
      const bottomTag = mainRef.current!.querySelector('.next-tag-bottom');
      const topTag = mainRef.current!.querySelector('.next-tag-top');

      if (projectInfosRef.current) {
        if (nextImg) {
          gsap.fromTo(
            nextImg,
            { scale: 0.9, opacity: 0.5 },
            {
              scale: 1,
              opacity: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: projectInfosRef.current,
                start: 'bottom 75%',
                end: 'bottom top',
                scrub: true,
              },
            }
          );
        }

        const bindElasticTag = (el: Element | null, startPos: string) => {
          if (!el) return;
          gsap.set(el, { scale: 0.8, opacity: 0 });
          const enterTween = gsap.to(el, {
            scale: 1,
            opacity: 1,
            duration: 0.7,
            ease: 'elastic.out(1, 0.4)',
            paused: true,
          });
          const leaveTween = gsap.to(el, {
            scale: 0.8,
            opacity: 0,
            duration: 0.25,
            ease: 'power2.inOut',
            paused: true,
          });
          ScrollTrigger.create({
            trigger: projectInfosRef.current,
            start: startPos,
            onEnter: () => enterTween.restart(),
            onLeaveBack: () => leaveTween.restart(),
          });
        };

        bindElasticTag(bottomTag, 'bottom 50%');
        bindElasticTag(topTag, 'bottom 20%');
      }
    }, mainRef);

    // Sync progress bar height & Lenis/ScrollTrigger bounds
    const updateBarHeight = () => {
      if (nextImgRef.current?.offsetHeight) {
        setProgressBarHeight(nextImgRef.current.offsetHeight);
      }
    };
    updateBarHeight();
    const syncRaf = requestAnimationFrame(() => {
      lenis?.resize();
      ScrollTrigger.refresh();
    });
    window.addEventListener('resize', updateBarHeight);

    // 5. Controlled wheel progress bar (exact ProjectNextProjectProgressBar logic)
    const MAX_DELTA = 1200;
    let currentProgress = 0;
    let targetProgress = 0;
    let deltaSum = 0;
    let isAtBottom = false;
    let lastWheelAt = Date.now();
    let rafId = 0;

    const tick = () => {
      currentProgress += (targetProgress - currentProgress) * (targetProgress === 0 ? 0.05 : 0.1);
      if (progressFillRef.current) {
        progressFillRef.current.style.transform = `scaleY(${Math.max(0, Math.min(1, currentProgress))})`;
      }
      if (isAtBottom && Date.now() - lastWheelAt > 150) {
        targetProgress = 0;
        deltaSum = 0;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    const onScroll = () => {
      const atBottom =
        window.scrollY > 100 &&
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (!atBottom && isAtBottom) {
        isAtBottom = false;
        targetProgress = 0;
        deltaSum = 0;
        return;
      }
      if (atBottom && !isAtBottom) {
        isAtBottom = true;
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (!isAtBottom || nextTriggerLockRef.current) return;
      lastWheelAt = Date.now();
      if (e.deltaY <= 0) return;
      deltaSum = Math.min(deltaSum + e.deltaY, MAX_DELTA);
      targetProgress = deltaSum / MAX_DELTA;
      if (targetProgress >= 1) {
        isAtBottom = false;
        nextTriggerLockRef.current = true;
        setTimeout(() => {
          playSound('longclick');
          setHoveredSpiralReel(null);
          setSelectedReel(upcomingReel);
        }, 300);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: true });

    return () => {
      cancelAnimationFrame(syncRaf);
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateBarHeight);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('wheel', onWheel);
      ctx.revert();
    };
  }, [selectedReel, playSound]);

  const projectOpenedAtRef = useRef(0);

  const openProjectInfos = useCallback(
    (reel: ReelProject) => {
      projectOpenedAtRef.current = Date.now();
      playSound('longclick');
      setHoveredSpiralReel(null);
      setSelectedReel(reel);
    },
    [playSound]
  );

  const closeProjectInfos = useCallback(() => {
    playSound('close');
    setSelectedReel(null);
  }, [playSound]);

  const stepProjectInfos = useCallback(
    (dir: number) => {
      if (!selectedReel) return;
      playSound('longclick');
      const idx = REEL_PROJECTS.findIndex((r) => r.id === selectedReel.id);
      const next = REEL_PROJECTS[(idx + dir + REEL_PROJECTS.length) % REEL_PROJECTS.length];
      setSelectedReel(next);
    },
    [selectedReel, playSound]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeFullscreenVideo) return;
      if (menuOpen && e.key === 'Escape') {
        playSound('close');
        setMenuOpen(false);
        return;
      }
      if (selectedReel) {
        if (e.key === 'Escape') closeProjectInfos();
        if (e.key === 'ArrowRight') stepProjectInfos(1);
        if (e.key === 'ArrowLeft') stepProjectInfos(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeFullscreenVideo, menuOpen, selectedReel, closeProjectInfos, stepProjectInfos, playSound]);

  const enterExperience = (withSound: boolean) => {
    if (loaderLeaving) return;
    if (withSound) startAudio();
    else playSound('click');
    setLoaderLeaving(true);
    setTimeout(() => {
      setEntered(true);
    }, 520);
  };

  const nextProject = useMemo(() => {
    if (!selectedReel) return REEL_PROJECTS[0];
    const idx = REEL_PROJECTS.findIndex((r) => r.id === selectedReel.id);
    return REEL_PROJECTS[(idx + 1) % REEL_PROJECTS.length];
  }, [selectedReel]);

  return (
    <main
      ref={mainRef}
      className="relative flex min-h-screen w-full flex-col overflow-x-clip bg-[#0a0a0a] text-[#fafafa]"
      style={{
        fontFamily:
          "'Indivisible Variable', 'Indivisible', 'Plus Jakarta Sans', 'Helvetica Neue', Arial, sans-serif",
        letterSpacing: '-0.04em',
      }}
    >
      {/* Fixed subtle radial-masked grid matching pacomepertant.com (position: fixed, opacity: 0.4) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-40"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.055) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          maskImage: 'radial-gradient(ellipse 78% 78% at 50% 50%, #000 30%, transparent 95%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 78% 78% at 50% 50%, #000 30%, transparent 95%)',
        }}
      />
      {/* Exact pacomepertant.com LoaderTimeline (blue dot up/down -> box -> smiley, ObsidianSix) */}
      {!entered && (
        <div
          ref={loaderRef}
          className={`loader fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0a0a0a] px-[20px] text-center text-[#fafafa] transition-transform duration-500 ${loaderLeaving ? 'translate-y-full' : 'translate-y-0'
            }`}
          style={{ transitionTimingFunction: 'cubic-bezier(0.455, 0.03, 0.515, 0.955)' }}
        >
          {/* Morphing Center Emblem Stack */}
          <div
            className={`relative mb-[24px] flex h-[88px] w-[140px] items-center justify-center transition-opacity duration-300 ${loaderLeaving ? 'opacity-0' : 'opacity-100'
              }`}
          >
            {/* Stage 0: Blue dot (starts hidden; rises from below with fade+scale then drops into box) */}
            <div className="loader-dot absolute h-[44px] w-[44px] translate-y-8 scale-0 rounded-full bg-[#0018ff] opacity-0 shadow-[0_0_28px_rgba(0,24,255,0.55)]" />

            {/* Stage 1: Geometric rounded box (starts hidden with opacity-0 to prevent FOUC) */}
            <div className="loader-box absolute h-[68px] w-[124px] overflow-hidden rounded-[14px] bg-[#0d1042] opacity-0 shadow-2xl">
              <div className="absolute -left-2 -top-2 h-12 w-12 rounded-full bg-[#06092e]" />
              <div className="absolute right-0 top-0 h-full w-[58%] bg-[#2234ff]" />
              <div className="absolute right-6 top-0 h-5 w-8 rounded-b-full bg-[#21ffc0]" />
              <div
                className="absolute bottom-0 right-0 h-10 w-14 bg-[#ff4b2b]"
                style={{ clipPath: 'polygon(100% 0, 0 100%, 100% 100%)' }}
              />
            </div>

            {/* Stage 2: Glowing 3D green-teal smiley sphere (starts hidden with opacity-0) */}
            <div
              className="loader-smiley absolute grid h-[80px] w-[80px] place-items-center rounded-full opacity-0 shadow-[0_0_32px_rgba(33,255,192,0.3)]"
              style={{
                background:
                  'radial-gradient(circle at 35% 28%, #d9f99d 0%, #21ffc0 34%, #065f46 72%, #050505 100%)',
              }}
            >
              <svg viewBox="0 0 32 32" className="h-12 w-12 text-[#052e2b]" fill="none">
                <ellipse cx="11.5" cy="12" rx="2.1" ry="2.7" fill="currentColor" />
                <ellipse cx="20.5" cy="12" rx="2.1" ry="2.7" fill="currentColor" />
                <path
                  d="M8.8 17.4C11.2 22.2 20.8 22.2 23.2 17.4"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>

          {/* Masked text stage ("hey !" -> "we're ObsidianSix" -> "motion & sound studio") */}
          <div
            className={`relative mb-[32px] h-[58px] w-full max-w-[320px] overflow-hidden text-[24px] font-medium leading-[1.2] tracking-[-0.04em] transition-opacity duration-300 ${loaderLeaving ? 'opacity-0' : 'opacity-100'
              }`}
          >
            <p className="loader-text-hey absolute inset-x-0 top-0 m-0 opacity-0">hey !</p>
            <p className="loader-text-brand absolute inset-x-0 top-0 m-0 opacity-0">
              we&apos;re ObsidianSix
            </p>
            <p className="m-0 flex flex-col items-center">
              <span className="block overflow-hidden">
                <span className="loader-final-line block opacity-0">motion &amp; sound studio</span>
              </span>
              <span className="block overflow-hidden">
                <span className="loader-final-line block opacity-0">by ObsidianSix</span>
              </span>
            </p>
          </div>

          {/* "enter with sound •" white pill */}
          <button
            type="button"
            onClick={() => enterExperience(true)}
            className={`group inline-flex items-center whitespace-nowrap rounded-[50px] bg-[#fafafa] px-[18px] py-[14px] text-[18px] font-medium leading-none text-[#0a0a0a] transition-all duration-300 hover:scale-[1.04] ${loaderStage === 2 && !loaderLeaving
              ? 'pointer-events-auto opacity-100'
              : 'pointer-events-none opacity-0'
              }`}
          >
            <span className="inline-flex items-center">
              {'enter with sound'.split('').map((ch, idx) => (
                <span
                  key={idx}
                  className="inline-block transition-transform duration-200 group-hover:-translate-y-0.5"
                  style={{ transitionDelay: `${idx * 12}ms` }}
                >
                  {ch === ' ' ? '\u00A0' : ch}
                </span>
              ))}
            </span>
            <span
              aria-hidden="true"
              className="ml-[8px] inline-block h-[6px] w-[6px] rounded-full bg-[#0a0a0a]"
            />
          </button>

          {/* Bottom "enter without sound" link */}
          <button
            type="button"
            onClick={() => enterExperience(false)}
            className={`group absolute bottom-[30px] cursor-pointer text-[14px] font-normal tracking-[-0.02em] text-[#fafafa] transition-all duration-300 ${loaderStage === 2 && !loaderLeaving
              ? 'pointer-events-auto translate-y-0 opacity-70 hover:opacity-100'
              : 'pointer-events-none translate-y-[20px] opacity-0'
              }`}
          >
            enter without sound
            <span className="block h-[1px] w-full origin-right scale-x-0 bg-[#fafafa] transition-transform duration-150 ease-in-out group-hover:origin-left group-hover:scale-x-100" />
          </button>

          {/* Bottom-left percentage counter (0 -> 100) */}
          <p
            className={`percentage pointer-events-none fixed bottom-[30px] left-[30px] m-0 text-[18px] font-medium tabular-nums text-[#fafafa] transition-opacity duration-300 ${loaderStage === 2 || loaderLeaving ? 'opacity-0' : 'opacity-70'
              }`}
          >
            {loadPct}
          </p>
        </div>
      )}

      {/* Top HUD (hidden when #project-infos is open since #project-infos has its own close X) */}
      {!selectedReel && (
        <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between px-5 py-5 sm:px-8 sm:py-6">
          <Link
            href="/"
            onMouseEnter={() => playSound('smiley')}
            onClick={() => playSound('smiley')}
            aria-label="Back to ObsidianSix Home"
            className="pointer-events-auto relative grid h-11 w-11 place-items-center rounded-full shadow-[0_0_24px_rgba(45,212,191,0.35)] transition-transform hover:scale-105"
            style={{
              background:
                'radial-gradient(circle at 32% 28%, #d9f99d 0%, #34d399 35%, #065f46 72%, #022c22 100%)',
            }}
          >
            <svg viewBox="0 0 32 32" className="h-7 w-7 text-[#042f2e]" fill="none">
              <ellipse cx="11.5" cy="12" rx="2" ry="2.6" fill="currentColor" />
              <ellipse cx="20.5" cy="12" rx="2" ry="2.6" fill="currentColor" />
              <path
                d="M9 17.5C11.2 22 20.8 22 23 17.5"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </Link>

          <div
            role="group"
            aria-label="Reels view mode"
            className="pointer-events-auto flex items-center gap-3 text-xs tracking-wide"
          >
            <button
              type="button"
              onClick={() => switchViewMode('spiral')}
              className={`transition-opacity ${viewMode === 'spiral' ? 'font-medium text-white' : 'text-zinc-500 hover:text-zinc-300'
                }`}
            >
              spiral
            </button>
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_8px_#fff]"
            />
            <button
              type="button"
              onClick={() => switchViewMode('list')}
              className={`transition-opacity ${viewMode === 'list' ? 'font-medium text-white' : 'text-zinc-500 hover:text-zinc-300'
                }`}
            >
              list
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              playSound('click');
              setMenuOpen((prev) => !prev);
            }}
            aria-expanded={menuOpen}
            className="pointer-events-auto flex items-center gap-2 rounded-full bg-[#f4eee4] px-5 py-2.5 text-xs font-medium text-[#0b0b0c] shadow-lg transition-transform hover:scale-[1.03]"
          >
            <span>menu</span>
            <span className="h-1 w-1 rounded-full bg-[#0b0b0c]" aria-hidden="true" />
          </button>
        </header>
      )}

      {/* MODE 1: 3D SPIRAL VIEW */}
      {viewMode === 'spiral' && (
        <div
          className={`w-screen overflow-hidden select-none transition-opacity duration-500 ${selectedReel
            ? 'pointer-events-none fixed inset-0 z-0 h-screen opacity-0'
            : 'relative h-screen opacity-100'
            }`}
        >
          <ReelsSpiralCanvas
            reels={REEL_PROJECTS}
            hidden={Boolean(selectedReel)}
            onActiveChange={(reel) => setActiveReel(reel)}
            onSelectReel={openProjectInfos}
            onHoverReel={(reel) => {
              setHoveredSpiralReel(reel);
              if (reel) playSound('hover');
            }}
          />

          {/* Bottom-center floating project pill (desktop only, hidden on mobile matching pacomepertant.com) */}
          {hoveredSpiralReel && (
            <div className="pointer-events-none fixed bottom-[60px] left-0 right-0 z-20 hidden items-center justify-center px-4 md:flex">
              <div
                key={hoveredSpiralReel.id}
                className="project-fade-enter flex max-w-[calc(100vw-40px)] items-center justify-between gap-[20px] rounded-[14px] bg-[#fafafa] p-[6px_16px_6px_6px] text-[#0a0a0a] shadow-2xl"
              >
                <div className="flex items-center gap-[12px] overflow-hidden">
                  {posters[hoveredSpiralReel.id] && (
                    <img
                      src={posters[hoveredSpiralReel.id]}
                      alt={hoveredSpiralReel.title}
                      className="h-[48px] w-[48px] shrink-0 rounded-[9px] bg-[#0a0a0a] object-cover object-center"
                    />
                  )}
                  <h4 className="m-0 truncate text-[18px] font-medium capitalize tracking-[-0.04em] text-[#0a0a0a]">
                    {hoveredSpiralReel.title.toLowerCase()}
                  </h4>
                </div>
              </div>
            </div>
          )}

          <div
            aria-hidden="true"
            className="pointer-events-none fixed bottom-6 left-1/2 z-20 h-2 w-7 -translate-x-1/2 rounded-full border border-white/25 bg-white/5"
          />
        </div>
      )}

      {/* MODE 2: LIST VIEW (exact pacomepertant.com centered list + stacked UiCursorImage hover) */}
      {viewMode === 'list' && !selectedReel && (
        <section
          aria-label="Reels index list"
          onMouseMove={(e) => {
            if (!listCursorTargetRef.current.initialized) {
              listCursorCurrentRef.current.x = e.clientX;
              listCursorCurrentRef.current.y = e.clientY;
              listCursorTargetRef.current.initialized = true;
            }
            listCursorTargetRef.current.x = e.clientX;
            listCursorTargetRef.current.y = e.clientY;
          }}
          className="wrapper relative mx-[20px] flex min-h-screen w-[calc(100%-40px)] flex-col items-center overflow-x-clip py-[20vh] text-center sm:mx-[30px] sm:w-[calc(100%-60px)] sm:py-[calc(20vh-60px)]"
        >
          <div
            ref={listWrapperRef}
            onMouseLeave={() => setHoveredListReel(null)}
            className="relative z-20 flex flex-col items-center"
          >
            {REEL_PROJECTS.map((reel) => {
              const isHovered = hoveredListReel?.id === reel.id;
              const isDimmed = Boolean(hoveredListReel && !isHovered);
              return (
                <div key={reel.id} className="project origin-top">
                  <p
                    role="button"
                    tabIndex={0}
                    onMouseEnter={() => handleListHover(reel)}
                    onClick={() => openProjectInfos(reel)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openProjectInfos(reel);
                      }
                    }}
                    className={`relative z-10 m-0 origin-top cursor-pointer py-[8px] text-[32px] font-medium leading-[1.05] tracking-[-0.04em] text-[#fafafa] sm:text-[60px] ${isHovered
                      ? 'opacity-100 transition-none'
                      : isDimmed
                        ? 'opacity-40 transition-opacity duration-300'
                        : 'opacity-100 transition-opacity duration-300'
                      }`}
                  >
                    {reel.title.charAt(0).toUpperCase() + reel.title.slice(1).toLowerCase()}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Floating cursor-following stacked cards BEHIND project titles (adapts 9:16 portrait vs 16:9 landscape) */}
          <div
            ref={listCursorElRef}
            aria-hidden="true"
            className={`cursor-wrapper pointer-events-none fixed left-0 top-0 z-[5] hidden origin-center transition-opacity duration-300 md:block ${hoveredListReel?.orientation === 'portrait'
              ? 'aspect-[9/16] w-[205px]'
              : 'aspect-[16/9] w-[330px]'
              } ${hoveredListReel ? 'opacity-100' : 'opacity-0'}`}
            style={{
              transitionTimingFunction: 'cubic-bezier(0.19, 1, 0.22, 1)',
              willChange: 'transform, opacity',
            }}
          >
            {listCursorStack.map((item) =>
              posters[item.id] ? (
                <img
                  key={item.cursorId}
                  src={posters[item.id]}
                  alt={item.title}
                  className="list-cursor-image absolute left-0 top-0 h-full w-full origin-center rounded-[12px] bg-[#0a0a0a] object-cover object-center shadow-2xl"
                />
              ) : null
            )}
          </div>
        </section>
      )}

      {/* EXACT pacomepertant.com: #project-infos.wrapper and .next-project as direct siblings in <main> */}
      {selectedReel && (
        <>
          {/* White Floating Card: #project-infos.wrapper (z-20, scrolls up over .next-project) */}
          <div
            id="project-infos"
            ref={projectInfosRef}
            className="wrapper relative z-20 m-[20px] flex w-[calc(100%-40px)] flex-col items-start overflow-hidden rounded-[16px] bg-[#fafafa] text-[#0a0a0a] sm:m-[30px] sm:w-[calc(100%-60px)]"
          >
            {/* Top-right circular .close X button (48px, #0a0a0a, SVG rotates 90deg on hover) */}
            <button
              type="button"
              onClick={closeProjectInfos}
              aria-label="Close the panel"
              className="close group absolute right-[10px] top-[10px] z-50 flex h-[48px] w-[48px] items-center justify-center rounded-full bg-[#0a0a0a] text-[#fafafa]"
            >
              <svg
                width="10"
                height="10"
                viewBox="0 0 10 10"
                fill="none"
                className="transition-transform duration-200 ease-out group-hover:rotate-90"
              >
                <path
                  d="M9.73089 1.08866C9.82464 1.1824 9.82464 1.3344 9.73089 1.42815L6.42822 4.73082C6.33447 4.82457 6.33447 4.97656 6.42822 5.07031L9.73089 8.37298C9.82464 8.46673 9.82464 8.61872 9.73089 8.71247L8.71254 9.73082C8.61879 9.82457 8.4668 9.82457 8.37305 9.73082L5.07038 6.42815C4.97663 6.3344 4.82464 6.3344 4.73089 6.42815L1.42822 9.73082C1.33447 9.82457 1.18248 9.82457 1.08873 9.73082L0.0703827 8.71247C-0.0233666 8.61872 -0.0233664 8.46673 0.0703828 8.37298L3.37305 5.07031C3.4668 4.97656 3.4668 4.82457 3.37305 4.73082L0.0703828 1.42815C-0.0233664 1.3344 -0.0233664 1.1824 0.0703828 1.08866L1.08873 0.0703119C1.18248 -0.0234374 1.33447 -0.0234373 1.42822 0.070312L4.73089 3.37298C4.82464 3.46673 4.97663 3.46673 5.07038 3.37298L8.37305 0.070312C8.4668 -0.0234372 8.61879 -0.0234372 8.71254 0.070312L9.73089 1.08866Z"
                  fill="currentColor"
                />
              </svg>
            </button>

            {/* .preview-wrapper with smooth lerped #21ffc0 "play !" cursor tag -> opens FullscreenVideoPlayer */}
            <div
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                if (!playTagTargetRef.current.initialized) {
                  playTagCurrentRef.current.x = x;
                  playTagCurrentRef.current.y = y;
                  playTagTargetRef.current.initialized = true;
                }
                playTagTargetRef.current.x = x;
                playTagTargetRef.current.y = y;
                if (!playTagVisible) setPlayTagVisible(true);
              }}
              onMouseLeave={() => setPlayTagVisible(false)}
              onClick={() => {
                if (Date.now() - projectOpenedAtRef.current < 450) return;
                playSound('longclick');
                setPlayTagVisible(false);
                setActiveFullscreenVideo({
                  title: selectedReel.title,
                  src: selectedReel.videoSrc ?? 'https://noth-in.b-cdn.net/showreel-nothin_DEF.mp4',
                  poster: posters[selectedReel.id],
                });
              }}
              className="preview-wrapper relative h-[60vh] w-full cursor-pointer overflow-hidden bg-black sm:h-[calc(100vh-30px)]"
            >
              <video
                ref={previewVideoRef}
                key={selectedReel.id}
                src={selectedReel.videoSrc ?? 'https://noth-in.b-cdn.net/showreel-nothin_DEF.mp4'}
                poster={posters[selectedReel.id]}
                autoPlay
                loop
                muted
                playsInline
                className={`preview-video relative z-10 block h-full w-full ${selectedReel.orientation === 'portrait'
                  ? 'object-contain object-center'
                  : 'object-cover object-center'
                  }`}
              />

              {/* Floating #21ffc0 "play !" cursor tag */}
              <div
                ref={playTagElRef}
                aria-hidden="true"
                className="cursor-wrapper pointer-events-none absolute left-0 top-0 z-20 hidden sm:block"
                style={{ willChange: 'transform' }}
              >
                <div
                  className={`cursor-tag whitespace-nowrap rounded-[50px] bg-[#21ffc0] px-[16px] py-[8px] text-[24px] font-medium leading-none text-[#0a0a0a] shadow-xl transition-[transform,opacity] duration-300 ${playTagVisible ? 'scale-100 opacity-100' : 'scale-0 opacity-0'
                    }`}
                  style={{ transitionTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)' }}
                >
                  play !
                </div>
              </div>
            </div>

            {/* .infos: Two-column Title + Description & "see the case" pill */}
            <div className="infos flex w-full flex-col items-start gap-[30px] px-[20px] py-[40px] sm:gap-[16px] sm:px-[8.33%] sm:py-[60px] lg:flex-row">
              <div className="w-full lg:w-[44%]">
                <h2 className="text-[40px] font-medium leading-[1.02] tracking-[-0.04em] text-[#0a0a0a] sm:text-[56px]">
                  {selectedReel.title.split(' ').map((word, idx) => (
                    <span key={`${word}-${idx}`} className="line block overflow-hidden">
                      <span className="line-inner block">{word}</span>
                    </span>
                  ))}
                </h2>
              </div>

              <div className="right flex flex-1 flex-col items-start gap-[40px] pt-[8px]">
                <p className="max-w-[440px] text-[16px] font-medium leading-[1.3] tracking-[-0.04em] text-[#0a0a0a] sm:text-[18px]">
                  <span className="line block overflow-hidden">
                    <span className="line-inner block">{selectedReel.brief}</span>
                  </span>
                  <span className="line mt-3 block overflow-hidden text-[14px] text-[#0a0a0a]/60">
                    <span className="line-inner block">
                      {selectedReel.client} · {selectedReel.format} · {selectedReel.year} ·{' '}
                      {selectedReel.bpm} BPM
                    </span>
                  </span>
                </p>

                {/* .button.dark ("see the case" pill with 6px white dot & letter hover) */}
                <button
                  type="button"
                  onClick={() => {
                    playSound('switch');
                    setActiveFullscreenVideo({
                      title: selectedReel.title,
                      src: selectedReel.videoSrc ?? 'https://noth-in.b-cdn.net/showreel-nothin_DEF.mp4',
                      poster: posters[selectedReel.id],
                    });
                  }}
                  className="button dark group inline-flex w-fit items-center whitespace-nowrap rounded-[50px] bg-[#0a0a0a] px-[16px] py-[14px] text-[18px] font-medium leading-none text-[#fafafa] transition-transform hover:scale-[1.03]"
                >
                  <span className="inline-flex items-center">
                    {'see the case'.split('').map((ch, idx) => (
                      <span
                        key={idx}
                        className="letter inline-block transition-transform duration-200 group-hover:-translate-y-0.5"
                        style={{ transitionDelay: `${idx * 15}ms` }}
                      >
                        {ch === ' ' ? '\u00A0' : ch}
                      </span>
                    ))}
                  </span>
                  <span
                    aria-hidden="true"
                    className="ml-[8px] inline-block h-[6px] w-[6px] rounded-full bg-[#fafafa]"
                  />
                </button>
              </div>
            </div>

            {/* .styleframes: Alternating Zig-Zag 3-Frame Gallery */}
            <div className="styleframes flex w-full flex-col gap-[24px] px-[20px] pb-[40px] sm:gap-[32px] sm:px-[8.33%] sm:pb-[8.33%]">
              {[0, 1, 2].map((frameIdx) => (
                <div
                  key={`${selectedReel.id}-frame-${frameIdx}`}
                  className={`styleframe relative flex w-full overflow-hidden rounded-[14px] bg-[#0a0a0a] lg:w-[46%] ${frameIdx % 2 === 1 ? 'lg:self-end' : ''
                    }`}
                >
                  <img
                    src={posters[selectedReel.id]}
                    alt={`${selectedReel.title} styleframe ${frameIdx + 1}`}
                    className={
                      selectedReel.orientation === 'portrait'
                        ? 'mx-auto aspect-[9/16] w-full max-w-[380px] rounded-xl object-cover object-center'
                        : 'aspect-video w-full object-cover object-center'
                    }
                    style={{
                      filter:
                        frameIdx === 1
                          ? 'hue-rotate(24deg) contrast(1.08)'
                          : frameIdx === 2
                            ? 'hue-rotate(-18deg) saturate(1.15)'
                            : undefined,
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* .next-project: Sticky stage BEHIND #project-infos (z-10) revealed as #project-infos scrolls up */}
          <div className="next-project sticky bottom-0 z-10 flex h-screen w-full flex-col items-center justify-center p-[20px] text-center sm:p-[30px]">
            <button
              type="button"
              onClick={closeProjectInfos}
              className="back-link group absolute top-[30px] cursor-pointer text-[14px] font-normal text-[#fafafa] opacity-70 transition-opacity hover:opacity-100"
            >
              back to home
              <span className="block h-[1px] w-full origin-right scale-x-0 bg-[#fafafa] transition-transform duration-150 ease-in-out group-hover:origin-left group-hover:scale-x-100" />
            </button>

            <div
              onClick={() => openProjectInfos(nextProject)}
              className="image-container group relative w-[calc(100%-40px)] max-w-[580px] cursor-pointer lg:max-w-[48vw]"
            >
              <img
                ref={nextImgRef}
                src={posters[nextProject.id]}
                alt={nextProject.title}
                className="next-project-img aspect-[16/9] w-full rounded-[12px] object-cover object-center shadow-2xl"
              />

              {/* Tilted #21ffc0 green "keep scrolling !" tag */}
              <div
                className="next-tag next-tag-top tag green top-right pointer-events-none absolute -right-[60px] -top-[20px] hidden rounded-[50px] bg-[#21ffc0] px-[16px] py-[8px] text-[24px] font-medium leading-none text-[#0a0a0a] shadow-lg sm:block"
                style={{ transform: 'rotate(-8deg)' }}
              >
                keep scrolling !
              </div>

              {/* Tilted #fafafa "next up..." tag */}
              <div
                className="next-tag next-tag-bottom tag bottom-left pointer-events-none absolute -left-[5px] -top-[10px] rounded-[50px] bg-[#21ffc0] px-[16px] py-[8px] text-[18px] font-medium leading-none text-[#0a0a0a] shadow-lg sm:-bottom-[20px] sm:-left-[60px] sm:top-auto sm:bg-[#fafafa] sm:text-[24px]"
                style={{ transform: 'rotate(9deg)' }}
              >
                next up...
              </div>

              <h4 className="absolute -bottom-[45px] left-1/2 w-full -translate-x-1/2 text-center text-[18px] font-medium capitalize text-[#fafafa] transition-colors group-hover:text-[#21ffc0] sm:-bottom-[60px] sm:text-[24px]">
                {nextProject.title.toLowerCase()}
              </h4>
            </div>

            {/* Right-side controlled-wheel vertical progress bar */}
            <div className="progress-bar-wrapper pointer-events-none absolute bottom-0 right-[30px] top-0 hidden w-[6px] items-center sm:flex">
              <div
                className="progress-bar relative w-full overflow-hidden rounded-[100px] bg-[#fafafa]/20"
                style={{ height: `${progressBarHeight}px` }}
              >
                <div
                  ref={progressFillRef}
                  className="progress-fill h-full w-[6px] origin-center rounded-[100px] bg-[#fafafa]"
                  style={{ transform: 'scaleY(0)' }}
                />
              </div>
            </div>
          </div>
        </>
      )}

      {!selectedReel && <CaseStudies current="/reels" />}

      {/* Bottom-left: Exact pacomepertant.com .showreel-thumbnail with CSS offset-path per-char marquee */}
      {!selectedReel && !activeFullscreenVideo && (
        <button
          type="button"
          onClick={() => {
            playSound('longclick');
            setActiveFullscreenVideo({
              title: 'Showreel 2025',
              src: 'https://noth-in.b-cdn.net/showreel-nothin_DEF.mp4',
              poster: '/images/reel-thumbnail.png',
            });
          }}
          aria-label="Open showreel 2025"
          className="showreel-thumbnail group fixed bottom-[20px] left-[20px] z-30 cursor-pointer focus:outline-none sm:bottom-[30px] sm:left-[30px]"
        >
          <div
            className="thumbnail-wrapper absolute -left-[10rem] -top-[2rem] aspect-[16/9] w-[18rem] -rotate-[15deg] shadow-[0_4px_8px_rgba(0,0,0,0.2)] transition-transform duration-300 group-hover:-rotate-[13deg] group-hover:scale-105 sm:-left-[140px] sm:-top-[40px] sm:w-[280px]"
            style={{ transitionTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)' }}
          >
            <img
              src="/images/reel-thumbnail.png"
              alt="Showreel Thumbnail"
              className="thumbnail block h-full w-full rounded-[20px] object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="marquee-container pointer-events-none absolute -left-[12px] -top-[12px] h-full w-[calc(100%+200px)]"
            >
              {'showreel • 2025 • showreel • 2025 • showreel • 2025 • showreel • 2025 '
                .split('')
                .map((ch, idx) => (
                  <span
                    key={idx}
                    className="showreel-marquee-char"
                    style={{ animationDelay: `${idx * 0.12}s` }}
                  >
                    {ch === ' ' ? '\u00A0' : ch}
                  </span>
                ))}
            </div>
          </div>
        </button>
      )}

      {/* Reusable Fullscreen Video Player (shared by Showreel & #project-infos preview) */}
      <FullscreenVideoPlayer
        open={Boolean(activeFullscreenVideo)}
        src={activeFullscreenVideo?.src ?? ''}
        poster={activeFullscreenVideo?.poster}
        title={activeFullscreenVideo?.title}
        thumbs={REEL_PROJECTS.slice(0, 4).map((r) => posters[r.id] || '/images/reel-thumbnail.png')}
        initialMuted={!soundOn}
        onControlClick={() => playSound('click')}
        onClose={() => {
          playSound('close');
          setActiveFullscreenVideo(null);
        }}
      />

      {/* Bottom-right: Cream circular audio mute/unmute button */}
      <button
        type="button"
        onClick={toggleSound}
        aria-label={soundOn ? 'Mute audio' : 'Unmute audio'}
        className="fixed bottom-5 right-5 z-30 grid h-11 w-11 place-items-center rounded-full bg-[#f4eee4] text-[#0b0b0c] shadow-lg transition-transform hover:scale-105 sm:bottom-7 sm:right-8"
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

      {/* Menu Overlay */}
      {menuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => {
            playSound('close');
            setMenuOpen(false);
          }}
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#0b0b0c]/95 p-6 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex flex-col items-center gap-6 text-center"
          >
            <button
              type="button"
              onClick={() => {
                playSound('close');
                setMenuOpen(false);
              }}
              className="font-mono text-xs tracking-[0.16em] text-zinc-400 hover:text-white"
            >
              CLOSE [ESC]
            </button>
            <nav className="flex flex-col gap-2 text-3xl font-light tracking-tight sm:text-5xl">
              <Link
                href="/"
                onMouseEnter={() => playSound('menuhome')}
                onClick={() => {
                  playSound('switch');
                  setMenuOpen(false);
                }}
                className="hover:text-emerald-300"
              >
                GRAPHIC DESIGN
              </Link>
              <button
                type="button"
                onMouseEnter={() => playSound('menuabout')}
                onClick={() => {
                  setSelectedReel(null);
                  setViewMode('spiral');
                  playSound('spiral');
                  setMenuOpen(false);
                }}
                className="hover:text-emerald-300"
              >
                SPIRAL REELS
              </button>
              <button
                type="button"
                onMouseEnter={() => playSound('menuabout')}
                onClick={() => {
                  setSelectedReel(null);
                  setViewMode('list');
                  playSound('list');
                  setMenuOpen(false);
                }}
                className="hover:text-emerald-300"
              >
                LIST INDEX
              </button>
              <Link
                href="/social-media"
                onMouseEnter={() => playSound('menuabout')}
                onClick={() => {
                  playSound('switch');
                  setMenuOpen(false);
                }}
                className="hover:text-emerald-300"
              >
                SOCIAL MEDIA
              </Link>
              <Link
                href="/website-development"
                onMouseEnter={() => playSound('menuabout')}
                onClick={() => {
                  playSound('switch');
                  setMenuOpen(false);
                }}
                className="hover:text-emerald-300"
              >
                WEBSITE
              </Link>
              <Link
                href="/branding"
                onMouseEnter={() => playSound('menuabout')}
                onClick={() => {
                  playSound('switch');
                  setMenuOpen(false);
                }}
                className="hover:text-emerald-300"
              >
                BRANDING
              </Link>
              <Link
                href="/meta-ads"
                onMouseEnter={() => playSound('menuabout')}
                onClick={() => {
                  playSound('switch');
                  setMenuOpen(false);
                }}
                className="hover:text-emerald-300"
              >
                META ADS
              </Link>
              <Link
                href="/google-ads"
                onMouseEnter={() => playSound('menuabout')}
                onClick={() => {
                  playSound('switch');
                  setMenuOpen(false);
                }}
                className="hover:text-emerald-300"
              >
                GOOGLE ADS
              </Link>
              <Link
                href="/personal-branding"
                onMouseEnter={() => playSound('menuabout')}
                onClick={() => {
                  playSound('switch');
                  setMenuOpen(false);
                }}
                className="hover:text-emerald-300"
              >
                PERSONAL BRANDING
              </Link>
              <a
                href="mailto:info@obsidiansix.com"
                onClick={() => setMenuOpen(false)}
                className="hover:text-emerald-300"
              >
                CONTACT
              </a>
            </nav>
          </div>
        </div>
      )}
    </main>
  );
}
