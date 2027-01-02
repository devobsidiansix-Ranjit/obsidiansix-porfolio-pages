'use client';

import { useRef } from 'react';
import gsap from 'gsap';
import { RDAY, TRUTHS } from './ai-data';
import { Pic, SERIF, TITLE, useGsap } from './parts';

// From the first delivery to the last count: the day runs sideways while the sun crosses and sets
export function RestaurantDay() {
  const ref = useRef<HTMLDivElement>(null);
  useGsap(ref, (q, el) => {
    const track = q('.ai-rtrack')[0];
    const span = () => track.scrollWidth - el.clientWidth;
    const sun = { a: 0 };
    const disc = q('.ai-sun')[0];
    const arc = () => {
      const a = Math.PI * (1 - sun.a);
      disc.style.transform = `translate(${(el.clientWidth * (0.5 + Math.cos(a) * 0.52)).toFixed(1)}px, ${(innerHeight * (0.66 - Math.sin(a) * 0.58)).toFixed(1)}px) translate(-50%, -50%)`;
    };
    arc();
    const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true } });
    tl.to(track, { x: () => -span(), duration: 1 }, 0)
      .to(sun, { a: 1, duration: 1, onUpdate: arc }, 0)
      .to(el, { keyframes: { backgroundColor: ['#FFE9D6', '#FFD9B0', '#F2955A', '#6E1F1C', '#2A0F0D'] }, duration: 1 }, 0)
      .to(disc, { keyframes: { backgroundColor: ['#FFB84D', '#FFD166', '#FF7A3D', '#FFE3C2', '#FFF6EC'] }, duration: 1 }, 0)
      .to(track, { color: '#FFFFFF', duration: 0.06 }, 0.56);
    q('.ai-rpanel').forEach((p, i) => {
      const im = p.querySelector('.ai-rimg');
      tl.fromTo(im, { rotationY: -24, rotationZ: 3, xPercent: 16, transformPerspective: 1200 }, { rotationY: 14, rotationZ: -2, xPercent: -10, duration: 0.5 }, Math.max(0, i * 0.19 - 0.16));
      const at = Math.max(0.02, i * 0.19 - 0.02);
      tl.fromTo(p.querySelector('.ai-rtime'), { yPercent: 120 }, { yPercent: 0, duration: 0.07, ease: 'power3.out' }, at)
        .fromTo(p.querySelectorAll('.ai-rbody span'), { opacity: 0.12 }, { opacity: 1, duration: 0.03, stagger: 0.004 }, at + 0.03);
    });
    return () => tl.kill();
  });
  return (
    <div ref={ref} className="ai-rday relative h-[520vh] bg-[#FFE9D6]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div className="ai-sun absolute left-0 top-0 h-[34vw] w-[34vw] rounded-full bg-[#FFB84D] md:h-[17vw] md:w-[17vw]" aria-hidden />
        <div className="ai-rtrack relative flex h-full w-max items-center gap-[12vw] px-5 text-[#2A0F0D] md:gap-[9vw] md:px-10">
          <h3 className={`ai-split ${TITLE} w-[84vw] shrink-0 text-[10.5vw] md:w-[46vw] md:text-[5.4vw]`}>One day, from the first delivery <span className={SERIF}>to the last count.</span></h3>
          {RDAY.map((d) => (
            <div key={d.time} className={`ai-rpanel flex shrink-0 flex-col justify-center gap-7 md:flex-row md:items-center md:gap-[3.5vw] ${d.phone ? 'w-[80vw] md:w-[52vw]' : 'w-[86vw] md:w-[74vw]'}`}>
              <div className={`ai-rimg ${d.phone ? 'h-[46svh] md:h-[68svh]' : 'md:w-[44vw]'}`}><Pic name={d.src} className={`ai-shot ${d.phone ? 'h-full w-auto !rounded-[1.3rem]' : 'w-full'}`} /></div>
              <div className="md:flex-1">
                <h4 className={`${SERIF} overflow-hidden pb-[0.15em] text-[14vw] leading-none md:text-[5vw]`}><span className="ai-rtime block">{d.time}</span></h4>
                <p className="ai-rbody mt-4 max-w-sm text-base font-medium leading-relaxed md:text-xl">{d.body.split(' ').map((w, k) => <span key={k}>{w} </span>)}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Four faces of a turning prism, one for each thing that makes it different
export function Truths() {
  const ref = useRef<HTMLDivElement>(null);
  useGsap(ref, (q, el) => {
    const rows = q('.ai-truth');
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.5 } });
    gsap.set(rows.slice(1), { opacity: 0.4 });
    rows.forEach((r, i) => {
      const body = r.querySelector('.ai-tbody');
      if (i) tl.to(q('.ai-prism'), { rotationX: i * 90, duration: 0.5, ease: 'power2.inOut' }, i - 0.35);
      if (i) tl.to(r, { opacity: 1, duration: 0.25 }, i - 0.15).fromTo(body, { height: 0 }, { height: 'auto', duration: 0.35, ease: 'power2.out' }, i - 0.15);
      if (i < rows.length - 1) tl.to(r, { opacity: 0.4, duration: 0.25 }, i + 0.72).to(body, { height: 0, duration: 0.35, ease: 'power2.in' }, i + 0.72);
    });
    tl.to({}, { duration: 0.4 });
    return () => tl.kill();
  });
  return (
    <div ref={ref} className="ai-truths relative h-[420vh] bg-[#2A0F0D] text-white">
      <div className="sticky top-0 flex h-[100svh] flex-col justify-center gap-6 overflow-hidden px-5 md:grid md:grid-cols-[1fr_46%] md:items-center md:gap-[4vw] md:px-10">
        <ol className="order-2 md:order-none">
          {TRUTHS.map((t) => (
            <li key={t.title} className="ai-truth border-t border-white/25 py-3 last:border-b md:py-6">
              <h4 className="ai-lines text-[5.6vw] font-bold leading-tight md:text-[2.6vw]">{t.title}</h4>
              <div className="ai-tbody overflow-hidden"><p className="max-w-lg pt-2 leading-relaxed text-white/90 md:pt-3 md:text-lg">{t.body}</p></div>
            </li>
          ))}
        </ol>
        <div className="ai-prism-stage h-[34svh] md:h-[64svh]" aria-hidden>
          <div className="ai-prism relative h-full w-full">
            {TRUTHS.map((t, i) => (
              <div key={t.title} className="ai-face absolute inset-0 flex items-center justify-center overflow-hidden rounded-xl bg-[#A3201F]" style={{ '--i': i } as React.CSSProperties}>
                <Pic name={t.src} className={t.phone ? 'ai-shot h-[88%] w-auto !rounded-[1.1rem]' : 'h-full w-full object-cover ' + (i ? 'object-left-top' : 'object-right-bottom')} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
