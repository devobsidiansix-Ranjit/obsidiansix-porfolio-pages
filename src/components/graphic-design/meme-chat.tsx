'use client';

import { useEffect, useRef, useState } from 'react';
import { MEME_CLUSTER, MEMES } from '@/lib/graphic-design-showcase';
import type { WorkGalleryItem } from '@/components/graphic-design/works-gallery-3d';

type Props = { onSelect: (item: WorkGalleryItem) => void };

/**
 * Memes are made to be forwarded, so they are shown arriving in a chat thread:
 * a typing indicator, then the meme as an image message, one after another,
 * when the thread scrolls into view. Replay runs it again.
 */
export default function MemeChat({ onSelect }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(0);
  const [typing, setTyping] = useState(false);
  const [run, setRun] = useState(0);
  const started = useRef(false);
  const bodyRef = useRef<HTMLDivElement>(null);

  // keep the newest message in view, like a real thread
  useEffect(() => {
    const b = bodyRef.current;
    if (b) b.scrollTo({ top: b.scrollHeight, behavior: 'smooth' });
  }, [shown, typing]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(MEMES.length);
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !started.current) {
          started.current = true;
          setRun((r) => r + 1);
        }
      },
      { threshold: 0.35 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // play the thread: typing → message, for each meme
  useEffect(() => {
    if (!run) return;
    setShown(0);
    const timers: number[] = [];
    let t = 300;
    MEMES.forEach((_, i) => {
      timers.push(window.setTimeout(() => setTyping(true), t));
      t += 1100;
      timers.push(window.setTimeout(() => { setTyping(false); setShown(i + 1); }, t));
      t += 900;
    });
    return () => timers.forEach(clearTimeout);
  }, [run]);

  return (
    <div ref={ref} className="mx-auto grid max-w-5xl items-center gap-10 lg:grid-cols-[1fr_26rem]">
      <div className="order-2 lg:order-1">
        <p className="max-w-md text-2xl font-medium leading-tight tracking-[-0.02em] text-white sm:text-3xl">
          Business advice that people actually forward.
        </p>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-white/60">
          A meme series for AB Capital: pop-culture formats carrying UAE business-setup messages,
          built to be shared rather than scrolled past.
        </p>
        <button
          type="button"
          onClick={() => setRun((r) => r + 1)}
          className="mt-6 rounded-full border border-white/20 px-4 py-2 font-mono text-[10px] tracking-[0.1em] text-white/75 transition-colors hover:border-transparent hover:bg-white hover:text-[#1B1B1B]"
        >
          ↻ REPLAY THE THREAD
        </button>
      </div>

      {/* chat window */}
      <div className="order-1 overflow-hidden rounded-[22px] bg-[#0f1720] shadow-[0_40px_80px_-40px_rgba(0,112,184,0.7)] ring-1 ring-white/10 lg:order-2">
        <div className="flex items-center gap-3 border-b border-white/10 bg-white/[0.04] px-4 py-3">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-grad text-[11px] font-semibold text-white" aria-hidden="true">AB</span>
          <span className="leading-tight">
            <span className="block text-sm font-semibold text-white">AB Capital</span>
            <span className="block text-[11px] text-white/50">{typing ? 'typing…' : 'meme series'}</span>
          </span>
        </div>
        <div
          ref={bodyRef}
          data-lenis-prevent
          className="gd-no-scrollbar flex h-[34rem] flex-col gap-3 overflow-y-auto p-4"
          aria-live="polite"
        >
          <span className="mt-auto" aria-hidden="true" />
          {MEMES.slice(0, shown).map((m, i) => (
            <button
              key={`${run}-${m.artwork.id}`}
              type="button"
              onClick={() => onSelect({ cluster: MEME_CLUSTER, artwork: m.artwork })}
              aria-label={`Open meme ${i + 1} full size`}
              className="gd-bubble-in w-[78%] max-w-[15rem] shrink-0 self-start overflow-hidden rounded-[16px] rounded-bl-[4px] bg-[#1d2a36] p-1"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.artwork.fullSrc} alt={`AB Capital meme ${i + 1}`} draggable={false} className="block w-full rounded-[12px]" style={{ aspectRatio: `${m.w} / ${m.h}` }} />
            </button>
          ))}
          {typing && (
            <span className="gd-bubble-in flex w-16 shrink-0 items-center justify-center gap-1 self-start rounded-[16px] rounded-bl-[4px] bg-[#1d2a36] py-3" aria-label="typing">
              <span className="gd-typing-dot" />
              <span className="gd-typing-dot [animation-delay:0.15s]" />
              <span className="gd-typing-dot [animation-delay:0.3s]" />
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
