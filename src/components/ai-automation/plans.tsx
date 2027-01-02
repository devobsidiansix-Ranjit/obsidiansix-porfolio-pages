'use client';

import { useRef } from 'react';
import gsap from 'gsap';
import { PLANS, WHATSAPP } from './ai-data';
import { SERIF, TITLE, useGsap } from './parts';

const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

export default function Plans() {
  const ref = useRef<HTMLDivElement>(null);
  useGsap(ref, (q) => {
    gsap.from(q('.ai-plan'), { y: 160, rotationY: (i) => (i ? -38 : 38), transformPerspective: 1400, opacity: 0, duration: 1.4, stagger: 0.12, ease: 'expo.out', scrollTrigger: { trigger: q('.ai-plans')[0], start: 'top 78%' } });
    q('.ai-amt').forEach((e) => {
      const v = { n: 0 };
      gsap.to(v, { n: +e.dataset.n!, duration: 1.8, ease: 'power3.out', onUpdate: () => (e.textContent = inr(v.n)), scrollTrigger: { trigger: e, start: 'top 88%' } });
    });
    gsap.from(q('.ai-plan li'), { x: -24, opacity: 0, duration: 0.7, stagger: 0.04, ease: 'power3.out', scrollTrigger: { trigger: q('.ai-plans')[0], start: 'top 45%' } });
  });
  return (
    <div ref={ref} className="bg-[#F3DDD3] px-5 py-[14vh] text-[#27091A] md:px-10">
      <h3 className={`ai-split ${TITLE} text-[8.6vw] md:text-[4.4vw]`}>Two plans, <span className={`${SERIF} text-[#8A2A44]`}>monthly or yearly.</span></h3>
      <div className="ai-plans mt-12 grid gap-5 md:grid-cols-2">
        {PLANS.map((p, i) => (
          <div key={p.name} className={`ai-plan flex flex-col rounded-xl p-6 md:p-10 ${i ? 'bg-[#4B1528] text-white' : 'bg-[#FFFAF6]'}`}>
            <h4 className="ai-lines text-2xl font-bold md:text-3xl">{p.name}</h4>
            <p className="ai-lines mt-2 opacity-85">{p.body}</p>
            <div className={`mt-7 grid grid-cols-2 border-y py-6 ${i ? 'border-white/25' : 'border-[#27091A]/20'}`}>
              {([[p.month, 'per month'], [p.year, 'per year']] as const).map(([n, per], k) => (
                <div key={per} className={k ? `border-l pl-4 md:pl-8 ${i ? 'border-white/25' : 'border-[#27091A]/20'}` : ''}>
                  <p className="ai-amt text-[8.4vw] font-semibold leading-none tracking-tight tabular-nums md:text-[3.3vw]" data-n={n}>{inr(n)}</p>
                  <p className="mt-2 opacity-85">{per}</p>
                  {k === 1 && <p className={`font-semibold ${i ? 'text-[#F0DCB4]' : 'text-[#8A2A44]'}`}>Save {inr(p.month * 12 - p.year)}</p>}
                </div>
              ))}
            </div>
            <ul className="mb-8 mt-3">{p.list.map((l) => <li key={l} className={`border-b py-3 last:border-0 ${i ? 'border-white/20' : 'border-[#27091A]/15'}`}>{l}</li>)}</ul>
            <a href={`${WHATSAPP}?text=${encodeURIComponent(`Hello, I want to know more about the ${p.name} plan for my hotel.`)}`} target="_blank" rel="noreferrer" className={`mt-auto rounded-full px-6 py-4 text-center font-semibold transition-transform hover:-translate-y-1 ${i ? 'bg-[#F0DCB4] text-[#27091A]' : 'bg-[#4B1528] text-white'}`}>Ask on WhatsApp</a>
          </div>
        ))}
      </div>
      <p className="ai-read mt-7 max-w-2xl md:text-lg">Pay yearly on either plan and you also get priority WhatsApp support and a 30-minute review call every month.</p>
    </div>
  );
}
