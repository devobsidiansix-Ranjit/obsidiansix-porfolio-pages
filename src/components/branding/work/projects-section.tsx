'use client';

import { useRef } from 'react';
import { img, PROJECTS, type OpenReader } from './work-data';
import { ACCENT, H2, LABEL, out3, seg, useSectionScroll } from './use-progress';

// Every client gets a full screen in their own colours. Panels are sticky, so each one slides over the
// last; the artwork lands piece by piece and then holds still long enough to be looked at.

const DWELL = 0.75; // extra viewport heights each panel stays on screen

export default function ProjectsSection({ open }: { open: OpenReader }) {
  const root = useRef<HTMLDivElement>(null);

  useSectionScroll(root, ({ scrolled }) => {
    const panels = root.current!.querySelectorAll<HTMLElement>('.br-panel');
    const h = panels[0].offsetHeight;
    const pos = scrolled / h; // in panel heights
    panels.forEach((el, i) => {
      const start = i * (1 + DWELL);
      const enter = pos - start + 1; // 0: top edge at the bottom of the screen, 1: in place
      const covered = i === panels.length - 1 ? 0 : seg(pos, start + DWELL, start + DWELL + 1);
      const hide = enter < -0.1 || covered >= 1;
      el.style.visibility = hide ? 'hidden' : 'visible';
      if (hide) return;
      const inner = el.firstElementChild as HTMLElement;
      inner.style.transform = covered ? `translateY(${-covered * 8}%) scale(${1 - covered * 0.06})` : '';
      (el.lastElementChild as HTMLElement).style.opacity = String(covered * 0.6);
      el.querySelectorAll<HTMLElement>('.br-art').forEach((o, k) => {
        const a = out3(seg(enter, 0.45 + k * 0.12, 1 + k * 0.12));
        const drift = (enter - 1) * (k % 2 ? 6 : -6);
        o.style.transform = `translate(-50%, -50%) translateY(${((1 - a) * 90 + drift).toFixed(1)}px) rotate(calc(var(--r) * ${(1 + (1 - a) * 3).toFixed(3)})) scale(${(0.8 + a * 0.2).toFixed(3)})`;
        o.style.opacity = String(Math.min(1, a * 2.5));
      });
    });
  });

  return (
    <section data-bg={PROJECTS[0].bg} data-bg-end={PROJECTS[PROJECTS.length - 1].bg} className="br-projects relative">
      <div className="px-5 pb-[10vh] pt-[16vh] text-white md:px-10">
        <p className={`${LABEL} text-[#E9B93C]`}>(07) Projects</p>
        <h2 className={`br-split ${H2} md:!text-[6vw]`}>Nine brands. <span className={`${ACCENT} text-[#E9B93C]`}>Nine briefs.</span></h2>
        <p className="br-rise mt-6 max-w-md text-white/70">Each client came with a different problem. Scroll through them one at a time, and open any project to see every piece.</p>
      </div>
      <div ref={root}>
        {PROJECTS.map((p, i) => {
          const all = [...p.art.map(({ src, label }) => ({ src, label })), ...p.more];
          return (
            <article key={p.id} className="br-panel sticky top-0 h-[100svh] overflow-hidden" style={{ marginBottom: i < PROJECTS.length - 1 ? `${DWELL * 100}svh` : 0, background: p.bg, color: p.ink }}>
              <div className="flex h-full flex-col-reverse gap-4 px-5 pb-6 pt-16 will-change-transform md:flex-row md:gap-[3vw] md:px-10 md:pb-10 md:pt-24">
                <div className="flex shrink-0 flex-col md:w-[31%] md:justify-between">
                  <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.18em] md:text-xs" style={{ color: p.accent }}>0{i + 1} / 0{PROJECTS.length} · {p.what}</p>
                  <div>
                    <h3 className="font-display text-[8vw] font-black uppercase leading-[0.95] tracking-[-0.03em] md:text-[3.3vw]">{p.name}</h3>
                    <p className="mt-2 max-w-md text-[13px] leading-relaxed opacity-80 md:mt-4 md:text-base">{p.brief}</p>
                    <ul className="mt-3 flex flex-wrap gap-1.5 md:mt-6 md:gap-2" aria-label="What we did">
                      {p.done.map((d) => <li key={d} className="rounded-full border px-2.5 py-1 text-[11px] md:px-3.5 md:py-1.5 md:text-sm" style={{ borderColor: `${p.ink}55` }}>{d}</li>)}
                    </ul>
                    <button type="button" onClick={() => open(p.name, all)} className="mt-4 rounded-full px-5 py-2.5 text-sm font-semibold md:mt-7 md:px-6 md:py-3" style={{ background: p.accent, color: p.bg }}>
                      See all {all.length} pieces
                    </button>
                  </div>
                </div>
                <div className="relative min-h-0 flex-1">
                  {p.art.map((a, k) => (
                    <button
                      key={a.src} type="button" data-cursor="Open" aria-label={`${p.name}: ${a.label}`} onClick={() => open(p.name, all, k)}
                      className="br-art absolute"
                      style={{ ['--x' as string]: `${a.d[0]}%`, ['--y' as string]: `${a.d[1]}%`, ['--w' as string]: `${a.d[2]}%`, ['--xm' as string]: `${a.m[0]}%`, ['--ym' as string]: `${a.m[1]}%`, ['--wm' as string]: `${a.m[2]}%`, ['--r' as string]: `${a.d[3]}deg` }}
                    >
                      <img src={img(a.src)} alt={a.label} loading="lazy" decoding="async" draggable={false} className={`block w-full ${a.bare ? '' : 'rounded-md shadow-[0_18px_40px_rgba(0,0,0,0.35)]'}`} />
                    </button>
                  ))}
                </div>
              </div>
              <div className="pointer-events-none absolute inset-0 bg-black opacity-0" aria-hidden />
            </article>
          );
        })}
        <div className="h-[60svh]" aria-hidden />
      </div>
    </section>
  );
}
