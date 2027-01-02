'use client';

import { useRef, useState } from 'react';
import { clamp01, useSectionScroll } from '../branding/work/use-progress';
import { LEAD } from './ai-data';
import Act, { Bit } from './act';
import { createWatchScene } from './watch-scene';
import { Rules, Slats } from './sales-parts';
import { Demo, Pic, SERIF, TITLE, toStep, Words } from './parts';

const SAY = 'text-[9vw] md:text-[4.2vw]';
const READ = ['New', '', 'Called', 'Day 3', 'Paid'];

// One enquiry travels along the rail from arrival to payment; a clock runs until someone calls
export default function Business() {
  const ref = useRef<HTMLDivElement>(null);
  const clock = useRef<HTMLSpanElement>(null);
  const ticket = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  useSectionScroll(ref, ({ scrolled, height, vh }) => {
    const raw = clamp01(scrolled / (height - vh));
    const f = toStep(raw, LEAD.length);
    setStep(Math.round(f));
    // The clock follows the scroll itself, so it keeps running while the screen rests
    const left = Math.round(900 - clamp01((raw * LEAD.length - 0.9) / 1.2) * 690);
    clock.current!.textContent = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
    const at = f / (LEAD.length - 1);
    fill.current!.style.transform = `scaleX(${at})`;
    ticket.current!.style.left = `${at * 100}%`;
    ref.current!.querySelectorAll<HTMLElement>('.ai-slide').forEach((el, i) => {
      const d = i - f;
      const away = Math.min(1, Math.abs(d));
      el.style.opacity = String(clamp01(1 - away * (d < 0 ? 2.2 : 1.3)));
      el.style.transform = `perspective(1400px) translate3d(${(d * (d < 0 ? 24 : 70)).toFixed(2)}%, 0, ${(-away * 260).toFixed(1)}px) rotateY(${(-d * 42).toFixed(2)}deg)`;
    });
  });
  const s = LEAD[step];
  return (
    <>
      <Act id="business" bg="#1F49E0" place="top" shade={false} height="520vh" create={createWatchScene} lines={[
        { at: [0, 0.18], node: <><h2 className={`${TITLE} text-[8.8vw] md:text-[6.1vw]`}><Bit>Business</Bit><Bit>development</Bit></h2><p className="max-w-xl text-lg font-medium leading-snug md:text-2xl"><Bit>Leads from ads, your website and referrals.</Bit></p></> },
        { at: [0.26, 0.45], node: <p className={`${TITLE} ${SAY}`}><Bit>All land</Bit><Bit className={`${SERIF} text-[#FFDD57]`}>in one place.</Bit></p> },
        { at: [0.51, 0.74], node: <p className={`${TITLE} ${SAY}`}><Bit>A call, an owner</Bit><Bit className={`${SERIF} text-[#FFDD57]`}>and a next step.</Bit></p> },
        { at: [0.8, 1], node: <p className={`${TITLE} ${SAY}`}><Bit>Nobody called?</Bit><Bit className={`${SERIF} text-[#FFDD57]`}>It tells you.</Bit></p> },
      ]} />
      <div ref={ref} className="relative h-[500vh] bg-[#1F49E0] text-white">
        <div className="sticky top-0 flex h-[100svh] flex-col overflow-hidden px-5 pb-6 pt-20 md:px-10 md:pb-12 md:pt-24">
          <div className="relative mx-6 mb-8 md:mx-[6vw] md:mb-14" aria-hidden>
            <div className="h-[3px] bg-white/25"><div ref={fill} className="h-full origin-left scale-x-0 bg-[#FFDD57]" /></div>
            {LEAD.map((l, i) => (
              <span key={l.stage} className={`absolute top-5 hidden -translate-x-1/2 whitespace-nowrap text-sm transition-colors duration-300 md:block ${i <= step ? 'text-white' : 'text-white/70'} ${i === step ? 'font-semibold' : ''}`} style={{ left: `${(i / (LEAD.length - 1)) * 100}%` }}>{l.stage}</span>
            ))}
            <div ref={ticket} className="ai-ticket absolute left-0 top-0" />
          </div>
          <div className="flex min-h-0 flex-1 flex-col-reverse justify-end gap-6 md:grid md:grid-cols-[38%_1fr] md:items-center md:gap-[4vw]">
            <div aria-hidden>
              <p className={`${TITLE} whitespace-nowrap text-[14vw] text-[#FFDD57] md:text-[7vw]`}>
                <span ref={clock} className={step === 1 ? 'tabular-nums' : 'hidden'}>15:00</span>
                {step !== 1 && <span key={step} className="br-fade-up block">{READ[step]}</span>}
              </p>
              <div key={step} className="mt-2 min-h-[9rem] md:mt-6">
                <h3 className="text-2xl font-bold leading-tight md:text-[2.3vw]"><Words>{s.title}</Words></h3>
                <p className="mt-3 max-w-md leading-relaxed md:text-lg"><Words soft delay={180}>{s.body}</Words></p>
              </div>
            </div>
            <div className="relative h-[40svh] shrink-0 md:h-full" aria-hidden>
              {LEAD.map((l) => (
                <div key={l.stage} className="ai-slide absolute inset-0 flex items-center justify-center">
                  <Pic name={l.src} className={`ai-shot ${l.phone ? 'h-full max-h-[64svh] w-auto !rounded-[1.4rem]' : 'max-h-full w-full object-contain md:w-auto'}`} />
                </div>
              ))}
            </div>
          </div>
          <ol className="sr-only">{LEAD.map((l) => <li key={l.stage}>{l.stage}: {l.title}. {l.body}</li>)}</ol>
        </div>
      </div>
      <Slats />
      <Rules />
      <div className="bg-[#12141D] px-5 pb-[14vh] pt-[6vh] text-white md:px-10">
        <Demo id="business" accent="#FFDD57" dark />
      </div>
    </>
  );
}
