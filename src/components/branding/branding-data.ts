export const NAV = [
  { href: '/', label: 'Graphic design' },
  { href: '/reels', label: 'Reels' },
  { href: '/social-media', label: 'Social media' },
  { href: '/website-development', label: 'Website' },
  { href: '/meta-ads', label: 'Meta ads' },
  { href: '/google-ads', label: 'Google ads' },
  { href: '/personal-branding', label: 'Personal brand' },
];

export const MAIL = 'mailto:info@obsidiansix.com?subject=New%20branding%20project';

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
  { name: 'Cream', hex: '#F6EFE2', role: 'Canvas', text: '#19183A' },
  { name: 'Sky', hex: '#E7F5FD', role: 'Air', text: '#19183A' },
  { name: 'Peach', hex: '#FCEBE0', role: 'Warmth', text: '#19183A' },
  { name: 'Signal', hex: '#FD7B28', role: 'Action', text: '#19183A' },
  { name: 'Deep blue', hex: '#052D69', role: 'Trust', text: '#F6EFE2' },
  { name: 'Ink', hex: '#19183A', role: 'Voice', text: '#F6EFE2' },
];

export const FAMILIES = [
  { name: 'Unbounded', role: 'Display', weights: 'Black 900', cls: 'font-display font-black' },
  { name: 'Times', role: 'Accent', weights: 'Italic 400', cls: 'font-serif italic font-normal' },
  { name: 'Plus Jakarta Sans', role: 'Text', weights: '400 — 700', cls: 'font-sans font-bold' },
  { name: 'IBM Plex Mono', role: 'Detail', weights: '400 — 600', cls: 'font-mono font-medium' },
];

export const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&@?!'.split('');

export const TOUCHPOINTS = [
  { title: 'Business cards', body: 'Print-ready stationery with finishes chosen to match the brand.' },
  { title: 'Packaging', body: 'Boxes, labels and sleeves designed around the product and the shelf.' },
  { title: 'Signage', body: 'Storefront, wayfinding and event signage that reads from across the street.' },
  { title: 'Digital', body: 'App icons, UI kits and social templates, consistent on every screen.' },
  { title: 'Merchandise', body: 'Totes, apparel and gifts that people are happy to carry around.' },
];

export const PROCESS = [
  { title: 'Discover', body: 'Workshops, audience and competitor research, and an honest audit of what you have today.', out: 'Research brief' },
  { title: 'Strategy', body: 'Positioning, personality and a clear brand idea that every later decision can be tested against.', out: 'Brand platform' },
  { title: 'Identity', body: 'Logo, colour, type and imagery explored in directions, then refined into one.', out: 'Core identity' },
  { title: 'System', body: 'The identity extended into templates, touchpoints, motion and a full set of guidelines.', out: 'Brand book' },
  { title: 'Launch', body: 'Final files, rollout support and handover, so your team can run the brand with confidence.', out: 'Asset library' },
];
