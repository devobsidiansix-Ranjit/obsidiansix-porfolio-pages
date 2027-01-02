'use client';

import { Fragment, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { clamp01 } from '../branding/work/use-progress';
import { DEMOS, img } from './ai-data';
import { SIZES } from './ai-sizes';

// Scroll progress (0..1) to a step position that rests on every step: 0, 1, 2 … n-1
export function toStep(p: number, n: number) {
  const x = Math.min(n - 1, Math.max(0, p * n - 0.5));
  const base = Math.floor(x);
  const u = clamp01((x - base - 0.2) / 0.6);
  return base + u * u * (3 - 2 * u);
}

export const Pic = ({ name, alt = '', className = '' }: { name: string; alt?: string; className?: string }) => (
  <img src={img(name)} width={SIZES[name][0]} height={SIZES[name][1]} alt={alt} loading="lazy" decoding="async" draggable={false} className={className} />
);

gsap.registerPlugin(ScrollTrigger);

// GSAP scoped to one section, cleaned up with it. Nothing runs when the visitor prefers less motion.
export function useGsap(ref: RefObject<HTMLElement | null>, fn: (q: gsap.utils.SelectorFunc, el: HTMLElement) => void | (() => void)) {
  const run = useRef(fn);
  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let clean: void | (() => void);
    const ctx = gsap.context(() => {
      clean = run.current(gsap.utils.selector(ref.current!), ref.current!);
    }, ref);
    return () => {
      clean?.();
      ctx.revert();
    };
  }, [ref]);
}

export const TITLE = 'font-display font-black uppercase leading-[1.02] tracking-[-0.035em]';
export const SERIF = 'font-serif font-normal normal-case italic';

// Text that changes while its section is held: titles rise word by word out of a mask, body text follows softly
export const Words = ({ children, soft = false, delay = 0 }: { children: string; soft?: boolean; delay?: number }) => (
  <>
    {children.split(' ').map((w, i) => (
      <Fragment key={i}>{i > 0 && ' '}{soft
        ? <span className="ai-s" style={{ animationDelay: `${delay + i * 14}ms` }}>{w}</span>
        : <span className="ai-w"><span style={{ animationDelay: `${delay + i * 55}ms` }}>{w}</span></span>}</Fragment>
    ))}
  </>
);

// A working demo. The app loads only after Start, so the page stays light.
export function Demo({ id, accent, dark = false }: { id: keyof typeof DEMOS; accent: string; dark?: boolean }) {
  const d = DEMOS[id];
  const [tab, setTab] = useState(0);
  const [live, setLive] = useState(false);
  const [full, setFull] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const t = d.tabs[tab];

  useEffect(() => {
    if (!full) return;
    const html = document.documentElement;
    const lenis = (window as Window & { __lenis?: { stop: () => void; start: () => void } }).__lenis;
    html.style.overflow = 'hidden';
    lenis?.stop();
    closeRef.current?.focus();
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setFull(false);
    window.addEventListener('keydown', key);
    return () => {
      html.style.overflow = '';
      lenis?.start();
      window.removeEventListener('keydown', key);
    };
  }, [full]);

  const line = dark ? 'border-white/20' : 'border-[#19183A]/20';
  const start = 'rounded-full px-8 py-4 text-base font-semibold text-[#19183A] shadow-[0_12px_40px_rgba(0,0,0,0.35)] transition-transform duration-300 hover:scale-105';
  return (
    <div className={`ai-demo ${dark ? 'text-white' : 'text-[#19183A]'}`}>
      <div className="mb-8 flex flex-col gap-6 md:mb-10 md:flex-row md:items-end md:justify-between">
        <div>
          <h3 className={`ai-split max-w-[22ch] ${TITLE} text-[7.4vw] md:text-[3vw]`}>{d.title}</h3>
          <p className={`ai-read mt-3 max-w-xl ${dark ? 'text-white/80' : 'text-[#19183A]/80'}`}>{d.lead}</p>
        </div>
        {d.tabs.length > 1 && (
          <div className={`flex w-fit shrink-0 rounded-full border p-1 ${line}`} role="group" aria-label="Choose a view">
            {d.tabs.map((x, i) => (
              <button
                key={x.label} type="button" aria-pressed={i === tab} onClick={() => setTab(i)}
                className={`rounded-full px-4 py-2.5 text-sm font-semibold transition-colors md:px-5 ${i === tab ? 'text-[#19183A]' : ''}`} style={i === tab ? { background: accent } : undefined}
              >
                {x.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className={full ? 'ai-full fixed inset-0 z-[200] flex flex-col bg-[#0D0C22]' : 'relative'}>
        {full && (
          <div className="flex items-center justify-between px-5 py-3 text-sm text-white">
            <span className="font-semibold">{t.label}</span>
            <button ref={closeRef} type="button" className="rounded-full bg-white px-5 py-2 font-semibold text-[#19183A]" onClick={() => setFull(false)}>Close</button>
          </div>
        )}
        <div className={`ai-stagebox relative flex items-center justify-center overflow-hidden bg-[#0D0C22] ${full ? 'min-h-0 flex-1' : 'h-[78svh] rounded-2xl md:h-[min(86svh,54vw)]'}`}>
          {live && !t.outside ? (
            <iframe
              key={t.src} src={t.src} title={`${d.title}: ${t.label}`} sandbox="allow-scripts allow-forms allow-modals allow-popups allow-downloads"
              className={`h-full border-0 bg-white ${t.phone ? 'w-full max-w-[430px]' : 'w-full'}`}
            />
          ) : (
            <>
              <Pic name={d.poster} className="absolute inset-0 h-full w-full object-cover object-left-top opacity-45" />
              {t.outside ? (
                <a href={t.src} target="_blank" rel="noreferrer" className={`relative ${start}`} style={{ background: accent }}>Open the {t.label.toLowerCase()} ↗</a>
              ) : (
                <button type="button" onClick={() => setLive(true)} className={`relative ${start}`} style={{ background: accent }}>Start the demo</button>
              )}
            </>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
        <p className={`ai-lines ${dark ? 'text-white/75' : 'text-[#19183A]/75'}`}>{d.note}</p>
        {live && !t.outside && <button type="button" className="font-semibold underline underline-offset-4" onClick={() => setFull(true)}>Open full screen</button>}
      </div>
      <dl className="mt-8 grid gap-x-8 gap-y-5 md:grid-cols-3">
        {d.tries.map(([h, b]) => (
          <div key={h} className={`border-t pt-4 ${line}`}>
            <dt className="ai-lines font-semibold">{h}</dt>
            <dd className={`ai-lines mt-1 leading-relaxed ${dark ? 'text-white/80' : 'text-[#19183A]/80'}`}>{b}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
