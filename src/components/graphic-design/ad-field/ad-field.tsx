'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { AD_CLUSTER, AD_CREATIVES } from '@/lib/graphic-design-showcase';
import type { WorkGalleryItem } from '@/components/graphic-design/works-gallery-3d';
import AdFeedWall from '@/components/graphic-design/ad-feed-wall';
import { actAt, createAdField, progressFor, type Act, type AdField as Field } from './scene';

gsap.registerPlugin(ScrollTrigger);

type Props = { onSelect: (item: WorkGalleryItem) => void };

// Total pinned scroll length; the feed act takes about 60% of it (~27svh per post)
const PIN_SVH = 1150;

const STEPS: { act: Act; label: string }[] = [
  { act: 'deck', label: 'DECK' },
  { act: 'fan', label: 'FAN' },
  { act: 'wall', label: 'WALL' },
  { act: 'feed', label: 'FEED' },
];

type Lenis = { scrollTo: (y: number, o?: { duration?: number }) => void };

/**
 * Ad creatives as one pinned 3D deck (Three.js) told in acts: one stack, a fan, a wall of all
 * of them, then a feed where they slide through the centre one at a time, and back to the stack.
 * Click any post to travel to it in the feed, click the centred one to open it full size.
 * Reduced motion or no WebGL: the flat feed wall.
 */
export default function AdField({ onSelect }: Props) {
  const outerRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<Field | null>(null);
  const mainST = useRef<ScrollTrigger | null>(null);
  const activeRef = useRef(0);
  const [fallback, setFallback] = useState(false);
  const [active, setActive] = useState(0);
  const [act, setAct] = useState<Act>('deck');

  const n = AD_CREATIVES.length;
  const clients = useMemo(() => {
    const first = new Map<string, number>();
    AD_CREATIVES.forEach((a, i) => !first.has(a.client) && first.set(a.client, i));
    return [...first.entries()];
  }, []);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setFallback(true);
      return;
    }
    const outer = outerRef.current;
    const mount = mountRef.current;
    if (!outer || !mount) return;

    const field = createAdField(
      mount,
      AD_CREATIVES.map((a) => ({ client: a.client, src: a.artwork.fullSrc ?? '', w: a.w, h: a.h })),
      (i) => {
        activeRef.current = i;
        setActive(i);
      },
    );
    if (!field) {
      setFallback(true);
      return;
    }
    fieldRef.current = field;

    const enterST = ScrollTrigger.create({
      trigger: outer,
      start: 'top bottom',
      end: 'top top',
      onUpdate: (s) => field.setEnter(s.progress),
      onRefresh: (s) => field.setEnter(s.progress),
    });
    const st = ScrollTrigger.create({
      trigger: outer,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (s) => {
        field.setProgress(s.progress);
        if (fillRef.current) fillRef.current.style.transform = `scaleX(${s.progress})`;
        setAct(actAt(s.progress));
      },
    });
    mainST.current = st;
    ScrollTrigger.refresh();

    return () => {
      enterST.kill();
      st.kill();
      mainST.current = null;
      field.destroy();
      fieldRef.current = null;
    };
  }, []);

  const jump = (i: number) => {
    const st = mainST.current;
    if (!st) return;
    const y = st.start + progressFor(i, n) * (st.end - st.start);
    const lenis = (window as unknown as { __lenis?: Lenis }).__lenis;
    if (lenis) lenis.scrollTo(y, { duration: 1.4 });
    else window.scrollTo({ top: y, behavior: 'smooth' });
  };

  const open = (i: number) => onSelect({ cluster: AD_CLUSTER, artwork: AD_CREATIVES[i].artwork });

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const field = fieldRef.current;
    if (!field || e.pointerType !== 'mouse') return;
    const i = field.pick(e.clientX, e.clientY);
    field.setHover(i);
    e.currentTarget.style.cursor = i < 0 ? '' : 'pointer';
  };

  const onClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const field = fieldRef.current;
    if (!field) return;
    const i = field.pick(e.clientX, e.clientY);
    if (i < 0) return;
    if (i === activeRef.current && act === 'feed') open(i);
    else jump(i);
  };

  if (fallback) return <AdFeedWall onSelect={onSelect} />;

  const cur = AD_CREATIVES[active];
  const pad = (x: number) => String(x).padStart(2, '0');
  const [eyebrow, title] = {
    deck: [`${pad(n)} ADS · ONE DECK`, 'Every ad, in one deck'],
    fan: [`${pad(clients.length)} CLIENTS · FANNED OUT`, 'Fanned out'],
    wall: ['THE WHOLE FEED', `All ${n}, side by side`],
    feed: [`AD ${pad(active + 1)} / ${pad(n)} · SPONSORED`, cur.client],
    end: ['BACK IN THE DECK', "That's the feed"],
  }[act];

  return (
    <div
      ref={outerRef}
      className="relative -mx-5 sm:-mx-10"
      style={{ height: `calc(${PIN_SVH}svh + 100svh)` }}
    >
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div
          ref={mountRef}
          className="absolute inset-0"
          onPointerMove={onMove}
          onPointerLeave={() => fieldRef.current?.setHover(-1)}
          onClick={onClick}
          aria-hidden="true"
        />

        {/* edge fades so the cards melt into the page */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black to-transparent" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black via-black/70 to-transparent" aria-hidden="true" />

        {/* which act we're in, and what is in the centre */}
        <div className="pointer-events-none absolute left-5 right-5 top-20 flex flex-col-reverse gap-3 sm:left-10 sm:right-10 sm:top-24 sm:flex-row sm:items-start sm:justify-between sm:gap-4" aria-live="polite">
          <div className="min-w-0">
            <p className="font-mono text-[10px] tracking-[0.14em] text-white/50">{eyebrow}</p>
            <p key={act === 'feed' ? active : act} className="gd-swap-in mt-2 truncate text-2xl font-medium tracking-[-0.02em] text-white sm:text-4xl">
              {title}
            </p>
          </div>
          <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
            <ol className="flex items-center gap-1.5 font-mono text-[9px] tracking-[0.12em] sm:gap-2 sm:text-[10px]" aria-label="Section steps">
              {STEPS.map((s, i) => {
                const on = s.act === act || (act === 'end' && s.act === 'deck');
                return (
                  <li key={s.act} className="flex items-center gap-1.5 sm:gap-2">
                    {i > 0 && <span className="h-px w-3 bg-white/20 sm:w-5" aria-hidden="true" />}
                    <span className={`transition-colors duration-500 ${on ? 'text-white' : 'text-white/30'}`} aria-current={on ? 'step' : undefined}>
                      {s.label}
                    </span>
                  </li>
                );
              })}
            </ol>
            {act === 'feed' && (
              <button
                type="button"
                onClick={() => open(active)}
                className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-white/20 bg-black/40 px-3.5 py-2 font-mono text-[10px] tracking-[0.1em] text-white backdrop-blur transition-colors hover:bg-white hover:text-[#1B1B1B]"
              >
                FULL SIZE <ArrowUpRight size={14} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* bottom: client index, progress, hint */}
        <div className="absolute inset-x-0 bottom-0 pb-24 sm:pb-20">
          <div className="gd-no-scrollbar flex gap-2 overflow-x-auto px-5 sm:px-10" role="group" aria-label="Jump to a client's ads">
            {clients.map(([name, first]) => {
              const on = act === 'feed' && cur.client === name;
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => jump(first)}
                  aria-current={on || undefined}
                  className={`shrink-0 rounded-full border px-3 py-1.5 font-mono text-[10px] tracking-[0.08em] transition-colors duration-500 ${on ? 'border-transparent bg-white text-[#1B1B1B]' : 'border-white/15 bg-black/30 text-white/60 hover:text-white'}`}
                >
                  {name.toUpperCase()}
                </button>
              );
            })}
          </div>
          <div className="mx-5 mt-4 flex items-center gap-4 sm:mx-10">
            <div className="relative h-[2px] flex-1 overflow-hidden bg-white/10" aria-hidden="true">
              <div ref={fillRef} className="absolute inset-0 origin-left scale-x-0 bg-brand-grad" />
            </div>
            <p className="hidden shrink-0 font-mono text-[10px] tracking-[0.14em] text-white/40 md:block">
              KEEP SCROLLING · CLICK AN AD TO GO TO IT
            </p>
          </div>
        </div>

        {/* keyboard and screen-reader access to every ad */}
        <ul className="sr-only">
          {AD_CREATIVES.map((a, i) => (
            <li key={a.artwork.id}>
              <button type="button" onClick={() => open(i)}>
                Open {a.client} ad creative {i + 1} of {n} full size
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
