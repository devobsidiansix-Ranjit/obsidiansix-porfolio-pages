'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import NothinHero from '@/components/graphic-design/nothin-hero';
import RevealText from '@/components/common/reveal-text';
import ScrollToTop from '@/components/common/scroll-to-top';
import LiquidPosterCard from '@/components/graphic-design/liquid-poster-card';
import {
  CLIENT_CLUSTERS,
  type ArtworkItem,
  type ClientCluster,
} from '@/lib/graphic-design-projects';
import { createArtworkDataUrl } from '@/components/infinite-artboard-canvas';

gsap.registerPlugin(ScrollTrigger);

const CATEGORIES = ['ALL', 'identity', 'packaging', 'campaign', 'typography'] as const;
type CategoryFilter = (typeof CATEGORIES)[number];

// Expressive scroll parallax offsets balanced against gap-y-36 so staggered rows never overlap
const PARALLAX_OFFSETS = [45, -60, -45, 55, -55, 50];
const CLIP_START = [
  'inset(100% 100% 0% 0%)',
  'inset(100% 0% 0% 100%)',
  'inset(100% 0% 0% 0%)',
  'inset(100% 100% 0% 0%)',
  'inset(100% 0% 0% 100%)',
  'inset(100% 0% 0% 0%)',
];
const CLIP_END = 'inset(0% 0% 0% 0%)';

const DESKTOP_PATTERN = [
  { col: '1 / 6', rowOffset: 0, alignSelf: 'start' },
  { col: '8 / 12', rowOffset: 0, alignSelf: 'end' },
  { col: '3 / 8', rowOffset: 1, alignSelf: 'start' },
  { col: '1 / 5', rowOffset: 2, alignSelf: 'end' },
  { col: '7 / 12', rowOffset: 2, alignSelf: 'start' },
  { col: '4 / 9', rowOffset: 3, alignSelf: 'start' },
] as const;

function SpecimenPlate({
  cluster,
  artwork,
  className = '',
}: {
  cluster: ClientCluster;
  artwork: ArtworkItem;
  className?: string;
}) {
  const [fallbackSrc, setFallbackSrc] = useState('');
  const src = artwork.imageSrc ?? fallbackSrc;

  useEffect(() => {
    if (artwork.imageSrc) return;
    setFallbackSrc(createArtworkDataUrl(cluster, artwork));
  }, [cluster, artwork]);

  if (!src) {
    return <div className={`h-full w-full bg-[#161616] ${className}`} />;
  }

  return (
    <img
      src={src}
      alt={`${cluster.client} — ${artwork.label}`}
      loading="lazy"
      decoding="async"
      className={`w-full object-cover object-top ${className}`}
    />
  );
}

export default function NothinPage() {
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('ALL');
  const [selectedClient, setSelectedClient] = useState<ClientCluster | null>(null);
  const [isDesktop, setIsDesktop] = useState(true);

  const rootRef = useRef<HTMLDivElement>(null);
  const brandMarkRef = useRef<HTMLAnchorElement>(null);
  const showreelSectionRef = useRef<HTMLElement>(null);
  const videoBoxRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const worksSectionRef = useRef<HTMLElement>(null);
  const [isWorksDark, setIsWorksDark] = useState(false);

  const allArtworks = useMemo(
    () =>
      CLIENT_CLUSTERS.flatMap((cluster) =>
        cluster.artworks.map((artwork) => ({ cluster, artwork }))
      ),
    []
  );

  const filteredArtworks = useMemo(
    () =>
      activeCategory === 'ALL'
        ? allArtworks
        : allArtworks.filter((i) => i.artwork.kind === activeCategory),
    [activeCategory, allArtworks]
  );

  useEffect(() => {
    const checkDesktop = () => setIsDesktop(window.innerWidth >= 992);
    checkDesktop();
    window.addEventListener('resize', checkDesktop);
    return () => window.removeEventListener('resize', checkDesktop);
  }, []);

  useEffect(() => {
    const videoEl = videoRef.current;
    if (videoEl) {
      videoEl.muted = true;
      videoEl.defaultMuted = true;
      videoEl.playsInline = true;
      const tryPlay = () => videoEl.play().catch(() => { });
      tryPlay();
      videoEl.addEventListener('loadeddata', tryPlay, { once: true });
      videoEl.addEventListener('canplay', tryPlay, { once: true });
    }

    const ctx = gsap.context(() => {
      if (worksSectionRef.current) {
        ScrollTrigger.create({
          trigger: worksSectionRef.current,
          start: 'top 68%',
          onEnter: () => setIsWorksDark(true),
          onLeaveBack: () => setIsWorksDark(false),
        });
      }

      if (brandMarkRef.current) {
        gsap.set(brandMarkRef.current, { autoAlpha: 0 });
        ScrollTrigger.create({
          start: () => window.innerHeight * 0.1,
          end: () => ScrollTrigger.maxScroll(window) + window.innerHeight,
          onToggle: (self) => {
            gsap.to(brandMarkRef.current, {
              autoAlpha: self.isActive ? 1 : 0,
              duration: self.isActive ? 0.35 : 0.25,
              ease: 'power2.out',
            });
          },
        });
      }

      // Fast masked line-by-line reveal on .reveal-block
      const blocks = gsap.utils.toArray<HTMLElement>('.reveal-block');
      blocks.forEach((block) => {
        const lines = block.querySelectorAll('.line-child');
        if (!lines.length) return;
        gsap.fromTo(
          lines,
          { yPercent: 108 },
          {
            yPercent: 0,
            duration: 0.72,
            stagger: 0.06,
            ease: 'power4.out',
            scrollTrigger: {
              trigger: block,
              start: 'top 90%',
              once: true,
            },
          }
        );
      });

      // Showreel bottom-right scale animation (desktop >= 992px)
      const mm = gsap.matchMedia();
      mm.add('(min-width: 992px)', () => {
        if (!showreelSectionRef.current || !videoBoxRef.current) return;
        gsap.fromTo(
          videoBoxRef.current,
          { width: '100%', height: '100%' },
          {
            width: '33.3%',
            height: '35%',
            ease: 'power4.inOut',
            immediateRender: false,
            scrollTrigger: {
              trigger: showreelSectionRef.current,
              start: 'top top',
              end: 'bottom bottom',
              scrub: 3,
              invalidateOnRefresh: true,
            },
          }
        );
      });

      // .section.works entrance reveal + dual scroll parallax (card + inner poster, zero crop)
      if (worksSectionRef.current) {
        const items = worksSectionRef.current.querySelectorAll<HTMLElement>('.work_item');
        items.forEach((item, i) => {
          const wrap = item.querySelector<HTMLElement>('.img-work-w');
          const img = item.querySelector<HTMLElement>('.img-work');

          if (wrap) {
            gsap.set(wrap, { clipPath: CLIP_START[i % CLIP_START.length] });
            gsap.to(wrap, {
              clipPath: CLIP_END,
              ease: 'power4.inOut',
              duration: 1.0,
              onComplete: () => {
                gsap.set(wrap, { clearProps: 'clipPath' });
              },
              scrollTrigger: {
                trigger: item,
                start: 'top 88%',
                toggleActions: 'play none none none',
              },
            });
          }

          // Card container scroll parallax (desktop staggered offsets, gentle on mobile)
          gsap.fromTo(
            item,
            { y: 0 },
            {
              y:
                window.innerWidth >= 992
                  ? PARALLAX_OFFSETS[i % PARALLAX_OFFSETS.length]
                  : i % 2 === 0
                    ? -14
                    : 14,
              ease: 'none',
              scrollTrigger: {
                trigger: item,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 1.4,
              },
            }
          );

          // Inner poster float parallax (unclipped inside overflow-visible .img-work-w)
          if (img) {
            gsap.fromTo(
              img,
              { y: -14 },
              {
                y: 14,
                ease: 'none',
                scrollTrigger: {
                  trigger: item,
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: 1.4,
                },
              }
            );
          }
        });
      }
    }, rootRef);

    return () => {
      ctx.revert();
    };
  }, [activeCategory, isDesktop]);

  const copy = {
    headline: ['Most brands', 'produce content.', 'We design systems.'],
    sideStep: '(Graphic Design)',
    sideBody:
      'Visuals are everywhere; what is rare is clarity. An identity defends an idea, packaging commands the shelf, and craft makes a brand unforgettable.',
    worksStatement: ['Good brands communicate.', 'The best ones surprise.'],
  };

  return (
    <div
      ref={rootRef}
      className={`relative w-full font-sans transition-colors duration-700 ease-out ${isWorksDark ? 'bg-[#0B0B0B] text-[#F6EFE2]' : 'bg-white text-[#0B0B0B]'
        }`}
    >
      {/* Fixed ObsidianSix Mark 06 */}
      <a
        ref={brandMarkRef}
        href="#top"
        aria-label="ObsidianSix Graphic Design"
        className={`fixed left-6 top-6 z-40 rounded-full px-2.5 py-0.5 font-display text-sm font-black tracking-tighter backdrop-blur-sm transition-colors duration-700 ease-out sm:left-10 sm:top-7 ${isWorksDark ? 'bg-[#0B0B0B]/80 text-[#F6EFE2]' : 'bg-white/80 text-[#0B0B0B]'
          }`}
      >
        06
      </a>

      {/* SECTION 1 & 2: WebGL Fluid Reveal Hero ("GRAPHIC") + Editorial Statement & Showreel */}
      <div id="top">
        <NothinHero fluidPaused={isWorksDark}>
          <section
            ref={showreelSectionRef}
            className="section showreel relative bg-transparent px-5 pb-16 pt-16 sm:px-10 sm:pt-24 lg:pb-24"
          >
            <div className="lg:flex lg:min-h-screen lg:flex-col lg:justify-between lg:py-8">
              <h2 className="relative z-20 mb-10 max-w-3xl mix-blend-difference text-4xl font-medium leading-[1.04] tracking-[-0.03em] text-white sm:text-6xl lg:mb-8 lg:text-[66px]">
                {copy.headline.map((line, i) => (
                  <RevealText
                    key={line}
                    as="span"
                    mode="words"
                    duration={1.0}
                    stagger={0.05}
                    delay={i * 0.12}
                    className="block"
                  >
                    {line}
                  </RevealText>
                ))}
              </h2>

              <div className="video-showreel-w relative flex h-auto min-h-0 w-full flex-col items-start justify-start gap-[2.375rem] lg:h-[58rem] lg:max-h-[76vh] lg:min-h-[38rem] lg:flex-row lg:items-end lg:justify-end">
                <div
                  ref={videoBoxRef}
                  className="video-showreel-full-w relative z-10 flex aspect-video h-full w-full items-end justify-end self-auto overflow-hidden rounded-[0.25rem] bg-[#0B0B0B] lg:aspect-auto lg:self-end"
                >
                  <video
                    ref={videoRef}
                    src="https://noth-in.b-cdn.net/showreel-nothin_DEF.mp4"
                    autoPlay
                    loop
                    muted
                    playsInline
                    crossOrigin="anonymous"
                    className="showreel-light h-full w-full object-cover"
                  />
                </div>

                <div className="video-showreel-flip p-m relative left-auto z-20 flex flex-col gap-6 p-0 mix-blend-difference text-white lg:absolute lg:bottom-0 lg:left-0 lg:max-w-[56%] lg:gap-[6.25rem] lg:pb-2">
                  <RevealText
                    mode="block"
                    duration={0.9}
                    className="font-mono text-xs tracking-[0.04em] text-white/75 sm:text-sm"
                  >
                    {copy.sideStep}
                  </RevealText>

                  <RevealText
                    mode="words"
                    duration={0.95}
                    stagger={0.035}
                    delay={0.1}
                    className="text-block-2 text-xl font-medium leading-[1.25] tracking-[-0.02em] text-white sm:text-3xl lg:text-[32px]"
                  >
                    {copy.sideBody}
                  </RevealText>
                </div>
              </div>
            </div>
          </section>
        </NothinHero>
      </div>

      {/* SECTION 3: Exact noth.in/fr Dark WORKS Section (12-Col Staggered Grid + Dual Scroll Parallax + Clip-Path Reveal) */}
      <section
        id="work"
        ref={worksSectionRef}
        className="section works relative bg-transparent px-5 pb-32 pt-20 text-[#F6EFE2] sm:px-10 sm:pt-28"
      >
        {/* Top Header matching media_1796988347661_a73921ca.jpg */}
        <div className="mb-16 flex flex-col justify-between gap-10 lg:mb-24 lg:flex-row lg:items-start">
          <div>
            <RevealText
              as="h2"
              mode="chars"
              duration={1.0}
              stagger={0.06}
              className="font-display text-3xl font-black tracking-tight text-white sm:text-5xl"
            >
              WORKS
            </RevealText>
            <RevealText mode="block" duration={0.9} delay={0.15} className="mt-5">
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`rounded-full border px-3.5 py-1 font-mono text-[10px] tracking-[0.08em] transition ${activeCategory === cat
                      ? 'border-[#F6EFE2] bg-[#F6EFE2] text-[#0B0B0B] font-semibold'
                      : 'border-[#F6EFE2]/25 text-[#F6EFE2]/70 hover:border-[#F6EFE2]'
                      }`}
                  >
                    {cat.toUpperCase()}
                  </button>
                ))}
              </div>
            </RevealText>
          </div>

          <div className="max-w-lg text-2xl font-medium leading-[1.14] tracking-[-0.02em] text-[#F6EFE2] sm:text-4xl lg:text-[38px]">
            {copy.worksStatement.map((line, i) => (
              <RevealText
                key={line}
                as="p"
                mode="words"
                duration={0.95}
                stagger={0.045}
                delay={i * 0.12}
              >
                {line}
              </RevealText>
            ))}
          </div>
        </div>

        {/* 12-Column Asymmetrical Staggered Grid (pp pattern on desktop, 2-col on mobile) */}
        <div
          className={
            isDesktop
              ? 'grid grid-cols-12 items-start gap-x-6 gap-y-36'
              : 'grid grid-cols-1 gap-14 sm:grid-cols-2'
          }
        >
          {filteredArtworks.map(({ cluster, artwork }, i) => {
            const pattern = DESKTOP_PATTERN[i % DESKTOP_PATTERN.length];
            const row = Math.floor(i / DESKTOP_PATTERN.length) * 4 + pattern.rowOffset + 1;

            return (
              <article
                key={artwork.id}
                onClick={() => setSelectedClient(cluster)}
                style={
                  isDesktop
                    ? {
                      gridColumn: pattern.col,
                      gridRow: String(row),
                      alignSelf: pattern.alignSelf,
                    }
                    : undefined
                }
                className="work_item group cursor-pointer"
              >
                {/* Metadata above artwork matching noth.in/fr */}
                <div className="mb-3.5 flex items-end justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#F6EFE2]/45">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="h-px w-3 bg-[#F6EFE2]/25" />
                      <RevealText
                        as="p"
                        mode="block"
                        duration={0.85}
                        className="truncate font-mono text-[10px] uppercase tracking-[0.14em] text-[#F6EFE2]/60"
                      >
                        {`${cluster.client} · ${artwork.kind}`}
                      </RevealText>
                    </div>
                    <RevealText
                      as="h3"
                      mode="words"
                      duration={0.9}
                      stagger={0.04}
                      delay={0.06}
                      className="mt-1.5 text-lg font-medium tracking-[-0.015em] text-[#F6EFE2] sm:text-[22px]"
                    >
                      {artwork.label}
                    </RevealText>
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5">
                    <div className="hidden items-center gap-1 sm:flex">
                      {cluster.palette.slice(0, 3).map((hex) => (
                        <span
                          key={hex}
                          className="h-2 w-2 rounded-full ring-1 ring-white/20"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    <span className="grid h-8 w-8 place-items-center rounded-full border border-white/15 text-[#F6EFE2]/75 transition-all duration-300 group-hover:border-[#F6EFE2] group-hover:bg-[#F6EFE2] group-hover:text-[#0B0B0B]">
                      <ArrowUpRight
                        className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        strokeWidth={1.75}
                      />
                    </span>
                  </div>
                </div>

                {/* Borderless 3:4 Artwork Stage (overflow-visible so liquid spills outside edges) */}
                <div className="img-work-w relative aspect-[3/4] w-full overflow-visible">
                  <LiquidPosterCard cluster={cluster} artwork={artwork} />
                </div>
              </article>
            );
          })}
        </div>

        {/* Footer CTA */}
        <div className="mt-28 flex flex-col items-start justify-between gap-6 border-t border-[#F6EFE2]/15 pt-10 sm:flex-row sm:items-center">
          <RevealText
            as="p"
            mode="words"
            duration={0.9}
            stagger={0.04}
            className="font-mono text-xs tracking-[0.12em] text-[#F6EFE2]/60"
          >
            OBSIDIAN SIX — GRAPHIC DESIGN STUDIO (MUMBAI · BHOPAL)
          </RevealText>
          <RevealText mode="block" duration={0.9} delay={0.12}>
            <a
              href="mailto:info@obsidiansix.com"
              className="inline-flex items-center gap-3 rounded-full bg-[#F6EFE2] px-6 py-3 font-mono text-[10px] font-semibold tracking-[0.08em] text-[#0B0B0B] transition-transform hover:scale-[1.03]"
            >
              <span>START A PROJECT</span>
              <span aria-hidden="true">→</span>
            </a>
          </RevealText>
        </div>
      </section>

      {/* Client Case Study Modal */}
      {selectedClient && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedClient(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0B0B]/85 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-[#F6EFE2] p-6 text-[#0B0B0B] sm:p-8"
          >
            <div className="flex items-center justify-between border-b border-[#0B0B0B]/15 pb-4">
              <span className="font-mono text-xs tracking-[0.1em]">
                {selectedClient.index} / {selectedClient.discipline.toUpperCase()}
              </span>
              <button
                type="button"
                onClick={() => setSelectedClient(null)}
                className="rounded-full bg-[#0B0B0B] px-4 py-1.5 font-mono text-[10px] text-[#F6EFE2]"
              >
                CLOSE
              </button>
            </div>
            <h3 className="mt-5 text-3xl font-medium tracking-tight">{selectedClient.client}</h3>
            <p className="mt-2 text-sm text-[#0B0B0B]/75">{selectedClient.summary}</p>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {selectedClient.artworks.map((art) => (
                <div key={art.id} className="space-y-1.5">
                  <SpecimenPlate
                    cluster={selectedClient}
                    artwork={art}
                    className="aspect-[3/4] rounded bg-[#0B0B0D] !object-contain"
                  />
                  <p className="font-mono text-[10px] text-[#0B0B0B]/70">{art.label}</p>
                </div>
              ))}
            </div>
            <p className="mt-6 border-t border-[#0B0B0B]/15 pt-4 font-mono text-xs">
              OUTCOME: {selectedClient.outcome}
            </p>
          </div>
        </div>
      )}

      <ScrollToTop dark={isWorksDark} />
    </div>
  );
}
