export const NAV = [
  { href: '/', label: 'Graphic design' },
  { href: '/reels', label: 'Reels' },
  { href: '/social-media', label: 'Social media' },
  { href: '/website-development', label: 'Website' },
  { href: '/meta-ads', label: 'Meta ads' },
  { href: '/google-ads', label: 'Google ads' },
  { href: '/personal-branding', label: 'Personal brand' },
  { href: '/ai-automation', label: 'AI' },
];

export const MAIL = 'mailto:info@obsidiansix.com?subject=New%20branding%20project';

// Hero: one piece per client on the ring around the 6 (`open` is a project id or a flyer row),
// then the pieces that stream past inside it. File names are relative to public/branding.
export const HERO_RING = [
  { src: 'altus/card-a', ratio: 560 / 330, client: 'Altus Capitals', label: 'Visiting card', open: 'altus' },
  { src: 'flyers/star-05', ratio: 420 / 560, client: 'Star Pacific', label: 'Product launch', open: 'Star Pacific' },
  { src: 'ten/colour-3', ratio: 560 / 396, client: 'TenOnTen Stays', label: 'Logo', open: 'ten' },
  { src: 'euro/identity', ratio: 396 / 560, client: 'Euro Future', label: 'Identity sheet', open: 'euro' },
  { src: 'true/card-front', ratio: 560 / 320, client: 'True Value Ventures', label: 'Visiting card', open: 'true' },
  { src: 'flyers/wealthix-05', ratio: 448 / 560, client: 'Wealthix Advisors', label: 'Campaign creative', open: 'Wealthix Advisors' },
  { src: 'sporx/board', ratio: 560 / 396, client: 'Sporxcoin', label: 'Logo', open: 'sporx' },
  { src: 'rez/card', ratio: 1, client: 'Rez My Tour', label: 'Visiting card', open: 'rez' },
  { src: 'docs/afino-book/03', ratio: 560 / 315, client: 'Afino', label: 'Brand guidelines', open: 'afino' },
  { src: 'bhopal/cards', ratio: 450 / 560, client: 'Hotel Bhopal Inn', label: 'Visiting card', open: 'bhopal' },
  { src: 'eurotech/logo-1', ratio: 560 / 396, client: 'Eurotech Xchange', label: 'Logo', open: 'eurotech' },
];
export const HERO_TUNNEL = [
  'wealthix/mockup-sign', 'flyers/star-08', 'docs/altus-profile/01', 'docs/ab-magazine/01', 'euro/card-front', 'flyers/star-02', 'wealthix/mockup-wall',
  'docs/pachmarhi-tour/01', 'flyers/euro-04', 'altus/logo-1', 'flyers/rez-01', 'wealthix/mockup-cards', 'docs/musawwir-profile/01', 'flyers/bhopal-02',
];

// Manifesto: words fill from outline to solid as they scroll past; `a` marks accent words
export const MANIFESTO: { w: string; a?: boolean }[] = [
  { w: 'A' }, { w: 'brand' }, { w: 'is' }, { w: 'not' }, { w: 'a' }, { w: 'logo.' },
  { w: 'It' }, { w: 'is' }, { w: 'the' }, { w: 'feeling', a: true }, { w: 'people' }, { w: 'keep' },
  { w: 'after' }, { w: 'you' }, { w: 'leave' }, { w: 'the' }, { w: 'room.' },
  { w: 'We' }, { w: 'design' }, { w: 'that' }, { w: 'feeling' }, { w: 'on' }, { w: 'purpose.', a: true },
];

export const ANATOMY = [
  { title: 'Mark', body: 'Logo, monogram and the construction behind them, built to work at 16px and on a billboard.' },
  { title: 'Colour', body: 'A primary palette with tints, contrast pairs that pass accessibility, and rules for using them.' },
  { title: 'Type', body: 'Typefaces, a type scale and pairings that sound like you before anyone reads a word.' },
  { title: 'Voice', body: 'How the brand speaks: tone, vocabulary, and what it never says.' },
  { title: 'Motion', body: 'Easing, timing and transitions so the brand moves the same way on every screen.' },
  { title: 'Guidelines', body: 'A brand book your team and partners can actually follow, with files ready to use.' },
];

export const SWATCHES = [
  { name: 'White', hex: '#FFFFFF', role: 'Canvas', text: '#19183A' },
  { name: 'Sky', hex: '#E7F5FD', role: 'Air', text: '#19183A' },
  { name: 'Peach', hex: '#FCEBE0', role: 'Warmth', text: '#19183A' },
  { name: 'Bright blue', hex: '#0070B8', role: 'Action', text: '#FFFFFF' },
  { name: 'Deep blue', hex: '#052D69', role: 'Trust', text: '#FFFFFF' },
  { name: 'Ink', hex: '#19183A', role: 'Voice', text: '#FFFFFF' },
];

export const FAMILIES = [
  { name: 'Unbounded', role: 'Display', weights: 'Black 900', cls: 'font-display font-black' },
  { name: 'Times', role: 'Accent', weights: 'Italic 400', cls: 'font-serif italic font-normal' },
  { name: 'Poppins', role: 'Text', weights: '400 — 700', cls: 'font-sans font-bold' },
  { name: 'IBM Plex Mono', role: 'Detail', weights: '400 — 600', cls: 'font-mono font-medium' },
];

export const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&@?!'.split('');

// Real pieces on the turntable, in the order touch-scene.ts builds them
export const TOUCHPOINTS = [
  { title: 'Visiting cards', body: 'Altus Capitals: black and gold, printed on both sides.' },
  { title: 'Door hangers', body: 'TenOnTen Stays: a door sign guests read from down the corridor.' },
  { title: 'Stamps', body: 'Wealthix Advisors: a company stamp in English and Arabic.' },
  { title: 'Social posts', body: 'Star Pacific: product launches designed for the phone first.' },
  { title: 'Magazines', body: 'AB Capital: a yearly magazine for clients and partners.' },
];

export const PROCESS = [
  { title: 'Discover', body: 'Workshops, audience and competitor research, and an honest audit of what you have today.', out: 'Research brief' },
  { title: 'Strategy', body: 'Positioning, personality and a clear brand idea that every later decision can be tested against.', out: 'Brand platform' },
  { title: 'Identity', body: 'Logo, colour, type and imagery explored in directions, then refined into one.', out: 'Core identity' },
  { title: 'System', body: 'The identity extended into templates, touchpoints, motion and a full set of guidelines.', out: 'Brand book' },
  { title: 'Launch', body: 'Final files, rollout support and handover, so your team can run the brand with confidence.', out: 'Asset library' },
];
