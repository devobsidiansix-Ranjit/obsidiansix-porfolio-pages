'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { MOTIONS, MOTION_CLUSTER } from '@/lib/graphic-design-showcase';
import type { WorkGalleryItem } from '@/components/graphic-design/works-gallery-3d';

type Props = { onSelect: (item: WorkGalleryItem) => void };

/**
 * Motion graphics in the vertical, story-style player they were made for:
 * segmented progress on top, tap the left or right side to move, it advances when a clip ends.
 * Plays only while on screen, starts muted, sound on request. Reduced motion: no autoplay.
 */
export default function MotionStories({ onSelect }: Props) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [visible, setVisible] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const barRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const reducedRef = useRef(false);
  const userPausedRef = useRef(false);

  const clip = MOTIONS[index];

  useEffect(() => {
    reducedRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const el = wrapRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.45 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // play while visible (unless the visitor paused it or prefers reduced motion)
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (visible && !userPausedRef.current && !reducedRef.current) {
      v.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    } else {
      v.pause();
      setPlaying(false);
    }
  }, [visible, index]);

  // progress bars follow the clip's own time
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const v = videoRef.current;
      barRefs.current.forEach((b, i) => {
        if (!b) return;
        const p = i < index ? 1 : i > index ? 0 : v && v.duration ? v.currentTime / v.duration : 0;
        b.style.transform = `scaleX(${p})`;
      });
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [index]);

  const go = useCallback((dir: 1 | -1) => {
    setIndex((i) => (i + dir + MOTIONS.length) % MOTIONS.length);
  }, []);

  const toggle = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      userPausedRef.current = false;
      v.play().then(() => setPlaying(true)).catch(() => {});
    } else {
      userPausedRef.current = true;
      v.pause();
      setPlaying(false);
    }
  };

  return (
    <div ref={wrapRef} className="grid items-center gap-8 lg:grid-cols-[auto_1fr] lg:gap-16">
      {/* the phone-sized player */}
      <div
        className="relative mx-auto overflow-hidden rounded-[26px] bg-black shadow-[0_50px_100px_-40px_rgba(0,112,184,0.75)] ring-1 ring-white/10"
        style={{ height: 'min(78svh, 720px, calc(88vw * 16 / 9))', aspectRatio: '9 / 16' }}
      >
        <video
          key={clip.artwork.id}
          ref={videoRef}
          src={clip.video}
          poster={clip.poster}
          muted={muted}
          playsInline
          preload="metadata"
          onEnded={() => go(1)}
          className="absolute inset-0 h-full w-full object-contain"
        />

        {/* segmented progress */}
        <div className="absolute inset-x-3 top-3 z-20 flex gap-1" aria-hidden="true">
          {MOTIONS.map((m, i) => (
            <span key={m.artwork.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
              <span ref={(el) => { barRefs.current[i] = el; }} className="block h-full origin-left scale-x-0 bg-white" />
            </span>
          ))}
        </div>
        <div className="absolute inset-x-3 top-6 z-20 flex items-center gap-2 pt-1">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-grad text-[9px] font-semibold text-white" aria-hidden="true">
            {clip.client.split(' ').map((w) => w[0]).join('').slice(0, 2)}
          </span>
          <span className="text-[12px] font-semibold text-white drop-shadow">{clip.client}</span>
        </div>

        {/* tap zones: left = previous, right = next */}
        <button type="button" aria-label="Previous motion" onClick={() => go(-1)} className="absolute inset-y-16 left-0 z-10 w-1/3" />
        <button type="button" aria-label="Next motion" onClick={() => go(1)} className="absolute inset-y-16 right-0 z-10 w-1/3" />

        <div className="absolute inset-x-3 bottom-3 z-20 flex items-center justify-between">
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? 'Pause' : 'Play'}
            className="grid h-10 w-10 place-items-center rounded-full bg-black/45 text-white backdrop-blur-sm transition-colors hover:bg-white hover:text-[#1B1B1B]"
          >
            {playing ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Turn sound on' : 'Mute'}
            className="grid h-10 w-10 place-items-center rounded-full bg-black/45 text-white backdrop-blur-sm transition-colors hover:bg-white hover:text-[#1B1B1B]"
          >
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
        </div>
      </div>

      {/* clip list */}
      <ol className="mx-auto w-full max-w-xl">
        {MOTIONS.map((m, i) => {
          const on = i === index;
          return (
            <li key={m.artwork.id} className="border-t border-white/10 last:border-b">
              <div className="flex items-center gap-4 py-4">
                <button
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-current={on}
                  className={`flex flex-1 items-center gap-4 text-left transition-colors ${on ? 'text-white' : 'text-white/50 hover:text-white'}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.artwork.imageSrc} alt="" className={`h-16 w-12 rounded-md object-cover transition-opacity ${on ? 'opacity-100' : 'opacity-50'}`} />
                  <span>
                    <span className={`block font-mono text-[10px] tracking-[0.12em] ${on ? 'text-[#5fb3e6]' : ''}`}>MOTION {String(i + 1).padStart(2, '0')}</span>
                    <span className="block text-lg font-medium tracking-[-0.01em]">{m.client}</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelect({ cluster: MOTION_CLUSTER, artwork: m.artwork })}
                  className="rounded-full border border-white/15 px-3 py-1.5 font-mono text-[9px] tracking-[0.1em] text-white/60 transition-colors hover:border-transparent hover:bg-white hover:text-[#1B1B1B]"
                >
                  DETAILS
                </button>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
