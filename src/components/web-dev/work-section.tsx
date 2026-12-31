'use client';

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import gsap from 'gsap';
import { SITES } from './sites-data';

// Selected work, told the way a showreel is: one sticky stage, and each scroll brings the next
// client website over the last one as a full page of its own, built from that site's real
// product photos, artwork and copy. The scroll then drives what the site does: a product
// carousel turns, a gallery wall pans, herbs gather, a hotel room goes from day to night,
// a flight is drawn to Dubai, a valley opens, petals fall, courses turn. Each page carries a
// note of what was built for that client. The finale lifts every site past the camera.

const A = '/websites/work/';
const MAIL = 'mailto:info@obsidiansix.com?subject=New%20website%20project';
const UNIT = 2.2; // viewport heights of scroll per scene: room to read before the next one arrives

type Scene = { id: string; clip: string; name: string; url: string; tech: string; eyebrow: string; navL: string; navR: string; bg: string; ink: string; serif?: boolean; notes: string[] };
export const SCENES: Scene[] = [
  { id: 'pachmarhi', clip: 'pachmarhi-ayurveda', name: 'Pachmarhi Ayurveda', url: 'https://www.pachmarhiayurveda.com/', tech: 'MERN store', eyebrow: 'This is a website.', navL: 'Products', navR: 'Cart', bg: '#F3EFE4', ink: '#17301F', notes: ['Online store with cart and ratings', 'Haircare, healthcare, skincare, daily use', 'Free doctor consultation enquiry'] },
  { id: 'musawwir', clip: 'musawwir-art', name: 'Musawwir Art', url: 'https://musawwirart.com/', tech: 'React gallery', eyebrow: 'So is this.', navL: 'Paintings', navR: 'Inquire', bg: '#121110', ink: '#F4EBDD', serif: true, notes: ['Paintings and sculptures catalogue', 'Gallery inquiry form per artwork', 'Blockchain-authenticated pieces'] },
  { id: 'apasya', clip: 'apasya', name: 'Apasya', url: 'https://www.apasya.in/', tech: 'React, B2B', eyebrow: 'And this.', navL: 'All products', navR: 'Get a quote', bg: '#1B4FD6', ink: '#FFFFFF', notes: ['B2B catalogue, 33 products in 6 categories', 'Request-a-quote on every product', 'Product search and partner enquiry'] },
  { id: 'hotel', clip: 'hotel-bhopal-inn', name: 'Hotel Bhopal Inn', url: 'https://hotelbhopalinn.com/', tech: 'React booking', eyebrow: 'This too.', navL: 'Rooms', navR: 'Book now', bg: '#0E0C0A', ink: '#FFF6EA', serif: true, notes: ['Direct room booking with dates and guests', 'Rooms, celebrations and food ordering', 'Google and MakeMyTrip ratings'] },
  { id: 'nature', clip: 'nature-republic', name: 'Nature Republic Irvine', url: 'https://nrirvine.com/', tech: 'Shopify store', eyebrow: 'And this one.', navL: 'Shop', navR: 'Cart', bg: '#D9EFD1', ink: '#163A1C', notes: ['Shopify store with sets and sale', 'Skincare quiz to match products', 'In-store events and best sellers'] },
  { id: 'journey', clip: 'journey-lane', name: 'Journey Lane', url: 'https://journeylanetravelandtourism.com/', tech: 'HTML & JS', eyebrow: 'Now this.', navL: 'Packages', navR: 'Get a quote', bg: '#0B1D3A', ink: '#FFFFFF', notes: ['Dubai packages from ₹32,900 per adult', 'Quote form: month, travellers, city', 'Callback request straight to WhatsApp'] },
  { id: 'suhana', clip: 'suhana-tours', name: 'Suhana Tours', url: 'https://www.suhanatoursandtravels.com/', tech: 'Next.js', eyebrow: 'And this.', navL: 'Packages', navR: 'Contact', bg: '#0F2A1C', ink: '#F4F7EF', notes: ['Pachmarhi tour packages with prices', 'Book now and call now on every package', 'Enquiry form with travel dates'] },
  { id: 'quik', clip: 'quikdsp', name: 'Quik Delivery', url: 'https://www.quikdsp.com/', tech: 'React', eyebrow: 'This as well.', navL: 'About', navR: 'Apply now', bg: '#10243E', ink: '#FFFFFF', notes: ['Hiring site for delivery associates', 'Apply-now and contact forms', 'Gallery and FAQs for applicants'] },
  { id: 'ayur', clip: 'ayursparsha', name: 'Ayur Sparsha', url: 'https://ayursparshauae.com/', tech: 'PHP & jQuery', eyebrow: 'And this one.', navL: 'Specialities', navR: 'Book', bg: '#2E1A12', ink: '#FBEEDC', serif: true, notes: ['Specialities and services pages', 'Appointment booking form', 'Gallery, 10 AM to 10 PM, all days'] },
  { id: 'aia', clip: 'aia-india', name: 'AIA India', url: 'https://www.aia-india.org/', tech: 'Next.js', eyebrow: 'This too.', navL: 'Membership', navR: 'Join', bg: '#0B1220', ink: '#FFFFFF', notes: ['Membership for automation companies', 'Industry insights, events, talent connect', 'Samarth community for manufacturers'] },
  { id: 'shim', clip: 'shim', name: 'SHIM', url: 'https://www.shim.co.in/', tech: 'WordPress', eyebrow: 'And this.', navL: 'Courses', navR: 'Enquire', bg: '#1E2A5A', ink: '#FFFFFF', notes: ['BBA, MBA and IMBA course pages', 'Admission enquiry and placements', 'Happenings, events and media coverage'] },
  { id: 'sweet', clip: 'sweet-protection', name: 'Sweet Protection', url: 'https://www.sweetprotection.com/eu/en/', tech: 'Shopify', eyebrow: 'And this one.', navL: 'Helmets', navR: 'Shop', bg: '#0E1116', ink: '#FFFFFF', notes: ['Helmets, goggles and clothing catalogue', 'Ratings, EUR prices, 30-day returns', 'Shop by sport and outlet'] },
];

const PACH = [
  { src: 'pach-joint.webp', name: 'Joint Pain oil', cat: 'Healthcare', dot: '#E8A33D' },
  { src: 'pach-shilajit.webp', name: 'Original Shilajit', cat: 'Healthcare', dot: '#3A2E26' },
  { src: 'pach-chandan.webp', name: 'Chandan Twacha Nikhar Lepa', cat: 'Skincare', dot: '#C68A4A' },
  { src: 'pach-fitme.webp', name: 'Fit Me herbal powder', cat: 'Healthcare', dot: '#E8744B' },
];
const ART_A = ['art-abstract.webp', 'art-horse.webp', 'art-landscape.webp', 'art-fresco.webp'];
const ART_B = ['art-deer.webp', 'art-flowers.webp', 'art-elephant.webp', 'art-mosaic.webp'];
// Apasya objects: home position (% of stage, desktop then phone), width (vw), scatter (fractions of the stage, degrees)
const HERBS = [
  { src: 'apasya-honey.webp', d: [70, 36], m: [70, 42], w: [15, 36], s: [0.2, -0.3, 25] },
  { src: 'apasya-moringa.webp', d: [55, 60], m: [27, 40], w: [14, 32], s: [-0.3, 0.25, -30] },
  { src: 'apasya-ginger.webp', d: [80, 58], m: [82, 56], w: [12, 26], s: [0.25, 0.3, 40] },
  { src: 'apasya-flour.webp', d: [54, 34], m: [48, 55], w: [13, 26], s: [-0.2, -0.3, -20] },
  { src: 'apasya-cardamom.webp', d: [89, 30], m: [90, 26], w: [7, 16], s: [0.3, -0.2, 60], disc: true },
  { src: 'apasya-ragi.webp', d: [66, 74], m: [14, 55], w: [7, 17], s: [0.15, 0.35, -50], disc: true },
  { src: 'apasya-salt.webp', d: [52, 84], m: [10, 28], w: [6, 15], s: [-0.4, 0.1, 30], disc: true },
  { src: 'apasya-tulsi.webp', d: [94, 48], m: [60, 24], w: [6, 15], s: [0.2, 0.1, -70], disc: true },
];
const NR = [
  { src: 'nr-aloe.webp', name: 'Aloe Vera soothing gel', note: 'The original', bg: '#D9EFD1', dot: '#6FB65B', w: [14, 38] },
  { src: 'nr-aqua.webp', name: 'Super Aqua Max cream', note: 'Watery cream', bg: '#CFE6F5', dot: '#4FA7DD', w: [24, 62] },
  { src: 'nr-gold.webp', name: 'Ginseng Gold Silk cream', note: 'Moisturizing & nourishing', bg: '#F1DFB8', dot: '#D8A84A', w: [23, 58] },
];
const BUBBLES = [[8, 18, 9], [22, 70, 6], [78, 22, 11], [88, 60, 7], [60, 82, 5], [40, 10, 4], [92, 86, 9], [14, 44, 5]];
// Journey Lane postcards: where each lands (% of stage, desktop then phone)
const DUBAI = [
  { src: 'jl-burj.webp', d: [56, 62], m: [22, 34] }, { src: 'jl-fountain.webp', d: [68, 48], m: [52, 32] }, { src: 'jl-mosque.webp', d: [80, 64], m: [82, 36] },
  { src: 'jl-atlantis.webp', d: [62, 80], m: [26, 48] }, { src: 'jl-desert.webp', d: [86, 42], m: [56, 46] }, { src: 'jl-museum.webp', d: [90, 82], m: [86, 50] },
];
const TOURS = [['Couple Budget', '2 pax · 3N/2D · non-AC room', '₹10,000'], ['Couple Standard', '2 pax · 3N/2D · AC room', '₹13,000'], ['Family Budget', '4 pax · 3N/2D · executive room', '₹26,500']];
const PETALS = [[6, 1.1, 0], [18, 0.8, 40], [31, 1.3, 90], [47, 0.9, 140], [62, 1.2, 200], [76, 0.7, 260], [90, 1.0, 320], [40, 1.4, 20]];
const PILLARS = [['Represent', 'A credible, collective voice across industry forums and policy discussions.'], ['Equip', 'Skilling and campus programs that build India\u2019s automation talent pipeline.'], ['Connect', 'A vendor member network of technology providers and integrators.']];
// The finale's columns: four on desktop, two on phones, each carrying its share of every site
const COLS = [0, 1, 2, 3].map((c) => SITES.filter((_, k) => k % 4 === c));
const COLS_M = [0, 1].map((c) => SITES.filter((_, k) => k % 2 === c));
const COURSES = [{ src: 'shim-bba.webp', name: 'BBA' }, { src: 'shim-mba.webp', name: 'MBA' }, { src: 'shim-imba.webp', name: 'IMBA' }];

// Side each scene arrives from (%): up, right, up, left…
const FROM = SCENES.map((_, i) => (i === 0 ? [0, 0] : i % 4 === 1 ? [0, 100] : i % 4 === 2 ? [100, 0] : i % 4 === 3 ? [0, 100] : [-100, 0])).concat([[0, 100]]);
const clamp = gsap.utils.clamp;
const seg = (t: number, a: number, b: number) => clamp(0, 1, (t - a) / (b - a));
const out3 = (u: number) => 1 - Math.pow(1 - u, 3);
const back = (u: number) => 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2); // overshoots a little, like a drop landing
const H3 = 'text-[9.5vw] font-semibold leading-[0.95] tracking-[-0.04em] md:text-[3.7vw]';
const PILL = 'pointer-events-auto rounded-full px-4 py-2 text-xs font-semibold transition-transform duration-300 hover:scale-105 md:text-sm';

// The site's own chrome: its nav with a real link, the showreel line, its headline, what we built, and the way in
function Chrome({ s, headline, sub, children, light }: { s: Scene; headline: ReactNode; sub: ReactNode; children?: ReactNode; light?: boolean }) {
  return (
    <div className="pointer-events-none relative z-10 flex h-full flex-col justify-between p-5 md:p-10" style={{ color: s.ink }}>
      <div>
        <div className="wd-scene-in flex items-center justify-between text-xs font-semibold md:text-sm">
          <span className="opacity-80">{s.navL}</span>
          <span className={`text-base tracking-tight md:text-lg ${s.serif ? 'font-serif' : ''}`}>{s.name}</span>
          <a href={s.url} target="_blank" rel="noopener noreferrer" className={PILL} style={{ background: s.ink, color: s.bg }}>{s.navR}</a>
        </div>
        <div className="wd-scene-in mt-8 text-center md:mt-10">
          <p className="text-[8vw] font-semibold leading-none tracking-[-0.04em] md:text-[3.4vw]">{s.eyebrow}</p>
          <p className="mt-2 text-xs opacity-70 md:text-sm">Built by Obsidian Six · {s.tech}</p>
        </div>
      </div>
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="wd-scene-in max-w-[88vw] md:max-w-[36vw]">
          {headline}
          <div className="mt-2 text-sm opacity-80 md:text-base">{sub}</div>
          <ul className="wd-notes mt-4 flex w-fit flex-wrap gap-x-4 gap-y-0.5 rounded-xl px-3 py-2 text-[11px] leading-relaxed backdrop-blur-sm md:w-max md:max-w-[56vw] md:px-4 md:py-2.5 md:text-xs" style={{ background: light ? 'rgba(255,255,255,0.14)' : `${s.ink}1f`, border: `1px solid ${s.ink}33` }}>
            <li className="w-full text-[10px] font-semibold uppercase tracking-[0.18em] opacity-70">What we built</li>
            {s.notes.map((nt) => <li key={nt} className="flex gap-2"><span aria-hidden className="mt-[0.45em] h-1 w-1 shrink-0 rounded-full" style={{ background: s.ink }} />{nt}</li>)}
          </ul>
        </div>
        <div className="wd-scene-in flex flex-col gap-3 md:items-end">
          {/* The real site, recorded */}
          <div className="flex items-end gap-3">
            <div className="hidden w-[15vw] overflow-hidden rounded-xl bg-white shadow-2xl ring-1 ring-black/10 md:block">
              <div className="flex h-5 items-center gap-1 px-2">{[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-1.5 rounded-full bg-black/20" />)}</div>
              <video data-src={`/websites/${s.clip}.mp4`} poster={`/websites/${s.clip}.webp`} loop muted playsInline preload="none" className="block aspect-[16/10] w-full object-cover" />
            </div>
          </div>
          <div className="flex items-center justify-end gap-3">
            {children}
            <a href={s.url} target="_blank" rel="noopener noreferrer" className={`${PILL} px-6 py-3 text-sm`} style={light ? { background: '#fff', color: '#19183A' } : { background: s.ink, color: s.bg }}>
              Visit website <span aria-hidden>↗</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

function Scene({ s, children }: { s: Scene; children: ReactNode }) {
  return (
    <div className="wd-scene absolute inset-0 overflow-hidden will-change-transform" style={{ background: s.bg }}>
      {children}
      <div className="wd-scene-dim pointer-events-none absolute inset-0 z-20 bg-black opacity-0" />
    </div>
  );
}

function Dots({ items, at, ring }: { items: { dot: string }[]; at: number; ring: string }) {
  return (
    <span className="flex items-center gap-2 pr-2">
      {items.map((p, k) => <span key={k} className="h-4 w-4 rounded-full border-2 transition-transform duration-300" style={{ background: p.dot, borderColor: k === at ? ring : 'transparent', transform: k === at ? 'scale(1.3)' : '' }} />)}
    </span>
  );
}

// Painting heights alternate so the rows feel hung by hand (phone vh, desktop vh)
function Frame({ src, k, m, d }: { src: string; k: number; m: number; d: number }) {
  return (
    <span className="block shrink-0 bg-[#F4EBDD] p-[0.9vw] shadow-[0_12px_24px_rgba(0,0,0,0.5)] md:p-[0.5vw]" style={{ ['--hm' as string]: `${m + (k % 2) * 4}vh`, ['--hd' as string]: `${d + (k % 2) * 6}vh` }}>
      <img src={A + src} alt="" loading="lazy" decoding="async" draggable={false} className="block h-[var(--hm)] w-auto md:h-[var(--hd)]" />
    </span>
  );
}

// A photo positioned by CSS variables (desktop and phone), moved only by transforms
function Card({ src, d, m, w, cls = '', alt = '' }: { src: string; d: number[]; m: number[]; w: number[]; cls?: string; alt?: string }) {
  return (
    <img src={A + src} alt={alt} loading="lazy" decoding="async" draggable={false}
      style={{ ['--x' as string]: `${d[0]}%`, ['--y' as string]: `${d[1]}%`, ['--w' as string]: `${w[0]}vw`, ['--xm' as string]: `${m[0]}%`, ['--ym' as string]: `${m[1]}%`, ['--wm' as string]: `${w[1]}vw` }}
      className={`absolute left-[var(--xm)] top-[var(--ym)] w-[var(--wm)] will-change-transform md:left-[var(--x)] md:top-[var(--y)] md:w-[var(--w)] ${cls}`} />
  );
}

export default function WorkSection() {
  const root = useRef<HTMLElement>(null);
  const [pach, setPach] = useState(0);
  const [nr, setNr] = useState(0);
  const [night, setNight] = useState(false);
  const [course, setCourse] = useState(0);

  useLayoutEffect(() => {
    const sec = root.current!;
    const stage = sec.firstElementChild as HTMLElement;
    const page = sec.closest('.wd-root');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scenes = Array.from(sec.querySelectorAll<HTMLElement>('.wd-scene'));
    const n = scenes.length; // twelve sites and the finale
    let phone = false;
    let w = 1;
    let h = 1;
    let pachAt = -1;
    let nrAt = -1;
    let courseAt = -1;
    let nightAt = false;
    const measure = () => {
      phone = window.innerWidth < 768;
      w = sec.clientWidth;
      h = stage.clientHeight;
    };
    measure();
    const q = (el: HTMLElement, s: string) => el.querySelector<HTMLElement>(s)!;
    const all = (el: HTMLElement, s: string) => el.querySelectorAll<HTMLElement>(s);
    // A ring of items turning with t over `stops` positions; the front one is largest
    const ring = (items: NodeListOf<HTMLElement>, t: number, stops: number, R: number, lift: number) => {
      items.forEach((o, k) => {
        const a = (k - t * (stops - 1)) * ((Math.PI * 2) / items.length);
        const d = (Math.cos(a) + 1) / 2;
        gsap.set(o, { xPercent: -50, yPercent: -50, x: Math.sin(a) * R, y: (1 - d) * lift, scale: 0.5 + 0.5 * d, opacity: 0.3 + 0.7 * d, rotateY: -Math.sin(a) * 28, zIndex: Math.round(d * 10) });
      });
    };

    const story: ((el: HTMLElement, t: number) => void)[] = [
      // Pachmarhi: four products on a turning ring; the name under them follows
      (el, t) => {
        ring(all(el, '.wd-pach'), t, 4, phone ? w * 0.34 : w * 0.26, phone ? -40 : -30);
        gsap.set(q(el, '.wd-giant'), { yPercent: -50, xPercent: -8 - t * 28 });
        const at = Math.round(t * 3);
        if (at !== pachAt) { pachAt = at; setPach(at); }
      },
      // Musawwir: two rows of canvases pan past each other under a moving spotlight
      (el, t) => {
        gsap.set(q(el, '.wd-row-a'), { xPercent: phone ? 1 - t * 40 : -2 - t * 24 });
        gsap.set(q(el, '.wd-row-b'), { xPercent: phone ? -45 + t * 40 : -28 + t * 24 });
        gsap.set(q(el, '.wd-giant'), { yPercent: -50, xPercent: 10 - t * 20 });
        gsap.set(q(el, '.wd-spot'), { xPercent: -50, yPercent: -50, x: (t - 0.5) * w * 0.5 });
      },
      // Apasya: scattered herbs gather around the words; the numbers count up
      (el, t) => {
        const g = out3(seg(t, 0, 0.65));
        all(el, '.wd-herb').forEach((o, k) => {
          const it = HERBS[k];
          gsap.set(o, { xPercent: -50, yPercent: -50, x: it.s[0] * w * (1 - g), y: it.s[1] * h * (1 - g) + Math.sin(t * 6 + k) * 8, rotate: it.s[2] * (1 - g) + (t - 0.65) * 10, scale: 1.25 - 0.25 * g });
        });
        const c = seg(t, 0.3, 0.8);
        all(el, '[data-count]').forEach((o) => (o.textContent = String(Math.round(Number(o.dataset.count) * c))));
      },
      // Hotel: the slider wipes the bright room to the lamp-lit one; ratings and the lobby arrive after dark
      (el, t) => {
        const s = seg(t, 0.12, 0.72);
        gsap.set(q(el, '.wd-day'), { scale: 1.08 - 0.08 * t });
        gsap.set(q(el, '.wd-night'), { clipPath: `inset(0% ${(1 - s) * 100}% 0% 0%)` });
        gsap.set(q(el, '.wd-knob'), { left: `${s * 100}%`, xPercent: -50, yPercent: -50 });
        gsap.set(q(el, '.wd-fill'), { scaleX: s });
        const r = seg(t, 0.55, 0.8);
        gsap.set(q(el, '.wd-rate'), { y: (1 - r) * 30, opacity: r });
        const l = seg(t, 0.7, 1);
        gsap.set(q(el, '.wd-lobby'), { x: (1 - l) * 120, opacity: l, rotate: 6 - l * 6 });
        const isNight = t >= 0.42;
        if (isNight !== nightAt) { nightAt = isNight; setNight(isNight); }
      },
      // Nature Republic: three products slide through; the whole page takes each one's colour
      (el, t) => {
        const v = clamp(0, 2, t * 3 - 0.5);
        gsap.set(el, { backgroundColor: gsap.utils.interpolate(NR.map((x) => x.bg), v / 2) });
        el.style.setProperty('--bub', gsap.utils.interpolate(NR.map((x) => x.dot), v / 2));
        all(el, '.wd-nr').forEach((o, k) => {
          const d = k - v;
          const f = Math.min(1, Math.abs(d));
          gsap.set(o, { xPercent: -50, yPercent: -50, x: d * w * 0.72, y: f * 40 - 10, scale: 1 - f * 0.3, rotate: d * 14 + Math.sin(t * 5) * 2, opacity: 1 - f * 0.5 });
        });
        gsap.set(q(el, '.wd-nr-lips'), { y: -t * h * 0.25, rotate: -8 + t * 10 });
        gsap.set(q(el, '.wd-nr-pep'), { y: t * h * 0.18, rotate: 10 - t * 16 });
        gsap.set(q(el, '.wd-giant'), { yPercent: -50, xPercent: 6 - t * 24 });
        const at = Math.round(v);
        if (at !== nrAt) { nrAt = at; setNr(at); }
      },
      // Journey Lane: a flight is drawn from India to Dubai; postcards drop off the route as it passes
      (el, t) => {
        const path = el.querySelector<SVGPathElement>('.wd-route')!;
        const len = path.getTotalLength();
        const f = seg(t, 0, 0.8);
        gsap.set(path, { strokeDashoffset: 1 - f });
        const at = (u: number) => path.getPointAtLength(u * len);
        const pt = at(f);
        const ahead = at(Math.min(1, f + 0.01));
        gsap.set(q(el, '.wd-plane'), { left: `${pt.x}%`, top: `${pt.y}%`, xPercent: -50, yPercent: -50, rotate: (Math.atan2((ahead.y - pt.y) * h, (ahead.x - pt.x) * w) * 180) / Math.PI });
        gsap.set(q(el, '.wd-jl-bg'), { scale: 1.12 - 0.12 * t, xPercent: -3 + t * 3 });
        all(el, '.wd-jl-card').forEach((o, k) => {
          const u = (k + 1) / 8;
          const a = out3(seg(f, u, u + 0.22));
          const from = at(u);
          const home = phone ? DUBAI[k].m : DUBAI[k].d;
          gsap.set(o, { left: `${from.x + (home[0] - from.x) * a}%`, top: `${from.y + (home[1] - from.y) * a}%`, xPercent: -50, yPercent: -50, scale: 0.2 + 0.8 * a, opacity: a, rotate: (1 - a) * -30 + (k % 2 ? 4 : -4) });
        });
      },
      // Suhana: the camera descends into the valley; the path rises to meet it and the packages come up
      (el, t) => {
        gsap.set(q(el, '.wd-su-hills'), { scale: 1.08 + t * 0.18, yPercent: -t * 6 });
        gsap.set(q(el, '.wd-su-path'), { yPercent: 30 - t * 30, scale: 1.1 - t * 0.1 });
        gsap.set(q(el, '.wd-giant'), { yPercent: -50, xPercent: 8 - t * 30 });
        all(el, '.wd-tour').forEach((o, k) => {
          const a = out3(seg(t, 0.35 + k * 0.12, 0.6 + k * 0.12));
          gsap.set(o, { x: (1 - a) * (phone ? w : w * 0.5), opacity: a, rotate: (1 - a) * 6 });
        });
        all(el, '.wd-su-card').forEach((o, k) => {
          const a = out3(seg(t, 0.15 + k * 0.1, 0.45 + k * 0.1));
          gsap.set(o, { y: (1 - a) * 160, opacity: a, rotate: (k ? 5 : -6) * a });
        });
      },
      // Quik Delivery: the associate walks in, the parcels drop and stack, the promises pop up
      (el, t) => {
        const walk = out3(seg(t, 0, 0.5));
        gsap.set(q(el, '.wd-qd-bg'), { scale: 1.1 - 0.1 * t, xPercent: 4 - 8 * t });
        gsap.set(q(el, '.wd-qd-man'), { xPercent: -50, x: -(1 - walk) * w * 0.7, y: Math.abs(Math.sin(walk * 18)) * -10 * (1 - walk) });
        all(el, '.wd-box').forEach((o, k) => {
          const a = seg(t, 0.3 + k * 0.14, 0.55 + k * 0.14);
          gsap.set(o, { y: (1 - back(a)) * -h * 0.7, opacity: a > 0 ? 1 : 0, rotate: (1 - a) * (k % 2 ? 25 : -25) });
        });
        all(el, '.wd-tag').forEach((o, k) => {
          const a = out3(seg(t, 0.6 + k * 0.1, 0.8 + k * 0.1));
          gsap.set(o, { scale: 0.6 + 0.4 * a, opacity: a, y: (1 - a) * 20 });
        });
      },
      // Ayur Sparsha: petals fall across a slow treatment photo; the two smaller rooms come up at the end
      (el, t) => {
        gsap.set(q(el, '.wd-ay-bg'), { scale: 1.18 - 0.18 * t, yPercent: -4 + 4 * t });
        all(el, '.wd-petal').forEach((o, k) => {
          const [x, sp, r0] = PETALS[k];
          const y = ((t * sp * 1.1 + k * 0.13) % 1.2) - 0.1;
          gsap.set(o, { left: `${x + Math.sin(t * 7 + k) * 3}%`, top: `${y * 100}%`, rotate: r0 + t * 260 * sp, opacity: 0.85 });
        });
        all(el, '.wd-ay-card').forEach((o, k) => {
          const a = out3(seg(t, 0.45 + k * 0.15, 0.75 + k * 0.15));
          gsap.set(o, { y: (1 - a) * 140, opacity: a, rotate: (k ? 6 : -5) * a });
        });
        const c = seg(t, 0.25, 0.5);
        gsap.set(q(el, '.wd-ay-chip'), { y: (1 - c) * 24, opacity: c });
      },
      // AIA: the factory floor slides under the words; the three pillars stand up one after another
      (el, t) => {
        gsap.set(q(el, '.wd-aia-bg'), { scale: 1.1 - 0.1 * t, xPercent: -(t * 6) });
        gsap.set(q(el, '.wd-aia-net'), { yPercent: 10 - t * 30, opacity: 0.25 });
        all(el, '.wd-pillar').forEach((o, k) => {
          const a = out3(seg(t, 0.15 + k * 0.16, 0.4 + k * 0.16));
          gsap.set(o, { y: (1 - a) * 90, opacity: a, rotateX: (1 - a) * -35 });
        });
        all(el, '.wd-aia-card').forEach((o, k) => {
          const a = out3(seg(t, 0.55 + k * 0.15, 0.85 + k * 0.15));
          gsap.set(o, { x: (1 - a) * 160, opacity: a, rotate: (k ? -5 : 5) * a });
        });
      },
      // SHIM: the three courses turn on a ring; the placement figures slide in beneath them
      (el, t) => {
        ring(all(el, '.wd-course'), t, 3, phone ? w * 0.36 : w * 0.24, phone ? -30 : -20);
        gsap.set(q(el, '.wd-shim-bg'), { scale: 1.1 - 0.1 * t });
        const a = out3(seg(t, 0.6, 0.85));
        gsap.set(q(el, '.wd-shim-place'), { y: (1 - a) * 60, opacity: a });
        const at = Math.round(t * 2);
        if (at !== courseAt) { courseAt = at; setCourse(at); }
      },
      // Sweet Protection: the helmet tumbles into the frame over the mountain; price and rating land after it
      (el, t) => {
        gsap.set(q(el, '.wd-sp-bg'), { scale: 1.15 - 0.15 * t, yPercent: 4 - 8 * t });
        const d = out3(seg(t, 0, 0.5));
        gsap.set(q(el, '.wd-sp-helmet'), { xPercent: -50, yPercent: -50, y: (1 - d) * -h * 0.5 + Math.sin(t * 6) * 10, rotate: -40 + d * 40 + Math.sin(t * 4) * 6, scale: 0.6 + 0.4 * d });
        const p = out3(seg(t, 0.5, 0.75));
        gsap.set(q(el, '.wd-sp-price'), { y: (1 - p) * 40, opacity: p });
        const r = out3(seg(t, 0.7, 1));
        gsap.set(q(el, '.wd-sp-ride'), { x: (1 - r) * 140, opacity: r, rotate: 5 * r });
      },
      // Finale: every site we have built, the columns sliding past each other, up, down, up, down
      (el, t) => {
        all(el, '.wd-col').forEach((c, k) => gsap.set(c, { yPercent: k % 2 ? -40 + t * 36 : -4 - t * 36 }));
        const c = seg(t, 0.15, 0.5);
        gsap.set(q(el, '.wd-fin-cta'), { y: (1 - c) * 40, opacity: c });
      },
    ];

    // Only the site on screen plays its recording (and phones, which hide it, never load it)
    let seen = false;
    const play = (v: HTMLVideoElement, on: boolean) => {
      if (!on || phone) return v.pause();
      if (!v.src) v.src = v.dataset.src!;
      v.play().catch(() => {});
    };

    // Every per-frame style comes from one scroll progress p in [0, n)
    const render = (p: number) => {
      scenes.forEach((el, i) => {
        const e = i === 0 ? 1 : seg(p, i, i + 0.2); // arrives over the last scene
        const c = i === n - 1 ? 0 : seg(p, i + 1, i + 1.2); // covered by the next one
        const on = p > i - 0.5 && c < 1; // painted half a scene early, off screen, so it arrives without a hitch
        if (el.dataset.on !== String(on)) {
          el.dataset.on = String(on);
          el.style.visibility = on ? 'visible' : 'hidden';
        }
        const live = e > 0 && c < 1;
        if (el.dataset.live !== String(live)) {
          el.dataset.live = String(live);
          const v = el.querySelector('video');
          if (v) play(v, live && seen);
        }
        if (!on) return;
        const [dx, dy] = FROM[i];
        gsap.set(el, { xPercent: (1 - e) * dx, yPercent: (1 - e) * dy, scale: 1 - c * 0.1 });
        gsap.set(q(el, '.wd-scene-dim'), { opacity: c * 0.7 });
        gsap.set(all(el, '.wd-scene-in'), { y: (1 - e) * 60 });
        story[i](el, i === 0 ? seg(p, 0, 0.8) : seg(p, i + 0.1, i + 0.8)); // the story ends early, then holds
      });
    };

    if (reduced) {
      // No sticky stage: every scene is a plain full-height page, shown at the end of its story
      scenes.forEach((el, i) => { el.style.position = 'relative'; el.style.height = '100svh'; story[i](el, 1); });
      stage.style.height = 'auto';
      stage.style.position = 'relative';
      sec.style.height = 'auto';
      return;
    }

    let last = -1;
    let warm = false;
    const tick = () => {
      const r = sec.getBoundingClientRect();
      const near = r.top < h && r.bottom > 0;
      page?.classList.toggle('wd-in-work', r.top < 60 && r.bottom > h * 0.5);
      page?.classList.toggle('wd-covered', r.top <= 0 && r.bottom >= h); // the WebGL background is hidden: it rests
      if (!warm && r.top < h * 2.5) {
        warm = true;
        (async () => {
          for (const img of Array.from(sec.querySelectorAll('img'))) {
            img.loading = 'eager';
            await img.decode().catch(() => {});
          }
        })();
      }
      if (near !== seen) {
        seen = near;
        scenes.forEach((el) => { const v = el.querySelector('video'); if (v && el.dataset.live === 'true') play(v, near); });
      }
      if (!near && last >= 0) return;
      const p = clamp(0, n - 0.0001, (-r.top / Math.max(1, r.height - h)) * n);
      if (p === last) return;
      last = p;
      render(p);
    };
    gsap.ticker.add(tick);
    const ro = new ResizeObserver(() => { measure(); last = -1; });
    ro.observe(sec);
    return () => {
      gsap.ticker.remove(tick);
      ro.disconnect();
      page?.classList.remove('wd-in-work', 'wd-covered');
    };
  }, []);

  const S = SCENES;
  return (
    <section ref={root} data-bg="#000000" aria-label="Selected websites" className="wd-work relative bg-black text-white" style={{ height: `${(SCENES.length + 1) * UNIT * 100 + 100}svh` }}>
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        {/* 1 · Pachmarhi Ayurveda */}
        <Scene s={S[0]}>
          <div className="wd-giant will-change-transform pointer-events-none absolute left-0 top-[46%] whitespace-nowrap font-serif text-[34vw] italic leading-none text-[#17301F] opacity-[0.07] md:text-[19vw]">Pachmarhi Ayurveda</div>
          <div className="absolute inset-0" style={{ perspective: '1200px' }}>
            {PACH.map((p, k) => (
              <img key={p.src} src={A + p.src} alt={p.name} loading={k ? 'lazy' : 'eager'} decoding="async" draggable={false} className="wd-pach will-change-transform absolute left-1/2 top-[48%] w-[57vw] md:w-[27vw]" />
            ))}
          </div>
          <Chrome s={S[0]} headline={<h3 className={H3}><span key={pach} className="wd-fade-up block">{PACH[pach].name}</span></h3>} sub={<span>{PACH[pach].cat} · 100% organic herbal</span>}>
            <Dots items={PACH} at={pach} ring="#17301F" />
          </Chrome>
        </Scene>

        {/* 2 · Musawwir Art */}
        <Scene s={S[1]}>
          <div className="wd-spot pointer-events-none absolute left-1/2 top-[40%] h-[120vw] w-[120vw] rounded-full md:h-[70vw] md:w-[70vw]" style={{ background: 'radial-gradient(closest-side, rgba(255,214,160,0.22), rgba(255,214,160,0) 70%)' }} />
          <div className="wd-giant will-change-transform pointer-events-none absolute left-0 top-1/2 whitespace-nowrap font-serif text-[30vw] italic leading-none text-[#F4EBDD] opacity-[0.06] md:text-[17vw]">Musawwir</div>
          <div className="wd-row-a absolute left-0 top-[21%] flex w-max items-end gap-[4vw] will-change-transform md:top-[23%] md:gap-[2.5vw]">
            {[...ART_A, ...ART_A].map((f, k) => <Frame key={k} src={f} k={k} m={22} d={22} />)}
          </div>
          <div className="wd-row-b absolute left-0 top-[50%] flex w-max items-start gap-[4vw] will-change-transform md:top-[53%] md:gap-[2.5vw]">
            {[...ART_B, ...ART_B].map((f, k) => <Frame key={k} src={f} k={k} m={18} d={17} />)}
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[42%] bg-gradient-to-t from-[#121110] via-[#121110]/80 to-transparent" />
          <Chrome s={S[1]} headline={<h3 className={`${H3} font-serif font-normal`}>Textured <em>Realities</em></h3>} sub={<span>Curated masterpieces, blockchain authenticated, shipped worldwide.</span>} />
        </Scene>

        {/* 3 · Apasya */}
        <Scene s={S[2]}>
          <div className="pointer-events-none absolute inset-0 opacity-[0.12]" style={{ background: 'radial-gradient(60% 50% at 75% 50%, #fff, transparent 70%)' }} />
          {HERBS.map((it) => <Card key={it.src} src={it.src} d={it.d} m={it.m} w={it.w} cls={`wd-herb ${it.disc ? 'aspect-square rounded-full object-cover shadow-[0_10px_20px_rgba(0,0,0,0.35)]' : ''}`} />)}
          <Chrome
            s={S[2]}
            light
            headline={<h3 className={H3}>Herbs from the hills, for partners everywhere.</h3>}
            sub={
              <span className="flex gap-6 pt-2">
                {[['30', '+ yrs in herbs'], ['33', ' products'], ['6', ' categories']].map(([v, l]) => (
                  <span key={l} className="text-sm"><b className="text-2xl font-semibold tabular-nums" data-count={v}>0</b>{l}</span>
                ))}
              </span>
            }
          />
        </Scene>

        {/* 4 · Hotel Bhopal Inn */}
        <Scene s={S[3]}>
          <div className="absolute inset-3 overflow-hidden rounded-[28px] md:inset-5 md:rounded-[36px]">
            <img src={A + 'hotel-room-night.webp'} alt="Guest room, bright" loading="lazy" decoding="async" className="wd-day absolute inset-0 h-full w-full object-cover" />
            <img src={A + 'hotel-room-day.webp'} alt="Guest room, lamps on" loading="lazy" decoding="async" className="wd-night absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/40" />
          </div>
          <img src={A + 'hotel-lobby.webp'} alt="Reception" loading="lazy" decoding="async" className="wd-lobby absolute right-[6%] top-[38%] w-[34vw] rounded-2xl opacity-0 shadow-2xl md:right-[8%] md:top-[30%] md:w-[18vw]" />
          <div className="wd-rate absolute left-5 top-[40%] flex gap-2 opacity-0 md:left-10 md:top-[36%]">
            {[['4.8', 'Google · 207+ reviews'], ['4.2', 'MakeMyTrip']].map(([v, l]) => (
              <span key={l} className="rounded-xl bg-white/95 px-3 py-2 text-[#19183A] shadow-lg"><b className="text-lg font-semibold">{v}</b><span className="text-[10px] opacity-60">/5</span><span className="block text-[10px] font-medium opacity-70">{l}</span></span>
            ))}
          </div>
          <div className="absolute bottom-[56%] left-1/2 w-[72vw] -translate-x-1/2 md:bottom-[24%] md:w-[28vw]">
            <div className="relative h-px bg-white/40"><div className="wd-fill absolute inset-y-0 left-0 w-full origin-left scale-x-0 bg-white" /></div>
            <span className="wd-knob absolute left-0 top-1/2 rounded-full bg-white px-3 py-2 text-[11px] font-semibold text-[#19183A] shadow-lg">{night ? 'Night' : 'Day'}</span>
          </div>
          <Chrome s={S[3]} headline={<h3 className={`${H3} font-serif font-normal`}>Comfort, close to the station.</h3>} sub={<span>Free breakfast when you book direct · Danish Nagar, Bhopal</span>} />
        </Scene>

        {/* 5 · Nature Republic Irvine */}
        <Scene s={S[4]}>
          {BUBBLES.map(([x, y, r], k) => (
            <span key={k} className="wd-bub pointer-events-none absolute rounded-full" style={{ left: `${x}%`, top: `${y}%`, width: `${r}vw`, height: `${r}vw`, animationDelay: `${-k * 1.3}s`, animationDuration: `${7 + (k % 3) * 2}s` }} />
          ))}
          <div className="wd-giant will-change-transform pointer-events-none absolute left-0 top-[48%] whitespace-nowrap font-serif text-[36vw] italic leading-none text-white opacity-[0.35] md:text-[20vw]">Nature Republic</div>
          <img src={A + 'nr-lips.webp'} alt="" loading="lazy" decoding="async" className="wd-nr-lips will-change-transform absolute left-[4%] top-[58%] w-[22vw] md:left-[14%] md:top-[46%] md:w-[9vw]" />
          <img src={A + 'nr-peptide.webp'} alt="" loading="lazy" decoding="async" className="wd-nr-pep will-change-transform absolute right-[4%] top-[22%] w-[16vw] md:right-[16%] md:top-[30%] md:w-[6vw]" />
          {NR.map((p) => (
            <img key={p.src} src={A + p.src} alt={p.name} loading="lazy" decoding="async" draggable={false} className="wd-nr will-change-transform absolute left-1/2 top-[47%] w-[var(--wm)] md:w-[var(--wd)]" style={{ ['--wm' as string]: `${p.w[1]}vw`, ['--wd' as string]: `${p.w[0]}vw` }} />
          ))}
          <Chrome s={S[4]} headline={<h3 className={H3}><span key={nr} className="wd-fade-up block">{NR[nr].name}</span></h3>} sub={<span>{NR[nr].note} · Korean skincare, Irvine Spectrum Center</span>}>
            <Dots items={NR} at={nr} ring="#163A1C" />
          </Chrome>
        </Scene>

        {/* 6 · Journey Lane */}
        <Scene s={S[5]}>
          <img src={A + 'jl-skyline.webp'} alt="" loading="lazy" decoding="async" className="wd-jl-bg will-change-transform absolute inset-0 h-full w-full object-cover opacity-40" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1D3A] via-[#0B1D3A]/40 to-[#0B1D3A]/70" />
          <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            <path className="wd-route" d="M 6 72 C 24 30, 52 22, 90 34" fill="none" stroke="#fff" strokeWidth="0.35" strokeDasharray="1" strokeDashoffset="1" pathLength={1} vectorEffect="non-scaling-stroke" strokeLinecap="round" style={{ strokeWidth: 2, opacity: 0.8 }} />
          </svg>
          <span className="pointer-events-none absolute left-[6%] top-[72%] -translate-x-1/2 rounded-full bg-white/15 px-2 py-1 text-[10px] font-semibold tracking-widest backdrop-blur-sm md:text-xs">DEL · BOM · BLR</span>
          <span className="pointer-events-none absolute left-[90%] top-[34%] -translate-x-1/2 rounded-full bg-white px-2 py-1 text-[10px] font-semibold tracking-widest text-[#0B1D3A] md:text-xs">DXB</span>
          <span className="wd-plane will-change-transform pointer-events-none absolute left-[6%] top-[72%] text-2xl md:text-4xl" aria-hidden>✈</span>
          {DUBAI.map((c, k) => <Card key={c.src} src={c.src} d={c.d} m={c.m} w={[13, 30]} cls="wd-jl-card rounded-lg border-4 border-white shadow-[0_14px_30px_rgba(0,0,0,0.5)]" />)}
          <Chrome s={S[5]} headline={<h3 className={H3}>Dubai, planned from runway to return.</h3>} sub={<span>From ₹32,900 per adult · 3 to 6 nights · visa application handled</span>} />
        </Scene>

        {/* 7 · Suhana Tours */}
        <Scene s={S[6]}>
          <img src={A + 'su-hills.webp'} alt="" loading="lazy" decoding="async" className="wd-su-hills will-change-transform absolute inset-0 h-full w-full object-cover" />
          <div className="wd-giant will-change-transform pointer-events-none absolute left-0 top-[42%] whitespace-nowrap text-[28vw] font-semibold leading-none text-transparent opacity-80 md:text-[15vw]" style={{ WebkitTextStroke: '1px rgba(255,255,255,0.5)' }}>PACHMARHI</div>
          <img src={A + 'su-path.webp'} alt="" loading="lazy" decoding="async" className="wd-su-path will-change-transform absolute inset-x-0 bottom-0 h-[62%] w-full object-cover object-top [mask-image:linear-gradient(to_bottom,transparent,black_35%)]" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F2A1C] via-transparent to-[#0F2A1C]/60" />
          <Card src="su-falls.webp" d={[14, 24]} m={[6, 44]} w={[14, 30]} cls="wd-su-card rounded-xl border-4 border-white opacity-0 shadow-2xl" />
          <Card src="su-sunset.webp" d={[28, 36]} m={[62, 46]} w={[13, 28]} cls="wd-su-card rounded-xl border-4 border-white opacity-0 shadow-2xl" />
          <div className="pointer-events-none absolute right-5 top-[30%] flex w-[80vw] flex-col gap-2 md:right-10 md:top-[26%] md:w-[22vw]">
            {TOURS.map(([n, d, p]) => (
              <div key={n} className="wd-tour flex items-center justify-between gap-3 rounded-xl bg-white/95 px-4 py-3 text-[#19183A] opacity-0 shadow-xl">
                <span><b className="block text-sm font-semibold">{n}</b><span className="text-[11px] opacity-70">{d}</span></span>
                <b className="text-base font-semibold text-[#1C7A3E]">{p}</b>
              </div>
            ))}
          </div>
          <Chrome s={S[6]} headline={<h3 className={H3}>Discover the magic of Pachmarhi.</h3>} sub={<span>Pachmarhi ke maze, bas tumhare liye · Personalized tours by locals</span>} />
        </Scene>

        {/* 8 · Quik Delivery */}
        <Scene s={S[7]}>
          <img src={A + 'qd-warehouse.webp'} alt="" loading="lazy" decoding="async" className="wd-qd-bg will-change-transform absolute inset-0 h-full w-full object-cover opacity-50" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#10243E] via-[#10243E]/50 to-[#10243E]/70" />
          <img src={A + 'qd-man.webp'} alt="Delivery associate with parcels" loading="lazy" decoding="async" className="wd-qd-man will-change-transform absolute bottom-[42%] left-[28%] w-[52vw] md:bottom-[14%] md:left-[50%] md:w-[24vw]" />
          <div className="pointer-events-none absolute bottom-[48%] right-[6%] flex flex-col-reverse items-center md:bottom-[22%] md:right-[18%]">
            {[0, 1, 2].map((k) => (
              <div key={k} className="wd-box will-change-transform flex h-[13vw] w-[18vw] items-center justify-center rounded-md border border-[#8B5A2B] bg-[#C8945A] text-[2.4vw] font-semibold uppercase tracking-widest text-[#5A3A1A] shadow-[0_10px_20px_rgba(0,0,0,0.4)] md:h-[6.5vw] md:w-[10vw] md:text-[1vw]" style={{ width: `${(phoneBox(k))}` }}>Quik</div>
            ))}
          </div>
          <div className="pointer-events-none absolute left-5 top-[22%] flex w-[60vw] flex-wrap gap-2 md:left-10 md:top-[32%] md:w-[26vw]">
            {['Safety first', 'Customer satisfaction', 'Future-focused', 'Reliable deliveries'].map((tg) => <span key={tg} className="wd-tag rounded-full bg-[#F5B100] px-3 py-1.5 text-xs font-semibold text-[#10243E] opacity-0 md:text-sm">{tg}</span>)}
          </div>
          <Chrome s={S[7]} headline={<h3 className={H3}>Join Quik Delivery, the best Amazon DSP.</h3>} sub={<span>Last-mile logistics that values collaboration, safety and service</span>} />
        </Scene>

        {/* 9 · Ayur Sparsha */}
        <Scene s={S[8]}>
          <div className="absolute inset-3 overflow-hidden rounded-[28px] md:inset-5 md:rounded-[36px]">
            <img src={A + 'ay-massage.webp'} alt="Ayurvedic treatment" loading="lazy" decoding="async" className="wd-ay-bg will-change-transform absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#2E1A12] via-[#2E1A12]/20 to-[#2E1A12]/60" />
          </div>
          {PETALS.map((_, k) => <img key={k} src={A + 'ay-petal.webp'} alt="" loading="lazy" decoding="async" className="wd-petal will-change-transform pointer-events-none absolute w-[9vw] md:w-[4vw]" />)}
          <span className="wd-ay-chip absolute left-5 top-[24%] rounded-full bg-white/90 px-4 py-2 text-xs font-semibold text-[#2E1A12] opacity-0 shadow-lg md:left-10 md:top-[34%] md:text-sm">Open 10 AM to 10 PM · all days · JLT, Dubai</span>
          <Card src="ay-face.webp" d={[80, 46]} m={[64, 44]} w={[16, 34]} cls="wd-ay-card rounded-xl border-4 border-white opacity-0 shadow-2xl" />
          <Card src="ay-oil.webp" d={[66, 58]} m={[14, 42]} w={[9, 22]} cls="wd-ay-card rounded-xl border-4 border-white opacity-0 shadow-2xl" />
          <Chrome s={S[8]} headline={<h3 className={`${H3} font-serif font-normal`}>Healing Touch</h3>} sub={<span>Dubai premier Ayurvedic care centre · Book your appointment</span>} />
        </Scene>

        {/* 10 · AIA India */}
        <Scene s={S[9]}>
          <img src={A + 'aia-robot.webp'} alt="" loading="lazy" decoding="async" className="wd-aia-bg will-change-transform absolute inset-0 h-full w-full object-cover opacity-55" />
          <img src={A + 'aia-network.webp'} alt="" loading="lazy" decoding="async" className="wd-aia-net will-change-transform pointer-events-none absolute right-0 top-[20%] w-[70vw] mix-blend-screen md:w-[34vw]" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1220] via-[#0B1220]/60 to-[#0B1220]/70" />
          <div className="pointer-events-none absolute left-5 top-[21%] flex w-[72vw] flex-col gap-2 md:left-auto md:right-10 md:top-[18%] md:w-[24vw]" style={{ perspective: '900px' }}>
            {PILLARS.map(([n, d]) => (
              <div key={n} className="wd-pillar rounded-xl border border-[#FF7A1A]/40 bg-[#0B1220]/80 px-4 py-3 opacity-0 backdrop-blur-sm">
                <b className="text-sm font-semibold text-[#FF9A4D] md:text-base">{n}</b>
                <p className="text-[11px] leading-snug opacity-80 md:text-xs">{d}</p>
              </div>
            ))}
          </div>
          <Card src="aia-worker.webp" d={[55, 40]} m={[80, 26]} w={[18, 32]} cls="wd-aia-card rounded-xl border-4 border-white opacity-0 shadow-2xl" />
          <Card src="aia-line.webp" d={[64, 60]} m={[82, 46]} w={[14, 28]} cls="wd-aia-card rounded-xl border-4 border-white opacity-0 shadow-2xl" />
          <Chrome s={S[9]} headline={<h3 className={H3}>Building the automation backbone of India&rsquo;s factories.</h3>} sub={<span>Industrial automation, robotics, Industry 4.0 and AI</span>} />
        </Scene>

        {/* 11 · SHIM */}
        <Scene s={S[10]}>
          <img src={A + 'shim-students.webp'} alt="" loading="lazy" decoding="async" className="wd-shim-bg will-change-transform absolute inset-0 h-full w-full object-cover opacity-30" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1E2A5A] via-[#1E2A5A]/50 to-[#1E2A5A]/80" />
          <div className="absolute inset-0" style={{ perspective: '1200px' }}>
            {COURSES.map((c) => (
              <div key={c.name} className="wd-course will-change-transform absolute left-1/2 top-[47%] w-[62vw] overflow-hidden rounded-2xl border-4 border-white bg-white shadow-[0_20px_40px_rgba(0,0,0,0.45)] md:w-[26vw]">
                <img src={A + c.src} alt={c.name} loading="lazy" decoding="async" draggable={false} className="block aspect-[16/9] w-full object-cover" />
              </div>
            ))}
          </div>
          <div className="wd-shim-place pointer-events-none absolute left-5 top-[57%] flex gap-3 opacity-0 md:left-auto md:right-10 md:top-[20%] md:gap-4">
            {[['100+', 'companies'], ['12.4', 'LPA highest'], ['100+', 'internships']].map(([v, l]) => (
              <span key={l} className="rounded-xl bg-white/95 px-3 py-2 text-[#1E2A5A] shadow-lg"><b className="block text-lg font-semibold leading-none">{v}</b><span className="text-[10px] font-medium opacity-70">{l}</span></span>
            ))}
          </div>
          <Chrome s={S[10]} headline={<h3 className={H3}><span key={course} className="wd-fade-up block">{COURSES[course].name} at SHIM</span></h3>} sub={<span>Empowering women, empowering nation · Only for women · Bhopal</span>} />
        </Scene>

        {/* 12 · Sweet Protection */}
        <Scene s={S[11]}>
          <img src={A + 'sp-ski.webp'} alt="" loading="lazy" decoding="async" className="wd-sp-bg will-change-transform absolute inset-0 h-full w-full object-cover opacity-70" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E1116] via-[#0E1116]/30 to-[#0E1116]/60" />
          <img src={A + 'sp-helmet.webp'} alt="Trooper 2Vi Mips helmet" loading="lazy" decoding="async" className="wd-sp-helmet will-change-transform absolute left-1/2 top-[46%] w-[56vw] md:w-[22vw]" />
          <div className="wd-sp-price pointer-events-none absolute left-5 top-[21%] rounded-xl bg-white/95 px-4 py-3 text-[#19183A] opacity-0 shadow-xl md:left-auto md:right-10 md:top-[20%]">
            <b className="block text-sm font-semibold">Trooper 2Vi® Mips Helmet</b>
            <span className="text-xs opacity-70">★ 4.4 · Bestseller</span>
            <b className="ml-3 text-base font-semibold">€319</b>
          </div>
          <Card src="sp-ride.webp" d={[80, 42]} m={[70, 30]} w={[18, 34]} cls="wd-sp-ride rounded-xl border-4 border-white opacity-0 shadow-2xl" />
          <Chrome s={S[11]} headline={<h3 className={H3}>Drop in with confidence.</h3>} sub={<span>Helmets and goggles developed with the world&rsquo;s best freeriders</span>} />
        </Scene>

        {/* 13 · Finale: every site we have built */}
        <div className="wd-scene absolute inset-0 overflow-hidden bg-black will-change-transform">
          <div className="absolute inset-0" style={{ perspective: '1400px' }}>
            <div className="wd-wall absolute left-1/2 top-[-18%] flex h-[136%] w-[130vw] items-start gap-4 md:w-[112vw] md:gap-6" style={{ transform: 'translateX(-50%) rotateX(18deg) rotateZ(-7deg)' }}>
              {[...COLS.map((c) => ({ c, cls: 'hidden md:flex' })), ...COLS_M.map((c) => ({ c, cls: 'flex md:hidden' }))].map(({ c, cls }, col) => (
                <div key={col} className={`wd-col flex-1 flex-col gap-4 will-change-transform md:gap-6 ${cls}`}>
                  {[...c, ...c].map((s, k) => (
                    <a key={k} href={s.url} target="_blank" rel="noopener noreferrer" aria-label={`${s.name}, opens in a new tab`} tabIndex={k < c.length ? 0 : -1} className="pointer-events-auto block overflow-hidden rounded-xl bg-[#14141c] ring-1 ring-white/15 transition-transform duration-300 hover:scale-[1.03]">
                      <img src={`/websites/${s.id}.webp`} alt="" loading="lazy" decoding="async" className="aspect-[16/10] w-full object-cover object-top" />
                      <span className="flex items-center justify-between gap-2 px-3 py-2 text-[11px] md:text-xs">
                        <b className="truncate font-semibold">{s.name}</b>
                        <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 opacity-80">{s.tech}</span>
                      </span>
                    </a>
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_50%,rgba(0,0,0,0.75),rgba(0,0,0,0.2))]" />
          <div className="pointer-events-none relative z-10 flex h-full flex-col items-center justify-center p-6 text-center">
            <p className="wd-scene-in text-[11vw] font-semibold leading-none tracking-[-0.04em] md:text-[5vw]">Now picture yours.</p>
            <p className="wd-scene-in mt-3 text-sm opacity-70 md:text-base">{SITES.length} websites built by Obsidian Six, all live today.</p>
            <div className="wd-fin-cta mt-8 flex flex-wrap items-center justify-center gap-3 opacity-0">
              <a href={MAIL} className="pointer-events-auto rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#19183A] transition-transform duration-300 hover:scale-105">Start your website</a>
              <span className="text-sm opacity-70">or browse all {SITES.length} below ↓</span>
            </div>
          </div>
          <div className="wd-scene-dim pointer-events-none absolute inset-0 z-20 bg-black opacity-0" />
        </div>
      </div>
    </section>
  );
}

// The parcels narrow as they stack
const phoneBox = (k: number) => `${100 - k * 12}%`;
