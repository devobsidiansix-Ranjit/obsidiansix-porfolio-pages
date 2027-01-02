'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';

export type CaseStudyRoute =
  | '/'
  | '/website-development'
  | '/social-media'
  | '/reels'
  | '/branding'
  | '/meta-ads'
  | '/google-ads'
  | '/personal-branding'
  | '/ai-automation';

type Study = {
  href: CaseStudyRoute;
  title: string;
  kind: string;
  blurb: string;
  accent: string;
  visual: ReactNode;
};

const V = 'absolute inset-0 flex items-center justify-center';

const STUDIES: Study[] = [
  {
    href: '/',
    title: 'Graphic Design',
    kind: 'Posters · Ads · Carousels',
    blurb: 'Posters, carousels and ad creatives, category by category.',
    accent: '#E7F5FD',
    visual: (
      <div className={V}>
        <span className="cs-poster cs-poster-a" />
        <span className="cs-poster cs-poster-b" />
        <span className="cs-poster cs-poster-c" />
      </div>
    ),
  },
  {
    href: '/website-development',
    title: 'Website Development',
    kind: 'Next.js · WebGL · Motion',
    blurb: 'Fast, accessible sites built in Next.js and brought to life with WebGL.',
    accent: '#A39CB8',
    visual: (
      <div className={V}>
        <div className="cs-browser">
          <div className="cs-browser-bar">
            <i /><i /><i />
          </div>
          <div className="cs-browser-body">
            <b className="cs-line cs-line-1" />
            <b className="cs-line cs-line-2" />
            <b className="cs-line cs-line-3" />
            <span className="cs-caret" />
          </div>
        </div>
      </div>
    ),
  },
  {
    href: '/social-media',
    title: 'Social Media',
    kind: 'Organic · Content · Community',
    blurb: 'Organic content systems that grow reach, saves and followers.',
    accent: '#FFFFFF',
    visual: (
      <div className={V}>
        <span className="cs-ripple cs-ripple-1" />
        <span className="cs-ripple cs-ripple-2" />
        <span className="cs-ripple cs-ripple-3" />
        <svg viewBox="0 0 24 24" className="cs-heart" aria-hidden="true">
          <path d="M12 21s-7.5-4.6-9.6-9.2C1 8.4 3 5 6.4 5c2 0 3.5 1.1 4.6 2.7C12.100 6.100 13.600 5 15.600 5 19 5 21 8.400 19.600 11.800 17.500 16.400 12 21 12 21z" fill="currentColor" />
        </svg>
      </div>
    ),
  },
  {
    href: '/reels',
    title: 'Reels',
    kind: 'Short-form · Video',
    blurb: 'Short-form video work, scrolled through a spiral gallery.',
    accent: '#E7F5FD',
    visual: (
      <div className={V}>
        <div className="cs-phone">
          <span className="cs-play" />
          <span className="cs-scrub" />
        </div>
      </div>
    ),
  },
  {
    href: '/branding',
    title: 'Branding',
    kind: 'Identity · Systems',
    blurb: 'Logos, colour, type and guidelines that hold together everywhere.',
    accent: '#A39CB8',
    visual: (
      <div className={V}>
        <span className="cs-mark" />
        <span className="cs-mark-ring" />
      </div>
    ),
  },
  {
    href: '/meta-ads',
    title: 'Meta Ads',
    kind: 'Facebook · Instagram',
    blurb: 'Ads that stop the scroll, tested and reported every week.',
    accent: '#FFFFFF',
    visual: (
      <div className={V}>
        <span className="cs-orb cs-orb-a" />
        <span className="cs-orb cs-orb-b" />
      </div>
    ),
  },
  {
    href: '/google-ads',
    title: 'Google Ads',
    kind: 'Search · Shopping · PMax',
    blurb: 'Campaigns built around buying intent and tracked end to end.',
    accent: '#E7F5FD',
    visual: (
      <div className={V}>
        <div className="cs-bars">
          <i style={{ '--h': '38%', '--d': '0s' } as CSSProperties} />
          <i style={{ '--h': '58%', '--d': '0.15s' } as CSSProperties} />
          <i style={{ '--h': '46%', '--d': '0.3s' } as CSSProperties} />
          <i style={{ '--h': '82%', '--d': '0.45s' } as CSSProperties} />
          <i style={{ '--h': '100%', '--d': '0.6s' } as CSSProperties} />
        </div>
      </div>
    ),
  },
  {
    href: '/personal-branding',
    title: 'Personal Branding',
    kind: 'Founders · Creators',
    blurb: 'Positioning, content and shoot days that build a trusted reputation.',
    accent: '#A39CB8',
    visual: (
      <div className={V}>
        <span className="cs-orbit cs-orbit-1"><i /></span>
        <span className="cs-orbit cs-orbit-2"><i /></span>
        <span className="cs-avatar" />
      </div>
    ),
  },
  {
    href: '/ai-automation',
    title: 'AI Automation',
    kind: 'Hotels · Restaurants · Sales',
    blurb: 'Working software that runs the front desk, the kitchen and the follow-ups.',
    accent: '#E7F5FD',
    visual: (
      <div className={V}>
        <div className="cs-city">
          {[3, 5, 2].map((floors, b) => (
            <span key={b}>
              {Array.from({ length: floors * 2 }, (_, i) => <i key={i} style={{ '--d': `${((i * 7 + b * 3) % 9) * 0.09}s` } as CSSProperties} />)}
            </span>
          ))}
        </div>
      </div>
    ),
  },
];

function StudyCard({ study, index, shown }: { study: Study; index: number; shown: boolean }) {
  const ref = useRef<HTMLAnchorElement>(null);

  const onMove = (e: PointerEvent<HTMLAnchorElement>) => {
    const el = ref.current;
    if (!el || e.pointerType === 'touch') return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--mx', `${x * 100}%`);
    el.style.setProperty('--my', `${y * 100}%`);
    el.style.setProperty('--ry', `${(x - 0.5) * 9}deg`);
    el.style.setProperty('--rx', `${(0.5 - y) * 9}deg`);
  };
  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
  };

  return (
    <Link
      ref={ref}
      href={study.href}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      data-cursor="View"
      aria-label={`${study.title} — open page`}
      className={`cs-card group relative block ${shown ? 'is-in' : ''}`}
      style={{ '--accent': study.accent, '--i': index } as CSSProperties}
    >
      <div className="cs-card-inner relative flex h-full flex-col justify-between overflow-hidden rounded-[22px] border border-white/10 bg-[#211F4B] p-5 sm:p-6">
        <span className="cs-glow pointer-events-none absolute inset-0" aria-hidden="true" />
        <span className="cs-fill pointer-events-none absolute inset-0" aria-hidden="true" />

        <div className="relative z-10 flex items-start justify-between font-mono text-[10px] uppercase tracking-[0.18em]">
          <span className="cs-fg-dim">({String(index + 1).padStart(2, '0')})</span>
          <span className="cs-fg-dim text-right">{study.kind}</span>
        </div>

        <div className="cs-visual relative z-10 my-4 aspect-[5/4] w-full">{study.visual}</div>

        <div className="relative z-10 flex items-end justify-between gap-4">
          <div className="min-w-0">
            <h3 className="cs-title font-display text-[1.65rem] font-black uppercase leading-[0.95] tracking-[-0.03em] sm:text-[1.9rem]">
              {study.title}
            </h3>
            <p className="cs-fg-dim mt-2 max-w-[24ch] text-[13px] leading-snug">{study.blurb}</p>
          </div>
          <span className="cs-arrow flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/25 text-lg">
            <span className="cs-arrow-glyph">↗</span>
          </span>
        </div>
      </div>
    </Link>
  );
}

/**
 * "Case Studies" — a card for every other page on the site.
 * Place it directly above the footer (or at the very bottom when a page has none).
 * `current` is the route of the page it sits on, which is left out of the list.
 */
export default function CaseStudies({ current }: { current: CaseStudyRoute }) {
  const rootRef = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const list = STUDIES.filter((s) => s.href !== current);

  return (
    <section
      ref={rootRef}
      id="case-studies"
      aria-label="Case studies"
      className={`cs-root relative isolate overflow-hidden bg-[#19183A] px-5 py-24 text-[#FFFFFF] sm:px-10 sm:py-32 ${shown ? 'is-in' : ''}`}
    >
      <style>{CSS}</style>
      <div aria-hidden="true" className="cs-grid pointer-events-none absolute inset-0 -z-10" />

      <div className="mx-auto w-full max-w-[1500px]">
        <div className="mb-12 flex flex-col justify-between gap-8 sm:mb-16 lg:flex-row lg:items-end">
          <div>
            <p className="cs-head-fade font-mono text-[11px] uppercase tracking-[0.2em] text-[#4FB2EA]">(Explore more)</p>
            <h2 className="mt-4 overflow-hidden font-display text-[14vw] font-black uppercase leading-[0.86] tracking-[-0.045em] sm:text-[9vw] lg:text-[7.2vw]">
              <span className="cs-head-line block">Case</span>
              <span className="cs-head-line block font-serif font-normal normal-case italic text-[#4FB2EA]" style={{ '--d': '0.1s' } as CSSProperties}>
                studies
              </span>
            </h2>
          </div>
          <p className="cs-head-fade max-w-sm text-base leading-snug text-[#FFFFFF]/70" style={{ '--d': '0.25s' } as CSSProperties}>
            Every discipline we work in, each with its own page. Pick one and step inside.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
          {list.map((study, i) => (
            <StudyCard key={study.href} study={study} index={i} shown={shown} />
          ))}
          <a
            href="mailto:info@obsidiansix.com"
            data-cursor="Hello"
            className={`cs-card cs-cta group relative block sm:col-span-2 lg:col-span-4 ${shown ? 'is-in' : ''}`}
            style={{ '--accent': '#0070B8', '--i': list.length } as CSSProperties}
          >
            <div className="cs-card-inner relative flex h-full min-h-[16rem] flex-col justify-between overflow-hidden rounded-[22px] bg-brand-grad p-5 text-white sm:p-6">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em]">(Next up)</span>
              <h3 className="font-display text-[2.2rem] font-black uppercase leading-[0.9] tracking-[-0.035em]">
                Your project
                <br />
                <span className="font-serif font-normal normal-case italic">could be next</span>
              </h3>
              <span className="cs-cta-pill inline-flex w-fit items-center gap-2 rounded-full bg-brand-dark px-4 py-2 text-xs font-semibold text-[#FFFFFF]">
                Start a project <span className="cs-arrow-glyph">→</span>
              </span>
            </div>
          </a>
        </div>
      </div>
    </section>
  );
}

const CSS = `
.cs-grid{background-image:linear-gradient(rgba(255, 255, 255,.04) 1px,transparent 1px),linear-gradient(90deg,rgba(255, 255, 255,.04) 1px,transparent 1px);background-size:64px 64px;-webkit-mask-image:radial-gradient(ellipse 80% 70% at 50% 40%,#000 30%,transparent 100%);mask-image:radial-gradient(ellipse 80% 70% at 50% 40%,#000 30%,transparent 100%)}
.cs-head-line{transform:translateY(110%);transition:transform 1s cubic-bezier(.2,.8,.2,1) var(--d,0s)}
.cs-root.is-in .cs-head-line{transform:none}
.cs-head-fade{opacity:0;transform:translateY(14px);transition:opacity .8s ease var(--d,0s),transform .8s ease var(--d,0s)}
.cs-root.is-in .cs-head-fade{opacity:1;transform:none}

.cs-card{--rx:0deg;--ry:0deg;--mx:50%;--my:50%;aspect-ratio:4/5;perspective:900px;opacity:0;transform:translateY(46px);transition:opacity .8s ease calc(var(--i)*70ms + 200ms),transform .9s cubic-bezier(.2,.8,.2,1) calc(var(--i)*70ms + 200ms)}
.cs-card.is-in{opacity:1;transform:none}
.cs-card-inner{transform:rotateX(var(--rx)) rotateY(var(--ry));transform-style:preserve-3d;transition:transform .35s ease,border-color .35s ease,box-shadow .35s ease}
.cs-card:hover .cs-card-inner{border-color:color-mix(in srgb,var(--accent) 70%,transparent);box-shadow:0 30px 70px -30px color-mix(in srgb,var(--accent) 55%,transparent)}
.cs-glow{background:radial-gradient(260px circle at var(--mx) var(--my),color-mix(in srgb,var(--accent) 28%,transparent),transparent 70%);opacity:0;transition:opacity .35s ease}
.cs-card:hover .cs-glow{opacity:1}
.cs-fill{background:var(--accent);clip-path:circle(0 at 100% 100%);transition:clip-path .7s cubic-bezier(.7,0,.2,1)}
.cs-card:hover .cs-fill{clip-path:circle(150% at 100% 100%)}
.cs-card .cs-title,.cs-card .cs-fg-dim,.cs-card .cs-arrow{transition:color .45s ease .05s,border-color .45s ease}
.cs-card:hover .cs-title{color:#19183A}
.cs-card:hover .cs-fg-dim{color:rgba(25,24,58,.75)}
.cs-card:hover .cs-arrow{border-color:#19183A;color:#19183A}
.cs-fg-dim{color:rgba(255, 255, 255,.6)}
.cs-arrow-glyph{display:inline-block;transition:transform .4s cubic-bezier(.2,.8,.2,1)}
.cs-card:hover .cs-arrow-glyph{transform:translate(3px,-3px)}
@media(min-width:640px){.cs-cta{aspect-ratio:auto}}
.cs-city{display:flex;align-items:flex-end;gap:10px;height:78%}
.cs-city span{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:9px;border:1.5px solid currentColor;border-bottom-width:4px}
.cs-city i{width:13px;height:15px;background:currentColor;opacity:.22;transition:opacity .3s ease var(--d)}
.cs-card:hover .cs-city i{opacity:1}
.cs-cta:hover .cs-arrow-glyph{transform:translateX(4px)}
.cs-cta .cs-card-inner{transition:transform .35s ease,background-color .35s ease}
.cs-cta:hover .cs-card-inner{background:#FFFFFF;color:#19183A}
.cs-cta:hover .cs-cta-pill{background:#0070B8;color:#FFFFFF}
.cs-visual{color:var(--accent);transition:color .45s ease}
.cs-card:hover .cs-visual{color:#19183A}

/* 01 posters */
.cs-poster{position:absolute;width:42%;height:68%;border-radius:8px;border:1.5px solid currentColor;transition:transform .7s cubic-bezier(.2,.8,.2,1);background:color-mix(in srgb,currentColor 10%,transparent)}
.cs-poster-a{transform:rotate(-14deg) translateX(-34%)}
.cs-poster-b{transform:rotate(0)}
.cs-poster-c{transform:rotate(14deg) translateX(34%)}
.cs-card:hover .cs-poster-a{transform:rotate(-24deg) translateX(-62%)}
.cs-card:hover .cs-poster-c{transform:rotate(24deg) translateX(62%)}
.cs-poster-b::after{content:"";position:absolute;left:18%;right:18%;top:20%;height:30%;border-radius:4px;background:currentColor;opacity:.55}
/* 02 browser */
.cs-browser{width:78%;height:68%;border:1.5px solid currentColor;border-radius:10px;overflow:hidden;display:flex;flex-direction:column}
.cs-browser-bar{display:flex;gap:5px;padding:7px 9px;border-bottom:1.5px solid currentColor}
.cs-browser-bar i{width:6px;height:6px;border-radius:50%;background:currentColor;opacity:.7}
.cs-browser-body{position:relative;flex:1;padding:10px 12px;display:flex;flex-direction:column;gap:8px}
.cs-line{display:block;height:6px;border-radius:3px;background:currentColor;opacity:.55;transform-origin:left;animation:cs-type 3.2s ease-in-out infinite}
.cs-line-1{width:80%}.cs-line-2{width:55%;animation-delay:.4s}.cs-line-3{width:68%;animation-delay:.8s}
.cs-caret{position:absolute;right:14%;bottom:14%;width:2px;height:14px;background:currentColor;animation:cs-blink 1s steps(1) infinite}
@keyframes cs-type{0%,12%{transform:scaleX(0)}45%,85%{transform:scaleX(1)}100%{transform:scaleX(0)}}
@keyframes cs-blink{50%{opacity:0}}
/* 03 social */
.cs-ripple{position:absolute;width:30%;aspect-ratio:1;border-radius:50%;border:1.5px solid currentColor;animation:cs-ripple 3s ease-out infinite}
.cs-ripple-2{animation-delay:1s}.cs-ripple-3{animation-delay:2s}
.cs-heart{position:relative;width:20%;animation:cs-beat 1.5s ease-in-out infinite}
@keyframes cs-ripple{0%{transform:scale(.6);opacity:.9}100%{transform:scale(3.2);opacity:0}}
@keyframes cs-beat{0%,100%{transform:scale(1)}20%{transform:scale(1.22)}40%{transform:scale(1)}}
/* 04 reels */
.cs-phone{position:relative;width:34%;height:86%;border:1.5px solid currentColor;border-radius:14px;display:flex;align-items:center;justify-content:center;transition:transform .6s cubic-bezier(.2,.8,.2,1)}
.cs-card:hover .cs-phone{transform:rotate(-6deg) scale(1.06)}
.cs-play{width:0;height:0;border-left:16px solid currentColor;border-top:10px solid transparent;border-bottom:10px solid transparent;animation:cs-pulse 1.8s ease-in-out infinite}
.cs-scrub{position:absolute;left:12%;right:12%;bottom:9%;height:3px;border-radius:2px;background:color-mix(in srgb,currentColor 30%,transparent);overflow:hidden}
.cs-scrub::after{content:"";position:absolute;inset:0;background:currentColor;transform-origin:left;animation:cs-scrub 4s linear infinite}
@keyframes cs-pulse{50%{transform:scale(1.25);opacity:.7}}
@keyframes cs-scrub{0%{transform:scaleX(0)}100%{transform:scaleX(1)}}
/* 05 branding */
.cs-mark{position:absolute;width:34%;aspect-ratio:1;background:currentColor;border-radius:50%;animation:cs-morph 5s ease-in-out infinite}
.cs-mark-ring{position:absolute;width:56%;aspect-ratio:1;border:1.5px dashed currentColor;border-radius:50%;animation:cs-spin 14s linear infinite;opacity:.7}
@keyframes cs-morph{0%,100%{border-radius:50%;transform:rotate(0)}50%{border-radius:14%;transform:rotate(90deg)}}
@keyframes cs-spin{to{transform:rotate(360deg)}}
/* 06 meta */
.cs-orb{position:absolute;width:44%;aspect-ratio:1;border-radius:50%;border:1.5px solid currentColor;background:color-mix(in srgb,currentColor 14%,transparent)}
.cs-orb-a{animation:cs-orb-a 5s ease-in-out infinite}.cs-orb-b{animation:cs-orb-b 5s ease-in-out infinite}
@keyframes cs-orb-a{0%,100%{transform:translateX(-26%)}50%{transform:translateX(-6%)}}
@keyframes cs-orb-b{0%,100%{transform:translateX(26%)}50%{transform:translateX(6%)}}
/* 07 google */
.cs-bars{display:flex;align-items:flex-end;gap:7%;width:62%;height:62%}
.cs-bars i{flex:1;height:var(--h);border-radius:4px 4px 0 0;background:currentColor;opacity:.85;transform-origin:bottom;animation:cs-grow 3.4s cubic-bezier(.2,.8,.2,1) infinite;animation-delay:var(--d)}
@keyframes cs-grow{0%{transform:scaleY(.15)}40%,85%{transform:scaleY(1)}100%{transform:scaleY(.15)}}
/* 08 personal */
.cs-avatar{position:absolute;width:26%;aspect-ratio:1;border-radius:50%;background:currentColor}
.cs-orbit{position:absolute;border:1.5px solid color-mix(in srgb,currentColor 55%,transparent);border-radius:50%;animation:cs-spin 9s linear infinite}
.cs-orbit i{position:absolute;top:-5px;left:50%;width:9px;height:9px;margin-left:-4.5px;border-radius:50%;background:currentColor}
.cs-orbit-1{width:52%;aspect-ratio:1}.cs-orbit-2{width:78%;aspect-ratio:1;animation-duration:15s;animation-direction:reverse}

@media (max-width:639px){.cs-card{aspect-ratio:auto;min-height:24rem}}
@media (prefers-reduced-motion:reduce){
.cs-card,.cs-head-line,.cs-head-fade{transition:none;opacity:1;transform:none}
.cs-visual *{animation:none!important}
}
`;
