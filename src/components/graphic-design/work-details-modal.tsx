'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Layers,
  Palette,
  Sparkles,
  Type,
  X,
} from 'lucide-react';
import type { ArtworkItem, ClientCluster } from '@/lib/graphic-design-projects';
import { createArtworkDataUrl } from '@/components/infinite-artboard-canvas';

type WorkDetailsModalProps = {
  cluster: ClientCluster;
  initialArtworkId?: string;
  onClose: () => void;
  onSelectCluster: (cluster: ClientCluster) => void;
  allClusters: ClientCluster[];
};

function ModalVideo({ src, poster, className }: { src: string; poster: string; className: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) void v.play();
    else v.pause();
  };

  const btn =
    'rounded-full bg-[#F6EFE2] px-3 py-1 font-mono text-[10px] font-semibold tracking-[0.08em] text-[#0B0B0B]';

  return (
    <div className="relative h-full w-full">
      <video
        ref={ref}
        src={src}
        poster={poster}
        autoPlay
        loop
        muted={muted}
        playsInline
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onClick={toggle}
        className={`h-full w-full cursor-pointer object-contain ${className}`}
      />
      <div className="absolute bottom-2 right-2 flex gap-2">
        <button type="button" onClick={toggle} className={btn}>
          {playing ? 'PAUSE' : 'PLAY'}
        </button>
        <button type="button" onClick={() => setMuted((m) => !m)} className={btn}>
          {muted ? 'UNMUTE' : 'MUTE'}
        </button>
      </div>
    </div>
  );
}

function PosterPreview({
  cluster,
  artwork,
  className = '',
  full = false,
}: {
  cluster: ClientCluster;
  artwork: ArtworkItem;
  className?: string;
  full?: boolean;
}) {
  const [fallbackSrc, setFallbackSrc] = useState('');
  const src = (full ? artwork.fullSrc : undefined) ?? artwork.imageSrc ?? fallbackSrc;
  const media = full && artwork.mediaSrc ? encodeURI(artwork.mediaSrc) : undefined;

  useEffect(() => {
    if (artwork.imageSrc) return;
    setFallbackSrc(createArtworkDataUrl(cluster, artwork));
  }, [cluster, artwork]);

  if (!src) {
    return <div className={`bg-[#141418] ${className}`} />;
  }

  if (media && artwork.mediaType === 'video') {
    return <ModalVideo key={media} src={media} poster={src} className={className} />;
  }

  if (media && artwork.mediaType === 'gif') {
    return <img src={media} alt={artwork.label} className={`h-full w-full object-contain ${className}`} />;
  }

  if (media && artwork.mediaType === 'pdf') {
    return (
      <div className="relative h-full w-full">
        <img src={src} alt={artwork.label} className={`h-full w-full object-contain ${className}`} />
        <a
          href={media}
          target="_blank"
          rel="noreferrer"
          className="absolute bottom-2 right-2 rounded-full bg-[#F6EFE2] px-3 py-1 font-mono text-[10px] font-semibold tracking-[0.08em] text-[#0B0B0B]"
        >
          OPEN PDF ↗
        </a>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`${cluster.client} — ${artwork.label}`}
      loading={full ? 'eager' : 'lazy'}
      className={`h-full w-full object-contain ${className}`}
    />
  );
}

export default function WorkDetailsModal({
  cluster,
  initialArtworkId,
  onClose,
  onSelectCluster,
  allClusters,
}: WorkDetailsModalProps) {
  const [activeArtworkId, setActiveArtworkId] = useState<string>(
    initialArtworkId ?? cluster.artworks[0]?.id ?? ''
  );
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const isClosingRef = useRef(false);
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setActiveArtworkId(initialArtworkId ?? cluster.artworks[0]?.id ?? '');
  }, [cluster, initialArtworkId]);

  // Animate sheet in on mount (reels-style slide-up)
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      setIsVisible(true);
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  // Stagger inner editorial elements on open or Prev/Next project switch
  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    const targets = sheet.querySelectorAll<HTMLElement>('.case-anim');
    if (!targets.length) return;
    const tween = gsap.fromTo(
      targets,
      { y: 24, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.65,
        stagger: 0.06,
        ease: 'power3.out',
        delay: 0.12,
      }
    );
    return () => {
      tween.kill();
    };
  }, [cluster.id]);

  const handleClose = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    setIsVisible(false);
    window.setTimeout(() => {
      onClose();
    }, 460);
  }, [onClose]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);

    const lenis = (window as Window & { __lenis?: { stop: () => void; start: () => void } }).__lenis;
    lenis?.stop();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      lenis?.start();
    };
  }, [handleClose]);

  const activeArtwork =
    cluster.artworks.find((a) => a.id === activeArtworkId) ?? cluster.artworks[0];
  const clusterIdx = allClusters.findIndex((c) => c.id === cluster.id);
  const prevCluster =
    allClusters[(clusterIdx - 1 + allClusters.length) % allClusters.length];
  const nextCluster = allClusters[(clusterIdx + 1) % allClusters.length];

  const handleCopyHex = (hex: string) => {
    navigator.clipboard?.writeText(hex).catch(() => {});
    setCopiedHex(hex);
    window.setTimeout(() => {
      setCopiedHex((prev) => (prev === hex ? null : prev));
    }, 1400);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${cluster.client} case study`}
      onClick={handleClose}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#060608]/88 p-3 backdrop-blur-xl transition-opacity duration-500 sm:p-6 lg:p-10 ${
        isVisible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div
        ref={sheetRef}
        onClick={(e) => e.stopPropagation()}
        data-lenis-prevent
        style={{ transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)' }}
        className={`relative flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#0E0E11] text-[#F6EFE2] shadow-[0_32px_100px_rgba(0,0,0,0.75)] transition-all duration-500 ${
          isVisible ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-16 scale-[0.97] opacity-0'
        }`}
      >
        {/* Top Studio Bar */}
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-white/10 bg-[#0E0E11]/95 px-5 py-3.5 sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 font-mono text-[10px] tracking-[0.14em] text-[#F6EFE2]/80">
              {cluster.index}
            </span>
            <span className="truncate font-mono text-[11px] uppercase tracking-[0.12em] text-[#F6EFE2]/60">
              {cluster.industry} · {cluster.year}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectCluster(prevCluster)}
              aria-label="Previous project"
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/12 px-3 font-mono text-[10px] uppercase tracking-[0.1em] text-[#F6EFE2]/75 transition hover:border-white/30 hover:bg-white/5 hover:text-[#F6EFE2]"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span className="hidden sm:inline">Prev</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectCluster(nextCluster)}
              aria-label="Next project"
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/12 px-3 font-mono text-[10px] uppercase tracking-[0.1em] text-[#F6EFE2]/75 transition hover:border-white/30 hover:bg-white/5 hover:text-[#F6EFE2]"
            >
              <span className="hidden sm:inline">Next</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close case study"
              className="grid h-8 w-8 place-items-center rounded-full bg-[#F6EFE2] text-[#0B0B0B] transition hover:scale-105"
            >
              <X className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>
        </header>

        {/* Scrollable Editorial Body */}
        <div className="grid flex-1 grid-cols-1 gap-8 overflow-y-auto p-5 sm:p-7 lg:grid-cols-12 lg:gap-10 lg:p-9">
          {/* Left Column: Poster Exhibition Stage + Thumbnail Switcher */}
          <div className="case-anim flex flex-col gap-4 lg:col-span-7">
            {activeArtwork && (
              <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#141418] p-4 sm:p-6">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-25"
                  style={{
                    background: `radial-gradient(circle at 50% 35%, ${cluster.palette[0]}, transparent 70%)`,
                  }}
                />
                <div className="relative mx-auto aspect-[3/4] max-h-[56vh] w-full">
                  <PosterPreview cluster={cluster} artwork={activeArtwork} full />
                </div>
                <div className="relative mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                  <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#F6EFE2]/85">
                    {activeArtwork.label}
                  </span>
                  <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[#F6EFE2]/65">
                    {activeArtwork.kind}
                  </span>
                </div>
              </div>
            )}

            {cluster.artworks.length > 1 && (
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                {cluster.artworks.map((art) => {
                  const isActive = art.id === activeArtwork?.id;
                  return (
                    <button
                      key={art.id}
                      type="button"
                      onClick={() => setActiveArtworkId(art.id)}
                      className={`group flex flex-col gap-1.5 rounded-lg border p-2 text-left transition ${
                        isActive
                          ? 'border-[#F6EFE2] bg-white/10'
                          : 'border-white/10 bg-white/[0.02] hover:border-white/30'
                      }`}
                    >
                      <div className="aspect-[3/4] w-full overflow-hidden rounded bg-[#0B0B0D]">
                        <PosterPreview cluster={cluster} artwork={art} />
                      </div>
                      <span className="truncate font-mono text-[9px] uppercase tracking-[0.08em] text-[#F6EFE2]/70">
                        {art.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Column: Graphic Design Brief, Outcome, CMYK Swatches, Typography */}
          <div className="case-anim flex flex-col justify-between gap-7 lg:col-span-5">
            <div className="space-y-6">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/5 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#F6EFE2]/75">
                  <Layers className="h-3 w-3" strokeWidth={1.75} />
                  <span>{cluster.discipline}</span>
                </div>
                <h2 className="mt-4 text-3xl font-semibold tracking-[-0.025em] text-[#F6EFE2] sm:text-4xl">
                  {cluster.client}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#F6EFE2]/75 sm:text-[15px]">
                  {cluster.summary}
                </p>
              </div>

              {/* Outcome Callout */}
              <div
                className="rounded-xl border border-white/10 bg-white/[0.03] p-4"
                style={{ borderLeftColor: cluster.palette[0], borderLeftWidth: '3px' }}
              >
                <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#F6EFE2]/55">
                  <Sparkles className="h-3 w-3" strokeWidth={1.75} />
                  <span>Impact &amp; Outcome</span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-[#F6EFE2]/90">
                  {cluster.outcome}
                </p>
              </div>

              {/* Print & Brand Color Swatches (CMYK + Copyable HEX) */}
              <div>
                <div className="mb-3 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#F6EFE2]/55">
                  <Palette className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Color System (Click to Copy HEX)</span>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:grid-cols-1">
                  {cluster.swatches.map((sw) => {
                    const copied = copiedHex === sw.hex;
                    return (
                      <button
                        key={sw.hex}
                        type="button"
                        onClick={() => handleCopyHex(sw.hex)}
                        className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/[0.025] px-3 py-2.5 text-left transition hover:border-white/25 hover:bg-white/[0.05]"
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className="h-7 w-7 shrink-0 rounded-md ring-1 ring-white/20"
                            style={{ backgroundColor: sw.hex }}
                          />
                          <div>
                            <p className="text-xs font-medium text-[#F6EFE2]">{sw.name}</p>
                            <p className="font-mono text-[10px] text-[#F6EFE2]/50">
                              CMYK {sw.cmyk}
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#F6EFE2]/70">
                          {copied ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-400" />
                              <span className="text-emerald-400">Copied</span>
                            </>
                          ) : (
                            <>
                              <span>{sw.hex}</span>
                              <Copy className="h-3 w-3 opacity-60" />
                            </>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Typography Specimen */}
              <div>
                <div className="mb-3 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#F6EFE2]/55">
                  <Type className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Typography System</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {cluster.typefaces.map((tf, idx) => (
                    <div
                      key={tf}
                      className="rounded-lg border border-white/10 bg-white/[0.025] p-3"
                    >
                      <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#F6EFE2]/45">
                        {idx === 0 ? 'Display' : 'Secondary'}
                      </span>
                      <p className="mt-1 text-2xl font-semibold tracking-tight text-[#F6EFE2]">
                        Aa
                      </p>
                      <p className="mt-1 truncate text-xs text-[#F6EFE2]/75">{tf}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Bottom CTA */}
            <div className="border-t border-white/10 pt-5">
              <a
                href={`mailto:info@obsidiansix.com?subject=${encodeURIComponent(
                  `Project Inquiry — Inspired by ${cluster.client}`
                )}`}
                className="inline-flex w-full items-center justify-between rounded-full bg-[#F6EFE2] px-5 py-3.5 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#0B0B0B] transition hover:opacity-90"
              >
                <span>Commission Similar Work</span>
                <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
