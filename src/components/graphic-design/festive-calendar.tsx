'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { FESTIVE_CLUSTER, FESTIVE_TIMELINE } from '@/lib/graphic-design-showcase';
import type { WorkGalleryItem } from '@/components/graphic-design/works-gallery-3d';

gsap.registerPlugin(ScrollTrigger);

type Props = { onSelect: (item: WorkGalleryItem) => void };

const ITEM_H = 'min(54svh, 540px, calc(72vw * 1.25))';

/**
 * Festive creatives laid out as a year: occasions in calendar order on one timeline.
 * Scrolling down moves along the year (a sticky stage, the same technique as the poster gallery),
 * each creative settles onto the line as it arrives and the line fills with progress.
 * Reduced motion: a plain sideways-scrolling row.
 */
export default function FestiveCalendar({ onSelect }: Props) {
  const outerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const [reduced, setReduced] = useState(false);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setReduced(isReduced);
    if (isReduced) return;
    const outer = outerRef.current;
    const track = trackRef.current;
    if (!outer || !track) return;

    const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
    const setHeight = () => {
      outer.style.height = `${distance() + window.innerHeight}px`;
    };
    setHeight();
    ScrollTrigger.addEventListener('refreshInit', setHeight);

    const ctx = gsap.context(() => {
      const move = gsap.to(track, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: {
          trigger: outer,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (fillRef.current) fillRef.current.style.transform = `scaleX(${self.progress})`;
            setActive(Math.round(self.progress * (FESTIVE_TIMELINE.length - 1)));
          },
        },
      });

      // each creative settles onto the line as it travels in from the right
      gsap.utils.toArray<HTMLElement>('[data-fest]').forEach((el, i) => {
        gsap.fromTo(
          el,
          { yPercent: 14, rotation: i % 2 ? 3 : -3, autoAlpha: 0.35 },
          {
            yPercent: 0,
            rotation: 0,
            autoAlpha: 1,
            ease: 'power2.out',
            scrollTrigger: { trigger: el, containerAnimation: move, start: 'left 100%', end: 'left 62%', scrub: true },
          }
        );
      });
    }, outer);

    ScrollTrigger.refresh();
    return () => {
      ScrollTrigger.removeEventListener('refreshInit', setHeight);
      ctx.revert();
      outer.style.height = '';
    };
  }, []);

  const current = FESTIVE_TIMELINE[active];

  return (
    <div ref={outerRef} data-festive-outer className="relative -mx-5 sm:-mx-10">
      <div className={reduced ? '' : 'sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden'}>
        {/* what is in view right now */}
        <div className="mb-6 flex items-end justify-between gap-4 px-5 sm:px-10" aria-live="polite">
          <p className="font-mono text-[10px] tracking-[0.14em] text-white/50">
            {String(active + 1).padStart(2, '0')} / {String(FESTIVE_TIMELINE.length).padStart(2, '0')} · {current.occasion.toUpperCase()}
          </p>
          <p className="hidden font-mono text-[10px] tracking-[0.14em] text-white/40 sm:block">
            {reduced ? 'SCROLL SIDEWAYS TO MOVE THROUGH THE YEAR' : 'KEEP SCROLLING TO MOVE THROUGH THE YEAR'}
          </p>
        </div>

        <div className={reduced ? 'gd-no-scrollbar overflow-x-auto' : ''}>
          <div ref={trackRef} className="relative flex w-max items-end gap-8 px-5 pb-10 will-change-transform sm:gap-14 sm:px-10">
            {/* the year line */}
            <span aria-hidden="true" className="absolute bottom-4 left-0 right-0 h-px bg-white/15" />
            {FESTIVE_TIMELINE.map((f, i) => {
              const video = f.artwork.previewSrc;
              return (
                <figure key={f.artwork.id} data-fest className="relative shrink-0">
                  <figcaption className="mb-3">
                    <span className="block font-mono text-[10px] tracking-[0.12em] text-[#5fb3e6]">
                      {f.date ? f.date.toUpperCase() : '—'}
                    </span>
                    <span className="mt-1 block text-base font-medium tracking-[-0.01em] text-white sm:text-lg">{f.occasion}</span>
                    <span className="block font-mono text-[9px] tracking-[0.12em] text-white/45">{f.client.toUpperCase()}</span>
                  </figcaption>
                  <button
                    type="button"
                    onClick={() => onSelect({ cluster: FESTIVE_CLUSTER, artwork: f.artwork })}
                    aria-label={`Open ${f.occasion} creative for ${f.client}`}
                    className="block overflow-hidden rounded-[10px] bg-white/5 shadow-[0_30px_60px_-30px_rgba(0,112,184,0.6)]"
                    style={{ height: ITEM_H, aspectRatio: `${f.w} / ${f.h}` }}
                  >
                    {video ? (
                      <video src={video} poster={f.artwork.fullSrc} muted loop playsInline autoPlay className="h-full w-full object-contain" />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={f.artwork.fullSrc} alt={`${f.client}, ${f.occasion}`} loading={i < 4 ? 'eager' : 'lazy'} draggable={false} className="h-full w-full object-contain" />
                    )}
                  </button>
                  {/* marker on the year line */}
                  <span
                    aria-hidden="true"
                    className={`absolute -bottom-[1.8rem] left-0 h-2.5 w-2.5 rounded-full transition-colors duration-300 ${i <= active ? 'bg-[#5fb3e6]' : 'bg-white/30'}`}
                  />
                </figure>
              );
            })}
          </div>
        </div>

        {!reduced && (
          <div className="mx-5 mt-2 h-[2px] overflow-hidden bg-white/10 sm:mx-10" aria-hidden="true">
            <div ref={fillRef} className="h-full origin-left scale-x-0 bg-brand-grad" />
          </div>
        )}
      </div>
    </div>
  );
}
