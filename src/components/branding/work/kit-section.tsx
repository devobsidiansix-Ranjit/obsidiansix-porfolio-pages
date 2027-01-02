'use client';

import { useRef, useState, type ReactNode } from 'react';
import { docPieces, img, KIT, WEALTHIX_KIT, type OpenReader, type Piece } from './work-data';
import { ACCENT, clamp01, H2, LABEL, out3, seg, useSectionScroll } from './use-progress';

// One client, eight deliverables. The stage stays put while the scroll swaps what is on it, and each
// piece arrives the way it is used: the card turns over, the stamp comes down, the signature lands in an email.

const N = KIT.length;
const MOCKS = ['wealthix/mockup-wall', 'wealthix/mockup-sign', 'wealthix/mockup-paper', 'wealthix/mockup-office'];
const KIT_PAGES = ['01', '03', '07', '08', '10', '11'];
const PIECES: Record<(typeof KIT)[number]['id'], Piece[]> = {
  logo: [['logo-light', 'Full colour on light'], ['logo-dark', 'Full colour on dark'], ['icon-light', 'Icon'], ['logo-black', 'Black'], ['logo-white', 'White']].map(([s, label]) => ({ src: `wealthix/${s}`, label })),
  kit: docPieces(WEALTHIX_KIT),
  card: [['card-front', 'Front'], ['card-back', 'Back'], ['mockup-cards', 'Mockup']].map(([s, label]) => ({ src: `wealthix/${s}`, label })),
  mockup: MOCKS.map((src, i) => ({ src, label: ['Reception wall', 'Building sign', 'Paper', 'Meeting room'][i] })),
  stamp: [{ src: 'wealthix/stamp', label: 'Digital stamp' }],
  signature: [{ src: 'wealthix/signature', label: 'Email signature' }],
  linkedin: [{ src: 'wealthix/linkedin', label: 'LinkedIn cover' }],
  website: [],
};

function Layer({ children }: { children: ReactNode }) {
  return <div className="br-kit-layer invisible absolute inset-0 flex items-center justify-center will-change-transform">{children}</div>;
}
const Pic = ({ src, cls = '', alt = '' }: { src: string; cls?: string; alt?: string }) => (
  <img src={img(src)} alt={alt} loading="lazy" decoding="async" draggable={false} className={cls} />
);

export default function KitSection({ open }: { open: OpenReader }) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [at, setAt] = useState(0);
  const atRef = useRef(-1);

  useSectionScroll(root, ({ scrolled, height, vh }) => {
    const layers = stage.current!.children as HTMLCollectionOf<HTMLElement>;
    const f = clamp01(scrolled / (height - vh)) * N;
    const now = Math.min(N - 1, Math.floor(f));
    if (now !== atRef.current) {
      atRef.current = now;
      setAt(now);
      const v = video.current!;
      if (now === N - 1) v.play().catch(() => {});
      else v.pause();
    }
    bar.current!.style.transform = `scaleX(${clamp01(f / N)})`;
    for (let i = 0; i < N; i++) {
      const el = layers[i];
      const t = f - i;
      const on = (i === 0 || t > 0) && (i === N - 1 || t < 1);
      el.style.visibility = on ? 'visible' : 'hidden';
      if (!on) continue;
      const e = i === 0 ? 1 : out3(seg(t, 0, 0.3)); // arrives
      const x = i === N - 1 ? 0 : seg(t, 0.86, 1); // leaves
      el.style.opacity = String(Math.min(1, e * 1.6) * (1 - x));
      el.style.transform = `translateY(${(1 - e) * 12 - x * 10}%) scale(${0.94 + 0.06 * e - x * 0.04})`;
      STORY[i]?.(el, t);
    }
  });

  const item = KIT[at];
  return (
    <section ref={root} data-bg="#080808" className="br-kit relative text-white" style={{ height: `${N * 85 + 100}svh` }}>
      <div className="sticky top-0 flex h-[100svh] flex-col overflow-hidden px-5 pb-6 pt-20 md:flex-row md:gap-[3vw] md:px-10 md:pb-8 md:pt-[min(6rem,11vh)]">
        <div className="relative z-10 flex shrink-0 flex-col md:w-[32%] md:justify-between">
          <div>
            <p className={`${LABEL} !mb-3 text-[#00ADEF]`}>(06) Wealthix Advisors, Dubai</p>
            <h2 className={`br-split ${H2} md:!text-[min(3.1vw,5.4vh)]`}>One client. <span className={`${ACCENT} block text-[#00ADEF]`}>The whole kit.</span></h2>
          </div>
          <ol className="br-kit-list hidden flex-col md:flex">
            {KIT.map((k, i) => (
              <li key={k.id} className={`flex items-baseline gap-4 border-t border-white/10 py-[min(0.9vh,10px)] transition-opacity duration-500 ${i === at ? '' : 'opacity-35'}`}>
                <span className="font-mono text-xs text-[#00ADEF]">0{i + 1}</span>
                <span className="text-[min(1.125rem,2.5vh)] font-semibold leading-tight">{k.title}</span>
              </li>
            ))}
          </ol>
          <div className="mt-4 md:mt-0">
            <p className="text-lg font-semibold md:hidden">{item.title}</p>
            <p key={at} className="br-fade-up min-h-[3.2rem] max-w-sm text-sm leading-relaxed text-white/70 md:text-[clamp(14px,2vh,17px)]">{item.body}</p>
            <div className="mt-3 flex items-center gap-4">
              {item.id === 'website' ? (
                <a href="https://wealthixadvisors.ae/" target="_blank" rel="noopener noreferrer" className="rounded-full bg-[#00ADEF] px-5 py-2.5 text-sm font-semibold text-[#080808]">Visit website ↗</a>
              ) : (
                <button type="button" onClick={() => open(`Wealthix Advisors, ${item.title.toLowerCase()}`, PIECES[item.id])} className="rounded-full bg-[#00ADEF] px-5 py-2.5 text-sm font-semibold text-[#080808]">View full size</button>
              )}
              <span className="font-mono text-xs text-white/60">0{at + 1} / 0{N}</span>
            </div>
            <div className="mt-4 h-[2px] w-full bg-white/15"><div ref={bar} className="h-full origin-left scale-x-0 bg-[#00ADEF]" /></div>
          </div>
        </div>

        <div ref={stage} className="relative mt-5 min-h-0 flex-1 [container-type:size] md:mt-0">
          <Layer>
            <div className="grid w-[min(100cqw,110cqh)] grid-cols-4 gap-2 md:gap-4">
              <div className="col-span-4 flex aspect-[2/1] items-center justify-center rounded-2xl bg-[#151515]"><Pic src="wealthix/logo-dark" alt="Wealthix Advisors logo" cls="h-[68%] w-auto" /></div>
              {[['logo-light', '#FFFFFF'], ['logo-black', '#FFFFFF'], ['logo-white', '#2A2A2A'], ['icon-light', '#CDEFFC']].map(([s, bg]) => (
                <div key={s} className="br-kit-tile flex aspect-[4/3] items-center justify-center rounded-xl" style={{ background: bg }}><Pic src={`wealthix/${s}`} cls="w-[66%]" /></div>
              ))}
            </div>
          </Layer>
          <Layer>
            <div className="grid w-[min(100cqw,112cqh)] grid-cols-2 gap-3 md:gap-4">
              {KIT_PAGES.map((p) => <Pic key={p} src={`docs/wealthix-kit/${p}`} cls="br-kit-page aspect-video w-full rounded-lg object-cover" />)}
            </div>
          </Layer>
          <Layer>
            <div className="w-[min(88cqw,120cqh)] [perspective:1600px]">
              <div className="br-kit-card relative aspect-[1300/744] [transform-style:preserve-3d]">
                <Pic src="wealthix/card-front" alt="Visiting card, front" cls="absolute inset-0 h-full w-full rounded-xl ring-1 ring-white/20 [backface-visibility:hidden]" />
                <Pic src="wealthix/card-back" alt="Visiting card, back" cls="absolute inset-0 h-full w-full rounded-xl [backface-visibility:hidden] [transform:rotateY(180deg)]" />
              </div>
            </div>
          </Layer>
          <Layer>
            <div className="relative aspect-[4/3] w-[min(100cqw,130cqh)] overflow-hidden rounded-2xl">
              {MOCKS.map((m) => <Pic key={m} src={m} cls="br-kit-mock absolute inset-0 h-full w-full object-cover" />)}
            </div>
          </Layer>
          <Layer>
            <div className="relative flex aspect-square w-[min(92cqw,92cqh)] items-center justify-center rounded-2xl bg-[#F4F1EA]">
              <span className="br-kit-ring absolute h-[78%] w-[78%] rounded-full border-2 border-[#080808]" aria-hidden />
              <Pic src="wealthix/stamp" alt="Digital stamp" cls="br-kit-stamp w-[76%]" />
            </div>
          </Layer>
          <Layer>
            <div className="w-[min(100cqw,120cqh)] overflow-hidden rounded-2xl bg-white text-[#19183A] shadow-2xl">
              <div className="flex items-center gap-1.5 bg-[#EEF1F5] px-4 py-3">{[0, 1, 2].map((k) => <span key={k} className="h-2.5 w-2.5 rounded-full bg-[#19183A]/20" />)}<span className="ml-3 text-sm font-semibold">New message</span></div>
              <div className="space-y-3 px-5 py-6 md:px-8 md:py-8" aria-hidden>{[38, 92, 84, 60].map((w) => <span key={w} className="br-kit-line block h-2.5 origin-left rounded-full bg-[#19183A]/10" style={{ width: `${w}%` }} />)}</div>
              <Pic src="wealthix/signature" alt="Email signature" cls="br-kit-sign block w-full border-t border-[#19183A]/10" />
            </div>
          </Layer>
          <Layer>
            <div className="w-[min(100cqw,130cqh)] overflow-hidden rounded-2xl bg-white text-[#19183A] shadow-2xl">
              <div className="overflow-hidden"><Pic src="wealthix/linkedin" alt="LinkedIn cover" cls="br-kit-cover block w-full" /></div>
              <div className="px-5 pb-6 md:px-8 md:pb-8">
                <div className="br-kit-avatar -mt-[7%] flex aspect-square w-[22%] items-center justify-center rounded-xl bg-white shadow-lg ring-4 ring-white"><Pic src="wealthix/icon-light" cls="w-[70%]" /></div>
                <p className="mt-4 text-xl font-bold md:text-3xl">Wealthix Advisors</p>
                <p className="mt-1 text-sm text-[#19183A]/70 md:text-base">Where finance meets trusted advisory</p>
                <p className="mt-1 text-sm text-[#19183A]/70">Dubai, UAE</p>
              </div>
            </div>
          </Layer>
          <Layer>
            <div className="w-[min(100cqw,135cqh)] overflow-hidden rounded-2xl bg-white shadow-2xl">
              <div className="flex items-center gap-1.5 px-4 py-3">{[0, 1, 2].map((k) => <span key={k} className="h-2.5 w-2.5 rounded-full bg-[#19183A]/20" />)}<span className="ml-3 font-mono text-xs text-[#19183A]/70">wealthixadvisors.ae</span></div>
              <video ref={video} src="/websites/wealthix.mp4" poster="/websites/wealthix.webp" loop muted playsInline preload="none" className="block aspect-[16/10] w-full object-cover" />
            </div>
          </Layer>
        </div>
      </div>
    </section>
  );
}

const each = (el: HTMLElement, sel: string, fn: (o: HTMLElement, k: number) => void) => el.querySelectorAll<HTMLElement>(sel).forEach(fn);
const STORY: ((el: HTMLElement, t: number) => void)[] = [
  // Logo: the versions line up underneath
  (el, t) => each(el, '.br-kit-tile', (o, k) => {
    const a = out3(seg(t, 0.02 + k * 0.08, 0.25 + k * 0.08));
    o.style.transform = `translateY(${(1 - a) * 60}%)`;
    o.style.opacity = String(a);
  }),
  // Branding kit: pages deal out from one pile
  (el, t) => each(el, '.br-kit-page', (o, k) => {
    const a = out3(seg(t, 0.05 + k * 0.04, 0.4 + k * 0.04));
    const col = k % 2 ? -1 : 1;
    const row = 1 - Math.floor(k / 2);
    o.style.transform = `translate(${(1 - a) * col * 51}%, ${(1 - a) * row * 104}%) rotate(${(1 - a) * (k - 2.5) * 5}deg)`;
  }),
  // Visiting card: turns over
  (el, t) => {
    const a = seg(t, 0.32, 0.68);
    const r = a * a * (3 - 2 * a);
    el.querySelector<HTMLElement>('.br-kit-card')!.style.transform = `rotateX(${8 - 8 * r}deg) rotateY(${-14 + r * 194}deg) rotateZ(${-3 + 3 * r}deg)`;
  },
  // Mockups: one room wipes into the next
  (el, t) => each(el, '.br-kit-mock', (o, k) => {
    const a = k === 0 ? 1 : seg(t, 0.06 + k * 0.2, 0.2 + k * 0.2);
    o.style.clipPath = k % 2 ? `inset(0 ${(1 - a) * 100}% 0 0)` : `inset(${(1 - a) * 100}% 0 0 0)`;
    o.style.transform = `scale(${1.12 - 0.12 * a})`;
  }),
  // Stamp: comes down hard, and a ring runs out from the impact
  (el, t) => {
    const a = seg(t, 0.12, 0.34);
    const s = el.querySelector<HTMLElement>('.br-kit-stamp')!;
    s.style.transform = `scale(${1 + Math.pow(1 - a, 2) * 1.1}) rotate(${-10 - (1 - a) * 22}deg)`;
    s.style.opacity = String(a * a);
    const r = seg(t, 0.34, 0.62);
    const ring = el.querySelector<HTMLElement>('.br-kit-ring')!;
    ring.style.transform = `scale(${1 + r * 0.25})`;
    ring.style.opacity = String(r > 0 ? (1 - r) * 0.5 : 0);
  },
  // Email signature: the message is typed, then the signature lands
  (el, t) => {
    each(el, '.br-kit-line', (o, k) => (o.style.transform = `scaleX(${seg(t, 0.08 + k * 0.06, 0.2 + k * 0.06)})`));
    const a = out3(seg(t, 0.32, 0.58));
    const s = el.querySelector<HTMLElement>('.br-kit-sign')!;
    s.style.transform = `translateY(${(1 - a) * 40}%)`;
    s.style.opacity = String(a);
  },
  // LinkedIn: the cover settles, the logo pops in
  (el, t) => {
    el.querySelector<HTMLElement>('.br-kit-cover')!.style.transform = `scale(${1.25 - 0.25 * out3(seg(t, 0, 0.45))})`;
    el.querySelector<HTMLElement>('.br-kit-avatar')!.style.transform = `scale(${out3(seg(t, 0.25, 0.45))})`;
  },
];
