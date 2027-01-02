'use client';

import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState, type MutableRefObject } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Flip } from 'gsap/Flip';
import { ArrowUpRight, Bookmark, Heart, MessageCircle, MoveHorizontal, Play, Send } from 'lucide-react';
import RevealText from '@/components/common/reveal-text';
import ScrollToTop from '@/components/common/scroll-to-top';
import OrganicScene, { type BlobState } from './organic-scene';
import OrganicCursor from './organic-cursor';
import OrganicSimulator from './organic-simulator';
import OrganicHelix, { type HelixProgress } from './organic-helix';
import ViralSection, { VIRAL, type ViralApi } from './organic-viral';
import { CLIENTS, HELIX_POSTS, POSTS, THREADS, formatCount, postAt, thumb } from './organic-data';
import CaseStudies from '@/components/common/case-studies';

gsap.registerPlugin(ScrollTrigger, Flip);

// Social Media. Artwork is real client work; captions, handles and numbers are realistic sample data.
// Colours follow the obsidiansix.com palette.

const C = {
  navy: '#052D69',
  indigo: '#19183A',
  orange: '#0070B8',
  orangeSoft: '#A39CB8',
  peach: '#FCEBE0',
  sky: '#E7F5FD',
  blue: '#086DDD',
  light: '#FAFBFD',
  ink: '#1B1B1B',
  grey: '#C3C3C3',
} as const;

const THEMES = {
  light: { bg: C.sky, fg: C.indigo },
  navy: { bg: C.navy, fg: '#FFFFFF' },
  indigo: { bg: C.indigo, fg: '#FFFFFF' },
  sky: { bg: C.sky, fg: C.navy },
  orange: { bg: C.peach, fg: C.indigo },
  peach: { bg: C.peach, fg: C.indigo },
} as const;
type ThemeKey = keyof typeof THEMES;

type MockLayout = 'grid' | 'doc' | 'video' | 'post' | 'thread';

const STEPS = [
  {
    no: '01',
    title: 'Strategy',
    body: 'We audit your profiles, study three competitors and map what your audience already searches, saves and shares. Out comes a 90-day plan with clear pillars and a posting rhythm.',
  },
  {
    no: '02',
    title: 'Content',
    body: 'Reels, carousels and stories produced in weekly batches: scripted, designed and captioned in your brand voice, ready before the week starts.',
  },
  {
    no: '03',
    title: 'Community',
    body: 'We reply to comments within hours, start conversations in DMs and collaborate with creators your audience already trusts.',
  },
  {
    no: '04',
    title: 'Growth',
    body: "Every month we report on saves, shares and follower quality, double down on what worked and drop what didn't. Ad spend stays at ₹0.",
  },
];

const PLATFORMS: { name: string; formats: string[]; tone: string; dark: boolean; layout: MockLayout; stat: string }[] = [
  { name: 'Instagram', formats: ['Reels', 'Carousels', 'Stories'], tone: C.orange, dark: false, layout: 'grid', stat: '4–5 posts / week' },
  { name: 'LinkedIn', formats: ['Thought leadership', 'Documents', 'Polls'], tone: C.sky, dark: false, layout: 'doc', stat: '3 posts / week' },
  { name: 'YouTube Shorts', formats: ['Short-form', 'Series', 'Remixes'], tone: C.peach, dark: false, layout: 'video', stat: '3 shorts / week' },
  { name: 'Facebook', formats: ['Community', 'Groups', 'Video'], tone: C.blue, dark: true, layout: 'post', stat: 'Daily community' },
  { name: 'X / Threads', formats: ['Conversations', 'Threads', 'Real-time'], tone: C.orangeSoft, dark: false, layout: 'thread', stat: 'Daily threads' },
];

const PILLARS = [
  {
    tag: 'Pillar 01',
    title: 'Educate',
    tone: C.sky,
    fg: C.navy,
    body: 'Saveable carousels and quick explainers that answer the questions your customers ask before they buy.',
    ideas: ['How-to reels', 'Myth vs fact', 'Carousel guides', 'Quick tips', 'Explainers', 'Checklists'],
  },
  {
    tag: 'Pillar 02',
    title: 'Entertain',
    tone: C.peach,
    fg: C.indigo,
    body: 'Trend-aware reels and relatable POVs that get sent in DMs, the strongest growth signal there is.',
    ideas: ['Trends', 'Memes', 'Skits', 'POV reels', 'Challenges', 'Remixes'],
  },
  {
    tag: 'Pillar 03',
    title: 'Inspire',
    tone: C.navy,
    fg: '#FFFFFF',
    body: 'Founder stories, behind-the-scenes and client wins that turn followers into fans.',
    ideas: ['Founder story', 'BTS', 'Client wins', 'Day in life', 'Milestones', 'Values'],
  },
  {
    tag: 'Pillar 04',
    title: 'Convert',
    tone: C.orange,
    fg: C.indigo,
    body: 'Testimonials, demos and FAQs that make the next step obvious, without spending a rupee on ads.',
    ideas: ['Testimonials', 'Demos', 'FAQs', 'Offers', 'Case studies', 'Lead magnets'],
  },
];

const METRICS = [
  { value: 0, prefix: '₹', suffix: '', label: 'Spent on ads or boosts' },
  { value: 214, prefix: '', suffix: '%', label: 'Avg. reach growth in 6 months' },
  { value: 38, prefix: '', suffix: 'M', label: 'Unpaid impressions last year' },
  { value: 8.3, prefix: '', suffix: 'M', label: 'Views on one organic reel', dec: 1 },
];

const PROCESS = [
  { title: 'Discover', body: 'A week-one audit of your profiles, competitors and audience: what works, what is noise and where the gaps are.' },
  { title: 'Strategize', body: 'Pillars, formats and a 30-day content calendar, signed off with you before anything goes live.' },
  { title: 'Create', body: 'Shoot days, design sprints and caption writing, batched so you are always two weeks ahead.' },
  { title: 'Engage', body: 'Posting at the right hours, replying to every comment and DM, and joining conversations your audience is already in.' },
  { title: 'Grow', body: 'A plain-language monthly report on saves, shares, reach and leads, plus what changes next month.' },
];

const MANIFESTO =
  'Every follower is earned, not bought. No boosted posts, no paid reach, ₹0 on ads. Just content people save, share and come back for.';

// Blob keyframes per section: x, y (-1..1), size, opacity, warm(0)..cool(1)
const BLOB = {
  hero: '0,0.02,1.25,0.95,0',
  manifesto: '0.62,-0.3,1.05,0.75,0.25',
  compare: '0.8,0.62,0.55,0.55,0.15',
  steps: '0.5,0.05,1.2,0.55,0.55',
  platforms: '0,-0.15,1.5,0.3,0.85',
  pillars: '-0.78,-0.62,0.95,0.85,0.1',
  calculator: '-0.8,0.55,0.6,0.85,1',
  metrics: '0.72,0.05,1,0.9,1',
  viral: '0.4,-0.05,0.95,0.5,0.15',
  helix: '0,0,0.35,0,0.6',
  process: '-0.82,0.25,0.75,0.75,0',
  cta: '0.5,0.05,1.35,1,0.2',
} as const;
const parseBlob = (v: string): BlobState => {
  const [x, y, s, o, m] = v.split(',').map(Number);
  return { x, y, s, o, m };
};

// Share of the pinned pillars scroll spent moving between cards (rest is the hold at the end)
const PILLAR_MAIN_SHARE = 0.88;
const HELIX_COUNT = 21;

const PostTile = memo(function PostTile({ index, label, tall = false }: { index: number; label: string; tall?: boolean }) {
  const post = postAt(index);
  return (
    <div
      data-cursor="Like"
      className={`group relative w-full overflow-hidden rounded-2xl bg-[#052D69] transition-transform duration-500 ease-out hover:-translate-y-1 hover:scale-[1.02] ${tall ? 'aspect-[9/16]' : 'aspect-[3/4]'}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={thumb(post.src)} alt={post.caption} loading="lazy" decoding="async" draggable={false} className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#19183A]/70 via-transparent to-[#19183A]/30" />
      <div className="absolute inset-x-2 top-2 flex items-center justify-between text-[8px] font-semibold uppercase tracking-[0.12em] text-white sm:text-[9px]">
        <span className="truncate rounded-full bg-[#19183A]/70 px-2 py-0.5">{label}</span>
        {tall && <Play className="h-3 w-3 shrink-0" fill="currentColor" />}
      </div>
      <p className="absolute inset-x-2 bottom-2 truncate text-[9px] font-medium text-white/90">{post.handle}</p>
      <div className="absolute inset-0 flex items-center justify-center bg-[#19183A]/0 opacity-0 transition-all duration-300 group-hover:bg-[#19183A]/40 group-hover:opacity-100">
        <span className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#19183A]">
          <Heart className="h-3.5 w-3.5 fill-[#0070B8] text-[#0070B8]" /> {formatCount(post.likes)}
        </span>
      </div>
    </div>
  );
});

const Img = memo(function Img({ i, className = '' }: { i: number; className?: string }) {
  const post = postAt(i);
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={thumb(post.src, 256)} alt="" loading="lazy" decoding="async" draggable={false} className={`object-cover ${className}`} />;
});

// Platform-flavoured sample content for each card
const PlatformMock = memo(function PlatformMock({ layout, dark, seed }: { layout: MockLayout; dark: boolean; seed: number }) {
  const sub = dark ? 'text-white/70' : 'text-[#19183A]/65';
  const panel = dark ? 'bg-white/10' : 'bg-white/45';
  return (
    <div className="my-5 min-h-0 flex-1 overflow-hidden">
      {layout === 'grid' && (
        <div className="grid h-full grid-cols-3 content-start gap-1">
          {Array.from({ length: 9 }).map((_, k) => (
            <Img key={k} i={seed + k} className="aspect-square w-full rounded-[4px]" />
          ))}
        </div>
      )}
      {layout === 'doc' && (
        <div className={`flex h-full flex-col gap-2 rounded-xl p-3 ${panel}`}>
          <p className="text-[11px] font-semibold leading-snug">{postAt(seed).client}</p>
          <p className={`text-[10px] leading-snug ${sub}`}>Most students pick a country first. Pick the course first, the country follows. Swipe →</p>
          <div className="flex min-h-0 flex-1 gap-2">
            {[0, 1, 2].map((k) => (
              <Img key={k} i={seed + k} className="h-full w-[62%] shrink-0 rounded-lg" />
            ))}
          </div>
        </div>
      )}
      {layout === 'video' && (
        <div className="relative mx-auto h-full max-w-[64%] overflow-hidden rounded-2xl">
          <Img i={seed} className="absolute inset-0 h-full w-full" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent" />
          <span className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#19183A]">
            <Play className="h-4 w-4" fill="currentColor" />
          </span>
          <div className="absolute bottom-3 right-2 flex flex-col items-center gap-2 text-[8px] font-semibold text-white">
            <Heart className="h-3.5 w-3.5" />
            {formatCount(postAt(seed).likes)}
            <MessageCircle className="h-3.5 w-3.5" />
            {postAt(seed).comments}
          </div>
          <p className="absolute bottom-3 left-3 right-10 text-[9px] font-medium leading-snug text-white line-clamp-2">{postAt(seed).caption}</p>
        </div>
      )}
      {layout === 'post' && (
        <div className="flex h-full flex-col gap-2.5">
          <div className="flex items-center gap-2">
            <Img i={seed} className="h-7 w-7 rounded-full" />
            <div>
              <p className="text-[11px] font-semibold leading-none">{postAt(seed).client}</p>
              <p className={`mt-1 text-[9px] ${sub}`}>2 h · Public</p>
            </div>
          </div>
          <p className="text-[10px] leading-snug line-clamp-2">{postAt(seed).caption}</p>
          <Img i={seed} className="min-h-0 w-full flex-1 rounded-xl" />
          <p className={`text-[9px] ${sub}`}>
            👍❤️ {formatCount(postAt(seed).likes)} · {postAt(seed).comments} comments
          </p>
        </div>
      )}
      {layout === 'thread' && (
        <div className="flex h-full flex-col gap-3.5">
          {THREADS.map((t, k) => (
            <div key={k} className="flex gap-2.5">
              <Img i={seed + k * 3} className="h-7 w-7 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-semibold">{t.handle}</p>
                <p className={`mt-0.5 text-[10px] leading-snug ${sub}`}>{t.text}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
});

const PhoneScreen = memo(function PhoneScreen({ variant = 0, onLike, liked = false }: { variant?: number; onLike?: () => void; liked?: boolean }) {
  const post = postAt(variant);
  return (
    <div className="flex h-full w-full flex-col gap-2 p-3 text-white">
      <div className="flex items-center justify-between px-1 text-[9px] font-medium tracking-[0.08em] text-white/60">
        <span>9:41</span>
        <span>Following ▾</span>
      </div>
      <div className="flex gap-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <span
            key={i}
            className="h-8 w-8 shrink-0 rounded-full p-[2px]"
            style={{ background: `linear-gradient(135deg, ${C.orange}, ${i % 2 ? C.blue : C.orangeSoft})` }}
          >
            <Img i={variant + i + 1} className="block h-full w-full rounded-full border-2 border-[#052D69]" />
          </span>
        ))}
      </div>
      <div className="flex items-center gap-2 px-1">
        <Img i={variant} className="h-6 w-6 rounded-full" />
        <span className="truncate text-[10px] font-semibold">{post.handle}</span>
        <span className="ml-auto text-[9px] text-white/50">{post.type}</span>
      </div>
      <PostTile index={variant} label={post.type} />
      <div className="flex items-center justify-between px-1 text-white/85">
        <div className="flex gap-3">
          <button
            type="button"
            aria-label="Like post"
            data-cursor="Like"
            onClick={onLike}
            className="transition-transform active:scale-125"
          >
            <Heart className={`h-4 w-4 transition-colors ${liked ? 'fill-[#0070B8] text-[#0070B8]' : ''}`} />
          </button>
          <MessageCircle className="h-4 w-4" />
          <Send className="h-4 w-4" />
        </div>
        <Bookmark className="h-4 w-4" />
      </div>
      <div className="space-y-1 px-1 text-[10px] leading-snug">
        <p className="font-semibold">{(post.likes + (liked ? 1 : 0)).toLocaleString('en-IN')} likes</p>
        <p className="text-white/75 line-clamp-2">
          <span className="font-semibold text-white">{post.handle}</span> {post.caption}
        </p>
      </div>
    </div>
  );
});

// Own component so the counter / likes state does not re-render the whole page while scrolling
const HelixSection = memo(function HelixSection({ progress }: { progress: MutableRefObject<HelixProgress> }) {
  const helixHeartsRef = useRef<HTMLDivElement>(null);
  const [helixActive, setHelixActive] = useState(0);
  const [helixLiked, setHelixLiked] = useState<Record<number, number>>({});
  const onHelixLike = useCallback((postIndex: number, x: number, y: number) => {
    setHelixLiked((m) => ({ ...m, [postIndex]: (m[postIndex] || 0) + 1 }));
    const layer = helixHeartsRef.current;
    if (!layer) return;
    const el = document.createElement('span');
    el.textContent = '♥';
    el.className = 'so-heart';
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    layer.appendChild(el);
    gsap
      .timeline({ onComplete: () => el.remove() })
      .fromTo(el, { scale: 0 }, { scale: 1.3, duration: 0.3, ease: 'back.out(3)' })
      .to(el, { y: -120, x: gsap.utils.random(-40, 40), opacity: 0, duration: 0.8, ease: 'power2.in' }, 0.2);
  }, []);

  return (
    <section data-theme="indigo" data-blob={BLOB.helix} className="so-helix relative h-[100svh] overflow-hidden">
      <div className="absolute inset-0 [mask-image:linear-gradient(to_bottom,transparent,#000_14%,#000_86%,transparent)]">
        <OrganicHelix posts={HELIX_POSTS} count={HELIX_COUNT} progress={progress} onActive={setHelixActive} onLike={onHelixLike} />
      </div>
      <div ref={helixHeartsRef} className="pointer-events-none absolute inset-0 z-20" />

      {/* Intro title, fades out as the spiral starts turning */}
      <div className="so-helix-intro pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-6 text-center">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-white/60">(The feed · real client work)</p>
          <h2 className="mt-4 text-5xl font-semibold leading-[0.95] tracking-[-0.05em] text-white drop-shadow-[0_10px_40px_rgba(25,24,58,0.9)] sm:text-7xl lg:text-[7.5vw]">
            Content people
            <br />
            <span className="font-serif font-normal italic text-[#0070B8]">actually save</span>
          </h2>
        </div>
      </div>

      {/* HUD: details of the post at the front of the spiral */}
      {(() => {
        const post = HELIX_POSTS[helixActive % HELIX_POSTS.length];
        const extra = helixLiked[helixActive % HELIX_POSTS.length] || 0;
        return (
          <div className="so-helix-hud pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col gap-4 px-5 pb-8 text-white sm:flex-row sm:items-end sm:justify-between sm:px-10 sm:pb-10">
            <div key={helixActive} className="max-w-md animate-[so-fade-up_0.6s_cubic-bezier(0.16,1,0.3,1)_both]">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#0070B8]">
                {post.client} · {post.type}
              </p>
              <p className="mt-2 text-sm leading-snug text-white/85 sm:text-base">
                <span className="font-semibold text-white">{post.handle}</span> {post.caption}
              </p>
              {post.views ? (
                <p className="mt-3 flex gap-4 text-xs font-medium text-white/70">
                  <span className="text-white">▶ {post.views} views</span>
                  <span>From the profile · ₹0 on ads</span>
                  {extra > 0 && <span className="text-[#0070B8]">♥ +{extra}</span>}
                </p>
              ) : (
                <p className="mt-3 flex gap-4 text-xs font-medium text-white/70">
                  <span className={extra ? 'text-[#0070B8]' : ''}>♥ {(post.likes + extra).toLocaleString('en-IN')}</span>
                  <span>💬 {post.comments.toLocaleString('en-IN')}</span>
                  <span>🔖 {post.saves.toLocaleString('en-IN')} saves</span>
                </p>
              )}
            </div>
            <div className="flex items-end gap-5">
              <p className="hidden text-[10px] font-medium uppercase tracking-[0.16em] text-white/50 sm:block">(Tap a post to like)</p>
              <p className="text-sm font-medium tabular-nums">
                <span className="text-[#0070B8]">{String(helixActive + 1).padStart(2, '0')}</span>
                <span className="opacity-40"> / {HELIX_COUNT}</span>
              </p>
            </div>
          </div>
        );
      })()}
    </section>
  );
});

export default function SocialOrganicPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const heartLayerRef = useRef<HTMLDivElement>(null);
  const compareRef = useRef<HTMLDivElement>(null);
  const compareInputRef = useRef<HTMLInputElement>(null);

  const [activeStep, setActiveStep] = useState(0);
  const [platformActive, setPlatformActive] = useState(0);
  const [pillarActive, setPillarActive] = useState(0);
  const [pillarOrders, setPillarOrders] = useState<number[][]>(() => PILLARS.map((p) => p.ideas.map((_, k) => k)));
  const flipStateRef = useRef<Flip.FlipState | null>(null);
  const pillarsSTRef = useRef<ScrollTrigger | null>(null);

  // Three.js: shared blob state (tweened on scroll) and helix progress (written by its pin)
  const blobRef = useRef<BlobState>(parseBlob(BLOB.hero));
  const helixProgressRef = useRef<HelixProgress>({ p: 0, enter: 1 });
  const viralApi = useRef<ViralApi>(null);
  const viralSTRef = useRef<ScrollTrigger | null>(null);

  // Case study: tap a phone at the side to scroll it to the front
  const goToReel = useCallback((i: number) => {
    const st = viralSTRef.current;
    if (!st) return;
    const y = st.start + (st.end - st.start) * (0.06 + (i / Math.max(1, VIRAL.length - 1)) * 0.8);
    const lenis = (window as Window & { __lenis?: { scrollTo: (y: number, o?: object) => void } }).__lenis;
    if (lenis) lenis.scrollTo(y, { duration: 1.2 });
    else window.scrollTo({ top: y, behavior: 'smooth' });
  }, []);

  // Shuffle a pillar's post grid with a FLIP animation
  const shufflePillar = (pi: number) => {
    const grid = rootRef.current?.querySelector(`[data-pl-grid="${pi}"]`);
    if (!grid) return;
    flipStateRef.current = Flip.getState(grid.children);
    setPillarOrders((orders) =>
      orders.map((order, i) => {
        if (i !== pi) return order;
        const next = [...order];
        for (let k = next.length - 1; k > 0; k--) {
          const j = Math.floor(Math.random() * (k + 1));
          [next[k], next[j]] = [next[j], next[k]];
        }
        return next.join() === order.join() ? [...order.slice(1), order[0]] : next;
      })
    );
  };

  useLayoutEffect(() => {
    if (!flipStateRef.current) return;
    Flip.from(flipStateRef.current, { duration: 0.75, ease: 'power3.inOut', stagger: 0.03, scale: true });
    flipStateRef.current = null;
  }, [pillarOrders]);

  // Jump to a pillar inside the pinned section
  const goToPillar = (i: number) => {
    const st = pillarsSTRef.current;
    const lenis = (window as Window & { __lenis?: { scrollTo: (y: number, o?: object) => void } }).__lenis;
    if (!st) {
      document.getElementById(`pillar-${i}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    const y = st.start + (st.end - st.start) * ((i / Math.max(1, PILLARS.length - 1)) * PILLAR_MAIN_SHARE);
    if (lenis) lenis.scrollTo(y, { duration: 1.4 });
    else window.scrollTo({ top: y, behavior: 'smooth' });
  };
  const [likes, setLikes] = useState(12400);
  const [heroLiked, setHeroLiked] = useState(false);

  // ---------- Interactive: heart burst (tap / click anywhere in the hero) ----------
  const spawnHeart = useCallback((x: number, y: number) => {
    const layer = heartLayerRef.current;
    if (!layer) return;
    const el = document.createElement('span');
    el.textContent = '♥';
    el.className = 'so-heart';
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    layer.appendChild(el);
    const drift = gsap.utils.random(-60, 60);
    gsap
      .timeline({ onComplete: () => el.remove() })
      .fromTo(el, { scale: 0, rotate: gsap.utils.random(-25, 25) }, { scale: 1, duration: 0.35, ease: 'back.out(3)' })
      .to(el, { y: -140, x: drift, opacity: 0, scale: 0.6, duration: 0.9, ease: 'power2.in' }, 0.25);
    setLikes((n) => n + 1);
  }, []);

  const onHeroPointer = (e: React.PointerEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('a, button')) return;
    const rect = heroRef.current?.getBoundingClientRect();
    if (!rect) return;
    spawnHeart(e.clientX - rect.left, e.clientY - rect.top);
  };

  const likeFromPhone = () => {
    setHeroLiked(true);
    const rect = heroRef.current?.getBoundingClientRect();
    if (rect) {
      for (let i = 0; i < 6; i++) {
        setTimeout(() => spawnHeart(rect.width / 2 + gsap.utils.random(-40, 40), rect.height / 2 + gsap.utils.random(-20, 40)), i * 70);
      }
    }
  };

  // ---------- Interactive: paid vs earned comparison ----------
  const setSplit = (v: number) => {
    compareRef.current?.style.setProperty('--split', `${v}%`);
  };


  // ---------- Magnetic buttons + 3D tilt (mouse only; the cursor lives in OrganicCursor) ----------
  useEffect(() => {
    // Phones / tablets: no custom cursor at all (some report a "fine" pointer, so check hover and touch too)
    const isTouch = navigator.maxTouchPoints > 0 && window.matchMedia('(any-pointer: coarse)').matches;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches || isTouch) return;
    const root = rootRef.current;
    if (!root) return;

    // Magnetic pull
    const magnets = Array.from(root.querySelectorAll<HTMLElement>('.so-magnetic'));
    const magnetHandlers = magnets.map((el) => {
      const mx = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
      const my = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
      const move = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        mx((e.clientX - (r.left + r.width / 2)) * 0.35);
        my((e.clientY - (r.top + r.height / 2)) * 0.35);
      };
      const leave = () => {
        mx(0);
        my(0);
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerleave', leave);
      return () => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerleave', leave);
      };
    });

    // 3D tilt
    const tilts = Array.from(root.querySelectorAll<HTMLElement>('.so-tilt'));
    const tiltHandlers = tilts.map((el) => {
      const move = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        gsap.to(el, { rotateY: px * 10, rotateX: -py * 10, duration: 0.6, ease: 'power3.out', transformPerspective: 900 });
      };
      const leave = () => gsap.to(el, { rotateY: 0, rotateX: 0, duration: 0.9, ease: 'elastic.out(1, 0.5)' });
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerleave', leave);
      return () => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerleave', leave);
      };
    });

    return () => {
      magnetHandlers.forEach((off) => off());
      tiltHandlers.forEach((off) => off());
    };
  }, []);

  // ---------- Scroll choreography ----------
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const ctx = gsap.context(() => {
      gsap.set(root, { backgroundColor: THEMES.light.bg, color: THEMES.light.fg });

      // 1. HERO: headline splits, chips scatter, phone grows into the next (navy) section
      const hero = heroRef.current;
      const phone = root.querySelector<HTMLElement>('.so-hero-phone');
      if (hero && phone) {
        const coverScale = () =>
          Math.max(window.innerWidth / phone.offsetWidth, window.innerHeight / phone.offsetHeight) * 1.15;
        // The phone sits low on portrait phones: move it to the centre while it grows so it covers the whole screen
        const centerY = () => hero.clientHeight / 2 - (phone.offsetTop + phone.offsetHeight / 2);
        gsap
          .timeline({
            scrollTrigger: { trigger: hero, start: 'top top', end: '+=150%', scrub: 1, pin: true, invalidateOnRefresh: true },
          })
          .to('.so-hero-line-1', { xPercent: -40, opacity: 0, ease: 'power2.in' }, 0)
          .to('.so-hero-line-2', { xPercent: 40, opacity: 0, ease: 'power2.in' }, 0)
          .to('.so-hero-line-3', { yPercent: 50, opacity: 0, ease: 'power2.in' }, 0)
          .to('.so-hero-meta', { opacity: 0, y: -20 }, 0)
          .to('.so-chip', { y: (i) => -180 - i * 40, opacity: 0, stagger: 0.03, ease: 'power2.in' }, 0)
          .to(phone, { scale: coverScale, y: centerY, borderRadius: 0, borderWidth: 0, ease: 'power3.inOut', duration: 1 }, 0.15)
          .to('.so-hero-phone-ui', { opacity: 0, scale: 0.92, duration: 0.3 }, 0.5)
          // The full-screen phone never sits empty: a statement rises in and carries into the manifesto
          .fromTo(
            '.so-hero-next-line',
            { yPercent: 110, opacity: 0 },
            { yPercent: 0, opacity: 1, stagger: 0.08, duration: 0.35, ease: 'power3.out' },
            0.8
          )
          .fromTo('.so-hero-next-meta', { opacity: 0 }, { opacity: 1, duration: 0.25 }, 1.0)
          .to(root, { backgroundColor: THEMES.navy.bg, color: THEMES.navy.fg, duration: 0.25 }, 0.9);
      }

      // Hero chips: idle float
      gsap.utils.toArray<HTMLElement>('.so-chip-float').forEach((chip, i) => {
        gsap.to(chip, { y: -10, duration: 2 + i * 0.35, ease: 'sine.inOut', repeat: -1, yoyo: true });
      });

      // Hero mouse parallax
      const parallax = gsap.utils.toArray<HTMLElement>('.so-par');
      const setters = parallax.map((el) => ({
        depth: Number(el.dataset.depth || 1),
        x: gsap.quickTo(el, 'x', { duration: 1, ease: 'power3' }),
        y: gsap.quickTo(el, 'y', { duration: 1, ease: 'power3' }),
      }));
      const onHeroMove = (e: PointerEvent) => {
        const nx = e.clientX / window.innerWidth - 0.5;
        const ny = e.clientY / window.innerHeight - 0.5;
        setters.forEach((s) => {
          s.x(nx * 40 * s.depth);
          s.y(ny * 30 * s.depth);
        });
      };
      hero?.addEventListener('pointermove', onHeroMove);

      // 2. MANIFESTO: words light up
      gsap.fromTo(
        '.so-word',
        { opacity: 0.14 },
        { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: '.so-manifesto', start: 'top 70%', end: 'bottom 60%', scrub: true } }
      );

      // 3. COMPARE: curves draw, divider sweeps in once
      gsap.utils.toArray<SVGPathElement>('.so-curve').forEach((path) => {
        gsap.fromTo(
          path,
          { strokeDashoffset: 1 },
          { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '.so-compare', start: 'top 70%', end: 'center 55%', scrub: true } }
        );
      });
      const split = { v: 88 };
      gsap.to(split, {
        v: 50,
        duration: 1.6,
        ease: 'power3.inOut',
        onUpdate: () => {
          setSplit(split.v);
          if (compareInputRef.current) compareInputRef.current.value = String(Math.round(split.v));
        },
        scrollTrigger: { trigger: '.so-compare', start: 'top 55%', once: true },
      });

      // 4. STEPS: feed scrolls inside the sticky phone
      gsap.to('.so-feed-inner', {
        yPercent: -62,
        ease: 'none',
        scrollTrigger: { trigger: '.so-steps', start: 'top top', end: 'bottom bottom', scrub: true },
      });
      gsap.utils.toArray<HTMLElement>('.so-step').forEach((step, i) => {
        ScrollTrigger.create({
          trigger: step,
          start: 'top 55%',
          end: 'bottom 55%',
          toggleClass: { targets: step, className: 'is-active' },
          onToggle: (self) => self.isActive && setActiveStep(i),
        });
      });

      // 5. PLATFORMS: deck -> curved coverflow driven by scroll, cards drop away at the end
      const mm = gsap.matchMedia();
      mm.add('(min-width: 992px)', () => {
        const wrap = root.querySelector<HTMLElement>('.so-platforms');
        const stage = root.querySelector<HTMLElement>('.so-pf-stage');
        const bgText = root.querySelector<HTMLElement>('.so-pf-bgtext');
        const fades = gsap.utils.toArray<HTMLElement>('.so-pf-fade');
        const cards = gsap.utils.toArray<HTMLElement>('.so-pf-card');
        const n = cards.length;
        if (!wrap || !stage || !n) return;

        gsap.set(cards, { xPercent: -50, yPercent: -50, transformPerspective: 1400 });
        const pfDims = cards.map((c) => c.querySelector<HTMLElement>('.so-dim'));
        const state = { spread: 0, p: 0, out: 0 };
        const mid = (n - 1) / 2;
        let lastActive = -1;
        const skewTo = gsap.quickTo(stage, 'skewX', { duration: 0.5, ease: 'power3.out' });
        let settle: ReturnType<typeof setTimeout> | undefined;

        const render = () => {
          const vw = window.innerWidth;
          const spacing = Math.min(vw * 0.23, 400);
          const s = state.spread;
          cards.forEach((card, i) => {
            const d = i - state.p;
            const ad = Math.abs(d);
            const cd = gsap.utils.clamp(-2.6, 2.6, d);
            // Deck pose (stacked, fanned slightly) -> arc pose (coverflow on a curve)
            const x = gsap.utils.interpolate((i - mid) * 18, d * spacing, s);
            const y = gsap.utils.interpolate(70 + Math.abs(i - mid) * 6, ad * ad * 26, s) + state.out * (260 + i * 50);
            const rotation = gsap.utils.interpolate((i - mid) * 5, cd * 5, s) + state.out * (i - mid) * 10;
            const scale = gsap.utils.interpolate(0.82, 1 - Math.min(ad, 2.5) * 0.11, s) * (1 - state.out * 0.15);
            const visible = 1 - gsap.utils.clamp(0, 1, (ad - 2.2) / 0.9) * s;
            gsap.set(card, {
              x,
              y,
              rotation,
              rotationY: -cd * 16 * s,
              scale,
              opacity: visible * (1 - state.out),
              zIndex: 100 - Math.round(ad * 10),
            });
            const dim = pfDims[i];
            if (dim) dim.style.opacity = String(Math.min(ad, 2) * 0.18 * s);
          });
          if (bgText) gsap.set(bgText, { xPercent: -state.p * 9 - state.spread * 4 });
          fades.forEach((el) => gsap.set(el, { opacity: 1 - state.out, y: -state.out * 40 }));
          const active = Math.round(gsap.utils.clamp(0, n - 1, state.p));
          if (active !== lastActive) {
            lastActive = active;
            setPlatformActive(active);
          }
        };
        render();

        // Intro: the deck fans out while the section scrolls into view
        gsap.to(state, {
          spread: 1,
          ease: 'none',
          onUpdate: render,
          scrollTrigger: { trigger: wrap, start: 'top 85%', end: 'top top', scrub: 1 },
        });

        // Main: pinned, scroll walks through the cards, then they drop away
        gsap
          .timeline({
            onUpdate: render,
            scrollTrigger: {
              trigger: wrap,
              start: 'top top',
              end: () => `+=${window.innerHeight * (0.65 * n + 0.6)}`,
              pin: true,
              scrub: 1,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                skewTo(gsap.utils.clamp(-4, 4, self.getVelocity() / -500));
                clearTimeout(settle);
                settle = setTimeout(() => skewTo(0), 120);
              },
            },
          })
          .to(state, { p: n - 1, ease: 'none', duration: n - 1 })
          .to(state, { out: 1, ease: 'power2.in', duration: 0.9 }, '+=0.15');

        return () => clearTimeout(settle);
      });

      // Mobile: swipe carousel, the centred card scales up
      mm.add('(max-width: 991px)', () => {
        const scroller = root.querySelector<HTMLElement>('.so-pf-stage');
        const cards = gsap.utils.toArray<HTMLElement>('.so-pf-card');
        if (!scroller || !cards.length) return;
        const update = () => {
          const center = scroller.scrollLeft + scroller.clientWidth / 2;
          let best = 0;
          let bestD = Infinity;
          cards.forEach((card, i) => {
            const c = card.offsetLeft + card.offsetWidth / 2;
            const d = Math.abs(c - center) / card.offsetWidth;
            if (d < bestD) {
              bestD = d;
              best = i;
            }
            gsap.set(card, { scale: 1 - Math.min(d, 1) * 0.08, opacity: 1 - Math.min(d, 1) * 0.35 });
          });
          setPlatformActive(best);
        };
        update();
        scroller.addEventListener('scroll', update, { passive: true });
        return () => scroller.removeEventListener('scroll', update);
      });

      // 6. PILLARS (desktop): pinned, word wheel on the left, 3D card stack on the right
      mm.add('(min-width: 992px)', () => {
        const wrap = root.querySelector<HTMLElement>('.so-pillars');
        const list = root.querySelector<HTMLElement>('.so-pl-list');
        const bar = root.querySelector<HTMLElement>('.so-pl-bar');
        const words = gsap.utils.toArray<HTMLElement>('.so-pl-word');
        const cards = gsap.utils.toArray<HTMLElement>('.so-pl-card');
        const n = cards.length;
        if (!wrap || !list || !n) return;
        const plDims = cards.map((c) => c.querySelector<HTMLElement>('.so-dim'));

        const state = { p: 0 };
        let lastActive = -1;
        const easeOut = gsap.parseEase('power3.out');

        const render = () => {
          const p = state.p;
          cards.forEach((card, i) => {
            const t = p - i;
            let y = 0;
            let scale = 1;
            let rot = 0;
            let rotX = 0;
            let op = 1;
            let bright = 1;
            if (t < -1) {
              y = 115;
              scale = 0.9;
              rot = 5;
              rotX = -18;
            } else if (t < 0) {
              const e = easeOut(t + 1);
              y = (1 - e) * 115;
              scale = 0.9 + 0.1 * e;
              rot = (1 - e) * 5;
              rotX = -(1 - e) * 18;
            } else {
              const k = Math.min(t, 1.6);
              y = -k * 7;
              scale = 1 - k * 0.09;
              rot = (i % 2 === 0 ? -1 : 1) * k * 3;
              bright = 1 - Math.min(t, 1) * 0.4;
              op = 1 - gsap.utils.clamp(0, 1, (t - 1.3) / 0.5);
            }
            gsap.set(card, {
              yPercent: y,
              scale,
              rotation: rot,
              rotationX: rotX,
              opacity: op,
              zIndex: i + 1,
            });
            const dim = plDims[i];
            if (dim) dim.style.opacity = String(1 - bright);
          });
          // Word wheel: active word stays on the centre line
          const step = words.length > 1 ? words[1].offsetTop - words[0].offsetTop : 0;
          gsap.set(list, { y: -p * step });
          words.forEach((w, i) => {
            const d = Math.min(Math.abs(p - i), 1);
            gsap.set(w, { opacity: 0.16 + 0.84 * (1 - d), x: (1 - d) * 24 });
          });
          if (bar) gsap.set(bar, { scaleY: n > 1 ? p / (n - 1) : 1 });
          const active = Math.round(gsap.utils.clamp(0, n - 1, p));
          if (active !== lastActive) {
            lastActive = active;
            setPillarActive(active);
          }
        };
        render();

        const tl = gsap.timeline({
          onUpdate: render,
          scrollTrigger: {
            trigger: wrap,
            start: 'top top',
            end: () => `+=${window.innerHeight * (0.85 * (n - 1) + 0.6)}`,
            pin: true,
            scrub: 1,
            invalidateOnRefresh: true,
          },
        });
        tl.to(state, { p: n - 1, ease: 'none', duration: PILLAR_MAIN_SHARE }).to({}, { duration: 1 - PILLAR_MAIN_SHARE });
        pillarsSTRef.current = tl.scrollTrigger ?? null;

        return () => {
          pillarsSTRef.current = null;
        };
      });

      // 6. PILLARS (mobile): sticky stack, the previous card recedes
      mm.add('(max-width: 991px)', () => {
        const cards = gsap.utils.toArray<HTMLElement>('.so-pl-card');
        cards.forEach((card, i) => {
          const next = cards[i + 1];
          if (!next) return;
          const st = { trigger: next, start: 'top bottom', end: 'top 15%', scrub: true };
          gsap.to(card.querySelector('.so-pl-inner'), { scale: 0.92, ease: 'none', scrollTrigger: st });
          gsap.to(card.querySelector('.so-dim'), { opacity: 0.3, ease: 'none', scrollTrigger: { ...st } });
        });
      });

      // 8. METRICS: counters + opposing marquees
      gsap.utils.toArray<HTMLElement>('.so-count').forEach((el) => {
        const target = Number(el.dataset.value || 0);
        const dec = Number(el.dataset.dec || 0);
        if (!target) return;
        const state = { v: 0 };
        gsap.to(state, {
          v: target,
          ease: 'none',
          onUpdate: () => {
            el.textContent = state.v.toFixed(dec);
          },
          scrollTrigger: { trigger: el, start: 'top 90%', end: 'top 45%', scrub: true },
        });
      });
      const marqueeST = { trigger: '.so-metrics', start: 'top bottom', end: 'bottom top', scrub: true };
      gsap.fromTo('.so-marquee-a', { xPercent: 0 }, { xPercent: -35, ease: 'none', scrollTrigger: marqueeST });
      gsap.fromTo('.so-marquee-b', { xPercent: -35 }, { xPercent: 0, ease: 'none', scrollTrigger: { ...marqueeST } });

      // 8b. CASE STUDY: pinned coverflow of real reels, views counter climbs
      const viralSec = root.querySelector<HTMLElement>('.so-viral');
      if (viralSec) {
        viralSTRef.current = ScrollTrigger.create({
          trigger: viralSec,
          start: 'top top',
          end: () => `+=${window.innerHeight * 2.6}`,
          pin: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => viralApi.current?.setProgress(self.progress),
          onToggle: (self) => viralApi.current?.setLive(self.isActive),
        });
        ScrollTrigger.create({
          trigger: viralSec,
          start: 'top bottom',
          end: 'top top',
          onUpdate: (self) => viralApi.current?.setEnter(self.progress),
          onLeave: () => viralApi.current?.setEnter(1),
          onLeaveBack: () => viralApi.current?.setEnter(0),
        });
      }

      // 9. HELIX (Three.js): pinned, scroll walks the camera down the spiral of real posts
      const helixSec = root.querySelector<HTMLElement>('.so-helix');
      if (helixSec) {
        const helixPin = ScrollTrigger.create({
          trigger: helixSec,
          start: 'top top',
          end: () => `+=${window.innerHeight * 4.2}`,
          pin: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            helixProgressRef.current.p = self.progress;
          },
        });
        // Fly-in while the section rises into view, fly-out after the pin releases
        ScrollTrigger.create({
          trigger: helixSec,
          start: 'top bottom',
          end: 'top top',
          onUpdate: (self) => {
            helixProgressRef.current.enter = 1 - self.progress;
          },
          onLeave: () => {
            helixProgressRef.current.enter = 0;
          },
          onLeaveBack: () => {
            helixProgressRef.current.enter = 1;
          },
        });
        ScrollTrigger.create({
          start: () => helixPin.end,
          end: () => helixPin.end + window.innerHeight,
          onUpdate: (self) => {
            helixProgressRef.current.enter = -self.progress;
          },
          onLeaveBack: () => {
            helixProgressRef.current.enter = 0;
          },
        });
        gsap.to('.so-helix-intro', {
          opacity: 0,
          scale: 0.92,
          ease: 'none',
          scrollTrigger: { trigger: helixSec, start: 'top top', end: () => `+=${window.innerHeight * 0.6}`, scrub: true },
        });
        gsap.fromTo(
          '.so-helix-hud',
          { opacity: 0, y: 30 },
          {
            opacity: 1,
            y: 0,
            ease: 'none',
            scrollTrigger: { trigger: helixSec, start: () => `top+=${window.innerHeight * 0.3} top`, end: () => `+=${window.innerHeight * 0.4}`, scrub: true },
          }
        );
      }

      // 10. PROCESS: line grows, steps slide in
      gsap.fromTo(
        '.so-process-line',
        { scaleY: 0 },
        { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.so-process-list', start: 'top 65%', end: 'bottom 65%', scrub: true } }
      );
      gsap.utils.toArray<HTMLElement>('.so-process-item').forEach((item) => {
        gsap.fromTo(
          item,
          { opacity: 0.15, x: item.dataset.side === 'left' ? -40 : 40 },
          { opacity: 1, x: 0, ease: 'none', scrollTrigger: { trigger: item, start: 'top 85%', end: 'top 55%', scrub: true } }
        );
      });

      // 11. CTA: letters rise into place
      gsap.fromTo(
        '.so-cta-char',
        { yPercent: 110, rotate: 8 },
        { yPercent: 0, rotate: 0, stagger: 0.03, ease: 'none', scrollTrigger: { trigger: '.so-cta', start: 'top 80%', end: 'top 25%', scrub: true } }
      );

      // Section-to-section colour blending. Created after the pinned sections so positions include pin spacing.
      const sections = gsap.utils.toArray<HTMLElement>('[data-theme]');
      sections.forEach((sec, i) => {
        if (i === 0) return;
        const prevEl = sections[i - 1];
        if (prevEl.dataset.themeManaged === 'true') return;
        const prev = THEMES[prevEl.dataset.theme as ThemeKey];
        const cur = THEMES[sec.dataset.theme as ThemeKey];
        if (!prev || !cur || prev.bg === cur.bg) return;
        gsap.fromTo(
          root,
          { backgroundColor: prev.bg, color: prev.fg },
          {
            backgroundColor: cur.bg,
            color: cur.fg,
            ease: 'none',
            immediateRender: false,
            scrollTrigger: { trigger: sec, start: 'top 85%', end: 'top 30%', scrub: true },
          }
        );
      });

      // Three.js blob journey: it glides to each section's keyframe as that section scrolls in
      const blobSections = gsap.utils.toArray<HTMLElement>('[data-blob]');
      blobRef.current = parseBlob(blobSections[0]?.dataset.blob || BLOB.hero);
      blobSections.forEach((sec, i) => {
        if (i === 0) return;
        const from = parseBlob(blobSections[i - 1].dataset.blob || BLOB.hero);
        const to = parseBlob(sec.dataset.blob || BLOB.hero);
        const proxy = { t: 0 };
        const ease = gsap.parseEase('power2.inOut');
        gsap.to(proxy, {
          t: 1,
          ease: 'none',
          immediateRender: false,
          onUpdate: () => {
            const e = ease(proxy.t);
            blobRef.current = {
              x: from.x + (to.x - from.x) * e,
              y: from.y + (to.y - from.y) * e,
              s: from.s + (to.s - from.s) * e,
              o: from.o + (to.o - from.o) * e,
              m: from.m + (to.m - from.m) * e,
            };
          },
          scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top 15%', scrub: true },
        });
      });

      // Page progress bar
      gsap.fromTo(
        '.so-progress',
        { scaleX: 0 },
        { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } }
      );

      return () => hero?.removeEventListener('pointermove', onHeroMove);
    }, root);

    return () => ctx.revert();
  }, []);

  const chips = [
    { label: `♥ ${likes.toLocaleString('en-IN')} likes`, pos: 'left-[4%] top-[50%] sm:left-[8%] sm:top-[24%] max-lg:portrait:sm:top-[50%]', depth: 1.4, mobile: true },
    { label: '💬 862 comments', pos: 'right-[9%] top-[30%]', depth: 0.8, mobile: false },
    { label: '↗ 3.1k shares', pos: 'left-[12%] bottom-[24%]', depth: 1.1, mobile: false },
    { label: '₹0 ad spend', pos: 'right-[4%] bottom-[14%] sm:right-[12%] sm:bottom-[18%]', depth: 1.6, mobile: true },
    { label: '+ 2,480 followers', pos: 'left-[36%] top-[13%]', depth: 0.6, mobile: false },
  ];

  const ctaLines = ["Let's grow", 'together.'];

  return (
    <div ref={rootRef} className="relative w-full overflow-x-clip font-poppins">
      <OrganicScene state={blobRef} colorSource={rootRef} />

      {/* Page progress */}
      <div className="so-progress fixed inset-x-0 top-0 z-50 h-[3px] origin-left bg-brand-grad" />

      {/* Custom cursor */}
      <OrganicCursor rootRef={rootRef} />

      {/* Header */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between px-5 py-5 text-white mix-blend-difference sm:px-10 sm:py-6">
        <Link href="/" className="pointer-events-auto text-sm font-bold tracking-tight">
          Obsidian<span className="font-serif font-normal italic">Six</span>
        </Link>
        <nav className="pointer-events-auto flex items-center gap-4 text-[11px] font-medium uppercase tracking-[0.1em] sm:gap-6">
          <Link href="/" className="hidden hover:underline sm:inline">
            Graphic design
          </Link>
          <Link href="/reels" className="hover:underline">
            Reels
          </Link>
          <Link href="/website-development" className="hover:underline">
            Website
          </Link>
          <Link href="/branding" className="hidden hover:underline lg:inline">
            Branding
          </Link>
          <Link href="/meta-ads" className="hidden hover:underline lg:inline">
            Meta ads
          </Link>
          <Link href="/google-ads" className="hidden hover:underline lg:inline">
            Google ads
          </Link>
          <Link href="/personal-branding" className="hidden hover:underline xl:inline">
            Personal branding
          </Link>
          <Link href="/ai-automation" className="hover:underline">
            AI
          </Link>
          <a href="mailto:info@obsidiansix.com" className="hover:underline">
            Contact
          </a>
        </nav>
      </header>

      {/* 1. HERO */}
      <section
        ref={heroRef}
        onPointerDown={onHeroPointer}
        data-theme="light"
        data-theme-managed="true"
        data-blob={BLOB.hero}
        data-cursor="Tap ♥"
        className="relative h-[100svh] w-full touch-pan-y select-none overflow-hidden"
      >
        <div className="pointer-events-none absolute -left-[10vw] top-[10%] h-[45vmax] w-[45vmax] rounded-full bg-brand-light blur-[90px]" />
        <div className="pointer-events-none absolute -right-[12vw] bottom-[0%] h-[40vmax] w-[40vmax] rounded-full bg-brand-light blur-[90px]" />

        <div className="so-par absolute inset-0 flex flex-col items-center justify-center px-4 max-lg:portrait:justify-start max-lg:portrait:pt-[13svh]" data-depth="0.4">
          <h1 className="pointer-events-none text-center font-semibold leading-[0.9] tracking-[-0.05em] text-[#19183A]">
            <span className="so-hero-line-1 block text-[18vw] sm:text-[15vw] lg:text-[12.5vw]">Social</span>
            <span className="so-hero-line-2 block text-[18vw] sm:text-[15vw] lg:-translate-x-[6vw] lg:text-[12.5vw]">
              media<span className="text-[#0070B8]">.</span>
            </span>
            <span className="so-hero-line-3 block font-serif text-[18vw] font-normal italic text-[#052D69] sm:text-[15vw] lg:translate-x-[8vw] lg:text-[12.5vw]">
              Earned
            </span>
          </h1>
        </div>

        <div className="absolute inset-0 flex items-center justify-center max-lg:portrait:items-end max-lg:portrait:pb-[9svh]">
          <div className="so-par" data-depth="-0.6">
            <div className="so-hero-phone relative h-[min(56svh,580px)] w-[min(27svh,280px)] max-lg:portrait:h-[min(44svh,520px)] max-lg:portrait:w-[min(22svh,260px)] overflow-hidden rounded-[2.4rem] border-[6px] border-[#19183A] bg-[#052D69] shadow-[0_40px_120px_-30px_rgba(5,45,105,0.55)] will-change-transform">
              <div className="so-hero-phone-ui h-full w-full">
                <PhoneScreen onLike={likeFromPhone} liked={heroLiked} />
              </div>
            </div>
          </div>
        </div>

        {chips.map((chip, i) => (
          <div key={i} className={`so-chip absolute z-10 ${chip.pos} ${chip.mobile ? '' : 'hidden md:block'}`}>
            <div className="so-par" data-depth={chip.depth}>
              <div
                className="so-chip-float rounded-full border border-[#052D69]/10 bg-white px-3 py-1.5 text-[10px] font-semibold text-[#19183A] shadow-[0_12px_30px_-12px_rgba(5,45,105,0.35)] sm:px-4 sm:py-2 sm:text-xs"
                style={{ rotate: `${i % 2 === 0 ? -4 : 4}deg` }}
              >
                {chip.label}
              </div>
            </div>
          </div>
        ))}

        <div ref={heartLayerRef} className="pointer-events-none absolute inset-0 z-20" />

        {/* Shown on the full-screen phone at the end of the hero scroll */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center px-6 text-center text-white">
          <p className="so-hero-next-meta mb-5 text-[10px] font-medium uppercase tracking-[0.16em] text-white/60 opacity-0">(₹0 on ads · every follower earned)</p>
          <p className="text-[14vw] font-semibold leading-[0.95] tracking-[-0.05em] sm:text-[11vw] lg:text-[8vw]">
            <span className="block overflow-hidden">
              <span className="so-hero-next-line block opacity-0">Zero ads.</span>
            </span>
            <span className="block overflow-hidden pb-[0.08em]">
              <span className="so-hero-next-line block font-serif font-normal italic text-[#0070B8] opacity-0">100% earned.</span>
            </span>
          </p>
          <p className="so-hero-next-meta mt-8 text-[10px] font-medium uppercase tracking-[0.16em] text-white/60 opacity-0">Keep scrolling ↓</p>
        </div>

        <div className="so-hero-meta pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between px-5 pb-6 text-[10px] font-medium uppercase tracking-[0.16em] text-[#19183A]/70 sm:px-10 sm:pb-7">
          <span>(Tap anywhere to like)</span>
          <span>Scroll ↓</span>
        </div>
      </section>

      {/* 2. MANIFESTO */}
      <section data-theme="navy" data-blob={BLOB.manifesto} className="so-manifesto relative px-5 py-[20vh] sm:px-10">
        <p className="mb-8 text-[10px] font-medium uppercase tracking-[0.16em] opacity-60">(Our approach)</p>
        <p className="max-w-6xl text-[28px] font-medium leading-[1.15] tracking-[-0.025em] sm:text-5xl lg:text-[60px]">
          {MANIFESTO.split(' ').map((w, i) => (
            <span key={i} className={`so-word inline-block pr-[0.25em] ${w.startsWith('₹0') ? 'text-[#0070B8]' : ''} ${w === 'earned,' ? 'font-serif font-normal italic' : ''}`}>
              {w}
            </span>
          ))}
        </p>
      </section>

      {/* 3. PAID vs EARNED (drag to compare) */}
      <section data-theme="navy" data-blob={BLOB.compare} className="so-compare relative px-5 pb-[18vh] sm:px-10">
        <div className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <h2 className="max-w-3xl text-3xl font-semibold leading-[1.05] tracking-[-0.04em] sm:text-5xl lg:text-6xl">
            Paid reach stops when the budget stops. <span className="font-serif font-normal italic text-[#0070B8]">Earned reach compounds.</span>
          </h2>
          <p className="max-w-xs text-sm opacity-70">Drag the handle to compare. Illustrative curves only.</p>
        </div>

        <div
          ref={compareRef}
          data-cursor="Drag"
          className="relative aspect-[4/5] w-full overflow-hidden rounded-[1.75rem] sm:aspect-[16/9] lg:aspect-[16/7]"
          style={{ ['--split' as string]: '88%' }}
        >
          {/* Earned panel (full) */}
          <div className="absolute inset-0 bg-brand-grad text-white">
            <svg viewBox="0 0 400 200" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
              <path d="M0,190 C120,186 200,160 260,118 C320,76 360,40 400,8 L400,200 L0,200 Z" fill="#0070B8" opacity="0.6" />
              <path className="so-curve" pathLength={1} strokeDasharray="1" d="M0,190 C120,186 200,160 260,118 C320,76 360,40 400,8" fill="none" stroke="#19183A" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
            </svg>
            <div className="absolute right-5 top-5 text-right sm:right-8 sm:top-8">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em]">Content-led · ₹0 ad spend</p>
              <p className="mt-2 text-4xl font-semibold tracking-[-0.04em] sm:text-6xl">Keeps growing</p>
            </div>
          </div>
          {/* Paid panel (clipped by the divider) */}
          <div className="absolute inset-0 bg-[#19183A] text-white" style={{ clipPath: 'inset(0 calc(100% - var(--split)) 0 0)' }}>
            <svg viewBox="0 0 400 200" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
              <path d="M0,190 C40,188 60,70 110,60 C160,50 175,90 200,180 L400,188 L400,200 L0,200 Z" fill="#052D69" opacity="0.9" />
              <path className="so-curve" pathLength={1} strokeDasharray="1" d="M0,190 C40,188 60,70 110,60 C160,50 175,90 200,180 L400,188" fill="none" stroke="#C3C3C3" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
            </svg>
            <div className="absolute left-5 top-5 sm:left-8 sm:top-8">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/60">Paid ads · budget ends</p>
              <p className="mt-2 text-4xl font-semibold tracking-[-0.04em] sm:text-6xl">Reach drops</p>
            </div>
          </div>
          {/* Divider */}
          <div className="pointer-events-none absolute inset-y-0 w-px bg-white" style={{ left: 'var(--split)' }}>
            <span className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#19183A] shadow-xl">
              <MoveHorizontal className="h-5 w-5" />
            </span>
          </div>
          <input
            ref={compareInputRef}
            type="range"
            min={0}
            max={100}
            defaultValue={88}
            aria-label="Compare paid and earned reach"
            onInput={(e) => setSplit(Number((e.target as HTMLInputElement).value))}
            className="so-compare-input absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
            // Browser extensions (form fillers) tag inputs before hydration, e.g. data-has-listeners
            suppressHydrationWarning
          />
        </div>
      </section>

      {/* 4. STICKY PHONE + STEPS */}
      <section data-theme="indigo" data-blob={BLOB.steps} className="so-steps relative px-5 sm:px-10">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
          <div>
            {STEPS.map((step, i) => (
              <div key={step.no} className="so-step flex min-h-[85svh] flex-col justify-center py-12 opacity-30 transition-opacity duration-500 lg:min-h-screen lg:py-0">
                <span className="text-xs font-semibold tracking-[0.14em] text-[#0070B8]">{step.no}</span>
                <h3 className="mt-3 text-5xl font-semibold tracking-[-0.045em] sm:text-7xl">
                  {i % 2 === 1 ? <span className="font-serif font-normal italic">{step.title}</span> : step.title}
                </h3>
                <p className="mt-5 max-w-md text-base leading-relaxed opacity-70 sm:text-lg">{step.body}</p>
                {/* Mobile: inline phone per step */}
                <div className="mt-8 h-[440px] w-[210px] overflow-hidden rounded-[2rem] border-[5px] border-white/10 bg-[#052D69] lg:hidden">
                  <PhoneScreen variant={i} />
                </div>
              </div>
            ))}
          </div>
          <div className="relative hidden lg:block">
            <div className="sticky top-0 flex h-screen items-center justify-center">
              <div className="relative h-[620px] max-h-[78vh] w-[310px] max-w-[39vh] overflow-hidden rounded-[2.8rem] border-[6px] border-white/10 bg-[#052D69] shadow-[0_60px_140px_-40px_rgba(0, 112, 184,0.45)]">
                <div className="so-feed-inner">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <PhoneScreen key={i} variant={i + activeStep} />
                  ))}
                </div>
                <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center gap-1.5">
                  {STEPS.map((s, i) => (
                    <span
                      key={s.no}
                      className={`h-1 rounded-full bg-white transition-all duration-500 ${i === activeStep ? 'w-6 opacity-100' : 'w-1.5 opacity-30'}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. PLATFORMS: deck -> curved coverflow (desktop), swipe carousel (mobile) */}
      <section data-theme="indigo" data-blob={BLOB.platforms} className="so-platforms relative overflow-hidden lg:h-screen">
        {/* Glow tinted by the active platform */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[55%] h-[60vmax] w-[60vmax] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-25 blur-[120px] transition-colors duration-1000"
          style={{ backgroundColor: PLATFORMS[platformActive]?.tone }}
        />
        {/* Giant drifting platform names */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[52%] hidden -translate-y-1/2 lg:block">
          <p
            className="so-pf-bgtext whitespace-nowrap text-[17vw] font-semibold leading-none tracking-[-0.05em] text-transparent"
            style={{ WebkitTextStroke: '1px rgba(255,255,255,0.09)' }}
          >
            {PLATFORMS.map((p) => p.name).join(' · ')} ·
          </p>
        </div>

        <div className="so-pf-fade relative z-20 flex items-end justify-between gap-6 px-5 pb-8 pt-20 sm:px-10 lg:absolute lg:inset-x-0 lg:top-0 lg:pt-24">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.16em] opacity-60">(Platforms)</p>
            <h2 className="mt-3 text-4xl font-semibold leading-[1] tracking-[-0.045em] sm:text-6xl">
              Native to <span className="font-serif font-normal italic text-[#0070B8]">every</span> feed
            </h2>
          </div>
          <p className="hidden max-w-xs text-sm opacity-60 md:block">One strategy, rewritten for the grammar of each feed: hooks for Reels, insight for LinkedIn, loops for Shorts.</p>
        </div>

        <div className="so-pf-stage relative z-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-[9vw] pb-8 [scrollbar-width:none] lg:absolute lg:inset-0 lg:block lg:overflow-visible lg:p-0 lg:[perspective:1400px]">
          {PLATFORMS.map((p, i) => (
            <article key={p.name} className="so-pf-card shrink-0 snap-center will-change-transform lg:absolute lg:left-1/2 lg:top-[56%]">
              <div
                data-cursor="View"
                className={`so-tilt relative flex h-[58svh] max-h-[560px] w-[78vw] max-w-[360px] flex-col overflow-hidden rounded-[1.75rem] p-5 shadow-[0_40px_90px_-40px_rgba(0,0,0,0.7)] sm:p-6 lg:h-[58vh] lg:w-[min(22vw,340px)] ${p.dark ? 'text-white' : 'text-[#19183A]'}`}
                style={{ backgroundColor: p.tone }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold tracking-[0.14em]">{String(i + 1).padStart(2, '0')}</span>
                  <span className={`rounded-full px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] ${p.dark ? 'bg-white/15' : 'bg-[#19183A]/10'}`}>
                    {p.stat} · ₹0 boost
                  </span>
                </div>
                <PlatformMock layout={p.layout} dark={p.dark} seed={i * 2} />
                <div className="so-dim pointer-events-none absolute inset-0 z-10 bg-[#19183A] opacity-0" />
                <div>
                  <h3 className="text-3xl font-semibold leading-none tracking-[-0.045em] sm:text-4xl">{p.name}</h3>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {p.formats.map((f) => (
                      <span key={f} className={`rounded-full border px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.1em] ${p.dark ? 'border-white/30' : 'border-[#19183A]/25'}`}>
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Counter + progress */}
        <div className="so-pf-fade relative z-20 flex items-center justify-between px-5 pb-16 sm:px-10 lg:absolute lg:inset-x-0 lg:bottom-0 lg:pb-10">
          <p className="text-sm font-medium">
            <span className="text-[#0070B8]">{String(platformActive + 1).padStart(2, '0')}</span>
            <span className="opacity-40"> / {String(PLATFORMS.length).padStart(2, '0')}</span>
            <span className="ml-4 hidden opacity-70 sm:inline">{PLATFORMS[platformActive]?.name}</span>
          </p>
          <div className="flex gap-1.5">
            {PLATFORMS.map((p, i) => (
              <span key={p.name} className={`h-1 rounded-full bg-white transition-all duration-500 ${i === platformActive ? 'w-8 opacity-100' : 'w-2 opacity-25'}`} />
            ))}
          </div>
        </div>
      </section>

      {/* 6. CONTENT PILLARS: pinned word wheel + 3D card stack (desktop), sticky stack (mobile) */}
      <section data-theme="light" data-blob={BLOB.pillars} className="so-pillars relative px-5 py-[14vh] sm:px-10 lg:h-screen lg:overflow-hidden lg:py-0">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[-10vw] top-1/2 h-[55vmax] w-[55vmax] -translate-y-1/2 rounded-full opacity-50 blur-[110px] transition-colors duration-1000"
          style={{ backgroundColor: PILLARS[pillarActive]?.tone === C.navy ? C.sky : PILLARS[pillarActive]?.tone }}
        />

        <div className="relative grid h-full grid-cols-1 gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-12">
          {/* Left: heading + word wheel */}
          <div className="relative flex flex-col lg:h-screen lg:py-24">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#052D69]/60">(Content pillars)</p>
              <h2 className="mt-3 text-4xl font-semibold tracking-[-0.045em] text-[#19183A] sm:text-6xl">
                What we <span className="font-serif font-normal italic text-[#0070B8]">post</span>
              </h2>
              <p className="mt-4 max-w-sm text-[#19183A]/70">Four pillars, one consistent voice. Click a pillar to jump, click a card to shuffle its posts.</p>
            </div>

            <div className="relative mt-10 hidden flex-1 overflow-hidden lg:block [mask-image:linear-gradient(to_bottom,transparent,#000_25%,#000_75%,transparent)]">
              <div className="absolute left-0 top-0 h-full w-px bg-[#19183A]/10">
                <div className="so-pl-bar h-full w-full origin-top bg-brand-grad" />
              </div>
              <div className="so-pl-list absolute inset-x-0 top-[calc(50%-3.2vw)] pl-8">
                {PILLARS.map((p, i) => (
                  <button
                    key={p.title}
                    type="button"
                    data-cursor="Go"
                    onClick={() => goToPillar(i)}
                    className="so-pl-word flex items-baseline gap-4 py-2 text-left text-[#19183A]"
                  >
                    <span className="text-xs font-semibold tracking-[0.14em] text-[#0070B8]">{String(i + 1).padStart(2, '0')}</span>
                    <span className="font-serif text-[6.4vw] italic leading-none tracking-[-0.03em]">{p.title}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: card stack */}
          <div className="relative lg:h-screen lg:[perspective:1600px]">
            {PILLARS.map((pillar, i) => (
              <div
                key={pillar.title}
                id={`pillar-${i}`}
                className="so-pl-card sticky top-[var(--st)] mb-[5vh] will-change-transform lg:absolute lg:inset-x-0 lg:top-[13vh] lg:mb-0"
                style={{ ['--st' as string]: `calc(10svh + ${i * 18}px)` }}
              >
                <div
                  role="button"
                  tabIndex={0}
                  data-cursor="Shuffle"
                  onClick={() => shufflePillar(i)}
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), shufflePillar(i))}
                  className="so-pl-inner relative flex min-h-[66svh] flex-col gap-6 overflow-hidden rounded-[1.75rem] p-6 shadow-[0_40px_100px_-45px_rgba(5,45,105,0.55)] outline-none sm:p-9 lg:h-[74vh] lg:min-h-0"
                  style={{ backgroundColor: pillar.tone, color: pillar.fg }}
                >
                  <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.14em]">
                    <span className="opacity-70">{pillar.tag}</span>
                    <span className="flex items-center gap-2 rounded-full border border-current/20 px-3 py-1.5 text-[9px] opacity-80" style={{ borderColor: 'currentColor' }}>
                      ⟳ Tap to shuffle
                    </span>
                  </div>
                  <div className="grid flex-1 grid-cols-1 gap-6 md:grid-cols-[1fr_1.1fr] md:gap-8">
                    <div className="flex flex-col justify-between gap-5">
                      <h3 className="font-serif text-6xl italic leading-[0.9] tracking-[-0.03em] sm:text-7xl lg:text-[5.6vw]">{pillar.title}</h3>
                      <div>
                        <p className="max-w-sm text-base leading-relaxed opacity-75">{pillar.body}</p>
                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {pillar.ideas.slice(0, 3).map((idea) => (
                            <span key={idea} className="rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.08em]" style={{ backgroundColor: pillar.fg, color: pillar.tone }}>
                              {idea}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div data-pl-grid={i} className="grid grid-cols-3 content-center gap-2 sm:gap-3">
                      {pillarOrders[i].map((k) => (
                        <div key={k} data-flip-id={`pl-${i}-${k}`}>
                          <PostTile index={i * 3 + k} label={pillar.ideas[k]} />
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="so-dim pointer-events-none absolute inset-0 z-10 bg-[#19183A] opacity-0" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. GROWTH SIMULATOR (interactive) */}
      <section data-theme="sky" data-blob={BLOB.calculator} className="relative px-5 py-[16vh] sm:px-10">
        <OrganicSimulator />
      </section>

      {/* 8. METRICS */}
      <section data-theme="orange" data-blob={BLOB.metrics} className="so-metrics relative bg-brand-light overflow-hidden py-[16vh]">
        <div className="grid grid-cols-2 gap-x-6 gap-y-12 px-5 sm:px-10 lg:grid-cols-4">
          {METRICS.map((m) => (
            <div key={m.label}>
              <p className="text-6xl font-semibold leading-none tracking-[-0.05em] sm:text-8xl">
                {m.prefix}
                <span className="so-count" data-value={m.value} data-dec={'dec' in m ? m.dec : 0}>
                  0
                </span>
                {m.suffix}
              </p>
              <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.14em] opacity-70">{m.label}</p>
            </div>
          ))}
        </div>
        <div className="mt-[12vh] space-y-2 font-semibold leading-none tracking-[-0.05em]">
          <div className="so-marquee-a flex whitespace-nowrap text-[13vw] sm:text-[11vw]">
            {Array.from({ length: 4 }).map((_, i) => (
              <span key={i} className="pr-[4vw]">
                Reach · <span className="font-serif font-normal italic">Saves</span> · Shares ·
              </span>
            ))}
          </div>
          <div className="so-marquee-b flex whitespace-nowrap text-[13vw] text-transparent sm:text-[11vw]" style={{ WebkitTextStroke: `2px ${C.indigo}` }}>
            {Array.from({ length: 4 }).map((_, i) => (
              <span key={i} className="pr-[4vw]">
                {CLIENTS.join(" · ")} ·
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 8b. CASE STUDY: real reels and their real view counts */}
      <ViralSection ref={viralApi} blob={BLOB.viral} onPick={goToReel} />

      {/* 9. HELIX (Three.js): real posts on a spiral, the camera descends as you scroll */}
      <HelixSection progress={helixProgressRef} />

      {/* 10. PROCESS */}
      <section data-theme="peach" data-blob={BLOB.process} className="relative px-5 py-[20vh] sm:px-10">
        <p className="text-center text-[10px] font-medium uppercase tracking-[0.16em] opacity-60">(Process)</p>
        <RevealText as="h2" mode="words" className="mx-auto mt-3 text-center text-4xl font-semibold tracking-[-0.045em] sm:text-6xl">
          How we work
        </RevealText>
        <div className="so-process-list relative mx-auto mt-16 max-w-5xl sm:mt-20">
          <div className="absolute bottom-0 left-[15px] top-0 w-px bg-[#19183A]/15 lg:left-1/2" />
          <div className="so-process-line absolute bottom-0 left-[15px] top-0 w-px origin-top bg-brand-grad lg:left-1/2" />
          {PROCESS.map((p, i) => {
            const side = i % 2 === 0 ? 'left' : 'right';
            return (
              <div
                key={p.title}
                data-side={side}
                className={`so-process-item relative py-10 pl-12 sm:py-12 lg:w-1/2 lg:pl-0 ${side === 'left' ? 'lg:pr-16 lg:text-right' : 'lg:ml-auto lg:pl-16'}`}
              >
                <span
                  className={`absolute left-[9px] top-[3rem] h-3 w-3 rounded-full bg-brand-grad ring-4 ring-[#FCEBE0] sm:top-[3.4rem] ${side === 'left' ? 'lg:-right-1.5 lg:left-auto' : 'lg:-left-1.5'}`}
                />
                <span className="text-xs font-semibold tracking-[0.14em] text-[#0070B8]">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="mt-2 text-3xl font-semibold tracking-[-0.045em] text-[#052D69] sm:text-5xl">{p.title}</h3>
                <p className="mt-3 text-[#19183A]/70 lg:ml-auto lg:max-w-sm">{p.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      <CaseStudies current="/social-media" />

        {/* 11. CTA + FOOTER */}
      <section data-theme="navy" data-blob={BLOB.cta} className="so-cta relative flex min-h-[100svh] flex-col justify-between px-5 pb-8 pt-[18vh] sm:px-10">
        <div>
          <h2 className="font-semibold leading-[0.9] tracking-[-0.055em]">
            {ctaLines.map((line, li) => (
              <span key={line} className={`block overflow-hidden pb-[0.06em] text-[15vw] ${li === 1 ? 'font-serif font-normal italic text-[#0070B8]' : ''}`}>
                {line.split('').map((ch, ci) => (
                  <span key={ci} className="so-cta-char inline-block">
                    {ch === ' ' ? ' ' : ch}
                  </span>
                ))}
              </span>
            ))}
          </h2>
          <div className="mt-12 flex flex-wrap items-center gap-4">
            <a
              href="mailto:info@obsidiansix.com"
              data-cursor="Say hi"
              className="so-magnetic inline-flex items-center gap-3 rounded-full bg-brand-grad px-7 py-4 text-sm font-semibold text-white transition-colors hover:bg-[#052D69] hover:bg-none"
            >
              Start growing with us <ArrowUpRight className="h-4 w-4" />
            </a>
            <a
              href="https://obsidiansix.com/ai-business-audit.html"
              data-cursor="Free"
              className="so-magnetic inline-flex items-center gap-3 rounded-full border border-white/30 px-7 py-4 text-sm font-semibold text-white transition-colors hover:border-white"
            >
              Free social audit
            </a>
          </div>
        </div>
        <div className="mt-20 flex flex-col justify-between gap-3 text-[10px] font-medium uppercase tracking-[0.14em] opacity-60 sm:flex-row">
          <span>Obsidian Six · Social Media</span>
          <span>Mumbai · Bhopal</span>
        </div>
      </section>

      <ScrollToTop dark />
    </div>
  );
}
