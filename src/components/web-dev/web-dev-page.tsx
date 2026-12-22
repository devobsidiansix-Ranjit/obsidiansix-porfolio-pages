'use client';

import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { PROCESS, SCORES, SERVICES, SHOWCASE, STACK, VITALS, DEVICES } from './web-dev-data';
import { mockupImage } from './scenes/textures';
import { createHeroScene } from './scenes/hero-scene';
import { createDevicesScene } from './scenes/devices-scene';
import { createBgLayer } from './scenes/bg-layer';
import { createMediaLayer } from './scenes/media-layer';
import { createCardScene } from './scenes/card-scene';
import { cardBack, formatCard, processCard, serviceTile } from './scenes/card-art';
import { createServicesScene, servicesCardProgress } from './scenes/services-scene';
import CaseStudies from '@/components/common/case-studies';

gsap.registerPlugin(ScrollTrigger, SplitText);

const NAV = [
  { href: '/', label: 'Graphic design' },
  { href: '/reels', label: 'Reels' },
  { href: '/social-media', label: 'Social media' },
  { href: '/branding', label: 'Branding' },
  { href: '/meta-ads', label: 'Meta ads' },
  { href: '/google-ads', label: 'Google ads' },
  { href: '/personal-branding', label: 'Personal branding' },
];
const MAIL = 'mailto:info@obsidiansix.com?subject=New%20website%20project';
const ORANGE = '#0070B8';

type Lenis = { stop: () => void; start: () => void; scrollTo: (y: number | string | HTMLElement, o?: object) => void; targetScroll: number };
const getLenis = () => (window as Window & { __lenis?: Lenis }).__lenis;

// Mockup images are drawn on canvas in the browser, so they cost no network requests
function useMockups() {
  const [urls, setUrls] = useState<Record<string, string>>({});
  useEffect(() => {
    const kinds = ['grid', 'cart', 'orb'];
    document.fonts.ready.then(() => setUrls(Object.fromEntries(kinds.map((k) => [k, mockupImage(k)]))));
  }, []);
  return urls;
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
              <span key={n} className="wd-swap-ch inline-block" style={{ animationDelay: `${n++ * 16}ms` }}>{ch}</span>
            ))}
            {'\u00A0'}
          </span>
        ))}
      </span>
    </span>
  );
}

const SVC_BG = ['#FFFFFF', '#FFFFFF', '#E7F5FD', '#FCEBE0', '#FFFFFF', '#0070B8'];
const PROC_BG = ['#FFFFFF', '#FCEBE0', '#E7F5FD', '#FFFFFF', '#A39CB8'];

// Cursor: a small orange dot that swells into a labelled disc over [data-cursor] elements
function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return;
    const el = ref.current!;
    document.documentElement.classList.add('wd-cursor-on');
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
      document.documentElement.classList.remove('wd-cursor-on');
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

export default function WebDevPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const heroMount = useRef<HTMLDivElement>(null);
  const devicesMount = useRef<HTMLDivElement>(null);
  const svcMount = useRef<HTMLDivElement>(null);
  const fmtMount = useRef<HTMLDivElement>(null);
  const procMount = useRef<HTMLDivElement>(null);
  const bgHost = useRef<HTMLDivElement>(null);
  const mediaHost = useRef<HTMLDivElement>(null);
  const mediaRef = useRef<ReturnType<typeof createMediaLayer>>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [device, setDevice] = useState(-1);
  const [step, setStep] = useState(0);
  const [svc, setSvc] = useState(0);
  const [fmt, setFmt] = useState(0);
  const mock = useMockups();

  // Mirror the mockup images into the WebGL media layer once they exist
  useEffect(() => {
    if (!Object.keys(mock).length) return;
    const id = requestAnimationFrame(() => mediaRef.current?.scan());
    return () => cancelAnimationFrame(id);
  }, [mock]);

  useLayoutEffect(() => {
    const root = rootRef.current!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let capIn: gsap.core.Timeline | null = null; // hero caption, revealed once the screens have flown past
    const hero = heroMount.current
      ? createHeroScene(heroMount.current, { onFrame: (p) => capIn?.progress(gsap.utils.clamp(0, 1, (p - 0.8) / 0.1)) })
      : null;
    const devices = devicesMount.current ? createDevicesScene(devicesMount.current) : null;
    const sections = Array.from(root.querySelectorAll<HTMLElement>('[data-bg]'));
    const bg = bgHost.current && !reduced ? createBgLayer(bgHost.current, sections) : null;
    if (bg) root.style.backgroundColor = 'transparent';
    // WebGL images need scroll and render in the same frame, which Lenis gives us on desktop
    const glMedia = mediaHost.current && !reduced && window.matchMedia('(pointer: fine)').matches && window.innerWidth >= 1024
      ? createMediaLayer(mediaHost.current)
      : null;
    mediaRef.current = glMedia;
    const splits: SplitText[] = [];
    let ctx: gsap.Context | null = null;
    let cancelled = false;
    const cardScenes: { destroy: () => void }[] = [];

    // Lock scroll while the preloader runs
    const html = document.documentElement;
    html.style.overflow = 'hidden';
    requestAnimationFrame(() => getLenis()?.stop());
    window.scrollTo(0, 0);

    document.fonts.ready.then(() => {
      if (cancelled) return;
      ctx = gsap.context(() => {
        const q = gsap.utils.selector(root);

        // ---------- Preloader → hero intro ----------
        const heroChars = new SplitText(q('.wd-hl'), { type: 'chars,words', charsClass: 'wd-char' });
        splits.push(heroChars);
        gsap.set(heroChars.chars, { yPercent: 110, rotationX: -85, opacity: 0, transformOrigin: '50% 100%', transformPerspective: 700 });
        gsap.set(q('.wd-hero-fade'), { y: 24, opacity: 0 });

        const intro = { v: 0 };
        const counter = { v: 0 };
        const counterEl = root.querySelector('.wd-pre-count') as HTMLElement;
        const load = reduced ? 0.2 : 1.5;
        gsap.timeline({ defaults: { ease: 'expo.inOut' } })
          .to(counter, { v: 100, duration: load, ease: 'power2.inOut', onUpdate: () => (counterEl.textContent = String(Math.round(counter.v)).padStart(3, '0')) })
          .to(q('.wd-pre-bar'), { scaleX: 1, duration: load, ease: 'power2.inOut' }, 0)
          .to(q('.wd-pre-inner'), { yPercent: -20, opacity: 0, duration: 0.7, ease: 'power3.in' })
          .to(q('.wd-pre'), { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.1 }, '-=0.3')
          .to(intro, { v: 1, duration: 2.4, ease: 'expo.out', onUpdate: () => hero?.setIntro(intro.v) }, '-=0.75')
          .to(heroChars.chars, { yPercent: 0, rotationX: 0, opacity: 1, duration: 1.3, stagger: 0.025, ease: 'expo.out' }, '<0.1')
          .to(q('.wd-hero-fade'), { y: 0, opacity: 1, duration: 1, stagger: 0.08, ease: 'expo.out' }, '<0.4')
          .add(() => {
            html.style.overflow = '';
            getLenis()?.start();
            gsap.set(q('.wd-pre'), { display: 'none' });
          }, '<');

        // ---------- Hero: pinned, the floating screens assemble into one site ----------
        // One pin drives the whole 3D story: headline out → screens assemble → they burst past and fade
        // → only then the caption rises into the clean centre (synced to the scene's own smoothed
        // progress, so it can never land on top of the screens) → it leaves as the statement arrives.
        gsap.set(q('.wd-hero-cap-line'), { yPercent: 110 });
        gsap.set(q('.wd-hero-cap'), { scale: 0.88 });
        capIn = gsap.timeline({ paused: true })
          .to(q('.wd-hero-cap-line'), { yPercent: 0, stagger: 0.12, ease: 'power3.out', duration: 0.7 }, 0)
          .to(q('.wd-hero-cap'), { scale: 1, ease: 'power2.out', duration: 0.9 }, 0);
        gsap.timeline({
          scrollTrigger: {
            trigger: '.wd-hero', start: 'top top', end: '+=220%', pin: true, scrub: true,
            onUpdate: (s) => hero?.setProgress(s.progress),
          },
        })
          .to(q('.wd-hl'), { xPercent: (i) => (i % 2 ? 22 : -22), opacity: 0, ease: 'none', duration: 0.55 }, 0)
          .to(q('.wd-hero-out'), { y: -30, opacity: 0, ease: 'none', duration: 0.4 }, 0)
          .to({}, { duration: 1.65 });
        // Hand-off: the caption drifts up and fades while the statement slides in
        gsap.fromTo(q('.wd-hero-cap'), { y: 0, opacity: 1 }, {
          y: () => -innerHeight * 0.12, opacity: 0, ease: 'power1.in', immediateRender: false,
          scrollTrigger: { trigger: '.wd-statement', start: 'top bottom', end: 'top 45%', scrub: true },
        });

        // ---------- Statement: ink sweeps across each phrase, image pills open ----------
        q('.wd-ink').forEach((line) => {
          gsap.to(line, {
            backgroundPositionX: '0%', ease: 'none',
            scrollTrigger: { trigger: line, start: 'top 85%', end: 'bottom 45%', scrub: true },
          });
        });
        q('.wd-pill').forEach((pill) => {
          gsap.fromTo(pill, { width: 0, rotate: -10 }, {
            width: pill.dataset.w, rotate: 0, ease: 'none',
            scrollTrigger: { trigger: pill, start: 'top 85%', end: 'top 50%', scrub: true },
          });
        });

        // ---------- 3D card scenes (drawn now that the fonts are ready) ----------
        // Each one: dealt from a deck as its section arrives, then driven through while pinned
        const cardSection = (
          mount: HTMLDivElement | null,
          sel: string,
          len: string,
          make: () => ReturnType<typeof createCardScene>,
          onActive: (i: number) => void,
          bar: string,
        ) => {
          const scene = mount ? make() : null;
          if (!scene) return;
          cardScenes.push(scene);
          scene.onActive(onActive);
          const barEl = root.querySelector(bar) as HTMLElement | null;
          ScrollTrigger.create({ trigger: sel, start: 'top 90%', end: 'top top', scrub: true, onUpdate: (st) => scene.setEnter(st.progress) });
          ScrollTrigger.create({
            trigger: sel, start: 'top top', end: len, pin: true, scrub: true,
            onUpdate: (st) => {
              scene.setProgress(st.progress);
              if (barEl) gsap.set(barEl, { scaleX: st.progress });
            },
          });
        };

        // Services: a camera journey past six service cards — scroll or drag to travel
        gsap.from(q('.wd-services-title .wd-word'), {
          yPercent: 110, stagger: 0.06, duration: 1.1, ease: 'expo.out',
          scrollTrigger: { trigger: '.wd-services', start: 'top 70%' },
        });
        gsap.from(q('.wd-svc-foot > *'), {
          y: 40, opacity: 0, stagger: 0.08, duration: 1, ease: 'expo.out',
          scrollTrigger: { trigger: '.wd-services', start: 'top 40%' },
        });
        const ribbon = svcMount.current
          ? createServicesScene(svcMount.current, {
            textures: SERVICES.map((sv, i) => serviceTile(sv, i, SERVICES.length, SVC_BG[i])),
            tags: SERVICES.map((sv) => sv.tags),
          })
          : null;
        if (ribbon) {
          cardScenes.push(ribbon);
          ribbon.onActive(setSvc);
          const bar = root.querySelector('.wd-svc-bar') as HTMLElement | null;
          const svcText = root.querySelector('.wd-svc-head') as HTMLElement | null;
          const svcFoot = root.querySelector('.wd-svc-foot') as HTMLElement | null;
          const svcHint = root.querySelector('.wd-svc-hint') as HTMLElement | null;
          ScrollTrigger.create({ trigger: '.wd-services', start: 'top 95%', end: 'top top', scrub: true, onUpdate: (st) => ribbon.setEnter(st.progress) });
          const pin = ScrollTrigger.create({
            trigger: '.wd-services', start: 'top top', end: `+=${SERVICES.length * 130}%`, pin: true, scrub: true,
            onUpdate: (st) => {
              ribbon.setProgress(st.progress);
              if (bar) gsap.set(bar, { scaleX: gsap.utils.clamp(0, 1, (st.progress - 0.06) / 0.84) });
              // The heading steps aside as the journey starts; the caption leaves at the end
              const h = 1 - gsap.utils.clamp(0, 1, (st.progress - 0.02) / 0.06);
              if (svcText) gsap.set(svcText, { autoAlpha: h, y: (1 - h) * -50 });
              const o = 1 - gsap.utils.clamp(0, 1, (st.progress - 0.92) / 0.06);
              if (svcFoot) gsap.set(svcFoot, { autoAlpha: o, y: (1 - o) * 40 });
              if (svcHint) gsap.set(svcHint, { opacity: o });
            },
          });
          // Click a card to glide to it
          ribbon.onPick((i) => {
            const y = pin.start + (pin.end - pin.start) * servicesCardProgress(i, SERVICES.length);
            const lenis = getLenis();
            if (lenis) lenis.scrollTo(y, { duration: 1.4 });
            else window.scrollTo({ top: y, behavior: 'smooth' });
          });
          // Drag with the mouse to travel, within the pinned stretch
          ribbon.onDrag((px) => {
            const lenis = getLenis();
            const from = lenis ? lenis.targetScroll : window.scrollY;
            const y = gsap.utils.clamp(pin.start, pin.end, from + px);
            if (lenis) lenis.scrollTo(y);
            else window.scrollTo(0, y);
          });
        }

        // Formats: a dealer's fan on a wheel
        cardSection(fmtMount.current, '.wd-showcase', '+=380%', () => createCardScene(fmtMount.current!, {
          textures: SHOWCASE.map((f, i) => formatCard(f, i)),
          back: cardBack(1200, 920), size: [3.6, 2.76], layout: 'wheel', dim: '#FFFFFF', shadows: true,
        }), setFmt, '.wd-track-bar');
        gsap.to(q('.wd-show-bg'), { xPercent: -30, ease: 'none', scrollTrigger: { trigger: '.wd-showcase', start: 'top bottom', end: '+=480%', scrub: true } });

        // ---------- Performance: one pinned run, scrubbed with the scroll ----------
        // Headline rises, a giant outlined 100 grows behind, score cards open one by one while
        // their rings draw and count, then the vitals open and fill. Reverses on scroll back.
        {
          const perfCards = q('.wd-perf-card');
          const vitalCards = q('.wd-vital-card');
          const nums = q('.wd-ring-num');
          if (reduced) {
            gsap.set(q('.wd-ring-arc'), { strokeDashoffset: 0 });
            gsap.set(q('.wd-vital-bar'), { scaleX: 1 });
            nums.forEach((el) => (el.textContent = '100'));
          } else {
            const perfWords = new SplitText(q('.wd-perf-big'), { type: 'chars,words', charsClass: 'wd-char', mask: 'words' });
            const perf = gsap.timeline({
              defaults: { ease: 'power3.out' },
              scrollTrigger: { trigger: '.wd-perf', start: 'top top', end: '+=230%', pin: true, scrub: 1 },
            });
            // Cards rise in whole (no wipe), one after another, spread across the run;
            // each ring draws and counts only once its card has landed.
            perf
              .fromTo(q('.wd-perf-100'), { scale: 0.82, opacity: 0 }, { scale: 1.05, opacity: 1, duration: 10, ease: 'none' }, 0)
              .from(perfWords.chars, { yPercent: 115, rotate: 8, stagger: 0.035, duration: 1 }, 0)
              .from(q('.wd-perf-copy'), { y: 30, opacity: 0, duration: 1 }, 0.5)
              .fromTo(perfCards, { y: 60, scale: 0.94, autoAlpha: 0 }, { y: 0, scale: 1, autoAlpha: 1, stagger: 0.55, duration: 1.2 }, 1.2)
              .to(q('.wd-ring-arc'), { strokeDashoffset: 0, stagger: 0.55, duration: 1.8, ease: 'power2.out' }, 1.9);
            nums.forEach((el, i) => {
              const o = { v: 0 };
              perf.to(o, { v: 100, duration: 1.8, ease: 'power2.out', onUpdate: () => (el.textContent = String(Math.round(o.v))) }, 1.9 + i * 0.55);
            });
            perf
              .fromTo(vitalCards, { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.35, duration: 1 }, 5.2)
              .fromTo(q('.wd-vital-bar'), { scaleX: 0 }, { scaleX: 1, stagger: 0.35, duration: 1.4, ease: 'power2.inOut' }, 5.6)
              .to(q('.wd-perf-inner'), { yPercent: -4, opacity: 0.9, duration: 1.2, ease: 'power1.in' }, 8.8);
          }
        }

        // ---------- Responsive: pinned 3D devices ----------
        let lastDevice = -2;
        ScrollTrigger.create({
          trigger: '.wd-resp', start: 'top top', end: '+=220%', pin: true, scrub: true,
          onUpdate: (s) => {
            devices?.setProgress(s.progress);
            const d = s.progress < 0.62 ? -1 : s.progress < 0.76 ? 0 : s.progress < 0.9 ? 1 : 2;
            if (d !== lastDevice) {
              lastDevice = d;
              devices?.setActive(d);
              setDevice(d);
            }
          },
        });
        gsap.from(q('.wd-resp-copy > *'), {
          y: 40, opacity: 0, stagger: 0.08, duration: 1, ease: 'expo.out',
          scrollTrigger: { trigger: '.wd-resp', start: 'top 60%' },
        });

        // ---------- Process: a deck of step cards in depth, flown through ----------
        cardSection(procMount.current, '.wd-proc', '+=330%', () => createCardScene(procMount.current!, {
          textures: PROCESS.map((pr, i) => processCard(pr, i, PROCESS.length, PROC_BG[i])),
          back: cardBack(1200, 820), size: [3.6, 2.46], layout: 'depth', dim: '#FFFFFF', shadows: true,
        }), setStep, '.wd-proc-bar');

        // ---------- Performance and vitals cards lean toward the cursor ----------
        q('[data-tilt]').forEach((el) => {
          const rx = gsap.quickTo(el, 'rotationX', { duration: 0.7, ease: 'power3' });
          const ry = gsap.quickTo(el, 'rotationY', { duration: 0.7, ease: 'power3' });
          gsap.set(el, { transformPerspective: 900 });
          el.addEventListener('pointermove', (ev) => {
            const e = ev as PointerEvent;
            const r = el.getBoundingClientRect();
            ry(((e.clientX - r.left) / r.width - 0.5) * 9);
            rx(-((e.clientY - r.top) / r.height - 0.5) * 9);
          });
          el.addEventListener('pointerleave', () => {
            rx(0);
            ry(0);
          });
        });

        // ---------- Stack: 3D word drum turns with scroll ----------
        gsap.fromTo(q('.wd-drum'), { rotateX: -20 }, {
          rotateX: 360 - 360 / STACK.length + 20, ease: 'none',
          scrollTrigger: { trigger: '.wd-stack', start: 'top bottom', end: 'bottom top', scrub: 0.8 },
        });

        // ---------- CTA: letters grow up from the baseline ----------
        const cta = new SplitText(q('.wd-cta-title'), { type: 'chars', charsClass: 'wd-char' });
        splits.push(cta);
        gsap.fromTo(cta.chars, { scaleY: 0.05, yPercent: 40, transformOrigin: '50% 100%' }, {
          scaleY: 1, yPercent: 0, stagger: 0.05, ease: 'none',
          scrollTrigger: { trigger: '.wd-cta', start: 'top 85%', end: 'top 20%', scrub: true },
        });

        // Section headings rise line by line out of a mask
        q('.wd-split').forEach((el) => {
          const sp = new SplitText(el, { type: 'lines', mask: 'lines' });
          splits.push(sp);
          gsap.from(sp.lines, {
            yPercent: 115, rotate: 3, transformOrigin: '0% 100%', stagger: 0.1, duration: 1.2, ease: 'expo.out',
            scrollTrigger: { trigger: el, start: 'top 82%' },
          });
        });

        // Generic reveals
        q('.wd-rise').forEach((el) => {
          gsap.from(el, { y: 50, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
        });

        // ---------- Page-wide: background colour morphs from section to section ----------
        if (!bg) q('[data-bg]').forEach((sec) => {
          const set = () => gsap.to(root, { backgroundColor: sec.dataset.bg, duration: 0.9, ease: 'power2.out', overwrite: 'auto' });
          ScrollTrigger.create({ trigger: sec, start: 'top 55%', end: 'bottom 55%', onEnter: set, onEnterBack: set });
        });

        // Header hides on the way down and returns on the way up; progress bar along the top
        const header = root.querySelector('.wd-header') as HTMLElement;
        const progress = root.querySelector('.wd-progress') as HTMLElement;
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
      hero?.destroy();
      devices?.destroy();
      cardScenes.forEach((c) => c.destroy());
      bg?.destroy();
      glMedia?.destroy();
      mediaRef.current = null;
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

  const ringC = 2 * Math.PI * 52;
  const label = 'mb-6 text-xs font-semibold uppercase tracking-[0.2em] md:text-sm';

  return (
    <div ref={rootRef} className="wd-root relative w-full overflow-x-clip bg-[#FCEBE0] font-poppins text-[#19183A]">
      <Cursor />
      <div ref={bgHost} aria-hidden className="pointer-events-none fixed inset-0 z-0" />
      <div ref={mediaHost} aria-hidden className="pointer-events-none fixed inset-0 z-[60]" />

      {/* Preloader */}
      <div className="wd-pre fixed inset-0 z-[150] bg-[#19183A] p-6 text-[#FFFFFF] md:p-10" style={{ clipPath: 'inset(0% 0% 0% 0%)' }}>
        <div className="wd-pre-inner flex h-full flex-col justify-between">
          <div className="flex items-center justify-between text-sm">
            <span className="text-lg font-semibold">Obsidian<span className="font-serif font-normal italic">Six</span></span>
            <span className="opacity-60">Website development</span>
          </div>
          <div>
            <div className="mb-6 h-px w-full bg-white/15">
              <div className="wd-pre-bar h-px origin-left scale-x-0 bg-brand-grad" />
            </div>
            <div className="flex items-end justify-between gap-6">
              <p className="max-w-xs text-sm opacity-60">Loading a website that loads fast.</p>
              <span className="wd-pre-count text-[22vw] font-semibold leading-[0.8] tracking-[-0.06em] md:text-[12vw]">000</span>
            </div>
          </div>
        </div>
      </div>

      {/* Header */}
      <div className="wd-progress fixed left-0 top-0 z-[120] h-[3px] w-full origin-left scale-x-0 bg-brand-grad" />
      <header className="wd-header fixed inset-x-0 top-0 z-[110] flex items-center justify-between px-6 py-5 text-white mix-blend-difference md:px-10">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          Obsidian<span className="font-serif font-normal italic">Six</span>
        </Link>
        <nav className="hidden items-center gap-5 text-[13px] xl:flex xl:gap-7">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="wd-navlink">{n.label}</Link>
          ))}
          <span className="wd-navlink is-active">Website</span>
          <a href={MAIL} className="wd-navlink">Contact</a>
        </nav>
        <button type="button" className="text-sm font-semibold xl:hidden" onClick={() => setMenuOpen(true)}>Menu</button>
      </header>

      {/* Mobile menu */}
      <div className={`fixed inset-0 z-[130] flex flex-col justify-between bg-[#19183A] p-6 text-[#FFFFFF] transition-[clip-path] duration-700 ease-[cubic-bezier(0.7,0,0.2,1)] xl:hidden ${menuOpen ? '[clip-path:inset(0_0_0_0)]' : 'pointer-events-none [clip-path:inset(0_0_100%_0)]'}`}>
        <div className="flex items-center justify-between">
          <span className="text-lg font-semibold">Obsidian<span className="font-serif font-normal italic">Six</span></span>
          <button type="button" className="text-sm font-semibold" onClick={() => setMenuOpen(false)}>Close</button>
        </div>
        <nav className="flex flex-col gap-2 text-[2.1rem] font-semibold leading-tight tracking-tight md:text-5xl">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} onClick={() => setMenuOpen(false)}>{n.label}</Link>
          ))}
          <span className="font-serif font-normal italic text-[#0070B8]">Website</span>
        </nav>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm opacity-70">
          {[['Services', '.wd-services'], ['Formats', '.wd-showcase'], ['Process', '.wd-proc'], ['Contact', '.wd-cta']].map(([l, s]) => (
            <button key={s} type="button" onClick={() => goTo(s)}>{l}</button>
          ))}
        </div>
      </div>

      <main className="relative z-[1]">
        {/* 1 — Hero */}
        <section data-bg="#FCEBE0" className="wd-hero relative h-[100svh] overflow-hidden">
          <div ref={heroMount} className="absolute inset-0" aria-hidden />
          <div className="pointer-events-none relative z-10 flex h-full flex-col justify-end px-6 pb-8 md:px-10 md:pb-12">
            <div className="wd-hero-out"><p className="wd-hero-fade mb-4 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#052D69] md:text-sm">
              <span className="h-2 w-2 rounded-full bg-brand-grad" /> Website design &amp; development
            </p></div>
            <h1 className="text-[17vw] font-semibold leading-[0.9] tracking-[-0.05em] md:text-[9.2vw]">
              <span className="wd-hl block">Websites</span>
              <span className="wd-hl block">that <span className="font-serif font-normal italic tracking-[-0.03em] text-[#0070B8]">move</span></span>
              <span className="wd-hl block">people.</span>
            </h1>
            <div className="wd-hero-out mt-8 flex flex-col gap-6 md:mt-10 md:flex-row md:items-end md:justify-between">
              <p className="wd-hero-fade max-w-md text-base leading-relaxed text-[#19183A]/75 md:text-lg">
                We design and build fast, accessible websites in Next.js, with motion that makes people stay a little longer.
              </p>
              <div className="wd-hero-fade hidden items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#052D69] md:flex">
                <span className="relative block h-10 w-6 rounded-full border border-[#052D69]/40">
                  <span className="wd-scroll-dot absolute left-1/2 top-2 h-2 w-1 -translate-x-1/2 rounded-full bg-brand-grad" />
                </span>
                Scroll to build
              </div>
            </div>
          </div>
          <div className="wd-hero-cap pointer-events-none absolute inset-x-0 top-1/2 z-10 -translate-y-1/2 px-6 text-center text-[8.6vw] font-semibold leading-[1.05] tracking-[-0.045em] md:text-[5.6vw]">
            <span className="block overflow-hidden"><span className="wd-hero-cap-line block">Scattered ideas in.</span></span>
            <span className="block overflow-hidden"><span className="wd-hero-cap-line block font-serif font-normal italic text-[#0070B8]">One clear website out.</span></span>
          </div>
        </section>

        {/* 2 — Statement */}
        <section data-bg="#FCEBE0" data-pattern="1" className="wd-statement relative px-6 py-[22vh] md:px-10">
          <p className={`${label} text-[#052D69]`}>(01) What we do</p>
          <p className="text-[10vw] font-semibold leading-[1.1] tracking-[-0.045em] md:text-[6vw]">
            <span className="wd-ink">We design and build websites</span>{' '}
            <span className="wd-pill" data-w="1.9em"><img src={mock.cart} alt="" data-gl /></span>{' '}
            <span className="wd-ink">that load fast, read clearly</span>{' '}
            <span className="wd-pill" data-w="1.9em"><img src={mock.grid} alt="" data-gl /></span>{' '}
            <span className="wd-ink">and feel</span>{' '}
            <span className="font-serif font-normal italic text-[#0070B8]">alive</span>{' '}
            <span className="wd-pill" data-w="1.9em"><img src={mock.orb} alt="" data-gl /></span>{' '}
            <span className="wd-ink">in every scroll.</span>
          </p>
          <div className="mt-16 grid gap-8 md:mt-24 md:grid-cols-3">
            {[
              ['Design', 'Wireframes, UI and motion in Figma, signed off with you before any code.'],
              ['Build', 'Next.js and React, typed and tested, with a CMS you can edit yourself.'],
              ['Launch & grow', 'Speed, SEO and analytics checked on real devices, then monthly care.'],
            ].map(([t, b]) => (
              <div key={t} className="wd-rise border-t border-[#19183A]/15 pt-6">
                <h3 className="mb-2 text-xl font-semibold">{t}</h3>
                <p className="text-[#19183A]/70">{b}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 3 — Services: a camera journey past six cards, pinned */}
        <section data-bg="#052D69" data-pattern="2" className="wd-services relative h-[100svh] overflow-hidden text-white">
          <div ref={svcMount} className="absolute inset-0" aria-hidden data-cursor="Drag" />
          <div className="wd-svc-head pointer-events-none relative z-10 px-6 pt-20 md:px-10 md:pt-28">
            <p className={`${label} text-[#0070B8]`}>(02) Services</p>
            <h2 className="wd-services-title max-w-[16ch] text-[9vw] font-semibold leading-[0.95] tracking-[-0.045em] md:text-[3.6vw]">
              {['Everything', 'a', 'modern', 'website'].map((w) => (
                <span key={w} className="inline-block overflow-hidden pb-[0.08em] align-bottom"><span className="wd-word inline-block">{w}&nbsp;</span></span>
              ))}
              <span className="inline-block overflow-hidden pb-[0.08em] align-bottom"><span className="wd-word inline-block font-serif font-normal italic text-[#0070B8]">needs.</span></span>
            </h2>
          </div>
          <div className="wd-svc-foot pointer-events-none absolute inset-x-0 bottom-0 z-10 grid gap-3 px-6 pb-7 md:grid-cols-[1.1fr_1fr_auto] md:items-end md:gap-12 md:px-10 md:pb-10">
            <Swap text={SERVICES[svc].title} className="text-[7vw] font-semibold leading-none tracking-[-0.03em] md:text-[2.8vw]" />
            <p key={svc} className="wd-fade-up hidden max-w-md text-base leading-relaxed text-white/70 md:block">{SERVICES[svc].body}</p>
            <div className="flex items-center gap-4">
              <span className="text-sm font-semibold tabular-nums text-[#0070B8]">0{svc + 1}</span>
              <div className="h-[2px] w-32 bg-white/15 md:w-40"><div className="wd-svc-bar h-full origin-left scale-x-0 bg-brand-grad" /></div>
              <span className="text-sm font-semibold text-white/50">0{SERVICES.length}</span>
            </div>
          </div>
          <p className="wd-svc-hint pointer-events-none absolute right-10 top-28 z-10 hidden items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-white/55 md:flex">
            Scroll or drag to travel <span className="block h-px w-10 bg-brand-grad" />
          </p>
          <ul className="sr-only">{SERVICES.map((sv) => <li key={sv.title}>{sv.title}: {sv.body}</li>)}</ul>
        </section>

        {/* 4 — Formats: a dealer's fan of 3D cards */}
        <section data-bg="#FCEBE0" data-pattern="4" className="wd-showcase relative h-[100svh] overflow-hidden">
          <div className="wd-show-bg pointer-events-none absolute left-0 top-[58%] -translate-y-1/2 whitespace-nowrap text-[30vw] font-semibold leading-none tracking-[-0.06em] text-transparent [-webkit-text-stroke:1.5px_rgba(25,24,58,0.08)]">
            Every format · Every screen · Every format
          </div>
          <div ref={fmtMount} className="absolute inset-x-0 bottom-0 top-[30%] md:top-[24%]" aria-hidden data-cursor="Format" />
          <div className="pointer-events-none relative z-10 flex flex-col gap-6 px-6 pt-24 md:flex-row md:items-end md:justify-between md:px-10 md:pt-24">
            <div>
              <p className={`${label} text-[#052D69]`}>(03) Formats</p>
              <h2 className="wd-split text-[9vw] font-semibold leading-[0.95] tracking-[-0.045em] md:text-[3.8vw]">
                Built for every kind <span className="font-serif font-normal italic text-[#0070B8]">of business.</span>
              </h2>
            </div>
            <div className="w-56">
              <Swap text={SHOWCASE[fmt].title} className="text-lg font-semibold" />
              <div className="mt-2 flex items-center gap-3">
                <span className="text-xs font-semibold tabular-nums">0{fmt + 1}</span>
                <div className="h-[2px] flex-1 bg-[#19183A]/10"><div className="wd-track-bar h-full origin-left scale-x-0 bg-brand-grad" /></div>
                <span className="text-xs font-semibold text-[#19183A]/50">0{SHOWCASE.length}</span>
              </div>
            </div>
          </div>
          <ul className="sr-only">{SHOWCASE.map((f) => <li key={f.title}>{f.title}: {f.body}</li>)}</ul>
        </section>

        {/* 5 — Performance: pinned, scrubbed with the scroll */}
        <section data-bg="#FCEBE0" data-pattern="3" className="wd-perf relative flex h-[100svh] items-center overflow-hidden px-5 md:px-10">
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden>
            <span className="wd-perf-100 block select-none text-[62vw] font-semibold leading-none tracking-[-0.08em] text-transparent [-webkit-text-stroke:2px_rgba(12,206,107,0.24)] md:text-[40vw]">100</span>
          </div>
          <div className="wd-perf-inner relative mx-auto w-full max-w-6xl">
            <div className="mb-6 flex flex-col gap-3 md:mb-12 md:flex-row md:items-end md:justify-between md:gap-10">
              <div>
                <p className={`${label} text-[#052D69]`}>(04) Performance</p>
                <h2 className="wd-perf-big text-[12vw] font-semibold leading-[0.95] tracking-[-0.05em] md:text-[6.4vw]">
                  Fast is a <span className="font-serif font-normal italic text-[#0070B8]">feature.</span>
                </h2>
              </div>
              <p className="wd-perf-copy max-w-sm text-sm text-[#19183A]/70 md:pb-3 md:text-lg">
                Every site we launch is built to these Lighthouse and Core Web Vitals targets, checked on real phones, not just a fast laptop.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-6">
              {SCORES.map((s) => (
                <div key={s} data-tilt className="wd-perf-card flex flex-col items-center rounded-[1.75rem] bg-[#FFFFFF] p-4 shadow-[0_20px_40px_-28px_rgba(25,24,58,0.5)] md:p-8">
                  <div className="relative h-20 w-20 md:h-36 md:w-36">
                    <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                      <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(12,206,107,0.15)" strokeWidth="8" />
                      <circle className="wd-ring-arc" cx="60" cy="60" r="52" fill="none" stroke="#0cce6b" strokeWidth="8" strokeLinecap="round" strokeDasharray={ringC} strokeDashoffset={ringC} />
                    </svg>
                    <span className="wd-ring-num absolute inset-0 flex items-center justify-center text-2xl font-semibold tabular-nums text-[#0a8a48] md:text-4xl">0</span>
                  </div>
                  <span className="mt-2 text-center text-xs font-semibold md:mt-4 md:text-base">{s}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 md:mt-6 md:grid-cols-4 md:gap-6">
              {VITALS.map((v) => (
                <div key={v.k} data-tilt className="wd-vital-card rounded-[1.5rem] border border-[#19183A]/10 bg-white p-4 md:p-6">
                  <div className="mb-3 flex items-baseline justify-between md:mb-4">
                    <span className="text-xs font-semibold text-[#052D69] md:text-sm">{v.k}</span>
                    <span className="text-lg font-semibold md:text-2xl">{v.v}</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#19183A]/10">
                    <div className="wd-vital-bar h-full w-full origin-left scale-x-0 rounded-full bg-gradient-to-r from-[#0070B8] to-[#A39CB8]" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6 — Responsive: pinned 3D devices */}
        <section data-bg="#19183A" data-pattern="4" className="wd-resp relative h-[100svh] overflow-hidden text-white">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_55%_at_65%_60%,rgba(8,109,221,0.32),transparent_70%)]" />
          <div ref={devicesMount} className="absolute inset-x-0 bottom-0 top-[34%] md:inset-y-0 md:left-[28%] md:right-0" aria-hidden />
          <div className="wd-resp-copy relative z-10 flex h-full max-w-md flex-col justify-start px-6 pt-24 md:justify-center md:px-10 md:pt-0">
            <p className={`${label} text-[#0070B8]`}>(05) Responsive</p>
            <h2 className="wd-split mb-5 text-[11vw] font-semibold leading-[0.92] tracking-[-0.045em] md:text-[4.6vw]">
              One site. <span className="font-serif font-normal italic text-[#A39CB8]">Every screen.</span>
            </h2>
            <p className="mb-8 hidden text-white/70 md:block">Layouts are designed for each breakpoint, not squeezed. Text, images and motion are tuned for the screen in your hand.</p>
            <ul className="flex gap-2 md:flex-col md:gap-3">
              {DEVICES.map((d, i) => (
                <li key={d.name} className={`flex items-center justify-between gap-6 rounded-full border px-4 py-2 text-sm transition-all duration-500 md:px-5 md:py-3 ${device === i ? 'border-[#0070B8] bg-brand-grad text-white' : 'border-white/20 text-white/75'}`}>
                  <span className="font-semibold">{d.name}</span>
                  <span className="hidden opacity-70 md:inline">{d.size}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 7 — Process: a deck of step cards in depth */}
        <section data-bg="#FCEBE0" data-pattern="1" className="wd-proc relative h-[100svh] overflow-hidden">
          <div ref={procMount} className="absolute inset-x-0 bottom-0 top-[36%] md:inset-y-0 md:left-[34%] md:right-0" aria-hidden data-cursor="Step" />
          <div className="pointer-events-none relative z-10 flex h-full flex-col px-6 pt-24 md:w-[38%] md:justify-center md:px-10 md:pt-0">
            <p className={`${label} text-[#052D69]`}>(06) Process</p>
            <h2 className="wd-split mb-6 text-[11vw] font-semibold leading-[0.92] tracking-[-0.045em] md:mb-8 md:text-[4.2vw]">
              Seven weeks, <span className="font-serif font-normal italic text-[#0070B8]">zero guesswork.</span>
            </h2>
            <div className="flex items-end gap-4">
              <div className="h-[16vw] overflow-hidden text-[16vw] font-semibold leading-none tracking-[-0.06em] md:h-[7vw] md:text-[7vw]">
                <div className="transition-transform duration-700 ease-[cubic-bezier(0.7,0,0.2,1)]" style={{ transform: `translateY(-${(step * 100) / PROCESS.length}%)` }}>
                  {PROCESS.map((_, i) => <div key={i} className="h-[16vw] md:h-[7vw]">0{i + 1}</div>)}
                </div>
              </div>
              <div className="pb-2">
                <Swap text={PROCESS[step].weeks} className="text-sm font-semibold text-[#052D69]" />
                <Swap text={PROCESS[step].title} className="text-2xl font-semibold md:text-3xl" />
              </div>
            </div>
            <div className="mt-6 h-[2px] w-48 bg-[#19183A]/10"><div className="wd-proc-bar h-full origin-left scale-x-0 bg-brand-grad" /></div>
          </div>
          <ol className="sr-only">{PROCESS.map((pr) => <li key={pr.title}>{pr.weeks}, {pr.title}: {pr.body}</li>)}</ol>
        </section>

        {/* 8 — Stack: word drum */}
        <section data-bg="#E7F5FD" data-pattern="2" className="wd-stack relative bg-brand-light overflow-hidden px-6 py-[16vh] md:px-10">
          <div className="mx-auto grid max-w-6xl items-center gap-10 md:grid-cols-2">
            <div className="wd-rise">
              <p className={`${label} text-[#19183A]`}>(07) Stack</p>
              <h2 className="wd-split mb-5 text-[11vw] font-semibold leading-[0.92] tracking-[-0.045em] md:text-[4.6vw]">
                Modern tools. <span className="bg-brand-grad bg-clip-text font-serif font-normal italic text-transparent">No lock-in.</span>
              </h2>
              <p className="max-w-md text-lg text-[#19183A]/80">You own the code and the content. We pick tools your team can hire for and keep running after launch.</p>
            </div>
            <div className="relative h-[44vh] [perspective:1200px] [mask-image:linear-gradient(to_bottom,transparent,black_28%,black_72%,transparent)]">
              <div className="wd-drum absolute inset-0 [transform-style:preserve-3d]">
                {STACK.map((s, i) => (
                  <div
                    key={s}
                    className="absolute inset-x-0 top-1/2 -mt-[0.6em] text-center text-[12vw] font-semibold leading-[1.2] tracking-[-0.04em] [backface-visibility:hidden] md:text-[5.4vw]"
                    style={{ transform: `rotateX(${(-360 / STACK.length) * i}deg) translateZ(2.4em)` }}
                  >
                    <span className={i % 3 === 1 ? 'bg-brand-grad bg-clip-text font-serif font-normal italic text-transparent' : ''}>{s}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <CaseStudies current="/website-development" />

        {/* 9 — CTA + footer */}
        <section data-bg="#052D69" data-pattern="2" className="wd-cta relative flex min-h-[100svh] flex-col justify-between px-6 pb-8 pt-[18vh] text-white md:px-10">
          <div>
            <p className={`${label} text-[#0070B8]`}>(08) Have a project in mind?</p>
            <h2 className="wd-cta-title text-[21vw] font-semibold leading-[0.85] tracking-[-0.06em] md:text-[14vw]">Let&apos;s build.</h2>
            <div className="mt-12 flex flex-col items-start gap-8 md:flex-row md:items-center md:justify-between">
              <p className="max-w-md text-lg text-white/75">Tell us about your project. You will get a reply within one working day with next steps and a rough timeline.</p>
              <a href={MAIL} data-magnetic data-cursor="Hello" className="flex h-40 w-40 items-center justify-center rounded-full bg-brand-grad text-center text-base font-semibold text-white transition-colors hover:bg-white hover:bg-none hover:text-[#19183A] md:h-48 md:w-48 md:text-lg">
                Start a<br />project →
              </a>
            </div>
          </div>
          <footer className="mt-20 flex flex-col gap-6 border-t border-white/15 pt-6 text-sm text-white/65 md:flex-row md:items-center md:justify-between">
            <span>© {new Date().getFullYear()} Obsidian Six</span>
            <div className="flex flex-wrap gap-6">
              {NAV.map((n) => <Link key={n.href} href={n.href} className="wd-navlink hover:text-white">{n.label}</Link>)}
              <a href="mailto:info@obsidiansix.com" className="wd-navlink hover:text-white">info@obsidiansix.com</a>
            </div>
            <button type="button" className="wd-navlink text-left hover:text-white" onClick={() => goTo('.wd-hero')}>Back to top ↑</button>
          </footer>
        </section>
      </main>
    </div>
  );
}
