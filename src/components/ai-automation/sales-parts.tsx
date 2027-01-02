'use client';

import { useRef, useState } from 'react';
import gsap from 'gsap';
import { RULES, SLATS } from './ai-data';
import { Pic, SERIF, TITLE, useGsap } from './parts';

// Five features as tall slats; the one you point at (or tap) opens
export function Slats() {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(0);
  useGsap(ref, (q) => {
    gsap.from(q('.ai-slat'), { yPercent: 60, rotationX: -50, transformPerspective: 1200, transformOrigin: '50% 100%', opacity: 0, duration: 1.2, stagger: 0.09, ease: 'expo.out', clearProps: 'transform', scrollTrigger: { trigger: q('.ai-slats')[0], start: 'top 80%' } });
  });
  return (
    <div ref={ref} className="bg-[#1F49E0] px-5 pb-[14vh] pt-[8vh] text-white md:px-10">
      <h3 className={`ai-split ${TITLE} text-[8.6vw] md:text-[4.4vw]`}>What it <span className={`${SERIF} text-[#FFDD57]`}>takes care of.</span></h3>
      <div className="ai-slats mt-10 flex flex-col gap-2 md:mt-14 md:h-[min(76svh,46rem)] md:flex-row md:gap-3">
        {SLATS.map((s, i) => (
          <div key={s.title} className="ai-slat" data-on={on === i || undefined} onPointerEnter={(e) => e.pointerType === 'mouse' && setOn(i)}>
            <button type="button" className="ai-slat-tab" aria-expanded={on === i} onClick={() => setOn(i)} onFocus={(e) => e.currentTarget.matches(':focus-visible') && setOn(i)}><span>{s.title}</span></button>
            <div className="ai-slat-in" inert={on !== i}>
              <div className="ai-slat-body">
                <Pic name={s.src} className="h-[24svh] w-full rounded-lg object-cover object-left-top md:h-[58%]" />
                <p className="mt-4 text-lg font-semibold leading-snug md:mt-5 md:text-xl">{s.body}</p>
                <ul className="mt-3 md:grid md:grid-cols-2 md:gap-x-8">{s.list.map((l) => <li key={l} className="border-t border-[#12141D]/20 py-2">{l}</li>)}</ul>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// Small moving pictures for the four rules
const Motif = ({ i }: { i: number }) => (
  <div className={`ai-motif ai-motif-${i}`} aria-hidden>
    {i === 0 && ['Owner', 'Next step', 'Date'].map((t) => <span key={t}>{t}</span>)}
    {i === 1 && <><i /><i /><i /></>}
    {i === 2 && <><i /><b /></>}
    {i === 3 && <><i /><i /></>}
  </div>
);

// Rules stack on top of each other like cards being dealt
export function Rules() {
  const ref = useRef<HTMLDivElement>(null);
  useGsap(ref, (q) => {
    const cards = q('.ai-rule');
    cards.slice(0, -1).forEach((c, i) => {
      gsap.to(c.firstElementChild, { scale: 0.9 + i * 0.012, rotationX: -7, transformPerspective: 1200, transformOrigin: '50% 0%', ease: 'none', scrollTrigger: { trigger: cards[i + 1], start: 'top 72%', end: 'top 18%', scrub: 0.3 } });
    });
  });
  return (
    <div ref={ref} className="bg-[#12141D] px-5 pb-[6vh] pt-[14vh] text-white md:px-10">
      <h3 className={`ai-split mb-[7vh] max-w-[18ch] ${TITLE} text-[8.6vw] md:text-[4.8vw]`}>It notices when <span className={`${SERIF} text-[#FFDD57]`}>nothing happened.</span></h3>
      {RULES.map((r, i) => (
        <div key={r.title} className="ai-rule sticky mb-[12vh]" style={{ top: `calc(11svh + ${i * 16}px)` }}>
          <div className="grid min-h-[62svh] content-between gap-8 rounded-2xl p-6 md:grid-cols-[1.25fr_1fr] md:p-12" style={{ background: r.bg, color: r.ink }}>
            <h4 className={`ai-split ${TITLE} text-[9vw] md:text-[5vw]`}>{r.title}</h4>
            <div className="flex items-center justify-center md:row-span-2"><Motif i={i} /></div>
            <p className="ai-read max-w-lg text-lg font-medium leading-relaxed md:self-end md:text-2xl">{r.body}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
