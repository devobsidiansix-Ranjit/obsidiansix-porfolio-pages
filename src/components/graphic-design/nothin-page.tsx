'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import NothinHero from '@/components/graphic-design/nothin-hero';
import RevealText from '@/components/common/reveal-text';
import ScrollToTop from '@/components/common/scroll-to-top';
import WorkDetailsModal from '@/components/graphic-design/work-details-modal';
import type { ClientCluster } from '@/lib/graphic-design-projects';
import CategoryWorks from '@/components/graphic-design/category-works';
import { WORK_CLUSTERS } from '@/lib/graphic-design-works';
import CaseStudies from '@/components/common/case-studies';

gsap.registerPlugin(ScrollTrigger);

export default function NothinPage() {
  const [selectedClient, setSelectedClient] = useState<ClientCluster | null>(null);
  const [selectedArtworkId, setSelectedArtworkId] = useState<string | undefined>(undefined);

  const rootRef = useRef<HTMLDivElement>(null);
  const brandMarkRef = useRef<HTMLAnchorElement>(null);
  const showreelSectionRef = useRef<HTMLElement>(null);
  const pageBgRef = useRef<HTMLDivElement>(null);
  const videoBoxRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const worksSectionRef = useRef<HTMLElement>(null);
  const [isWorksDark, setIsWorksDark] = useState(false);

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
      if (worksSectionRef.current && rootRef.current) {
        // Light until the Works trigger, then the whole screen (showreel + Works) turns black at once.
        // The page gradient sits on one fixed layer over a black root; fading it out reveals the black.
        const toDark = gsap
          .timeline({ paused: true })
          .to(pageBgRef.current, { opacity: 0, duration: 0.7, ease: 'power2.inOut' }, 0)
          .fromTo(rootRef.current, { color: '#1B1B1B' }, { color: '#FFFFFF', duration: 0.7, ease: 'power2.inOut' }, 0);
        ScrollTrigger.create({
          trigger: worksSectionRef.current,
          start: 'top 60%',
          onEnter: () => {
            setIsWorksDark(true);
            toDark.play();
          },
          onLeaveBack: () => {
            setIsWorksDark(false);
            toDark.reverse();
          },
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
    }, rootRef);

    return () => {
      ctx.revert();
    };
  }, []);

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
      className="relative isolate w-full bg-black font-sans text-[#1B1B1B]"
    >
      {/* Page gradient (same as the hero) behind the showreel and Works until the Works trigger */}
      <div ref={pageBgRef} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 bg-brand-hero" />
      {/* Fixed ObsidianSix Mark 06 */}
      <a
        ref={brandMarkRef}
        href="#top"
        aria-label="ObsidianSix Graphic Design"
        className={`fixed left-6 top-6 z-40 rounded-full px-2.5 py-0.5 font-display text-sm font-black tracking-tighter backdrop-blur-sm transition-colors duration-700 ease-out sm:left-10 sm:top-7 ${isWorksDark ? 'bg-brand-grad text-white' : 'bg-brand-grad text-white'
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
                  className="video-showreel-full-w relative z-10 flex aspect-video h-full w-full items-end justify-end self-auto overflow-hidden rounded-[0.25rem] bg-black lg:aspect-auto lg:self-end"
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

      {/* SECTION 3: Exact noth.in/fr Dark WORKS Section (Pinned WebGL Depth Gallery) */}
      <section
        id="work"
        ref={worksSectionRef}
        className="section works relative bg-transparent px-5 pb-32 pt-20 text-white sm:px-10 sm:pt-28"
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
                {WORK_CLUSTERS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      const el = document.getElementById(`work-${c.id}`);
                      if (!el) return;
                      const lenis = (window as Window & { __lenis?: { scrollTo: (t: Element, o?: object) => void } }).__lenis;
                      if (lenis) lenis.scrollTo(el, { duration: 1.4 });
                      else el.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="rounded-full border border-white/20 px-3.5 py-1 font-mono text-[10px] tracking-[0.08em] text-white/70 transition hover:border-[#0070B8] hover:text-[#0070B8]"
                  >
                    {c.client.toUpperCase()}
                  </button>
                ))}
              </div>
            </RevealText>
          </div>

          <div className="max-w-lg text-2xl font-medium leading-[1.14] tracking-[-0.02em] text-white sm:text-4xl lg:text-[38px]">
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

        {/* One pinned 3D gallery per category, stacked in order */}
        {WORK_CLUSTERS.map((cluster, i) => (
          <CategoryWorks
            key={cluster.id}
            cluster={cluster}
            position={i}
            total={WORK_CLUSTERS.length}
            paused={!!selectedClient}
            onSelect={({ cluster: c, artwork }) => {
              setSelectedClient(c);
              setSelectedArtworkId(artwork.id);
            }}
          />
        ))}

        {/* Footer CTA */}
        <div className="relative z-10 flex flex-col items-start justify-between gap-6 pt-10 sm:flex-row sm:items-center">
          <RevealText
            as="p"
            mode="words"
            duration={0.9}
            stagger={0.04}
            className="font-mono text-xs tracking-[0.12em] text-white/60"
          >
            OBSIDIAN SIX — GRAPHIC DESIGN STUDIO (MUMBAI · BHOPAL)
          </RevealText>
          <RevealText mode="block" duration={0.9} delay={0.12}>
            <a
              href="mailto:info@obsidiansix.com"
              className="inline-flex items-center gap-3 rounded-full bg-brand-grad px-6 py-3 font-mono text-[10px] font-semibold tracking-[0.08em] text-white transition-transform hover:scale-[1.03]"
            >
              <span>START A PROJECT</span>
              <span aria-hidden="true">→</span>
            </a>
          </RevealText>
        </div>
      </section>

      <CaseStudies current="/" />

        {/* Modern Graphic Design Case Study Details Modal */}
      {selectedClient && (
        <WorkDetailsModal
          cluster={selectedClient}
          initialArtworkId={selectedArtworkId}
          allClusters={WORK_CLUSTERS}
          onSelectCluster={(next) => {
            setSelectedClient(next);
            setSelectedArtworkId(next.artworks[0]?.id);
          }}
          onClose={() => {
            setSelectedClient(null);
            setSelectedArtworkId(undefined);
          }}
        />
      )}

      <ScrollToTop dark={isWorksDark} />
    </div>
  );
}
