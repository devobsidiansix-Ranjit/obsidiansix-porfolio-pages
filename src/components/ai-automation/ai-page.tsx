'use client';

import Link from 'next/link';
import { useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import '../branding/branding.css';
import './ai.css';
import { Cursor } from '../branding/ui';
import { clamp01, seg, useSectionScroll } from '../branding/work/use-progress';
import CaseStudies from '@/components/common/case-studies';
import { FORM, NAV, STOPS, TEL, WHATSAPP } from './ai-data';
import { createCityScene, STOP_AT } from './city-scene';
import { revealText, stackSections } from './motion';
import Hotel from './hotel';
import Restaurant from './restaurant';
import Business from './business';
import Inside from './inside';
import Questions from './questions';

gsap.registerPlugin(ScrollTrigger);

const CHAPTERS = [['Hotel', '#hotel'], ['Restaurant', '#restaurant'], ['Business development', '#business'], ['How it works', '#inside'], ['Questions', '#questions'], ['Contact', '#contact']] as const;

type Lenis = { scrollTo: (y: HTMLElement, o?: object) => void };

export default function AiPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const cityMount = useRef<HTMLDivElement>(null);
  const city = useRef<ReturnType<typeof createCityScene>>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [focus, setFocus] = useState(-1);
  // Without WebGL, or with reduced motion, the hero is one still screen and the chapters follow
  const [still, setStill] = useState(false);

  const goTo = (sel: string) => {
    setMenuOpen(false);
    const el = document.querySelector(sel) as HTMLElement | null;
    if (!el) return;
    const lenis = (window as Window & { __lenis?: Lenis }).__lenis;
    if (lenis) lenis.scrollTo(el, { duration: 2 });
    else el.scrollIntoView({ behavior: 'smooth' });
  };

  useSectionScroll(heroRef, ({ scrolled, height, vh }) => city.current?.setProgress(clamp01(scrolled / Math.max(1, height - vh))));

  useLayoutEffect(() => {
    const root = rootRef.current!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const undo: (() => void)[] = [];
    let ctx: gsap.Context | null = null;
    let cancelled = false;

    Promise.all([document.fonts.load('900 100px "Unbounded"'), document.fonts.load('500 20px "Poppins"')])
      .catch(() => null)
      .then(() => document.fonts.ready)
      .then(() => {
        if (cancelled) return;
        ctx = gsap.context(() => {
          const q = gsap.utils.selector(root);
          const head = root.querySelector('.ai-head') as HTMLElement;
          const door = root.querySelector('.ai-door') as HTMLElement;
          const stops = q('.ai-stop') as HTMLElement[];
          const rise = stops.map((s) => [...s.querySelectorAll<HTMLElement>('h2, p, li, button')]);
          const show = (el: HTMLElement, v: number, y: number) => {
            el.style.opacity = v.toFixed(3);
            el.style.visibility = v > 0.01 ? 'visible' : 'hidden';
            el.style.transform = `translateY(${y.toFixed(1)}px)`;
          };
          let shown = -1;
          // The words follow the camera's own smoothed progress, so they never run ahead of it
          const onFrame = (p: number) => {
            if (Math.abs(p - shown) < 0.0002) return;
            shown = p;
            const gone = seg(p, 0.03, 0.1);
            show(head, 1 - gone, -60 * gone);
            stops.forEach((el, i) => {
              const a = seg(p, STOP_AT[i][0] - 0.05, STOP_AT[i][0]);
              const b = seg(p, STOP_AT[i][1], STOP_AT[i][1] + 0.05);
              show(el, a * (1 - b), -50 * b);
              // Name, line, facts and button rise one after another
              rise[i].forEach((c, k) => {
                const u = 1 - clamp01(a * 1.9 - k * 0.11);
                c.style.transform = `translateY(${(u * u * 90).toFixed(1)}px)`;
                c.style.opacity = (1 - u).toFixed(3);
              });
            });
            door.style.opacity = seg(p, 0.93, 0.985).toFixed(3);
          };
          const scene = createCityScene(cityMount.current!, { reduced, onFocus: setFocus, onOpen: (i) => goTo(`#${STOPS[i].id}`), onFrame });
          city.current = scene;
          if (!scene || reduced) setStill(true);
          const hero = heroRef.current!.getBoundingClientRect();
          scene?.setProgress(clamp01(-hero.top / Math.max(1, hero.height - innerHeight)));

          gsap.to(q('.ai-night'), { opacity: 0, duration: reduced ? 0.01 : 1.4, ease: 'power2.inOut' });
          if (!reduced) {
            gsap.from(q('.ai-hl'), { yPercent: 115, duration: 1.4, stagger: 0.1, ease: 'expo.out', delay: 0.35 });
            gsap.from(q('.ai-in'), { y: 24, opacity: 0, duration: 1, stagger: 0.08, ease: 'expo.out', delay: 0.8 });
            q('.ai-rise').forEach((el) => {
              gsap.from(el, { y: 50, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 92%' } });
            });
          }

          if (!reduced) undo.push(revealText(root), stackSections(root.querySelector('main') as HTMLElement));

          // Chapter dots: which chapter is on screen, and how far through it
          const dots = q('.ai-dot') as HTMLElement[];
          const rail = root.querySelector('.ai-dots') as HTMLElement;
          const marks = CHAPTERS.map(([, sel]) => root.querySelector(sel) as HTMLElement);
          const onDots = () => {
            const tops = marks.map((m) => m.getBoundingClientRect().top);
            const end = root.getBoundingClientRect().bottom;
            rail.classList.toggle('is-on', tops[0] < innerHeight * 0.5 && tops[tops.length - 1] > innerHeight * 0.5);
            dots.forEach((d, i) => {
              const stop = tops[i + 1] ?? end;
              const k = clamp01((innerHeight * 0.5 - tops[i]) / Math.max(1, stop - tops[i]));
              d.style.setProperty('--k', k.toFixed(3));
              d.toggleAttribute('data-on', k > 0 && k < 1);
            });
          };
          ScrollTrigger.create({ start: 0, end: 'max', onUpdate: onDots, onRefresh: onDots });

          const header = root.querySelector('.ai-header') as HTMLElement;
          const bar = root.querySelector('.ai-progress') as HTMLElement;
          let hidden = false;
          ScrollTrigger.create({
            start: 0, end: 'max',
            onUpdate: (s) => {
              const hide = s.direction === 1 && s.scroll() > 300;
              if (hide !== hidden) {
                hidden = hide;
                gsap.to(header, { yPercent: hide ? -120 : 0, duration: 0.6, ease: 'power3', overwrite: 'auto' });
              }
              bar.style.transform = `scaleX(${s.progress})`;
            },
          });
        }, root);
        ScrollTrigger.refresh();
      });

    return () => {
      cancelled = true;
      undo.forEach((f) => f());
      ctx?.revert();
      city.current?.destroy();
      city.current = null;
    };
  }, []);

  const brand = <>Obsidian<span className="font-serif font-normal italic">Six</span></>;

  return (
    <div ref={rootRef} className="br-root ai-root relative w-full overflow-x-clip bg-[#14132F] font-sans text-[#19183A]">
      <Cursor />
      <div className="ai-progress fixed left-0 top-0 z-[120] h-[3px] w-full origin-left scale-x-0 bg-[#4FB2EA]" />
      <header className="ai-header fixed inset-x-0 top-0 z-[110] flex items-center justify-between px-5 py-5 text-white mix-blend-difference md:px-10">
        <Link href="/" className="text-lg font-semibold tracking-tight">{brand}</Link>
        <nav className="hidden items-center gap-6 text-[13px] xl:flex">
          {NAV.map((n) => <Link key={n.href} href={n.href} className="br-navlink">{n.label}</Link>)}
          <span className="br-navlink is-active">AI</span>
          <a href={FORM} className="br-navlink">Contact</a>
        </nav>
        <button type="button" className="text-sm font-semibold xl:hidden" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}>Menu</button>
      </header>

      <div inert={!menuOpen} className={`fixed inset-0 z-[130] flex flex-col justify-between overflow-y-auto bg-[#19183A] p-6 text-white transition-[clip-path] duration-700 ease-[cubic-bezier(0.7,0,0.2,1)] xl:hidden ${menuOpen ? '[clip-path:inset(0_0_0_0)]' : 'pointer-events-none [clip-path:inset(0_0_100%_0)]'}`}>
        <div className="flex items-center justify-between">
          <span className="text-lg font-semibold">{brand}</span>
          <button type="button" className="text-sm font-semibold" onClick={() => setMenuOpen(false)}>Close</button>
        </div>
        <nav className="my-6 flex flex-col gap-2 text-4xl font-semibold tracking-tight md:text-6xl">
          {NAV.map((n) => <Link key={n.href} href={n.href} onClick={() => setMenuOpen(false)}>{n.label}</Link>)}
          <span className="font-serif font-normal italic text-[#4FB2EA]">AI</span>
        </nav>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/75">
          {CHAPTERS.map(([l, s]) => (
            <button key={s} type="button" onClick={() => goTo(s)}>{l}</button>
          ))}
        </div>
      </div>

      <nav className="ai-dots fixed right-2 top-1/2 z-[100] hidden -translate-y-1/2 flex-col mix-blend-difference md:flex" aria-label="Chapters">
        {CHAPTERS.slice(0, -1).map(([l, s]) => <button key={s} type="button" className="ai-dot" onClick={() => goTo(s)}><span>{l}</span><i /></button>)}
      </nav>

      <main className="relative z-[1]">
        {/* Hero: the night city */}
        <section ref={heroRef} className={`ai-hero relative ${still ? 'h-[100svh]' : 'h-[620vh]'}`}>
          <div className="ai-sky sticky top-0 h-[100svh] overflow-hidden text-white">
            <div ref={cityMount} className="absolute inset-0 touch-pan-y select-none" aria-hidden data-cursor="" />
            <div className="ai-shade pointer-events-none absolute inset-0" aria-hidden />

            <div className="ai-head pointer-events-none absolute inset-0 flex flex-col justify-end px-5 pb-7 md:px-10">
              <h1 className="font-display text-[11.5vw] font-black uppercase leading-[0.95] tracking-[-0.04em] md:text-[min(5.6vw,12vh)]">
                <span className="block overflow-hidden pb-[0.04em]"><span className="ai-hl block">Work that</span></span>
                <span className="block overflow-hidden pb-[0.04em]"><span className="ai-hl block">runs by</span></span>
                <span className="block overflow-hidden pb-[0.14em]"><span className="ai-hl block font-serif font-normal normal-case italic tracking-[-0.03em] text-[#4FB2EA]">itself.</span></span>
              </h1>
              <p className="ai-in mt-3 max-w-md leading-relaxed text-white/85 md:text-lg">
                Working software we have built for hotels, restaurants and sales teams. Open one and press the buttons.
              </p>
              <ul className="ai-index pointer-events-auto mt-7 grid grid-cols-3 gap-3 border-t border-white/25 pt-3 md:mt-9 md:max-w-[44rem]" onPointerLeave={() => city.current?.ask(-1)}>
                {[2, 1, 0].map((i) => (
                  <li key={STOPS[i].id} className="ai-in">
                    <button
                      type="button" data-on={focus === i || undefined} style={{ '--a': STOPS[i].accent } as React.CSSProperties}
                      onPointerEnter={() => city.current?.ask(i)} onFocus={(e) => e.currentTarget.matches(':focus-visible') && city.current?.ask(i)} onBlur={() => city.current?.ask(-1)}
                      onClick={() => goTo(`#${STOPS[i].id}`)}
                    >
                      {STOPS[i].name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {!still && STOPS.map((s) => (
              <div key={s.id} className="ai-stop invisible absolute inset-x-0 bottom-0 px-5 pb-8 opacity-0 md:inset-y-0 md:right-auto md:flex md:w-[43vw] md:flex-col md:justify-center md:px-10 md:pb-0">
                <h2 className="font-display text-[9vw] font-black uppercase leading-[1] tracking-[-0.03em] md:text-[3.9vw]" style={{ color: s.accent }}>{s.name}</h2>
                <p className="mt-3 max-w-md text-lg font-medium leading-snug md:mt-5 md:text-2xl">{s.line}</p>
                <ul className="mt-4 max-w-md text-sm text-white/85 md:mt-7 md:text-base">
                  {s.facts.map((f) => <li key={f} className="border-t border-white/25 py-2.5 md:py-3">{f}</li>)}
                </ul>
                <button type="button" onClick={() => goTo(`#${s.id}`)} className="mt-3 w-fit rounded-full px-6 py-3 text-sm font-semibold text-[#19183A] transition-transform hover:-translate-y-0.5 md:mt-5" style={{ background: s.accent }}>
                  See it working
                </button>
              </div>
            ))}
            <div className="ai-door pointer-events-none absolute inset-0 bg-[#FCEBE0] opacity-0" aria-hidden />
            <div className="ai-night pointer-events-none absolute inset-0 bg-[#0D0C22]" aria-hidden />
          </div>
        </section>

        <Hotel />
        <Restaurant />
        <Business />
        <Inside />
        <Questions />

        <div className="bg-white"><CaseStudies current="/ai-automation" /></div>

        <section id="contact" className="relative flex min-h-[90svh] flex-col justify-between bg-[#FCEBE0] px-5 pb-8 pt-[16vh] md:px-10">
          <div>
            <h2 className="ai-split max-w-[15ch] font-display text-[10.5vw] font-black uppercase leading-[1] tracking-[-0.04em] md:text-[6.4vw]">
              Have a process that should run <span className="font-serif font-normal normal-case italic text-[#0070B8]">by itself?</span>
            </h2>
            <p className="ai-read mt-6 max-w-md text-lg">Tell us what your team does by hand every day.</p>
            <a href={TEL} className="ai-num ai-rise mt-6 block w-fit font-display text-[11vw] font-black leading-[1.1] tracking-[-0.04em] text-[#0070B8] md:text-[7vw]">73893 15616</a>
            <div className="ai-rise mt-6 flex flex-wrap items-center gap-3">
              <a href={WHATSAPP} target="_blank" rel="noreferrer" className="rounded-full bg-[#19183A] px-7 py-4 font-semibold text-white transition-colors hover:bg-[#0070B8]">Message us on WhatsApp</a>
              <a href={FORM} target="_blank" rel="noreferrer" className="rounded-full px-7 py-4 font-semibold ring-1 ring-[#19183A]/40 transition-colors hover:bg-white">Contact form</a>
            </div>
          </div>
          <footer className="mt-20 border-t border-[#19183A]/20 pt-6 text-sm text-[#19183A]/80">
            <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
              <span>© {new Date().getFullYear()} Obsidian Six</span>
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                {NAV.map((n) => <Link key={n.href} href={n.href} className="br-navlink">{n.label}</Link>)}
                <a href="mailto:info@obsidiansix.com" className="br-navlink">info@obsidiansix.com</a>
              </div>
              <button type="button" className="br-navlink text-left" onClick={() => goTo('.ai-hero')}>Back to top ↑</button>
            </div>
            <p className="ai-lines mt-6 text-xs text-[#19183A]/70">Software screens show sample businesses with sample data. Hotel photographs are from Unsplash, for illustration.</p>
          </footer>
        </section>
      </main>
    </div>
  );
}
