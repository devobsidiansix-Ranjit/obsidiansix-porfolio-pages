'use client';

import { useRef, useState } from 'react';
import { clamp01, useSectionScroll } from '../branding/work/use-progress';
import { CHECKS } from './ai-data';
import Act, { Bit } from './act';
import { createClocheScene } from './cloche-scene';
import { RestaurantDay, Truths } from './restaurant-day';
import { Demo, Pic, SERIF, TITLE, toStep, Words } from './parts';

const SAY = 'text-[8.6vw] md:text-[4.2vw]';

// Screens wait in depth. Each one comes forward, gets its stamp, then drops away to reveal the next.
export default function Restaurant() {
  const ref = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  useSectionScroll(ref, ({ scrolled, height, vh }) => {
    const f = toStep(clamp01(scrolled / (height - vh)), CHECKS.length);
    setStep(Math.round(f));
    ref.current!.querySelectorAll<HTMLElement>('.ai-plate').forEach((el, i) => {
      const d = i - f;
      const gone = clamp01(-d);
      el.style.opacity = String(d > 2 ? clamp01(3.2 - d) : 1 - clamp01(gone * 2 - 1));
      el.style.transform = d >= 0
        ? `translate3d(0, ${(-d * 13).toFixed(2)}%, ${(-d * 190).toFixed(1)}px)`
        : `translate3d(0, ${(gone * 95).toFixed(2)}%, ${(gone * 160).toFixed(1)}px) rotateX(${(-gone * 50).toFixed(2)}deg)`;
    });
  });
  const c = CHECKS[step];
  return (
    <>
      <Act id="restaurant" bg="#A3201F" place="bottom" shade={false} height="520vh" create={createClocheScene} lines={[
        { at: [0, 0.2], node: <><h2 className={`${TITLE} whitespace-nowrap text-[9.9vw] md:text-[10.7vw]`}><Bit>Restaurant</Bit></h2><p className="max-w-xl text-lg font-medium leading-snug md:text-2xl"><Bit>Every outlet’s sales, bills and cash, checked each night.</Bit></p></> },
        { at: [0.27, 0.46], node: <p className={`${TITLE} ${SAY}`}><Bit>Every bill meets</Bit><Bit className={`${SERIF} text-[#FFC9A8]`}>its order.</Bit></p> },
        { at: [0.48, 0.7], node: <p className={`${TITLE} ${SAY}`}><Bit>And every bill</Bit><Bit className={`${SERIF} text-[#FFC9A8]`}>before it.</Bit></p> },
        { at: [0.74, 0.89], node: <p className={`${TITLE} ${SAY}`}><Bit>Entered twice.</Bit><Bit className={`${SERIF} text-[#FFC9A8]`}>Stopped once.</Bit></p> },
        { at: [0.91, 1], node: <p className={`${TITLE} text-[6vw] md:text-[3.8vw]`}><Bit>Know tonight what</Bit><Bit>each restaurant</Bit><Bit className={`${SERIF} text-[#FFC9A8]`}>really made.</Bit></p> },
      ]} />
      <RestaurantDay />
      <div ref={ref} className="relative h-[560vh] bg-[#A3201F] text-white">
        <div className="sticky top-0 flex h-[100svh] flex-col-reverse justify-end gap-7 overflow-hidden px-5 pb-4 pt-16 md:grid md:grid-cols-[1fr_58%] md:items-center md:gap-[4vw] md:px-10 md:py-16">
          <div key={step} className="min-h-[19rem]" aria-hidden>
            <h3 className="max-w-[16ch] text-2xl font-bold leading-tight md:text-[2.7vw]"><Words>{c.title}</Words></h3>
            <p className="mt-2 max-w-md leading-relaxed md:mt-5 md:text-lg"><Words soft delay={180}>{c.body}</Words></p>
            <ul className="mt-3 max-w-md text-[15px] leading-snug md:mt-6 md:text-base">{c.list.map((l, i) => <li key={l} className="border-t border-white/35 py-[7px] md:py-2.5"><Words soft delay={320 + i * 90}>{l}</Words></li>)}</ul>
          </div>
          <div className="ai-depth relative h-[36svh] shrink-0 md:h-[72svh]" aria-hidden>
            {CHECKS.map((x, i) => (
              <div key={x.title} className="ai-plate absolute inset-0 flex items-center justify-center" style={{ zIndex: CHECKS.length - i }}>
                <div className="relative">
                  {x.phones
                    ? <div className="flex items-center justify-center gap-3 md:gap-5">{x.phones.map((p, k) => <Pic key={p} name={p} className={`ai-shot w-[27.5vw] !rounded-[0.8rem] md:h-[62svh] md:w-auto md:!rounded-[1.1rem] ${k === 1 ? '' : 'md:h-[54svh]'}`} />)}</div>
                    : <Pic name={x.src!} className="ai-shot w-full md:max-h-[66svh] md:w-auto" />}
                  <span className={`ai-stamp absolute -bottom-4 right-3 md:right-8 ${step === i ? 'is-on' : ''}`}>{x.stamp}</span>
                </div>
              </div>
            ))}
          </div>
          <ol className="sr-only">{CHECKS.map((x) => <li key={x.title}>{x.title}. {x.body} {x.list.join('. ')}.</li>)}</ol>
        </div>
      </div>
      <Truths />
      <div className="bg-[#2A0F0D] px-5 py-[14vh] text-white md:px-10">
        <Demo id="restaurant" accent="#FFC9A8" dark />
      </div>
    </>
  );
}
