'use client';

import { useRef } from 'react';
import gsap from 'gsap';
import { Pic, SERIF, TITLE, useGsap } from './parts';

// The arched window grows until the guest's view fills the screen; then the owner's view flies in over it.
// at: where each screen comes to rest, in % of the stage, and how wide it is (desktop, phone)
const SCREENS = [
  { src: 'hotel/frontdesk', cls: 'left-[-4%] top-[7%] w-[56%] md:left-[3%] md:top-[8%] md:w-[27%]', from: [-30, -24] },
  { src: 'hotel/upcoming', cls: 'right-[-6%] top-[19%] w-[56%] md:right-[4%] md:top-[6%] md:w-[26%]', from: [32, -26] },
  { src: 'hotel/finance', cls: 'left-[-7%] bottom-[16%] w-[58%] md:bottom-[7%] md:left-[5%] md:w-[26%]', from: [-34, 28] },
  { src: 'hotel/reviews', cls: 'right-[-5%] bottom-[5%] w-[56%] md:bottom-[6%] md:right-[13%] md:w-[23%]', from: [30, 30] },
  { src: 'hotel/rooms', cls: 'hidden md:block md:bottom-[6%] md:right-[3%] md:w-[9%]', from: [44, 20] },
];

export default function HotelOpen() {
  const ref = useRef<HTMLDivElement>(null);
  useGsap(ref, (q, el) => {
    const view = el.querySelector('.ai-window') as HTMLElement;
    const grow = { k: 0 };
    const cut = () => {
      const w = el.clientWidth;
      const h = view.clientHeight;
      const k = 1 - grow.k;
      const narrow = w < 768;
      const side = (narrow ? w * 0.17 : w * 0.355) * k;
      const r = (w / 2) * Math.min(1, k * 1.2);
      view.style.clipPath = `inset(${(h * (narrow ? 0.27 : 0.17) * k).toFixed(1)}px ${side.toFixed(1)}px ${(h * (narrow ? 0.24 : 0.15) * k).toFixed(1)}px round ${r.toFixed(1)}px ${r.toFixed(1)}px 0 0)`;
    };
    cut();
    gsap.from(q('.ai-open-a, .ai-open-b'), { y: 90, opacity: 0, duration: 1.3, stagger: 0.12, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 55%' } });
    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true, onRefresh: cut } });
    tl.to(grow, { k: 1, duration: 0.36, ease: 'power2.inOut', onUpdate: cut }, 0.04)
      .fromTo(q('.ai-window img'), { scale: 1.35 }, { scale: 1, duration: 0.42, ease: 'power1.out' }, 0)
      .to(q('.ai-open-l'), { xPercent: -130, duration: 0.26, ease: 'power2.in' }, 0.04)
      .to(q('.ai-open-r'), { xPercent: 130, duration: 0.26, ease: 'power2.in' }, 0.04)
      .fromTo(q('.ai-open-shade'), { opacity: 0 }, { opacity: 0.78, duration: 0.14 }, 0.38)
      .set(q('.ai-open-2'), { autoAlpha: 1 }, 0.42)
      .fromTo(q('.ai-open-2 .ai-bit'), { yPercent: 115 }, { yPercent: 0, duration: 0.1, stagger: 0.03, ease: 'power3.out' }, 0.42);
    q('.ai-fly').forEach((s, i) => {
      const [x, y] = SCREENS[i].from;
      tl.fromTo(s, { z: 820, xPercent: x * 3, yPercent: y * 3, rotationY: -x * 1.6, rotationX: y, autoAlpha: 0 }, { z: 0, xPercent: 0, yPercent: 0, rotationY: -x * 0.35, rotationX: y * 0.3, duration: 0.26, ease: 'power2.out' }, 0.5 + i * 0.045)
        .to(s, { autoAlpha: 1, duration: 0.06 }, 0.5 + i * 0.045);
    });
    tl.to({}, { duration: 0.08 }, 0.95);
    return () => tl.kill();
  });
  const big = `${TITLE} text-[12vw] leading-[0.98] text-[#6A1F3A] md:text-[6.4vw]`;
  return (
    <div id="hotel" ref={ref} className="ai-act relative h-[420vh] bg-[#FCEBE0]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <h2 className="absolute inset-0">
          <span className={`ai-open-l absolute left-5 top-[9svh] md:left-10 md:top-1/2 md:-translate-y-1/2 ${big}`}><span className="ai-open-a block">Every<br className="hidden md:block" /> guest<br /> sees</span></span>{' '}
          <span className={`ai-open-r absolute bottom-[8svh] right-5 text-right md:bottom-auto md:right-10 md:top-1/2 md:-translate-y-1/2 ${big}`}><span className="ai-open-b block">the<br className="hidden md:block" /> <span className={`${SERIF} text-[1.25em] text-[#8A2A44]`}>lobby.</span></span></span>
        </h2>
        <div className="ai-window absolute inset-0 overflow-hidden"><Pic name="hotel/lobby-wide" alt="Wood-panelled hotel lobby" className="h-full w-full object-cover" /></div>
        <div className="ai-open-shade absolute inset-0 bg-[#27091A] opacity-0" aria-hidden />
        <div className="ai-fly-stage absolute inset-0" aria-hidden>
          {SCREENS.map((s) => <div key={s.src} className={`ai-fly invisible absolute ${s.cls}`}><Pic name={s.src} className="ai-shot w-full" /></div>)}
        </div>
        <div className="ai-open-2 invisible absolute inset-0 flex flex-col items-center justify-center px-5 text-center text-white">
          <p className={`${TITLE} text-[9.4vw] md:text-[4.3vw]`}>
            <span className="block overflow-hidden pb-[0.06em]"><span className="ai-bit block">You see the</span></span>
            <span className="block overflow-hidden pb-[0.16em]"><span className={`ai-bit block ${SERIF} text-[#F0DCB4]`}>whole hotel.</span></span>
          </p>
          <p className="overflow-hidden"><span className="ai-bit block max-w-md text-base font-medium leading-relaxed md:text-xl">Rooms, bookings, food orders, cash and staff reports, together in one hotel software.</span></p>
        </div>
      </div>
    </div>
  );
}
