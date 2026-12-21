// Sample content for the Social Media Organic page.
// Artwork is real client work from /public/graphic-design-portfolio; captions, handles and numbers are realistic test data.

export type OrganicPost = {
  id: string;
  src: string;
  client: string;
  handle: string;
  caption: string;
  type: 'Post' | 'Carousel' | 'Reel';
  likes: number;
  comments: number;
  saves: number;
  /** Real view count (profile screenshots): shown instead of likes / comments / saves */
  views?: string;
  /** Image width / height when it is not 3:4; the helix crops it to fill the card */
  aspect?: number;
};

export const POSTS: OrganicPost[] = [
  {
    id: 'sp-swizzels',
    src: '/graphic-design-portfolio/graphic-k/005.webp',
    client: 'Star Pacific UK',
    handle: '@starpacificuk',
    caption: 'Ramadan Kareem from all of us 🌙 Swizzels favourites, now stocked for iftar tables across the UK.',
    type: 'Carousel',
    likes: 4820,
    comments: 212,
    saves: 960,
  },
  {
    id: 'ef-study',
    src: '/graphic-design-portfolio/graphic-k/013.webp',
    client: 'Euro Future Consulting',
    handle: '@eurofuture.consulting',
    caption: 'Study in Europe without the guesswork. 5 countries, 120+ universities and one free counselling call.',
    type: 'Post',
    likes: 3140,
    comments: 486,
    saves: 1720,
  },
  {
    id: 'shim-mba',
    src: '/graphic-design-portfolio/graphic-k/004.webp',
    client: 'SHIM Institute',
    handle: '@shim.institute',
    caption: 'Admissions open for MBA 2026–27 🎓 Live projects, industry mentors and full placement support. Link in bio.',
    type: 'Reel',
    likes: 6210,
    comments: 344,
    saves: 1180,
  },
  {
    id: 'abc-upi',
    src: '/graphic-design-portfolio/graphic-k/008.webp',
    client: 'AB Capital UAE',
    handle: '@abcapital.uae',
    caption: 'Pay in rupees, spend in dirhams. UPI now works across the UAE 🇦🇪🇮🇳 Save this before your next trip.',
    type: 'Carousel',
    likes: 2890,
    comments: 157,
    saves: 2040,
  },
  {
    id: 'sp-maoam',
    src: '/graphic-design-portfolio/graphic-k/006.webp',
    client: 'Star Pacific UK',
    handle: '@starpacificuk',
    caption: 'Maoam turns 25 🎉 Tag a friend for a chance to win a year of chews. Entries close Sunday.',
    type: 'Reel',
    likes: 9480,
    comments: 2311,
    saves: 640,
  },
  {
    id: 'rmt-republic',
    src: '/graphic-design-portfolio/graphic-k/011.webp',
    client: 'Rez My Tour',
    handle: '@rezmytour',
    caption: 'Celebrating Republic Day from Dubai 🇮🇳 Jai Hind to every Indian far from home.',
    type: 'Post',
    likes: 5370,
    comments: 268,
    saves: 410,
  },
  {
    id: 'pio-5factors',
    src: '/graphic-design-portfolio/graphic-k/012.webp',
    client: 'Pioneer Metal Panel',
    handle: '@pioneermetalpanel',
    caption: '5 things to check before you choose an ACP panel. Save this for your next site visit 🏗️',
    type: 'Carousel',
    likes: 1960,
    comments: 98,
    saves: 1390,
  },
  {
    id: 'ef-findway',
    src: '/graphic-design-portfolio/graphic-k/015.webp',
    client: 'Euro Future Consulting',
    handle: '@eurofuture.consulting',
    caption: 'Germany, France or Ireland? Our quick guide to picking the right intake. Bookmark it 📌',
    type: 'Carousel',
    likes: 2760,
    comments: 392,
    saves: 1910,
  },
  {
    id: 'shim-cricket',
    src: '/graphic-design-portfolio/graphic-k/010.webp',
    client: 'SHIM Institute',
    handle: '@shim.institute',
    caption: 'Every boundary breaks one more barrier 🏏 Celebrating the women who changed the game.',
    type: 'Post',
    likes: 7120,
    comments: 503,
    saves: 880,
  },
  {
    id: 'sp-pepsi',
    src: '/graphic-design-portfolio/graphic-k/007.webp',
    client: 'Star Pacific UK',
    handle: '@starpacificuk',
    caption: 'Pepsi Max Tropical has landed 🍍 Zero sugar, full flavour. In stock now at your local cash & carry.',
    type: 'Reel',
    likes: 8030,
    comments: 621,
    saves: 730,
  },
  {
    id: 'ef-gateway',
    src: '/graphic-design-portfolio/graphic-k/014.webp',
    client: 'Euro Future Consulting',
    handle: '@eurofuture.consulting',
    caption: 'Your Schengen tourist visa, handled end to end ✈️ Documents, appointment and follow-up.',
    type: 'Post',
    likes: 2240,
    comments: 274,
    saves: 1060,
  },
  {
    id: 'sp-petcare',
    src: '/graphic-design-portfolio/graphic-k/009.webp',
    client: 'Star Pacific UK',
    handle: '@starpacificuk',
    caption: 'Everything your pets need, under one roof. Swipe through the new Pet Care Essentials range →',
    type: 'Carousel',
    likes: 3580,
    comments: 189,
    saves: 1270,
  },
];

// Real view counts, screenshotted from Tathya Baan's profile. Mixed into the helix near the front.
const PROOF = { client: 'Tathya Baan', handle: '@tathyabaanofficial', type: 'Reel' as const, likes: 0, comments: 0, saves: 0, aspect: 403 / 706 };
export const HELIX_POSTS: OrganicPost[] = (() => {
  const list = [...POSTS];
  list.splice(1, 0, { ...PROOF, id: 'tathya-flag-views', src: '/social-media/tathya-flag-views.jpg', views: '8.3M', caption: 'सही समय पर लहराते हुए भारतीय ध्वज 🇮🇳 Organic reel, ₹0 on ads.' });
  list.splice(4, 0, { ...PROOF, id: 'tathya-vishwaguru-views', src: '/social-media/tathya-vishwaguru-views.jpg', views: '1.2M', caption: 'भारत बन रहा है विश्व गुरु. Organic reel, ₹0 on ads.' });
  return list;
})();

export const postAt = (i: number) => POSTS[((i % POSTS.length) + POSTS.length) % POSTS.length];

export const CLIENTS = [
  'Star Pacific UK',
  'Euro Future Consulting',
  'SHIM Institute',
  'AB Capital UAE',
  'Rez My Tour',
  'Pioneer Metal Panel',
];

export const THREADS = [
  { handle: '@eurofuture.consulting', text: 'Most students pick a country first. Pick the course first, the country follows. 🧵' },
  { handle: '@abcapital.uae', text: 'UPI in the UAE, explained in 30 seconds. No forex card needed.' },
  { handle: '@shim.institute', text: 'What our MBA class of 2025 wishes they knew on day one 👇' },
];

export const formatCount = (n: number) =>
  n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '')}k` : String(Math.round(n));

// Resized copy from Next's image optimizer: small tiles must not decode / downscale the 1080×1440 originals
export const thumb = (src: string, w: 256 | 384 | 640 = 384) => `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=72`;
