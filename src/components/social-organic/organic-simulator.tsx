'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { POSTS, thumb } from './organic-data';

gsap.registerPlugin(ScrollTrigger);

// "Growth simulator": shows what consistent organic posting compounds into over a year, with ₹0 on ads.
// Illustrative model with sample rates, not a promise.

const STARTS = [500, 1000, 5000, 10000];
const MILESTONES = [1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000];
const CPM = 150; // ₹ per 1,000 impressions if the same reach were bought with ads (sample)
const GRID = 12;

const short = (n: number) =>
  n >= 100000 ? `${(n / 100000).toFixed(1).replace(/\.0$/, '')}L` : n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k` : String(Math.round(n));
const inr = (n: number) =>
  n >= 100000 ? `₹${(n / 100000).toFixed(1).replace(/\.0$/, '')} lakh` : `₹${Math.round(n).toLocaleString('en-IN')}`;

function model(start: number, perWeek: number) {
  // More posts -> faster monthly growth, with diminishing returns
  const g = 0.015 + 0.0105 * perWeek - 0.0003 * perWeek * perWeek;
  const followers = Array.from({ length: 13 }, (_, m) => start * Math.pow(1 + g, m));
  const idle = Array.from({ length: 13 }, (_, m) => start * Math.pow(0.993, m));
  // Monthly reach: every post is seen by a share of followers plus new people from shares / explore
  const reach = followers.map((f) => perWeek * 4.33 * f * 0.45);
  return { g, followers, idle, reach };
}

// Number that counts to its new value instead of jumping
function Count({ value, format }: { value: number; format: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const cur = useRef(value);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const state = { v: cur.current };
    const tween = gsap.to(state, {
      v: value,
      duration: 0.7,
      ease: 'power3.out',
      onUpdate: () => {
        cur.current = state.v;
        el.textContent = format(state.v);
      },
    });
    return () => {
      tween.kill();
    };
  }, [value, format]);
  return <span ref={ref}>{format(value)}</span>;
}

export default function OrganicSimulator() {
  const [start, setStart] = useState(1000);
  const [perWeek, setPerWeek] = useState(5);
  const [months, setMonths] = useState(12);
  const [hover, setHover] = useState<number | null>(null);
  const sectionRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<SVGSVGElement>(null);

  const { followers, idle, reach } = useMemo(() => model(start, perWeek), [start, perWeek]);
  const now = followers[months];
  const growth = (now / start - 1) * 100;
  const published = Math.round(perWeek * 4.33 * months);
  const totalReach = reach.slice(1, months + 1).reduce((a, b) => a + b, 0);
  const adCost = (totalReach / 1000) * CPM;
  const filled = Math.min(GRID, Math.max(1, Math.round((published / (14 * 4.33 * 12)) * GRID * 1.6)));

  // Chart geometry (scale fixed to the 12-month value so moving "months" doesn't rescale)
  const W = 600;
  const H = 260;
  const PAD = { l: 8, r: 8, t: 18, b: 26 };
  const top = followers[12] * 1.12;
  const x = (m: number) => PAD.l + (m / 12) * (W - PAD.l - PAD.r);
  const y = (v: number) => H - PAD.b - (v / top) * (H - PAD.t - PAD.b);
  const line = (arr: number[], to = 12) => arr.slice(0, to + 1).map((v, m) => `${m ? 'L' : 'M'}${x(m).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const area = `${line(followers, months)} L${x(months)},${y(0)} L${x(0)},${y(0)} Z`;
  const milestones = MILESTONES.filter((t) => t > start && t <= followers[12]).map((t) => {
    // month (fractional) when the curve crosses t
    const m = Math.log(t / start) / Math.log(followers[1] / start);
    return { t, m };
  });
  const shown = hover ?? months;

  const monthFromEvent = (clientX: number) => {
    const r = chartRef.current?.getBoundingClientRect();
    if (!r) return null;
    const m = Math.round(((clientX - r.left) / r.width) * 12);
    return Math.min(12, Math.max(1, m));
  };

  // Draw the curves once when the section scrolls into view
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.so-sim-draw',
        { strokeDashoffset: 1 },
        { strokeDashoffset: 0, duration: 1.6, ease: 'power3.inOut', stagger: 0.2, scrollTrigger: { trigger: chartRef.current, start: 'top 80%', once: true } }
      );
      gsap.fromTo(
        '.so-sim-reveal',
        { y: 40, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out', stagger: 0.08, scrollTrigger: { trigger: sectionRef.current, start: 'top 70%', once: true } }
      );
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={sectionRef} className="relative">
      {/* Intro */}
      <div className="so-sim-reveal flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] opacity-60">(Growth simulator)</p>
          <h2 className="mt-3 max-w-3xl text-4xl font-semibold leading-[1] tracking-[-0.045em] sm:text-6xl">
            What consistency <span className="font-serif font-normal italic text-[#FD7B28]">compounds</span> into
          </h2>
        </div>
        <p className="max-w-sm text-sm leading-relaxed opacity-75">
          Organic growth snowballs: every post reaches new people, some of them follow, and they share your next post with even more people. Move the controls
          to see what a year of steady posting does, with <b className="text-[#FD7B28]">₹0 on ads</b>.
        </p>
      </div>

      {/* How it works, in three beats */}
      <ol className="so-sim-reveal mt-10 grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
        {[
          ['Post consistently', 'Reels and carousels every week'],
          ['People share & follow', 'Saves and DMs push you to new feeds'],
          ['Next post reaches more', 'A bigger audience, so growth speeds up'],
        ].map(([t, d], i) => (
          <li key={t} className="flex items-center gap-4 rounded-2xl border border-[#052D69]/10 bg-white/60 p-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#052D69] text-xs font-semibold text-white">{i + 1}</span>
            <span>
              <span className="block font-semibold">{t}</span>
              <span className="block text-xs opacity-65">{d}</span>
            </span>
          </li>
        ))}
      </ol>

      <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-[1.35fr_1fr]">
        {/* Chart + controls */}
        <div className="so-sim-reveal rounded-[1.75rem] bg-white p-5 text-[#19183A] shadow-[0_30px_80px_-40px_rgba(5,45,105,0.4)] sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#052D69]/60">Followers after {shown} {shown === 1 ? 'month' : 'months'}</p>
              <p className="mt-1 text-5xl font-semibold tracking-[-0.05em] text-[#052D69] sm:text-7xl">
                <Count value={followers[shown]} format={(n) => Math.round(n).toLocaleString('en-IN')} />
              </p>
            </div>
            <span className="rounded-full bg-[#FD7B28]/10 px-3 py-1.5 text-xs font-semibold text-[#FD7B28]">
              +<Count value={(followers[shown] / start - 1) * 100} format={(n) => `${Math.round(n)}%`} /> vs today
            </span>
          </div>

          {/* Chart */}
          <svg
            ref={chartRef}
            viewBox={`0 0 ${W} ${H}`}
            className="mt-6 h-auto w-full touch-none select-none overflow-visible"
            data-cursor="Drag"
            onPointerMove={(e) => setHover(monthFromEvent(e.clientX))}
            onPointerLeave={() => setHover(null)}
            onPointerDown={(e) => {
              const m = monthFromEvent(e.clientX);
              if (m) setMonths(m);
            }}
          >
            <defs>
              <linearGradient id="so-sim-fill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#FD7B28" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#FD7B28" stopOpacity="0" />
              </linearGradient>
            </defs>
            {/* grid */}
            {[0.25, 0.5, 0.75].map((f) => (
              <line key={f} x1={PAD.l} x2={W - PAD.r} y1={y(top * f)} y2={y(top * f)} stroke="#052D69" strokeOpacity="0.07" />
            ))}
            {/* selected range */}
            <path d={area} fill="url(#so-sim-fill)" className="transition-[d] duration-500" />
            {/* full-year projection (dashed) + selected part (solid) */}
            <path d={line(followers)} fill="none" stroke="#FD7B28" strokeOpacity="0.35" strokeWidth="2" strokeDasharray="4 6" vectorEffect="non-scaling-stroke" />
            <path className="so-sim-draw transition-[d] duration-500" pathLength={1} strokeDasharray="1" d={line(followers, months)} fill="none" stroke="#FD7B28" strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            {/* no posting */}
            <path className="so-sim-draw" pathLength={1} strokeDasharray="1" d={line(idle)} fill="none" stroke="#052D69" strokeOpacity="0.45" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            {/* milestones */}
            {milestones.map(({ t, m }) => (
              <g key={t} opacity={m <= months ? 1 : 0.35} className="transition-opacity duration-500">
                <circle cx={x(m)} cy={y(t)} r="5" fill="#fff" stroke="#052D69" strokeWidth="2" />
                <text x={x(m)} y={y(t) - 12} textAnchor="middle" fontSize="12" fontWeight="600" fill="#052D69">
                  {short(t)}
                </text>
              </g>
            ))}
            {/* cursor */}
            <line x1={x(shown)} x2={x(shown)} y1={PAD.t} y2={H - PAD.b} stroke="#19183A" strokeOpacity="0.25" strokeDasharray="3 4" />
            <circle cx={x(shown)} cy={y(followers[shown])} r="7" fill="#FD7B28" stroke="#fff" strokeWidth="3" />
            {/* month axis */}
            {Array.from({ length: 13 }, (_, m) => (
              <text key={m} x={x(m)} y={H - 6} textAnchor="middle" fontSize="11" fill="#19183A" opacity={m === shown ? 1 : 0.4} fontWeight={m === shown ? 700 : 400}>
                {m === 0 ? 'Now' : m}
              </text>
            ))}
          </svg>
          <div className="mt-2 flex flex-wrap gap-4 text-[11px] font-medium">
            <span className="flex items-center gap-2">
              <span className="h-[3px] w-5 rounded bg-[#FD7B28]" /> With us, ₹0 ads
            </span>
            <span className="flex items-center gap-2">
              <span className="h-[2px] w-5 rounded bg-[#052D69]/45" /> If you stop posting
            </span>
            <span className="opacity-50">Tap the chart to pick a month</span>
          </div>

          {/* Controls */}
          <div className="mt-8 grid grid-cols-1 gap-7 sm:grid-cols-2">
            <div>
              <p className="text-sm font-medium">Followers today</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {STARTS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStart(s)}
                    className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${s === start ? 'bg-[#052D69] text-white' : 'bg-[#052D69]/[0.06] hover:bg-[#052D69]/10'}`}
                  >
                    {short(s)}
                  </button>
                ))}
              </div>
            </div>
            <label className="block">
              <span className="flex justify-between text-sm font-medium">
                <span>Posts per week</span>
                <span className="text-[#FD7B28]">{perWeek}</span>
              </span>
              <input type="range" min={1} max={14} value={perWeek} onChange={(e) => setPerWeek(Number(e.target.value))} data-cursor="Drag" className="so-range mt-4 w-full" />
            </label>
            <label className="block sm:col-span-2">
              <span className="flex justify-between text-sm font-medium">
                <span>Months</span>
                <span className="text-[#FD7B28]">{months}</span>
              </span>
              <input type="range" min={1} max={12} value={months} onChange={(e) => setMonths(Number(e.target.value))} data-cursor="Drag" className="so-range mt-4 w-full" />
            </label>
          </div>
        </div>

        {/* Live profile + money card */}
        <div className="flex flex-col gap-5">
          <div className="so-sim-reveal rounded-[1.75rem] bg-[#19183A] p-5 text-white shadow-[0_30px_80px_-40px_rgba(25,24,58,0.6)] sm:p-7">
            <div className="flex items-center gap-4">
              <span className="h-16 w-16 shrink-0 rounded-full p-[3px]" style={{ background: 'linear-gradient(135deg,#FD7B28,#086DDD)' }}>
                <span className="block h-full w-full rounded-full border-[3px] border-[#19183A] bg-[#052D69]" />
              </span>
              <div className="grid flex-1 grid-cols-3 text-center">
                {[
                  ['Posts', <Count key="p" value={published} format={(n) => String(Math.round(n))} />],
                  ['Followers', <Count key="f" value={now} format={short} />],
                  ['Reach / mo', <Count key="r" value={reach[months]} format={short} />],
                ].map(([label, val]) => (
                  <div key={label as string}>
                    <p className="text-lg font-semibold leading-none sm:text-xl">{val}</p>
                    <p className="mt-1 text-[10px] text-white/55">{label}</p>
                  </div>
                ))}
              </div>
            </div>
            <p className="mt-4 text-sm font-semibold">@yourbrand</p>
            <p className="text-xs text-white/55">Organic only · no boosted posts</p>
            <div className="mt-4 grid grid-cols-4 gap-1">
              {Array.from({ length: GRID }, (_, i) => {
                const on = i < filled;
                return (
                  <div key={i} className="relative aspect-square overflow-hidden rounded-[4px] bg-white/[0.06]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumb(POSTS[i % POSTS.length].src, 256)}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 h-full w-full object-cover transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                      style={{ opacity: on ? 1 : 0, transform: on ? 'scale(1)' : 'scale(0.6)', transitionDelay: `${i * 25}ms` }}
                    />
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-[11px] text-white/55">
              {published} posts in {months} {months === 1 ? 'month' : 'months'} · +{Math.round(growth)}% followers
            </p>
          </div>

          <div className="so-sim-reveal rounded-[1.75rem] bg-[#FD7B28] p-5 text-[#19183A] sm:p-7">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] opacity-70">Buying this reach with ads would cost about</p>
            <p className="mt-2 text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">
              <Count value={adCost} format={inr} />
            </p>
            <p className="mt-3 text-sm">
              <Count value={totalReach} format={short} /> people reached in {months} {months === 1 ? 'month' : 'months'}. Your ad spend with us: <b>₹0</b>.
            </p>
          </div>
        </div>
      </div>

      <p className="mt-6 text-[11px] opacity-55">
        Illustrative model with sample growth rates and a ₹{CPM} ad cost per 1,000 views. Real results depend on your niche, content and consistency.
      </p>
    </div>
  );
}
