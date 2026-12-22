'use client';

import { forwardRef, memo, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { Eye, Volume2, VolumeX } from 'lucide-react';

// Case study: real organic reels for Tathya Baan, with view counts from the profile screenshots.
// Pinned by the page: scroll fans three phones in, then walks a coverflow through them while the
// "organic views" counter climbs. The phone at the front plays (muted until tapped).

export type ViralReel = {
  id: string;
  src: string;
  poster: string;
  title: string;
  caption: string;
  views?: number; // millions
  duration: string;
  tag: string;
};

export const VIRAL: ViralReel[] = [
  {
    id: 'tathya-flag',
    src: '/social-media/tathya-flag.mp4',
    poster: '/social-media/tathya-flag.jpg',
    title: 'सही समय पर लहराते हुए भारतीय ध्वज',
    caption: 'A 27-second news moment, cut for the replay.',
    views: 8.3,
    duration: '0:27',
    tag: 'Current affairs',
  },
  {
    id: 'tathya-vishwaguru',
    src: '/social-media/tathya-vishwaguru.mp4',
    poster: '/social-media/tathya-vishwaguru.jpg',
    title: 'भारत बन रहा है विश्व गुरु',
    caption: '“Wait for it” hook, one arrow, a comment prompt at the end.',
    views: 1.2,
    duration: '0:24',
    tag: 'Current affairs',
  },
  {
    id: 'tathya-papers',
    src: '/social-media/tathya-papers.mp4',
    poster: '/social-media/tathya-papers.jpg',
    title: '51 solved papers, subject-wise',
    caption: 'Kinetic-type promo for their exam book, built from the same audience.',
    duration: '1:08',
    tag: 'Product promo',
  },
];

const HANDLE = '@tathyabaanofficial';
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

export type ViralApi = {
  /** Entry, 0 → 1 while the section rises into view */
  setEnter: (e: number) => void;
  /** Pinned scroll, 0 → 1 */
  setProgress: (p: number) => void;
  /** Whether the pin is active: videos only play while it is */
  setLive: (live: boolean) => void;
};

type Props = { blob: string; onPick: (i: number) => void };

const ViralSection = memo(
  forwardRef<ViralApi, Props>(function ViralSection({ blob, onPick }, ref) {
    const cards = useRef<(HTMLDivElement | null)[]>([]);
    const dims = useRef<(HTMLDivElement | null)[]>([]);
    const videos = useRef<(HTMLVideoElement | null)[]>([]);
    const countRef = useRef<HTMLSpanElement>(null);
    const barRef = useRef<HTMLDivElement>(null);
    const state = useRef({ enter: 0, p: 0, live: false, active: 0, sound: false });
    const [active, setActive] = useState(0);
    const [sound, setSound] = useState(false);

    const syncVideos = () => {
      const s = state.current;
      videos.current.forEach((v, k) => {
        if (!v) return;
        v.muted = !(s.sound && k === s.active);
        if (s.live && k === s.active) v.play().catch(() => {});
        else v.pause();
      });
    };

    const render = () => {
      const s = state.current;
      const n = VIRAL.length;
      const small = window.innerWidth < 1024;
      const e = easeOut(clamp01(s.enter));
      const f = clamp01((s.p - 0.06) / 0.8) * (n - 1);
      const w = cards.current[0]?.offsetWidth ?? 300;
      const spacing = w * (small ? 0.74 : 0.9);
      const lift = window.innerHeight * 0.55;

      cards.current.forEach((card, i) => {
        if (!card) return;
        const d = i - f;
        const ad = Math.abs(d);
        card.style.transform =
          `translate(-50%, -50%) translate3d(${d * spacing}px, ${(1 - e) * lift * (1 + i * 0.35)}px, ${-Math.min(ad, 2) * 140}px) ` +
          `rotateY(${Math.max(-1.5, Math.min(1.5, d)) * -22}deg) rotateZ(${(1 - e) * (i - 1) * 8}deg) ` +
          `scale(${1 - Math.min(ad, 1.5) * 0.12})`;
        card.style.opacity = String(e * (ad <= 1 ? 1 - ad * 0.2 : clamp01((1.7 - ad) / 0.7) * 0.8));
        card.style.visibility = ad > 1.7 ? 'hidden' : 'visible';
        card.style.zIndex = String(10 - Math.round(ad * 2));
        const dim = dims.current[i];
        if (dim) dim.style.opacity = String(Math.min(ad, 1) * 0.55);
      });

      // Organic views counter: 0 → 8.3M on the way in, then climbs as each reel takes the front
      let total = 0;
      let acc = 0;
      VIRAL.forEach((r, i) => {
        if (!r.views) return;
        total += r.views * (i === 0 ? easeOut(clamp01((s.enter - 0.35) / 0.65 + s.p / 0.06)) : clamp01(f - (i - 1)));
        acc += r.views;
      });
      if (countRef.current) countRef.current.textContent = Math.min(total, acc).toFixed(1);
      if (barRef.current) barRef.current.style.transform = `scaleX(${clamp01(s.p / 0.86)})`;

      const a = Math.round(f);
      if (a !== s.active) {
        s.active = a;
        setActive(a);
        syncVideos();
      }
    };

    useImperativeHandle(ref, () => ({
      setEnter(e) {
        state.current.enter = e;
        render();
      },
      setProgress(p) {
        state.current.p = p;
        render();
      },
      setLive(live) {
        if (state.current.live === live) return;
        state.current.live = live;
        syncVideos();
      },
    }));

    useLayoutEffect(() => {
      render();
      const onResize = () => render();
      window.addEventListener('resize', onResize);
      return () => window.removeEventListener('resize', onResize);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const onCard = (i: number) => {
      if (i !== state.current.active) {
        onPick(i);
        return;
      }
      state.current.sound = !state.current.sound;
      setSound(state.current.sound);
      syncVideos();
    };

    const reel = VIRAL[active];

    return (
      <section data-theme="indigo" data-blob={blob} className="so-viral relative h-[100svh] overflow-hidden">
        <div className="so-viral-grid relative z-10 h-full px-5 pb-20 pt-20 sm:px-10 lg:py-0">
          {/* Heading */}
          <div className="[grid-area:head] lg:self-end lg:pb-6">
            <p className="text-[10px] font-medium uppercase tracking-[0.16em] opacity-60">(Case study) · Tathya Baan</p>
            <h2 className="mt-2 text-[10vw] font-semibold leading-[0.95] tracking-[-0.045em] sm:text-6xl lg:text-[4.6vw]">
              Real reels. <span className="font-serif font-normal italic text-[#0070B8]">Real reach.</span>
            </h2>
            <p className="mt-4 hidden max-w-sm text-white/65 lg:block">
              Hindi news and current-affairs reels for {HANDLE}. Scripted, cut and posted organically, with ₹0 behind them.
            </p>
          </div>

          {/* Phones */}
          <div className="relative min-h-0 [grid-area:stage] [perspective:1400px]">
            {VIRAL.map((r, i) => (
              <div
                key={r.id}
                ref={(el) => {
                  cards.current[i] = el;
                }}
                data-cursor={i === active ? (sound ? 'Mute' : 'Sound') : 'View'}
                onClick={() => onCard(i)}
                className="absolute left-1/2 top-1/2 aspect-[9/16] h-[min(48svh,100%)] cursor-pointer overflow-hidden rounded-[1.6rem] border border-white/15 bg-black shadow-[0_40px_80px_-20px_rgba(0,0,0,0.6)] will-change-transform lg:h-[68svh] lg:rounded-[2.2rem]"
                style={{ opacity: 0 }}
              >
                <video
                  ref={(el) => {
                    videos.current[i] = el;
                  }}
                  src={r.src}
                  poster={r.poster}
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  className="absolute inset-0 h-full w-full object-cover"
                />
                {/* Top: profile row */}
                <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center gap-2 bg-gradient-to-b from-black/60 to-transparent px-3 pb-6 pt-3 text-[11px] font-semibold text-white">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-[#FFD400] text-[9px] font-bold text-black">त</span>
                  {HANDLE}
                </div>
                {/* Bottom: views + sound */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/70 to-transparent px-3 pb-3 pt-10 text-white">
                  <span className="flex items-center gap-1.5 text-sm font-semibold">
                    {r.views ? (
                      <>
                        <Eye className="h-4 w-4" /> {r.views}M
                      </>
                    ) : (
                      <span className="text-[11px] uppercase tracking-[0.14em] opacity-80">{r.tag}</span>
                    )}
                  </span>
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-white/15 backdrop-blur">
                    {i === active && sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                  </span>
                </div>
                <div
                  ref={(el) => {
                    dims.current[i] = el;
                  }}
                  className="pointer-events-none absolute inset-0 bg-[#19183A]"
                  style={{ opacity: 0 }}
                />
              </div>
            ))}
          </div>

          {/* Counter + active reel */}
          <div className="flex flex-col gap-3 [grid-area:info] lg:block lg:self-start lg:pt-6">
            <div>
              <p className="text-4xl font-semibold leading-none tracking-[-0.05em] sm:text-7xl lg:text-[6.2vw]">
                <span ref={countRef}>0.0</span>M<span className="text-[#0070B8]">+</span>
              </p>
              <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.14em] opacity-60">Organic views · ₹0 on ads</p>
            </div>
            <div key={reel.id} className="so-viral-swap lg:mt-8 lg:max-w-sm">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0070B8]">
                {String(active + 1).padStart(2, '0')} / {String(VIRAL.length).padStart(2, '0')} · {reel.tag} · {reel.duration}
              </p>
              <p className="mt-1.5 text-base font-semibold leading-snug sm:text-xl">{reel.title}</p>
              <p className="mt-1 hidden text-sm text-white/60 sm:block">{reel.caption}</p>
            </div>
            <div className="mt-6 hidden h-px w-full max-w-sm bg-white/15 lg:block">
              <div ref={barRef} className="h-full origin-left bg-brand-grad" style={{ transform: 'scaleX(0)' }} />
            </div>
          </div>
        </div>
      </section>
    );
  })
);

export default ViralSection;
