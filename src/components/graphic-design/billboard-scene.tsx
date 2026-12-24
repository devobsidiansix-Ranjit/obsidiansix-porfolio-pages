'use client';

import { useEffect, useRef, useState } from 'react';
import type { PrintPiece } from '@/lib/graphic-design-showcase';

type Pt = [number, number];

type BillboardPhoto = {
  src: string;
  /** native size of the photo, px */
  w: number;
  h: number;
  /** board face corners in photo px: top-left, top-right, bottom-right, bottom-left */
  quad: [Pt, Pt, Pt, Pt];
  /** multiply: a white board, so the photo's shadows and light fall over the artwork */
  blend: 'multiply' | 'normal';
  /** part of the photo to show, photo px; defaults to the whole photo */
  crop?: { x: number; y: number; w: number; h: number };
};

// Free-licence photos from Pexels (pexels.com/license), saved in /public/graphic-design-portfolio/billboards
const DIR = '/graphic-design-portfolio/billboards';
const PHOTOS: Record<NonNullable<PrintPiece['scene']>, BillboardPhoto> = {
  overpass: {
    src: `${DIR}/overpass.webp`,
    w: 1600,
    h: 900,
    quad: [[850, 288], [1580, 183], [1580, 544], [850, 591]],
    blend: 'multiply',
  },
  'frame-angled': {
    src: `${DIR}/frame-angled.webp`,
    w: 1600,
    h: 1067,
    quad: [[300, 343], [1356, 199], [1358, 683], [268, 752]],
    blend: 'normal',
  },
  'frame-front': {
    src: `${DIR}/frame-front.webp`,
    w: 1600,
    h: 1067,
    quad: [[238, 282], [1385, 256], [1424, 662], [160, 664]],
    blend: 'normal',
  },
  street: {
    src: `${DIR}/street-lightbox.webp`,
    w: 1600,
    h: 1067,
    quad: [[826, 193], [1201, 193], [1201, 767], [826, 767]],
    blend: 'multiply',
    crop: { x: 560, y: 0, w: 900, h: 1067 },
  },
};

/**
 * CSS matrix3d that maps a W×H box (origin top-left) onto a quadrilateral.
 * Square-to-quad projective mapping (Heckbert), scaled to the box size.
 */
function quadMatrix(W: number, H: number, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]: BillboardPhoto['quad']) {
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  let g = 0, h = 0;
  if (dx3 !== 0 || dy3 !== 0) {
    const det = dx1 * dy2 - dx2 * dy1;
    g = (dx3 * dy2 - dx2 * dy3) / det;
    h = (dx1 * dy3 - dx3 * dy1) / det;
  }
  const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, c = x0;
  const d = y1 - y0 + g * y1, e = y3 - y0 + h * y3, f = y0;
  return `matrix3d(${a / W},${d / W},0,${g / W},${b / H},${e / H},0,${h / H},0,0,1,0,${c},${f},0,1)`;
}

const dist = ([ax, ay]: Pt, [bx, by]: Pt) => Math.hypot(bx - ax, by - ay);

/**
 * The artwork installed on a real billboard photo. The design is warped onto the board face in
 * perspective; where the design's shape differs from the board, a blurred copy of it fills the rest.
 */
export default function BillboardScene({ piece, onOpen }: { piece: PrintPiece; onOpen: () => void }) {
  const photo = PHOTOS[piece.scene ?? 'overpass'];
  const crop = photo.crop ?? { x: 0, y: 0, w: photo.w, h: photo.h };
  const src = piece.artwork.fullSrc ?? piece.artwork.imageSrc;

  const boxRef = useRef<HTMLButtonElement>(null);
  const [scale, setScale] = useState(0);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / crop.w));
    ro.observe(el);
    return () => ro.disconnect();
  }, [crop.w]);

  // the board's own proportions, so the plane is drawn at the right shape before the warp
  const [tl, tr, br, bl] = photo.quad;
  const PW = 1000;
  const PH = PW / ((dist(tl, tr) + dist(bl, br)) / (dist(tl, bl) + dist(tr, br)));

  return (
    <button
      ref={boxRef}
      type="button"
      onClick={onOpen}
      aria-label={`Open ${piece.client} ${piece.format} full size`}
      className="group relative block w-full cursor-zoom-in overflow-hidden rounded-[10px] bg-[#d9d9d9] shadow-[0_1px_2px_rgba(0,0,0,0.1),0_22px_44px_-20px_rgba(10,12,40,0.5)] ring-1 ring-black/10"
      style={{ aspectRatio: `${crop.w} / ${crop.h}` }}
    >
      <div
        className="absolute left-0 top-0 origin-top-left transition-opacity duration-500"
        style={{
          width: photo.w,
          height: photo.h,
          transform: `scale(${scale}) translate(${-crop.x}px, ${-crop.y}px)`,
          opacity: scale ? 1 : 0,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.src} alt="" draggable={false} className="absolute inset-0 h-full w-full" />
        <div
          className="absolute left-0 top-0 origin-top-left overflow-hidden"
          style={{
            width: PW,
            height: PH,
            transform: quadMatrix(PW, PH, photo.quad),
            mixBlendMode: photo.blend === 'multiply' ? 'multiply' : undefined,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" aria-hidden="true" draggable={false} className="absolute inset-0 h-full w-full scale-110 object-cover blur-2xl" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={`${piece.client}, ${piece.format}, shown on a billboard`}
            loading="lazy"
            draggable={false}
            className="relative h-full w-full object-contain"
          />
          {photo.blend === 'normal' && (
            // daylight falling across a printed vinyl
            <span
              aria-hidden="true"
              className="absolute inset-0 bg-[linear-gradient(170deg,rgba(255,255,255,0.12),transparent_45%,rgba(0,20,60,0.14))]"
            />
          )}
        </div>
      </div>
    </button>
  );
}
