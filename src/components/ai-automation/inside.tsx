'use client';

import { useRef, useState, type CSSProperties } from 'react';
import { seg, useSectionScroll } from '../branding/work/use-progress';
import { LANES, STEPS } from './ai-data';
import { SERIF, TITLE } from './parts';

// How it works: what starts each automation, what it does, what comes out. Then how we build one,
// shown as a building that gains a lit floor with every step.
export default function Inside() {
  const lanes = useRef<HTMLDivElement>(null);
  const build = useRef<HTMLDivElement>(null);
  const [floor, setFloor] = useState(0);
  useSectionScroll(lanes, () => {
    lanes.current!.querySelectorAll<HTMLElement>('.ai-lane').forEach((l) => {
      const t = seg(l.getBoundingClientRect().top, window.innerHeight * 0.9, window.innerHeight * 0.35);
      l.style.setProperty('--t', t.toFixed(3));
      l.querySelectorAll('.ai-stepbox').forEach((b, i) => b.classList.toggle('is-on', t > 0.1 + i * 0.35));
    });
  });
  useSectionScroll(build, () => {
    let n = 0;
    build.current!.querySelectorAll<HTMLElement>('.ai-bstep').forEach((s, i) => {
      if (s.getBoundingClientRect().top < window.innerHeight * 0.62) n = i + 1;
    });
    setFloor(n);
  });
  return (
    <>
      <section id="inside" className="bg-[#E7F5FD] px-5 py-[16vh] text-[#19183A] md:px-10">
        <h2 className={`ai-split max-w-[18ch] ${TITLE} text-[9.4vw] md:text-[5.4vw]`}>What happens when <span className={`${SERIF} text-[#0070B8]`}>nobody is looking.</span></h2>
        <div ref={lanes} className="mt-14 space-y-12 md:mt-20 md:space-y-8">
          {LANES.map((l) => (
            <div key={l.id} className="ai-lane" style={{ '--c': l.color } as CSSProperties}>
              <h3 className="ai-lines mb-3 text-lg font-bold" style={{ color: l.color }}>{l.name}</h3>
              <ol className="ai-lane-row">
                {l.steps.map((s) => <li key={s} className="ai-stepbox"><span className="ai-lines block">{s}</span></li>)}
              </ol>
            </div>
          ))}
        </div>
      </section>
      <div ref={build} className="bg-brand-dark px-5 py-[16vh] text-white md:px-10">
        <h2 className={`ai-split ${TITLE} text-[9.4vw] md:text-[5.4vw]`}>How we build <span className={`${SERIF} text-[#4FB2EA]`}>yours.</span></h2>
        <div className="mt-10 grid grid-cols-[4.5rem_1fr] gap-6 md:mt-4 md:grid-cols-2 md:gap-[6vw]">
          <div>
            <div className="sticky top-[30vh] flex flex-col-reverse items-center md:top-[22vh]" aria-hidden>
              <div className="h-1.5 w-full bg-[#4FB2EA] md:w-[22rem]" />
              {STEPS.map((s, i) => (
                <div key={s.title} className={`ai-floor ${i < floor ? 'is-on' : ''}`}>
                  {Array.from({ length: 5 }, (_, k) => <i key={k} style={{ transitionDelay: `${0.35 + ((k * 3) % 5) * 0.09}s` }} />)}
                </div>
              ))}
            </div>
          </div>
          <ol>
            {STEPS.map((s, i) => (
              <li key={s.title} className={`ai-bstep flex min-h-[46vh] flex-col justify-center transition-opacity duration-500 md:min-h-[62vh] ${i < floor ? 'opacity-100' : 'opacity-60'}`}>
                <h3 className="ai-split max-w-[16ch] text-2xl font-bold leading-tight md:text-[2.8vw]">{s.title}</h3>
                <p className="ai-read mt-3 max-w-md leading-relaxed text-white/85 md:text-lg">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </>
  );
}
