// Category-specific presentation data for the Graphic Design Works section.
// Everything here points at the real files in /public/graphic-design-portfolio; nothing is invented.
import { WORK_CLUSTERS } from '@/lib/graphic-design-works';
import type { ArtworkItem, ClientCluster } from '@/lib/graphic-design-projects';

const cluster = (id: string): ClientCluster => {
  const c = WORK_CLUSTERS.find((x) => x.id === id);
  if (!c) throw new Error(`Missing work cluster: ${id}`);
  return c;
};

/* ───────────── Business cards ───────────── */

export type CardFaces = { name: string; front: string; back?: string };

export type BusinessCard = {
  id: string;
  client: string;
  /** width / height of the printed card */
  ratio: number;
  editions: CardFaces[];
};

const face = (f: string) => `/graphic-design-portfolio/business-cards/faces/${f}.webp`;

// Fronts and backs come from the original print PDFs; Obsidian Six's pair is cut from its own mockup.
export const BUSINESS_CARDS: BusinessCard[] = [
  { id: 'obsidian-six', client: 'Obsidian Six', ratio: 661 / 379, editions: [{ name: 'Standard', front: face('003-front'), back: face('003-back') }] },
  { id: 'bhopal-inn', client: 'Bhopal Inn by Tenonten Stays', ratio: 1200 / 686, editions: [{ name: 'Standard', front: face('001-p1'), back: face('001-p2') }] },
  {
    id: 'euro-future',
    client: 'Euro Future Educational Consulting',
    ratio: 1200 / 686,
    editions: [
      { name: 'Light', front: face('002-p1'), back: face('002-p2') },
      { name: 'Dark', front: face('002-p3'), back: face('002-p4') },
    ],
  },
  { id: 'rez-my-tour', client: 'Rez My Tour', ratio: 1200 / 686, editions: [{ name: 'Standard', front: face('004-p1'), back: face('004-p2') }] },
  { id: 'altus', client: 'Altus Capitals', ratio: 1200 / 707, editions: [{ name: 'Standard', front: face('005-p2'), back: face('005-p1') }] },
  { id: 'true-value', client: 'True Value Ventures', ratio: 1200 / 686, editions: [{ name: 'Standard', front: face('006-p2'), back: face('006-p1') }] },
];

/* ───────────── Instagram carousels ───────────── */

export type CarouselSlide = { artwork: ArtworkItem; w: number; h: number };

export type CarouselSet = {
  id: string;
  client: string;
  title: string;
  /** Slides designed to flow into each other: shown edge to edge with no gutter */
  seamless: boolean;
  /** One wide file that already holds every slide side by side */
  panorama?: boolean;
  slides: CarouselSlide[];
};

const carousels = cluster('carousels');
const slide = (n: number, w = 1280, h = 1600): CarouselSlide => {
  const id = `carousels-${String(n).padStart(3, '0')}`;
  const artwork = carousels.artworks.find((a) => a.id === id);
  if (!artwork) throw new Error(`Missing carousel slide: ${id}`);
  return { artwork, w, h };
};
const run = (from: number, to: number, w?: number, h?: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => slide(from + i, w, h));

export const CAROUSEL_CLUSTER = carousels;

export const CAROUSEL_SETS: CarouselSet[] = [
  { id: 'obs-tools', client: 'Obsidian Six', title: 'Top 5 free tools every business should use', seamless: true, slides: run(10, 16) },
  { id: 'ab-ecommerce', client: 'AB Capital', title: 'Your e-commerce business in the UAE', seamless: true, panorama: true, slides: [slide(2, 1600, 304)] },
  { id: 'obs-mistakes', client: 'Obsidian Six', title: '5 digital marketing mistakes small businesses make', seamless: true, slides: run(22, 28) },
  { id: 'ab-dubai', client: 'AB Capital', title: 'Thinking of starting a business in Dubai?', seamless: true, panorama: true, slides: [slide(7, 1600, 426)] },
  { id: 'ruzo', client: 'Ruzo Green', title: 'Energy meets innovation', seamless: false, slides: run(29, 33) },
  { id: 'shim-cmat', client: 'SHIM', title: 'CMAT 2027: your roadmap to MBA admissions', seamless: true, panorama: true, slides: [slide(4, 1600, 304)] },
  { id: 'obs-ngo', client: 'Obsidian Six', title: 'Case study: a US-based NGO’s digital presence', seamless: false, slides: run(17, 21) },
  { id: 'edu-case', client: 'Obsidian Six', title: 'Case study: an educational institute’s digital presence', seamless: false, slides: run(34, 38) },
  { id: 'shim-case', client: 'SHIM', title: 'Case study: transforming a digital presence', seamless: false, slides: run(39, 42) },
  { id: 'shim-billionaires', client: 'SHIM', title: 'India’s billionaires you’ve never heard of', seamless: false, slides: run(43, 45) },
  { id: 'shim-brands', client: 'SHIM', title: 'Brands you think are Indian', seamless: false, slides: run(46, 48) },
  { id: 'ab-foundation', client: 'AB Capital', title: 'You build the vision, we build the UAE foundation', seamless: true, panorama: true, slides: [slide(3, 1600, 667)] },
  { id: 'ab-ceo', client: 'AB Capital', title: 'Our CEO is on leave', seamless: true, panorama: true, slides: [slide(1, 1600, 355)] },
  { id: 'ab-support', client: 'AB Capital', title: 'Every business needs expert support', seamless: false, slides: run(8, 9, 1080, 1440) },
  { id: 'shim-placement', client: 'SHIM', title: 'Placements @SHIM, by industry', seamless: false, slides: run(49, 55) },
  { id: 'tots-stay', client: 'Tots Stay', title: 'Forest vibes + city escape', seamless: false, slides: run(56, 64) },
  { id: 'expo', client: 'Expo', title: 'India’s biggest expo', seamless: false, slides: run(5, 6, 1200, 1200) },
];

/* ───────────── Web & print ───────────── */

export type PrintPiece = {
  artwork: ArtworkItem;
  client: string;
  format: string;
  /** web: browser frame; print: pinned paper proof; billboard: an outdoor hoarding in a city scene */
  medium: 'web' | 'print' | 'billboard';
  w: number;
  h: number;
  /** desktop columns on the 12-column board */
  span: 2 | 3 | 4 | 6 | 8 | 9;
  /** billboard only: which billboard photo the design is installed on */
  scene?: 'overpass' | 'frame-angled' | 'frame-front' | 'street';
};

const webPrint = cluster('web-print');
const piece = (
  n: number,
  client: string,
  format: string,
  medium: PrintPiece['medium'],
  w: number,
  h: number,
  span: PrintPiece['span'],
  scene?: PrintPiece['scene']
): PrintPiece => {
  const id = `web-print-${String(n).padStart(3, '0')}`;
  const artwork = webPrint.artworks.find((a) => a.id === id);
  if (!artwork) throw new Error(`Missing web & print piece: ${id}`);
  return { artwork, client, format, medium, w, h, span, scene };
};

export const PRINT_CLUSTER = webPrint;

// Ordered in rows that each fill the 12-column board on desktop (span = desktop columns)
export const PRINT_PIECES: PrintPiece[] = [
  piece(1, 'AB Capital', 'Web banner', 'web', 1343, 703, 6),
  piece(3, 'Bhopal Inn', 'Poster', 'print', 1128, 1600, 3),
  piece(2, 'Bhopal Inn', 'Poster', 'print', 1280, 1600, 3),
  piece(4, 'Business Expo, Khopoli', 'Facebook cover', 'billboard', 851, 315, 8, 'overpass'),
  piece(12, 'Euro Future Consulting', 'Web banner', 'web', 640, 360, 4),
  piece(6, 'SHIM', 'Sponsor board', 'billboard', 1600, 960, 6, 'frame-angled'),
  piece(11, 'Tathyabaan', 'Standee', 'billboard', 667, 1600, 3, 'street'),
  piece(8, 'Pachmarhi Ayurveda', 'Product sticker', 'print', 709, 709, 3),
  piece(7, 'Pachmarhi Ayurveda', 'Festival banner', 'billboard', 1600, 528, 9, 'frame-front'),
  piece(9, 'SHIM', 'Event poster', 'print', 667, 823, 3),
  piece(5, 'Law college', 'Web banner', 'web', 1343, 703, 6),
  piece(10, 'SHIM', 'Admission banner', 'print', 1331, 796, 6),
];

/* ───────────── Shared lookup ───────────── */

const pick = (clusterId: string, n: number): ArtworkItem => {
  const id = `${clusterId}-${String(n).padStart(3, '0')}`;
  const a = cluster(clusterId).artworks.find((x) => x.id === id);
  if (!a) throw new Error(`Missing artwork: ${id}`);
  return a;
};

export type ShowcaseItem = { artwork: ArtworkItem; client: string; w: number; h: number };

/* ───────────── Ad creatives: shown as in-feed sponsored posts ───────────── */

export const AD_CLUSTER = cluster('ad-creatives');
const ad = (n: number, client: string, w = 1280, h = 1600): ShowcaseItem => ({ artwork: pick('ad-creatives', n), client, w, h });

// Clients read from the logos on each creative
export const AD_CREATIVES: ShowcaseItem[] = [
  ad(1, 'AB Capital', 1080, 1350),
  ad(12, 'Obsidian Six'),
  ad(7, 'Euro Future Consulting', 1080, 1350),
  ad(3, 'Hotel Bhopal Inn'),
  ad(16, 'SHIM'),
  ad(14, 'Pachmarhi Ayurveda'),
  ad(5, 'Chess classes'),
  ad(2, 'AB Capital', 1080, 1350),
  ad(13, 'Obsidian Six'),
  ad(18, 'Tenonten Stays'),
  ad(8, 'Euro Future Consulting', 1080, 1350),
  ad(22, 'SHIM'),
  ad(15, 'Pachmarhi Ayurveda'),
  ad(4, 'AB Capital'),
  ad(20, 'V Hotel India'),
  ad(9, 'Euro Future Consulting', 1080, 1350),
  ad(17, 'SHIM'),
  ad(6, 'Chess classes'),
  ad(19, 'Tenonten Stays'),
  ad(24, 'Business Expo', 1080, 1350),
  ad(10, 'Euro Future Consulting', 1080, 1350),
  ad(23, 'SHIM'),
  ad(21, 'Tenonten Stays'),
  ad(11, 'Maha Kumbh 2025'),
  ad(25, 'Raigad Business Expo', 1600, 1600),
];

/* ───────────── Festive creatives: a year of occasions ───────────── */

export const FESTIVE_CLUSTER = cluster('festive-creatives');

export type FestiveItem = ShowcaseItem & {
  occasion: string;
  /** Only where the date is printed on the artwork itself */
  date?: string;
};
const fest = (n: number, occasion: string, client: string, w: number, h: number, date?: string): FestiveItem => ({
  artwork: pick('festive-creatives', n), occasion, client, w, h, date,
});

// In calendar order. Dates are shown only where the creative prints one.
export const FESTIVE_TIMELINE: FestiveItem[] = [
  fest(4, 'New Year 2025', 'Hotel Shobha', 1080, 1080),
  fest(13, 'Tricolour stay offers', 'Hotel Shobha', 1080, 1080),
  fest(12, 'Women’s Day', 'SHIM', 1280, 1600, '8 March'),
  fest(9, 'Hindu New Year', 'SHIM', 1280, 1600, '30 March'),
  fest(8, 'Gudi Padwa', 'SHIM', 1280, 1600, '30 March'),
  fest(3, 'Eid Mubarak', 'AB Capital', 1280, 1600),
  fest(5, 'Eid Mubarak', 'Hotel Bhopal Inn', 1280, 1600),
  fest(6, 'Eid Mubarak', 'Rez My Tour', 1280, 1600),
  fest(10, 'Janmashtami', 'SHIM', 1080, 1350, '16 August'),
  fest(11, 'Women’s Equality Day', 'SHIM', 1080, 1350, '26 August'),
  fest(1, 'Ganesh Chaturthi', 'SHIM', 1280, 1600, '27 August'),
  fest(7, 'Merry Christmas', 'SHIM', 1080, 1080, '25 December'),
  fest(2, 'Christmas offers', 'Tenonten Stays', 1080, 1080),
];

/* ───────────── Image creatives, memes, motion, mixed ───────────── */

export const IMAGE_CLUSTER = cluster('image-creatives');
export const IMAGE_CREATIVES: ShowcaseItem[] = [
  { artwork: pick('image-creatives', 4), client: 'Obsidian Six', w: 1280, h: 1600 },
  { artwork: pick('image-creatives', 2), client: 'AB Capital', w: 1280, h: 1600 },
  { artwork: pick('image-creatives', 3), client: 'Bhavishya Metro', w: 1080, h: 1350 },
  { artwork: pick('image-creatives', 5), client: 'Obsidian Six', w: 1280, h: 1600 },
  { artwork: pick('image-creatives', 1), client: 'Athletic event', w: 1200, h: 1200 },
  { artwork: pick('image-creatives', 6), client: 'SHIM', w: 1200, h: 1200 },
];

export const MEME_CLUSTER = cluster('memes');
export const MEMES: ShowcaseItem[] = [1, 2, 3].map((n) => ({ artwork: pick('memes', n), client: 'AB Capital', w: 1280, h: 1600 }));

export const MOTION_CLUSTER = cluster('graphic-motions');
export type MotionItem = ShowcaseItem & { video: string; poster: string };
const motion = (n: number, client: string, w: number, h: number): MotionItem => {
  const artwork = pick('graphic-motions', n);
  return { artwork, client, w, h, video: artwork.mediaSrc ?? artwork.previewSrc ?? '', poster: artwork.fullSrc ?? '' };
};
export const MOTIONS: MotionItem[] = [
  motion(2, 'Obsidian Six', 900, 1600),
  motion(3, 'AB Capital', 900, 1600),
  motion(4, 'AB Capital', 900, 1600),
  motion(1, 'SHIM', 480, 600),
];

export const MIXED_CLUSTER = cluster('graphic-k');
export const MIXED_GRAPHICS: ShowcaseItem[] = Array.from({ length: 18 }, (_, i) => {
  const n = i + 1;
  const wide = n >= 16;
  return { artwork: pick('graphic-k', n), client: '', w: wide ? 1206 : 1080, h: wide ? 1596 : 1440 };
});
