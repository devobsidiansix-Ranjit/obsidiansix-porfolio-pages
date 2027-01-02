// Real branding work from the shared "branding" Drive folder, exported to public/branding.
// Every image has a large version (name.webp) and a small one for walls and strips (name-s.webp).

export const img = (name: string) => `/branding/${name}.webp`;
export const thumb = (name: string) => `/branding/${name}-s.webp`;

export type Piece = { src: string; label: string };
export type OpenReader = (title: string, pieces: Piece[], start?: number) => void;

// ---------- One client, eight deliverables ----------
export const KIT = [
  { id: 'logo', title: 'Logo', body: 'A folded W with one blue facet. Supplied in full colour, black, white and icon-only versions.' },
  { id: 'kit', title: 'Digital branding kit', body: 'Twelve pages that hold the logo, its variations, colours, fonts and every application in one file.' },
  { id: 'card', title: 'Visiting card', body: 'Black front, white back, and a QR code that saves the contact. Supplied print-ready.' },
  { id: 'mockup', title: 'Mockups', body: 'The logo on walls, signage and paper, so the client could judge it in place before printing.' },
  { id: 'stamp', title: 'Digital stamp', body: 'A round company stamp in English and Arabic, ready to place on documents.' },
  { id: 'signature', title: 'Email signature', body: 'Logo, contact details and QR code in one banner, so every email leaves looking the same.' },
  { id: 'linkedin', title: 'LinkedIn cover', body: 'The services at a glance, sized for the company page banner.' },
  { id: 'website', title: 'Website', body: 'The same identity carried onto a live site built in Next.js.' },
] as const;

// ---------- Documents ----------
export type Doc = { id: string; client: string; title: string; note: string; pages: number; wide?: boolean };
export const docPieces = (d: Doc): Piece[] =>
  Array.from({ length: d.pages }, (_, i) => ({ src: `docs/${d.id}/${String(i + 1).padStart(2, '0')}`, label: `Page ${i + 1}` }));

export const PROFILES: Doc[] = [
  { id: 'ab-profile', client: 'AB Capital', title: 'Corporate profile', note: 'A Dubai tax and business setup consultancy. One grid carries services, team and contact details across every page.', pages: 9 },
  { id: 'altus-profile', client: 'Altus Capitals', title: 'Company profile', note: 'Black, gold and a market chart running behind each page. Vision, services and partners in landscape.', pages: 9, wide: true },
  { id: 'musawwir-profile', client: 'Musawwir Art', title: 'Company profile', note: 'An art gallery in Dubai. Wide margins and quiet type, so the paintings do the talking.', pages: 13 },
];
export const MAGAZINE: Doc = { id: 'ab-magazine', client: 'AB Capital', title: 'Inside AB Capital 2026', note: '', pages: 9 };
export const BIRTHDAY: Doc = { id: 'bhopal-birthday', client: 'Hotel Bhopal Inn', title: 'Birthday packages', note: 'Room decoration packages, from cover to price table.', pages: 5 };
export const TOUR: Doc = { id: 'pachmarhi-tour', client: 'TenOnTen Stays', title: 'Pachmarhi tour brochure', note: 'A day-by-day itinerary, illustrated for sharing on WhatsApp.', pages: 6, wide: true };
const AFINO: Doc = { id: 'afino-book', client: 'Afino', title: 'Brand guidelines', note: '', pages: 23, wide: true };
export const WEALTHIX_KIT: Doc = { id: 'wealthix-kit', client: 'Wealthix Advisors', title: 'Branding kit', note: '', pages: 12, wide: true };

// ---------- Flyers and campaign creatives ----------
const run = (key: string, n: number, client: string): Piece[] =>
  Array.from({ length: n }, (_, i) => ({ src: `flyers/${key}-${String(i + 1).padStart(2, '0')}`, label: client }));
export const FLYER_ROWS = [
  { title: 'Star Pacific', pieces: run('star', 8, 'Star Pacific') },
  { title: 'Wealthix Advisors', pieces: run('wealthix', 14, 'Wealthix Advisors') },
  { title: 'Euro Future, Rez My Tour, Hotel Bhopal Inn', pieces: [...run('euro', 6, 'Euro Future'), ...run('rez', 3, 'Rez My Tour'), ...run('bhopal', 2, 'Hotel Bhopal Inn')] },
];

// ---------- Projects ----------
// `art`: the pieces on the panel, each [centre x %, centre y %, width %, tilt deg] of the artwork area,
// desktop then phone. `more`: further pieces that only appear in the full-screen viewer.
type Art = Piece & { d: number[]; m: number[]; bare?: boolean };
export type Project = { id: string; name: string; what: string; bg: string; ink: string; accent: string; brief: string; done: string[]; art: Art[]; more: Piece[] };

export const PROJECTS: Project[] = [
  {
    id: 'altus', name: 'Altus Capitals', what: 'Forex portfolio management', bg: '#111412', ink: '#F7EBCB', accent: '#E9B93C',
    brief: 'An infinity loop that breaks into a rising arrow. We drew it in four lockups, then took the black and gold into print.',
    done: ['Logo in four lockups', 'Visiting cards', 'Company profile PDF'],
    art: [
      { src: 'altus/logo-1', label: 'Logo', d: [24, 26, 43, -2], m: [28, 21, 54, -2] },
      { src: 'altus/card-a', label: 'Visiting card, CEO', d: [72, 77, 43, 2], m: [67, 56, 58, 2] },
      { src: 'altus/card-back', label: 'Visiting card, back', d: [24, 77, 43, -2], m: [28, 86, 50, -2] },
      { src: 'docs/altus-profile/01', label: 'Company profile cover', d: [72, 26, 43, 2], m: [79, 20, 38, 2] },
    ],
    more: [{ src: 'altus/logo-2', label: 'Logo, second lockup' }, { src: 'altus/logo-3', label: 'Logo, horizontal' }, { src: 'altus/logo-4', label: 'Logo, fourth lockup' }, { src: 'altus/card-b', label: 'Visiting card, COO' }, ...docPieces(PROFILES[1]).slice(1)],
  },
  {
    id: 'euro', name: 'Euro Future', what: 'Study abroad consultancy, Berlin', bg: '#002F3D', ink: '#FFFFFF', accent: '#3AB8FB',
    brief: 'People in a circle, moving forward together. One mark and one blue corner carried across every sheet that leaves the office.',
    done: ['Logo', 'Colour and type sheet', 'Business card', 'Letterhead', 'Envelopes in five sizes', 'Email signature', 'Website'],
    art: [
      { src: 'euro/identity', label: 'Identity sheet', d: [13, 31, 24, -2], m: [26, 24, 33, -2] },
      { src: 'euro/letterhead', label: 'Letterhead', d: [41, 31, 24, 1], m: [70, 24, 33, 1] },
      { src: 'euro/card-front', label: 'Business card', d: [78, 21, 41, 2], m: [26, 64, 46, 2] },
      { src: 'euro/envelope-dl', label: 'DL envelope', d: [78, 67, 41, -2], m: [76, 64, 46, -2] },
      { src: 'euro/signature', label: 'Email signature', d: [27, 81, 48, -1], m: [50, 90, 58, -1] },
    ],
    more: [{ src: 'euro/card-back', label: 'Business card, back' }, { src: 'euro/envelope-c4', label: 'C4 envelope' }],
  },
  {
    id: 'rez', name: 'Rez My Tour', what: 'Destination management, Dubai', bg: '#2B1A78', ink: '#FFFFFF', accent: '#8FD6EE',
    brief: 'The Dubai skyline, a yacht and a plane inside one oval. Watercolour blues keep the stationery light around it.',
    done: ['Logo', 'Visiting cards', 'Letterhead', 'Email signatures', 'Trifold brochure', 'Package flyers'],
    art: [
      { src: 'rez/logo', label: 'Logo', bare: true, d: [21, 24, 35, 0], m: [22, 20, 40, 0] },
      { src: 'rez/card', label: 'Visiting card', d: [76, 36, 39, 2], m: [74, 27, 46, 2] },
      { src: 'rez/letterhead', label: 'Letterhead', d: [16, 74, 19, -3], m: [18, 66, 30, -3] },
      { src: 'rez/signature', label: 'Email signature', d: [66, 86, 60, -1], m: [67, 76, 60, -1] },
    ],
    more: [{ src: 'rez/trifold', label: 'Trifold brochure' }, { src: 'rez/logo-colour', label: 'Logo, colour' }, { src: 'flyers/rez-01', label: 'Package flyer' }, { src: 'flyers/rez-02', label: 'Package flyer' }, { src: 'flyers/rez-03', label: 'Package flyer' }],
  },
  {
    id: 'ten', name: 'TenOnTen Stays', what: 'Hotels and homestays', bg: '#DB8F69', ink: '#00313D', accent: '#00313D',
    brief: 'The number ten, twice, under one roof. We tested the mark in nine colour settings before it went on a door.',
    done: ['Logo', 'Nine colour studies', 'Door hanger', 'Tour brochure'],
    art: [
      { src: 'ten/colour-3', label: 'Colour study', d: [22, 25, 37, -2], m: [23, 17, 43, -2] },
      { src: 'ten/colour-5', label: 'Colour study', d: [22, 75, 37, 2], m: [23, 51, 43, 2] },
      { src: 'ten/door', label: 'Door hanger', d: [89, 46, 18, 2], m: [80, 34, 26, 3] },
      { src: 'ten/colour-6', label: 'Colour study', d: [60, 25, 33, 1], m: [77, 84, 40, 2] },
      { src: 'docs/pachmarhi-tour/01', label: 'Tour brochure', d: [60, 71, 34, -2], m: [27, 84, 50, -2] },
    ],
    more: [1, 2, 4, 7, 8, 9].map((n) => ({ src: `ten/colour-${n}`, label: 'Colour study' })),
  },
  {
    id: 'bhopal', name: 'Hotel Bhopal Inn', what: 'Hotel by TenOnTen Stays', bg: '#0C0B0A', ink: '#FBF3E4', accent: '#C6A25E',
    brief: 'The sister hotel keeps the same roof and adds a handwritten "inn". Gold lines on white for the card, full colour for offers.',
    done: ['Logo kit in three versions', 'Visiting card', 'Website', 'Birthday brochure', 'Offer flyers'],
    art: [
      { src: 'bhopal/logo-white', label: 'Logo', bare: true, d: [27, 20, 48, 0], m: [48, 16, 72, 0] },
      { src: 'bhopal/cards', label: 'Visiting card', d: [15, 70, 25, -2], m: [19, 62, 34, -2] },
      { src: 'docs/bhopal-birthday/01', label: 'Birthday brochure', d: [45, 70, 22, 2], m: [53, 62, 27, 2] },
      { src: 'flyers/bhopal-02', label: 'Offer flyer', d: [80, 48, 32, 2], m: [84, 62, 27, -2] },
    ],
    more: [{ src: 'bhopal/logo-dark', label: 'Logo, dark' }, { src: 'flyers/bhopal-01', label: 'Offer flyer' }, ...docPieces(BIRTHDAY).slice(1)],
  },
  {
    id: 'true', name: 'True Value Ventures', what: 'Global trading partners', bg: '#1B4F2A', ink: '#FFFFFF', accent: '#FFD22E',
    brief: 'Two arrows circle a globe with a leaf at its centre. Green does the work and yellow marks the corners.',
    done: ['Logo', 'Visiting card', 'Letterhead', 'Envelope'],
    art: [
      { src: 'true/card-front', label: 'Visiting card', d: [25, 25, 45, -2], m: [30, 16, 54, -2] },
      { src: 'true/card-back', label: 'Visiting card, details', d: [75, 50, 45, 2], m: [69, 50, 54, 2] },
      { src: 'true/envelope', label: 'Envelope', d: [25, 76, 45, -1], m: [32, 84, 54, -1] },
    ],
    more: [{ src: 'true/logo', label: 'Logo' }],
  },
  {
    id: 'afino', name: 'Afino', what: 'Banking for Spanish speakers', bg: '#04110F', ink: '#FFFFFF', accent: '#12C4B4',
    brief: 'A 23-page brand book: how the logo sits, what it must never do, and how colour, type, icons and photos follow it.',
    done: ['Brand guidelines', 'Logo system', 'Colour guide', 'Typography', 'Icon set', 'Photo style'],
    art: [
      { src: 'docs/afino-book/03', label: 'Logo chapter', d: [25, 26, 46, -2], m: [26, 22, 48, -2] },
      { src: 'docs/afino-book/11', label: 'Colour guide', d: [75, 24, 46, 2], m: [75, 34, 46, 2] },
      { src: 'docs/afino-book/15', label: 'Icon set', d: [25, 76, 46, 2], m: [26, 58, 48, 2] },
      { src: 'docs/afino-book/22', label: 'Use cases', d: [75, 74, 46, -2], m: [75, 70, 46, -2] },
    ],
    more: docPieces(AFINO).filter((p) => !['03', '11', '15', '22'].some((n) => p.src.endsWith(n))),
  },
  {
    id: 'eurotech', name: 'Eurotech Xchange', what: 'Logo design', bg: '#E3241D', ink: '#FFFFFF', accent: '#FFFFFF',
    brief: 'A single cut letter E with one red facet. Stacked and horizontal, each drawn for light and dark backgrounds.',
    done: ['Logo, stacked', 'Logo, horizontal', 'Light and dark versions'],
    art: [
      { src: 'eurotech/logo-1', label: 'Logo on black', d: [25, 35, 46, -2], m: [36, 23, 62, -2] },
      { src: 'eurotech/logo-4', label: 'Horizontal on white', d: [75, 65, 46, 2], m: [63, 75, 62, 2] },
    ],
    more: [{ src: 'eurotech/logo-2', label: 'Logo on white' }, { src: 'eurotech/logo-3', label: 'Horizontal on black' }],
  },
  {
    id: 'sporx', name: 'Sporxcoin', what: 'Logo design', bg: '#06121F', ink: '#FFFFFF', accent: '#59C5F2',
    brief: 'An athlete with arms raised becomes the X, framed by a coin. Made for dark screens first.',
    done: ['Logo', 'Light and dark versions'],
    art: [
      { src: 'sporx/logo', label: 'Logo', bare: true, d: [50, 48, 50, 0], m: [50, 50, 70, 0] },
    ],
    more: [{ src: 'sporx/board', label: 'Logo on black' }],
  },
];
