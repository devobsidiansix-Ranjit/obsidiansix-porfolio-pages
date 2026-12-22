'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { BUSINESS_CARDS } from '@/lib/graphic-design-showcase';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * Business cards on a lit studio stage: one real card at a time, front and back from the print files.
 * The card tilts toward the pointer (fine pointers only) and flips on click, tap or the Flip button.
 */
export default function BusinessCardStudio() {
  const [activeId, setActiveId] = useState(BUSINESS_CARDS[0].id);
  const [editionIdx, setEditionIdx] = useState(0);
  const [showBack, setShowBack] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const flipRef = useRef<HTMLButtonElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const reducedRef = useRef(false);

  const card = BUSINESS_CARDS.find((c) => c.id === activeId) ?? BUSINESS_CARDS[0];
  const edition = card.editions[Math.min(editionIdx, card.editions.length - 1)];
  const hasBack = !!edition.back;

  useEffect(() => {
    reducedRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  // Pointer tilt + moving light, desktop only
  useEffect(() => {
    const stage = stageRef.current;
    const tilt = tiltRef.current;
    if (!stage || !tilt) return;
    if (reducedRef.current || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    const rx = gsap.quickTo(tilt, 'rotationX', { duration: 0.6, ease: 'power3.out' });
    const ry = gsap.quickTo(tilt, 'rotationY', { duration: 0.6, ease: 'power3.out' });
    const sx = gsap.quickTo(shadowRef.current, 'x', { duration: 0.6, ease: 'power3.out' });
    const sy = gsap.quickTo(shadowRef.current, 'y', { duration: 0.6, ease: 'power3.out' });

    const move = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      rx(-py * 12);
      ry(px * 16);
      sx(-px * 26);
      sy(-py * 14 + 18);
      stage.style.setProperty('--gx', `${50 + px * 70}%`);
      stage.style.setProperty('--gy', `${50 + py * 70}%`);
    };
    const leave = () => {
      rx(0);
      ry(0);
      sx(0);
      sy(18);
      stage.style.setProperty('--gx', '30%');
      stage.style.setProperty('--gy', '20%');
    };
    stage.addEventListener('pointermove', move);
    stage.addEventListener('pointerleave', leave);
    return () => {
      stage.removeEventListener('pointermove', move);
      stage.removeEventListener('pointerleave', leave);
    };
  }, []);

  // Flip
  useEffect(() => {
    if (!flipRef.current) return;
    gsap.to(flipRef.current, {
      rotationY: showBack ? 180 : 0,
      duration: reducedRef.current ? 0 : 0.95,
      ease: 'power3.inOut',
    });
  }, [showBack]);

  // A new card is set down on the stage
  useIsoLayoutEffect(() => {
    if (!flipRef.current || reducedRef.current) return;
    gsap.fromTo(
      flipRef.current,
      { y: -46, rotationZ: -4, autoAlpha: 0 },
      { y: 0, rotationZ: 0, autoAlpha: 1, duration: 0.7, ease: 'power3.out' }
    );
  }, [activeId, editionIdx]);

  const choose = (id: string) => {
    if (id === activeId) return;
    if (flipRef.current) gsap.set(flipRef.current, { rotationY: 0 });
    setShowBack(false);
    setEditionIdx(0);
    setActiveId(id);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-10">
      <div
        ref={stageRef}
        className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-[1.25rem] sm:aspect-[16/10]"
        style={{
          background:
            'radial-gradient(70% 60% at 50% 38%, #3a3a3e 0%, #1c1c1f 55%, #0d0d0e 100%)',
        }}
      >
        {/* surface grain so the stage reads as a physical desk, not a flat panel */}
        <div className="gd-grain pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />

        <div className="relative w-[84%] max-w-[36rem]" style={{ perspective: '1800px' }}>
          {/* contact shadow */}
          <div
            ref={shadowRef}
            aria-hidden="true"
            className="absolute inset-x-[6%] bottom-[-6%] h-[30%] rounded-[50%] bg-black/70 blur-2xl"
            style={{ transform: 'translateY(18px)' }}
          />
          <div ref={tiltRef} style={{ transformStyle: 'preserve-3d' }}>
            <button
              ref={flipRef}
              type="button"
              onClick={() => hasBack && setShowBack((v) => !v)}
              aria-label={
                hasBack
                  ? `${card.client} business card, showing the ${showBack ? 'back' : 'front'}. Flip it.`
                  : `${card.client} business card, single-sided`
              }
              className={`relative block w-full rounded-[6px] outline-none focus-visible:ring-2 focus-visible:ring-[#0070B8] focus-visible:ring-offset-4 focus-visible:ring-offset-[#1c1c1f] ${hasBack ? 'cursor-pointer' : 'cursor-default'}`}
              style={{ aspectRatio: String(card.ratio), transformStyle: 'preserve-3d' }}
            >
              <span className="gd-card-face gd-grain shadow-[0_1px_0_rgba(255,255,255,0.35)_inset,0_2px_3px_rgba(0,0,0,0.45),0_24px_48px_-12px_rgba(0,0,0,0.6)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={edition.front} alt={`${card.client} business card, front`} draggable={false} />
              </span>
              {edition.back && (
                <span
                  className="gd-card-face gd-grain shadow-[0_1px_0_rgba(255,255,255,0.35)_inset,0_2px_3px_rgba(0,0,0,0.45),0_24px_48px_-12px_rgba(0,0,0,0.6)]"
                  style={{ transform: 'rotateY(180deg)' }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={edition.back} alt={`${card.client} business card, back`} draggable={false} />
                </span>
              )}
            </button>
          </div>
        </div>

        {/* stage controls */}
        <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-3 sm:inset-x-6 sm:bottom-5">
          <div className="flex items-center gap-2">
            {hasBack && (
              <div className="flex rounded-full border border-white/15 p-0.5 font-mono text-[10px] tracking-[0.1em]">
                {(['Front', 'Back'] as const).map((s) => {
                  const on = (s === 'Back') === showBack;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setShowBack(s === 'Back')}
                      aria-pressed={on}
                      className={`rounded-full px-3 py-1.5 transition-colors ${on ? 'bg-white text-[#1B1B1B]' : 'text-white/65 hover:text-white'}`}
                    >
                      {s.toUpperCase()}
                    </button>
                  );
                })}
              </div>
            )}
            {card.editions.length > 1 && (
              <div className="flex rounded-full border border-white/15 p-0.5 font-mono text-[10px] tracking-[0.1em]">
                {card.editions.map((ed, i) => (
                  <button
                    key={ed.name}
                    type="button"
                    onClick={() => setEditionIdx(i)}
                    aria-pressed={i === editionIdx}
                    className={`rounded-full px-3 py-1.5 transition-colors ${i === editionIdx ? 'bg-brand-grad text-white' : 'text-white/65 hover:text-white'}`}
                  >
                    {ed.name.toUpperCase()}
                  </button>
                ))}
              </div>
            )}
          </div>
          <p className="font-mono text-[10px] tracking-[0.1em] text-white/45">
            {hasBack ? (
              <>
                <span className="hidden sm:inline">CLICK THE CARD TO FLIP</span>
                <span className="sm:hidden">TAP TO FLIP</span>
              </>
            ) : (
              'SINGLE-SIDED'
            )}
          </p>
        </div>
      </div>

      {/* client index */}
      <ol className="gd-no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 sm:-mx-10 sm:px-10 lg:mx-0 lg:flex-col lg:gap-0 lg:overflow-visible lg:px-0">
        {BUSINESS_CARDS.map((c, i) => {
          const on = c.id === activeId;
          return (
            <li key={c.id} className="shrink-0 lg:border-t lg:border-white/10 lg:last:border-b">
              <button
                type="button"
                onClick={() => choose(c.id)}
                aria-current={on}
                className={`group flex w-full items-baseline gap-4 rounded-full border px-4 py-2 text-left transition-colors lg:rounded-none lg:border-0 lg:px-0 lg:py-4 ${on ? 'border-white/40 text-white' : 'border-white/10 text-white/55 hover:text-white'}`}
              >
                <span className={`font-mono text-[10px] tracking-[0.12em] ${on ? 'text-[#5fb3e6]' : ''}`}>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="whitespace-nowrap text-sm font-medium tracking-[-0.01em] lg:whitespace-normal lg:text-lg">
                  {c.client}
                </span>
                <span className="ml-auto hidden font-mono text-[9px] tracking-[0.12em] text-white/40 lg:inline">
                  {c.editions.length > 1 ? `${c.editions.length} EDITIONS` : 'FRONT + BACK'}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
