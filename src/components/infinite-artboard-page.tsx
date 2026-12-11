'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  CLIENT_CLUSTERS,
  type ArtworkItem,
  type ClientCluster,
} from '@/lib/graphic-design-projects';
import InfiniteArtboardCanvas, {
  createArtworkDataUrl,
} from '@/components/infinite-artboard-canvas';

const WORLD_W = 24;
const WORLD_H = 16.5;

function wrapCoord(val: number, span: number): number {
  return ((((val + span / 2) % span) + span) % span) - span / 2;
}

function SpecimenPlateImage({
  cluster,
  artwork,
  className = '',
}: {
  cluster: ClientCluster;
  artwork: ArtworkItem;
  className?: string;
}) {
  const [src, setSrc] = useState<string>('');

  useEffect(() => {
    setSrc(createArtworkDataUrl(cluster, artwork));
  }, [cluster, artwork]);

  if (!src) {
    return (
      <div
        className={`aspect-[960/680] w-full animate-pulse border border-white/10 bg-zinc-900 ${className}`}
      />
    );
  }

  return (
    <img
      src={src}
      alt={`${cluster.client} — ${artwork.label}`}
      loading="lazy"
      className={`aspect-[960/680] w-full border border-white/15 object-cover ${className}`}
    />
  );
}

export default function InfiniteArtboardPage() {
  const [viewMode, setViewMode] = useState<'canvas' | 'grid'>('canvas');
  const [nearestCluster, setNearestCluster] = useState<ClientCluster>(CLIENT_CLUSTERS[0]);
  const [activeCluster, setActiveCluster] = useState<ClientCluster | null>(null);
  const [coords, setCoords] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [disciplineFilter, setDisciplineFilter] = useState<string>('ALL');
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  const cameraStateRef = useRef({
    targetX: 0,
    targetY: 0,
    currentX: 0,
    currentY: 0,
  });

  const disciplines = useMemo(
    () => ['ALL', ...Array.from(new Set(CLIENT_CLUSTERS.map((c) => c.discipline)))],
    []
  );

  const filteredClusters = useMemo(
    () =>
      disciplineFilter === 'ALL'
        ? CLIENT_CLUSTERS
        : CLIENT_CLUSTERS.filter((c) => c.discipline === disciplineFilter),
    [disciplineFilter]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveCluster(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const jumpToCluster = (cluster: ClientCluster) => {
    if (viewMode !== 'canvas') setViewMode('canvas');
    const dx = wrapCoord(cluster.clusterX - cameraStateRef.current.currentX, WORLD_W);
    const dy = wrapCoord(cluster.clusterY - cameraStateRef.current.currentY, WORLD_H);
    gsap.to(cameraStateRef.current, {
      targetX: cameraStateRef.current.currentX + dx,
      targetY: cameraStateRef.current.currentY + dy,
      duration: 0.9,
      ease: 'power3.out',
    });
    setNearestCluster(cluster);
  };

  const copySwatch = (hex: string) => {
    navigator.clipboard?.writeText(hex);
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(null), 1400);
  };

  return (
    <main
      className={`relative w-screen bg-[#060709] font-sans text-[#f2efe9] ${
        viewMode === 'canvas' ? 'h-screen overflow-hidden select-none' : 'min-h-screen overflow-x-hidden'
      }`}
    >
      {/* Top Floating HUD */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between px-5 py-5 sm:px-9 sm:py-6">
        <div className="pointer-events-auto flex items-center gap-3.5">
          <a
            href="https://obsidiansix.com/"
            target="_blank"
            rel="noreferrer"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-black/60 font-mono text-[11px] font-bold tracking-wider text-tealGlow backdrop-blur-md transition hover:border-tealGlow"
          >
            06
          </a>
          <div className="hidden sm:block">
            <p className="font-mono text-[11px] tracking-[0.16em] text-white">OBSIDIAN SIX</p>
            <p className="font-mono text-[9px] tracking-[0.14em] text-zinc-400">
              GRAPHIC DESIGN · INFINITE ARTBOARD
            </p>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2.5">
          {/* Accessible Canvas / Grid View Toggle */}
          <div
            role="group"
            aria-label="Portfolio view mode"
            className="flex items-center rounded-full border border-white/20 bg-black/65 p-1 font-mono text-[10px] tracking-[0.1em] backdrop-blur-md"
          >
            <button
              type="button"
              onClick={() => setViewMode('canvas')}
              className={`rounded-full px-3.5 py-1.5 transition ${
                viewMode === 'canvas'
                  ? 'bg-tealGlow font-bold text-black'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              CANVAS
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`rounded-full px-3.5 py-1.5 transition ${
                viewMode === 'grid'
                  ? 'bg-tealGlow font-bold text-black'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              GRID VIEW
            </button>
          </div>

          <a
            href="mailto:info@obsidiansix.com"
            className="hidden rounded-full border border-white/20 bg-black/65 px-4 py-2 font-mono text-[10px] tracking-[0.12em] text-zinc-200 backdrop-blur-md transition hover:border-tealGlow hover:text-tealGlow md:inline-block"
          >
            INFO@OBSIDIANSIX.COM
          </a>
        </div>
      </header>

      {/* Primary View: Three.js WebGL Infinite Draggable Artboard */}
      {viewMode === 'canvas' && (
        <>
          <InfiniteArtboardCanvas
            clusters={CLIENT_CLUSTERS}
            cameraStateRef={cameraStateRef}
            onSelectCluster={(cluster) => setActiveCluster(cluster)}
            onNearestClusterChange={setNearestCluster}
            onCoordsChange={(x, y) => setCoords({ x, y })}
          />

          {/* Bottom Floating HUD: Client Jump Pills & Live Coordinates */}
          <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center gap-3 px-4 pb-5 sm:pb-6">
            <div className="pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto rounded-full border border-white/15 bg-black/70 px-2.5 py-1.5 backdrop-blur-xl">
              {CLIENT_CLUSTERS.map((cluster) => {
                const isActive = nearestCluster.id === cluster.id;
                return (
                  <button
                    key={cluster.id}
                    type="button"
                    onClick={() => jumpToCluster(cluster)}
                    className={`shrink-0 rounded-full px-3 py-1 font-mono text-[10px] tracking-[0.08em] transition ${
                      isActive
                        ? 'bg-white/15 text-tealGlow ring-1 ring-tealGlow/40'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {cluster.index} {cluster.client.toUpperCase()}
                  </button>
                );
              })}
            </div>

            <div className="flex w-full max-w-5xl items-center justify-between px-2 font-mono text-[9px] tracking-[0.16em] text-zinc-400">
              <span>
                ACTIVE: <strong className="text-zinc-200">{nearestCluster.client.toUpperCase()}</strong>
              </span>
              <span className="hidden sm:inline">DRAG, FLICK OR SCROLL TO PAN · CLICK ARTWORK TO INSPECT</span>
              <span>
                XY [{coords.x}, {coords.y}]
              </span>
            </div>
          </footer>
        </>
      )}

      {/* Accessible Grid View Fallback / Quick Scan */}
      {viewMode === 'grid' && (
        <section
          aria-label="Graphic design client grid"
          className="mx-auto max-w-7xl px-5 pb-20 pt-28 sm:px-9"
        >
          <div className="mb-10 flex flex-col justify-between gap-6 border-b border-white/10 pb-8 md:flex-row md:items-end">
            <div>
              <p className="mb-2 font-mono text-[10px] tracking-[0.18em] text-tealGlow">
                OBSIDIAN SIX · SELECTED WORK
              </p>
              <h1 className="text-4xl font-light tracking-tight text-white sm:text-6xl">
                GRAPHIC IDENTITY &amp; CAMPAIGNS
              </h1>
            </div>
            <div className="flex flex-wrap gap-2">
              {disciplines.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDisciplineFilter(d)}
                  className={`rounded-full border px-3.5 py-1.5 font-mono text-[10px] tracking-[0.1em] transition ${
                    disciplineFilter === d
                      ? 'border-tealGlow bg-tealGlow/15 text-tealGlow'
                      : 'border-white/15 text-zinc-400 hover:border-white/35 hover:text-white'
                  }`}
                >
                  {d.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
            {filteredClusters.map((cluster) => (
              <article
                key={cluster.id}
                onClick={() => setActiveCluster(cluster)}
                className="group cursor-pointer rounded-2xl border border-white/10 bg-zinc-950/80 p-4 transition hover:border-tealGlow/50"
              >
                <div className="overflow-hidden rounded-xl">
                  <SpecimenPlateImage
                    cluster={cluster}
                    artwork={cluster.artworks[0]}
                    className="transition duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="mt-4 flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[10px] tracking-[0.14em] text-tealGlow">
                      {cluster.index} · {cluster.discipline.toUpperCase()}
                    </p>
                    <h2 className="mt-1 text-xl font-normal text-white">{cluster.client}</h2>
                  </div>
                  <span className="font-mono text-[10px] text-zinc-500">{cluster.year}</span>
                </div>
                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-zinc-400">
                  {cluster.summary}
                </p>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Focus Zoom Case-Study Specimen Drawer */}
      {activeCluster && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${activeCluster.client} case study`}
          onClick={() => setActiveCluster(null)}
          className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="h-full w-full max-w-2xl overflow-y-auto border-l border-white/15 bg-[#090b0e] p-6 sm:p-9"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-5">
              <span className="font-mono text-[11px] tracking-[0.16em] text-tealGlow">
                {activeCluster.index} / {activeCluster.discipline.toUpperCase()} · {activeCluster.year}
              </span>
              <button
                type="button"
                onClick={() => setActiveCluster(null)}
                className="rounded-full border border-white/20 px-4 py-1.5 font-mono text-[10px] tracking-[0.12em] text-zinc-200 transition hover:border-tealGlow hover:text-tealGlow"
              >
                ESC / CLOSE
              </button>
            </div>

            <h2 className="mt-6 text-3xl font-light tracking-tight text-white sm:text-5xl">
              {activeCluster.client}
            </h2>
            <p className="mt-2 font-mono text-xs tracking-[0.08em] text-zinc-400">
              {activeCluster.industry}
            </p>
            <p className="mt-4 text-sm leading-relaxed text-zinc-300">{activeCluster.summary}</p>

            {/* Color Swatches (Click to copy HEX) */}
            <div className="mt-7">
              <p className="mb-3 font-mono text-[10px] tracking-[0.16em] text-zinc-400">
                COLOR SYSTEM (CLICK TO COPY HEX)
              </p>
              <div className="grid grid-cols-3 gap-3">
                {activeCluster.swatches.map((sw) => (
                  <button
                    key={sw.hex}
                    type="button"
                    onClick={() => copySwatch(sw.hex)}
                    className="rounded-xl border border-white/10 bg-black/50 p-2.5 text-left transition hover:border-white/35"
                  >
                    <div
                      className="mb-2.5 h-10 w-full rounded-lg border border-white/15"
                      style={{ backgroundColor: sw.hex }}
                    />
                    <p className="text-xs font-medium text-white">{sw.name}</p>
                    <p className="font-mono text-[10px] text-tealGlow">
                      {copiedHex === sw.hex ? 'COPIED!' : sw.hex}
                    </p>
                    <p className="font-mono text-[9px] text-zinc-500">CMYK {sw.cmyk}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Typography Pairing */}
            <div className="mt-7 rounded-xl border border-white/10 bg-black/40 p-4">
              <p className="mb-1.5 font-mono text-[10px] tracking-[0.16em] text-zinc-400">
                TYPOGRAPHY PAIRING
              </p>
              <p className="text-lg text-white">
                {activeCluster.typefaces[0]}{' '}
                <span className="text-zinc-500">/</span>{' '}
                <span className="font-mono text-sm text-tealGlow">{activeCluster.typefaces[1]}</span>
              </p>
            </div>

            {/* Client Artworks */}
            <div className="mt-7 space-y-5">
              <p className="font-mono text-[10px] tracking-[0.16em] text-zinc-400">
                DELIVERABLE SPECIMENS ({activeCluster.artworks.length})
              </p>
              {activeCluster.artworks.map((art) => (
                <div key={art.id} className="space-y-2">
                  <SpecimenPlateImage cluster={activeCluster} artwork={art} className="rounded-xl" />
                  <p className="font-mono text-[10px] tracking-[0.12em] text-zinc-400">
                    {art.label}
                  </p>
                </div>
              ))}
            </div>

            {/* Measurable Outcome */}
            <div className="mt-8 border-t border-white/10 pt-5">
              <p className="font-mono text-[10px] tracking-[0.16em] text-tealGlow">OUTCOME</p>
              <p className="mt-1.5 text-sm text-zinc-200">{activeCluster.outcome}</p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
