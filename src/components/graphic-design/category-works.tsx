'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import RevealText from '@/components/common/reveal-text';
import WorksGallery3D, { type WorkGalleryItem } from '@/components/graphic-design/works-gallery-3d';
import type { ClientCluster } from '@/lib/graphic-design-projects';
import BusinessCardStudio from '@/components/graphic-design/business-card-studio';
import CarouselStoryStrip from '@/components/graphic-design/carousel-story-strip';
import PrintBoard from '@/components/graphic-design/print-board';
import AdField from '@/components/graphic-design/ad-field/ad-field';
import FestiveCalendar from '@/components/graphic-design/festive-calendar';
import ImageDeck from '@/components/graphic-design/image-deck';
import MemeChat from '@/components/graphic-design/meme-chat';
import MotionStories from '@/components/graphic-design/motion-stories';
import ScrollDriftWall from '@/components/graphic-design/scroll-drift-wall';
import { BUSINESS_CARDS, CAROUSEL_SETS } from '@/lib/graphic-design-showcase';

const BUSINESS_CARD_COUNT = BUSINESS_CARDS.length;

type Props = {
  cluster: ClientCluster;
  position: number;
  total: number;
  paused: boolean;
  onSelect: (item: WorkGalleryItem) => void;
};

// Same formula as the gallery's own track, so the placeholder never shifts the page
const trackHeight = (count: number) => `calc(100svh + ${Math.max(1, count) * 40}vh)`;

/** Categories whose format needs its own presentation instead of the 3D depth gallery */
const DEDICATED: Record<string, (onSelect: Props['onSelect']) => ReactNode> = {
  'business-cards': () => <BusinessCardStudio />,
  carousels: (onSelect) => <CarouselStoryStrip onSelect={onSelect} />,
  'web-print': (onSelect) => <PrintBoard onSelect={onSelect} />,
  'ad-creatives': (onSelect) => <AdField onSelect={onSelect} />,
  'festive-creatives': (onSelect) => <FestiveCalendar onSelect={onSelect} />,
  'image-creatives': (onSelect) => <ImageDeck onSelect={onSelect} />,
  memes: (onSelect) => <MemeChat onSelect={onSelect} />,
  'graphic-motions': (onSelect) => <MotionStories onSelect={onSelect} />,
  'graphic-k': (onSelect) => <ScrollDriftWall onSelect={onSelect} />,
  // Posters keep the 3D depth gallery: an exhibition walk-through suits single large-format pieces
};

/**
 * One full Works experience per category: a title block with the category's counts,
 * then its own pinned 3D gallery that scrolls through every image, GIF and video in it.
 * The WebGL scene is only mounted while the section is near the viewport.
 */
export default function CategoryWorks({ cluster, position, total, paused, onSelect }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(position === 0);

  const items = cluster.artworks.map((artwork) => ({ cluster, artwork }));
  const motion = cluster.artworks.filter((a) => a.mediaType === 'video' || a.mediaType === 'gif').length;
  const docs = cluster.artworks.filter((a) => a.mediaType === 'pdf').length;
  const stills = cluster.artworks.length - motion - docs;
  const dedicated = DEDICATED[cluster.id];

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: '100% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const stats = cluster.id === 'business-cards'
    ? [{ label: 'Cards', value: BUSINESS_CARD_COUNT }]
    : cluster.id === 'carousels'
      ? [{ label: 'Posts', value: CAROUSEL_SETS.length }, { label: 'Slides', value: cluster.artworks.length }]
      : [
    { label: 'Total', value: cluster.artworks.length },
    ...(stills ? [{ label: 'Images', value: stills }] : []),
    ...(motion ? [{ label: 'Motion', value: motion }] : []),
    ...(docs ? [{ label: 'PDF', value: docs }] : []),
      ];

  return (
    <div id={`work-${cluster.id}`} className="scroll-mt-10">
      <div className="mb-10 mt-16 flex flex-col justify-between gap-8 lg:mb-14 lg:mt-24 lg:flex-row lg:items-end">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-white/55">
            ({String(position + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}) · {cluster.discipline}
          </p>
          <RevealText
            as="h3"
            mode="chars"
            duration={0.9}
            stagger={0.04}
            className="mt-3 font-display text-[11vw] font-black uppercase leading-[0.9] tracking-[-0.04em] text-white sm:text-[7vw] lg:text-[5.6vw]"
          >
            {cluster.client}
          </RevealText>
        </div>
        <dl className="flex gap-3">
          {stats.map((s) => (
            <div key={s.label} className="min-w-[5.5rem] rounded-2xl border border-white/15 px-4 py-3">
              <dd className="font-display text-3xl font-black leading-none text-white">{String(s.value).padStart(2, '0')}</dd>
              <dt className="mt-2 font-mono text-[9px] uppercase tracking-[0.16em] text-white/55">{s.label}</dt>
            </div>
          ))}
        </dl>
      </div>

      {dedicated ? (
        <div className="pb-8 lg:pb-12">{dedicated(onSelect)}</div>
      ) : (
      <div ref={wrapRef} className="-mx-5 sm:-mx-10" style={{ minHeight: trackHeight(items.length) }}>
        {near && <WorksGallery3D
            items={items}
            paused={paused}
            onSelect={onSelect}
            sectionLabel={`(${String(position + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}) · ${items.length} works`}
            sectionTitle={cluster.client}
          />}
      </div>
      )}
    </div>
  );
}
