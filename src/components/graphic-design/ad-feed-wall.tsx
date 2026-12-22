'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Bookmark, ChevronRight, Heart, MessageCircle, MoreHorizontal, Send } from 'lucide-react';
import { AD_CLUSTER, AD_CREATIVES, type ShowcaseItem } from '@/lib/graphic-design-showcase';
import type { WorkGalleryItem } from '@/components/graphic-design/works-gallery-3d';

gsap.registerPlugin(Flip, ScrollTrigger);

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

type Props = { onSelect: (item: WorkGalleryItem) => void };

/** How far each column drifts over the section, so the feed moves at layered speeds. */
const DRIFT = [36, 120, 64, 150];

function useColumnCount() {
  const [cols, setCols] = useState(1);
  useIsoLayoutEffect(() => {
    const queries = [
      ['(min-width: 1280px)', 4],
      ['(min-width: 1024px)', 3],
      ['(min-width: 640px)', 2],
    ] as const;
    const mqs = queries.map(([q]) => window.matchMedia(q));
    const update = () => setCols(queries.find((_, i) => mqs[i].matches)?.[1] ?? 1);
    update();
    mqs.forEach((m) => m.addEventListener('change', update));
    return () => mqs.forEach((m) => m.removeEventListener('change', update));
  }, []);
  return cols;
}

/** Shortest-column-first so the masonry stays balanced without cropping any creative. */
function distribute(items: ShowcaseItem[], cols: number) {
  const out: ShowcaseItem[][] = Array.from({ length: cols }, () => []);
  const heights = new Array(cols).fill(0);
  items.forEach((it) => {
    const i = heights.indexOf(Math.min(...heights));
    out[i].push(it);
    heights[i] += it.h / it.w + 0.4; // header, CTA strip and actions
  });
  return out;
}

/**
 * Ad creatives where they actually live: inside an in-feed sponsored post.
 * Columns drift at layered speeds as you scroll, each post tilts into the feed,
 * and filtering by client reflows the wall with FLIP so the eye can follow every card.
 */
export default function AdFeedWall({ onSelect }: Props) {
  const [client, setClient] = useState<string>('All');
  const cols = useColumnCount();
  const wallRef = useRef<HTMLDivElement>(null);
  const chipsRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const flipState = useRef<Flip.FlipState | null>(null);

  const clients = useMemo(() => {
    const counts = new Map<string, number>();
    AD_CREATIVES.forEach((a) => counts.set(a.client, (counts.get(a.client) ?? 0) + 1));
    return [['All', AD_CREATIVES.length] as const, ...[...counts.entries()].filter(([, n]) => n > 1)];
  }, []);

  const shown = client === 'All' ? AD_CREATIVES : AD_CREATIVES.filter((a) => a.client === client);
  const columns = useMemo(() => distribute(shown, cols), [shown, cols]);

  // The active-filter pill slides between chips instead of jumping
  useIsoLayoutEffect(() => {
    const wrap = chipsRef.current;
    const pill = pillRef.current;
    const active = wrap?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!wrap || !pill || !active) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    gsap.to(pill, {
      x: active.offsetLeft,
      width: active.offsetWidth,
      height: active.offsetHeight,
      duration: reduced || !pill.dataset.ready ? 0 : 0.55,
      ease: 'power3.inOut',
    });
    pill.dataset.ready = '1';
    const left = active.offsetLeft - (wrap.clientWidth - active.offsetWidth) / 2;
    wrap.scrollTo({ left, behavior: reduced ? 'auto' : 'smooth' });
  }, [client, cols]);

  // Layered column drift, scrubbed to the scroll
  useEffect(() => {
    const wall = wallRef.current;
    if (!wall || cols < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-ad-col]').forEach((col, i) => {
        const amp = DRIFT[i % DRIFT.length];
        gsap.fromTo(
          col,
          { y: amp },
          { y: -amp, ease: 'none', scrollTrigger: { trigger: wall, start: 'top bottom', end: 'bottom top', scrub: 0.8, invalidateOnRefresh: true } },
        );
      });
    }, wall);
    return () => ctx.revert();
  }, [cols]);

  // Each post tilts up into the feed as it reaches the viewport, reversibly.
  // Rebuilt after every FLIP settles, so triggers measure the final layout.
  const entrance = useRef<gsap.Context | null>(null);
  const buildEntrance = useCallback(() => {
    entrance.current?.revert();
    entrance.current = null;
    const wall = wallRef.current;
    if (!wall || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    entrance.current = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-ad]').forEach((card) => {
        const inner = card.querySelector<HTMLElement>('[data-ad-inner]');
        if (!inner) return;
        gsap.fromTo(
          inner,
          { rotateX: 22, y: 70, scale: 0.92, autoAlpha: 0, transformOrigin: '50% 0%' },
          {
            rotateX: 0,
            y: 0,
            scale: 1,
            autoAlpha: 1,
            ease: 'power2.out',
            immediateRender: true,
            scrollTrigger: { trigger: card, start: 'top bottom', end: 'top 68%', scrub: 0.6 },
          },
        );
      });
    }, wall);
    ScrollTrigger.refresh();
  }, []);

  useEffect(() => {
    buildEntrance();
    return () => {
      entrance.current?.revert();
      entrance.current = null;
    };
  }, [cols, buildEntrance]);

  const choose = (next: string) => {
    if (next === client || !wallRef.current) return;
    flipState.current = Flip.getState(wallRef.current.querySelectorAll('[data-ad]'));
    // hold the wall's height while cards fly, so the next section doesn't jump up under them
    wallRef.current.style.minHeight = `${wallRef.current.offsetHeight}px`;
    setClient(next);
  };

  // Animate from the recorded layout to the new one
  useIsoLayoutEffect(() => {
    const state = flipState.current;
    if (!state || !wallRef.current) return;
    flipState.current = null;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cards = wallRef.current.querySelectorAll<HTMLElement>('[data-ad]');
    entrance.current?.revert();
    entrance.current = null;
    const wall = wallRef.current;
    const settle = () => {
      const from = wall.offsetHeight;
      wall.style.minHeight = '';
      const to = wall.offsetHeight;
      if (reduced || Math.abs(from - to) < 2) return buildEntrance();
      gsap.fromTo(wall, { height: from }, { height: to, duration: 0.6, ease: 'power3.inOut', clearProps: 'height', onComplete: buildEntrance });
    };
    Flip.from(state, {
      onComplete: settle,
      targets: cards,
      duration: reduced ? 0 : 0.75,
      ease: 'power3.inOut',
      absolute: true,
      stagger: 0.025,
      onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, scale: 0.9 }, { autoAlpha: 1, scale: 1, duration: reduced ? 0 : 0.5, delay: 0.2 }),
    });
  }, [client, buildEntrance]);

  return (
    <div>
      <div
        ref={chipsRef}
        className="gd-no-scrollbar relative -mx-5 mb-10 flex gap-2 overflow-x-auto px-5 sm:-mx-10 sm:px-10"
        role="group"
        aria-label="Filter ad creatives by client"
      >
        <span ref={pillRef} className="pointer-events-none absolute left-0 top-0 rounded-full bg-white" aria-hidden="true" />
        {clients.map(([name, n]) => {
          const on = name === client;
          return (
            <button
              key={name}
              type="button"
              onClick={() => choose(name)}
              aria-pressed={on}
              className={`relative shrink-0 rounded-full border px-3.5 py-1.5 font-mono text-[10px] tracking-[0.08em] transition-colors duration-500 ${on ? 'border-transparent text-[#1B1B1B]' : 'border-white/15 text-white/60 hover:text-white'}`}
            >
              {name.toUpperCase()} · {String(n).padStart(2, '0')}
            </button>
          );
        })}
      </div>

      <div ref={wallRef} className="flex items-start gap-5 pb-24 lg:gap-7">
        {columns.map((col, ci) => (
          <div key={ci} data-ad-col className="flex min-w-0 flex-1 flex-col gap-5 lg:gap-7">
            {col.map((a) => (
              <SponsoredPost key={a.artwork.id} item={a} onOpen={() => onSelect({ cluster: AD_CLUSTER, artwork: a.artwork })} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function SponsoredPost({ item, onOpen }: { item: ShowcaseItem; onOpen: () => void }) {
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const initials = item.client
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return (
    <article data-ad data-flip-id={item.artwork.id} className="group [perspective:1400px]">
      <div
        data-ad-inner
        className="overflow-hidden rounded-[14px] bg-white text-[#1B1B1B] shadow-[0_20px_50px_-24px_rgba(0,112,184,0.45)] transition-shadow duration-500 group-hover:shadow-[0_30px_70px_-26px_rgba(0,112,184,0.7)]"
      >
        <header className="flex items-center gap-2.5 px-3 py-2.5">
          <span className="relative grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-grad p-[2px]" aria-hidden="true">
            <span className="grid h-full w-full place-items-center rounded-full bg-white text-[10px] font-semibold text-[#1B1B1B]">{initials}</span>
          </span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-[13px] font-semibold">{item.client}</span>
            <span className="block text-[11px] text-[#5D5D5D]">Sponsored</span>
          </span>
          <MoreHorizontal size={18} className="text-[#5D5D5D]" aria-hidden="true" />
        </header>
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Open ${item.client} ad creative full size`}
          className="relative block w-full overflow-hidden bg-[#F5F5F5]"
          style={{ aspectRatio: `${item.w} / ${item.h}` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.artwork.fullSrc}
            alt={`${item.client} ad creative`}
            loading="lazy"
            draggable={false}
            className="h-full w-full object-contain transition-transform duration-700 ease-out group-hover:scale-[1.02]"
          />
          {liked && (
            <Heart
              key={String(liked)}
              size={84}
              className="gd-heart-burst pointer-events-none absolute left-1/2 top-1/2 fill-white text-white drop-shadow-[0_6px_20px_rgba(0,0,0,0.35)]"
              aria-hidden="true"
            />
          )}
        </button>
        {/* the platform's call-to-action strip, as it appears under a sponsored post */}
        <button
          type="button"
          onClick={onOpen}
          tabIndex={-1}
          className="relative flex w-full items-center justify-between overflow-hidden border-b border-black/5 px-3 py-2.5 text-[13px] font-semibold"
        >
          <span className="absolute inset-0 origin-left scale-x-0 bg-brand-grad transition-transform duration-500 ease-out group-hover:scale-x-100" aria-hidden="true" />
          <span className="relative transition-colors duration-500 group-hover:text-white">Learn more</span>
          <ChevronRight size={16} className="relative transition-all duration-500 group-hover:translate-x-1 group-hover:text-white" aria-hidden="true" />
        </button>
        <footer className="flex items-center gap-3.5 px-3 py-2.5 text-[#1B1B1B]">
          <button type="button" onClick={() => setLiked((v) => !v)} aria-pressed={liked} aria-label={liked ? 'Unlike' : 'Like'} className="-m-1 p-1">
            <Heart size={20} strokeWidth={1.8} className={liked ? 'gd-heart-pop fill-[#E0245E] text-[#E0245E]' : ''} />
          </button>
          <MessageCircle size={20} strokeWidth={1.8} aria-hidden="true" />
          <Send size={20} strokeWidth={1.8} aria-hidden="true" />
          <button type="button" onClick={() => setSaved((v) => !v)} aria-pressed={saved} aria-label={saved ? 'Remove from saved' : 'Save'} className="-m-1 ml-auto p-1">
            <Bookmark size={20} strokeWidth={1.8} className={saved ? 'gd-heart-pop fill-[#1B1B1B]' : ''} />
          </button>
        </footer>
      </div>
    </article>
  );
}
