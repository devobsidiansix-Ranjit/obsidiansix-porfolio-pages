'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { TOUR } from './ai-data';
import { Pic, SERIF, TITLE } from './parts';

const SEC = 6; // seconds per chapter

// A one-minute film made from the real screens: a camera moves over each one while the narration runs.
// It plays while it is on screen; the chapters below seek inside it.
export default function Tour() {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const tl = useRef<gsap.core.Timeline>(null);
  const [at, setAt] = useState({ ch: 0, line: 0 });
  const [playing, setPlaying] = useState(false);
  const wanted = useRef(true); // false once the visitor pauses it

  useLayoutEffect(() => {
    const el = ref.current!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) wanted.current = false;
    let key = '';
    let seen = false;
    const ctx = gsap.context((self) => {
      const shots = self.selector!('.ai-shotbox') as HTMLElement[];
      const bars = self.selector!('.ai-chap i') as HTMLElement[];
      const film = gsap.timeline({
        paused: true, repeat: -1,
        onUpdate() {
          const t = film.time();
          const ch = Math.min(TOUR.length - 1, Math.floor(t / SEC));
          const line = t - ch * SEC > SEC / 2 ? 1 : 0;
          if (`${ch}${line}` !== key) {
            key = `${ch}${line}`;
            setAt({ ch, line });
          }
        },
      });
      shots.forEach((s, i) => {
        const [x, y, z] = TOUR[i].zoom;
        const t0 = i * SEC;
        const im = s.firstElementChild!;
        // Each shot wipes in over the last, drifting from the whole screen to the part being described
        film.fromTo(s, { clipPath: i ? 'inset(0% 0% 0% 100%)' : 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: i ? 0.9 : 0.01, ease: 'expo.inOut' }, Math.max(0, t0 - 0.35))
          .fromTo(im, { scale: 1.02, transformOrigin: `${x}% ${y}%` }, { scale: z, duration: SEC - 1.6, ease: 'power2.inOut' }, t0 + 0.5)
          .fromTo(bars[i], { scaleX: 0 }, { scaleX: 1, duration: SEC, ease: 'none' }, t0);
      });
      film.to({}, { duration: 0.01 }, TOUR.length * SEC - 0.01);
      tl.current = film;
      if (!reduced) {
        gsap.fromTo(frame.current, { rotationX: 32, scale: 0.84, transformPerspective: 1400, transformOrigin: '50% 100%' }, { rotationX: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: frame.current, start: 'top bottom', end: 'top 22%', scrub: 0.4 } });
      }
    }, el);
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      const go = seen && wanted.current;
      tl.current?.paused(!go);
      setPlaying(go);
    }, { threshold: 0.35 });
    io.observe(frame.current!);
    return () => {
      io.disconnect();
      ctx.revert();
    };
  }, []);

  // Keep the current chapter in view on phones, without moving the page
  useEffect(() => {
    const row = ref.current!.querySelector('.ai-chaps') as HTMLElement;
    const b = row.children[at.ch] as HTMLElement;
    row.scrollTo({ left: b.offsetLeft - 20, behavior: 'smooth' });
  }, [at.ch]);

  const play = (on: boolean) => {
    wanted.current = on;
    tl.current?.paused(!on);
    setPlaying(on);
  };
  const shot = TOUR[at.ch];
  return (
    <div ref={ref} className="overflow-hidden bg-[#27091A] px-5 py-[14vh] text-white md:px-10">
      <h3 className={`ai-split ${TITLE} text-[8.6vw] md:text-[4.4vw]`}>See it working <span className={`${SERIF} text-[#F0DCB4]`}>in one minute.</span></h3>
      <div ref={frame} className="relative mt-10 h-[62svh] overflow-hidden rounded-xl bg-[#120309] md:h-[min(80svh,50vw)]">
        {TOUR.map((s) => (
          <div key={s.title} className="ai-shotbox absolute inset-0 overflow-hidden bg-[#3B1023]" aria-hidden>
            <Pic name={s.src} className={`h-full w-full will-change-transform ${s.photo ? 'object-cover' : s.phone ? 'object-contain' : 'object-contain object-top md:object-cover'}`} />
          </div>
        ))}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[58%] bg-gradient-to-t from-[#120309] via-[#120309]/80 to-transparent" aria-hidden />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-5 p-5 md:p-9">
          <p key={`${at.ch}${at.line}`} className="min-h-[5.5rem] max-w-[24ch] text-xl font-semibold leading-snug md:min-h-0 md:max-w-[30ch] md:text-[2.3vw]" aria-hidden>
            {shot.lines[at.line].split(' ').map((w, i) => <span key={i} className="ai-word" style={{ animationDelay: `${i * 55}ms` }}>{w} </span>)}
          </p>
          <button type="button" onClick={() => play(!playing)} className="shrink-0 rounded-full bg-[#F0DCB4] px-6 py-3 text-sm font-semibold text-[#27091A] transition-transform hover:scale-105">{playing ? 'Pause' : 'Play'}</button>
        </div>
      </div>
      <div className="ai-chaps relative mt-5 flex items-start gap-4 overflow-x-auto md:gap-3">
        {TOUR.map((s, i) => (
          <button key={s.title} type="button" aria-current={i === at.ch || undefined} onClick={() => { tl.current?.time(i * SEC + 0.6); play(true); }} className={`ai-chap shrink-0 pb-2 text-left text-sm md:min-w-0 md:flex-1 md:shrink ${i === at.ch ? 'font-semibold text-[#F0DCB4]' : 'text-white/80 hover:text-white'}`}>
            <span className="mb-3 block h-[3px] bg-white/25"><i className="block h-full origin-left scale-x-0 bg-[#F0DCB4]" /></span>
            {s.title}
          </button>
        ))}
      </div>
      <ol className="sr-only">{TOUR.map((s) => <li key={s.title}>{s.title}: {s.lines.join(' ')}</li>)}</ol>
    </div>
  );
}
