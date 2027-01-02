// Google Ads page content. No client names, testimonials or result claims:
// every number shown on the page is labelled as an illustration.

export const NAV = [
  { href: '/', label: 'Home' },
  { href: '/reels', label: 'Reels' },
  { href: '/social-media', label: 'Social media' },
  { href: '/website-development', label: 'Websites' },
  { href: '/branding', label: 'Branding' },
  { href: '/meta-ads', label: 'Meta ads' },
  { href: '/personal-branding', label: 'Personal branding' },
  { href: '/ai-automation', label: 'AI' },
];

export const MAIL = 'mailto:info@obsidiansix.com?subject=Google%20Ads%20enquiry';

// Typed by the hero search bar, one after another. Each maps to a peak on the keyword terrain.
export const HERO_QUERIES = [
  'best dentist near me',
  'emergency plumber open now',
  'buy running shoes size 9',
  'ca for gst filing near me',
  'crm software pricing',
];

// Peaks on the terrain: x/z position in world units, height = how much buying intent the search carries
export const PEAKS: { label: string; tag: string; x: number; z: number; h: number; r: number }[] = [
  { label: 'best dentist near me', tag: 'HIGH INTENT', x: -5.5, z: -10, h: 5.2, r: 3.2 },
  { label: 'emergency plumber open now', tag: 'HIGH INTENT', x: 6, z: -18, h: 6.2, r: 3.4 },
  { label: 'buy running shoes size 9', tag: 'HIGH INTENT', x: -7, z: -28, h: 5.6, r: 3.6 },
  { label: 'ca for gst filing near me', tag: 'HIGH INTENT', x: 4.5, z: -36, h: 5.0, r: 3.0 },
  { label: 'crm software pricing', tag: 'HIGH INTENT', x: -2, z: -46, h: 6.6, r: 4.0 },
  { label: 'what is a root canal', tag: 'RESEARCH', x: 9, z: -6, h: 1.8, r: 2.6 },
  { label: 'how to fix a leaking tap', tag: 'RESEARCH', x: -11, z: -20, h: 1.6, r: 2.8 },
  { label: 'running tips for beginners', tag: 'RESEARCH', x: 10, z: -30, h: 1.5, r: 2.6 },
];

export const INTENT = [
  {
    stage: 'Browse',
    query: 'how to whiten teeth at home',
    title: 'Curious, not ready.',
    body: 'Research searches are cheap to show up for and slow to convert. We bid low, or block them with negatives, so budget is not burned on readers.',
    match: 'Negatives · low bids',
  },
  {
    stage: 'Compare',
    query: 'best teeth whitening clinic reviews',
    title: 'Weighing options.',
    body: 'They are shortlisting. Phrase-match keywords, comparison-led ad copy, ratings and sitelinks put your strongest reasons next to the search.',
    match: 'Phrase match · sitelinks',
  },
  {
    stage: 'Buy',
    query: 'teeth whitening appointment today',
    title: 'Ready to book.',
    body: 'This is where the money is. Exact-match keywords, top-of-page bids, call ads and location targeting make you the first thing they tap.',
    match: 'Exact match · call ads',
  },
];

export const CAMPAIGNS = [
  { key: 'search', name: 'Search', line: 'Text ads on the results page, shown to people typing what you sell.', best: 'Leads, calls, bookings' },
  { key: 'pmax', name: 'Performance Max', line: 'One campaign across Search, YouTube, Display, Maps, Gmail and Discover, steered by your conversion data.', best: 'Scaling what already converts' },
  { key: 'shopping', name: 'Shopping', line: 'Product cards with image, price and store, fed straight from your catalogue.', best: 'E-commerce sales' },
  { key: 'youtube', name: 'YouTube', line: 'Skippable and short video ads in front of the right viewers, not every viewer.', best: 'Awareness, remarketing' },
  { key: 'display', name: 'Display', line: 'Image ads across millions of sites and apps, mostly to bring back people who visited.', best: 'Remarketing, reach' },
  { key: 'demandgen', name: 'Demand Gen', line: 'Visual, feed-style ads in YouTube Shorts, Discover and Gmail to create demand before the search.', best: 'New audiences, launches' },
];

// Illustrative auction: "You" bids less but wins on quality
export const BIDDERS = [
  { name: 'Advertiser A', bid: 92, qs: 5, you: false },
  { name: 'Advertiser B', bid: 78, qs: 6, you: false },
  { name: 'You', bid: 64, qs: 9, you: true },
  { name: 'Advertiser C', bid: 55, qs: 7, you: false },
];

export const TRACK_NODES = [
  { k: 'click', title: 'Ad click', body: 'Search → your ad' },
  { k: 'page', title: 'Landing page', body: 'One offer, one action' },
  { k: 'form', title: 'Form or call', body: 'Lead submitted' },
  { k: 'tag', title: 'Conversion tag', body: 'GA4 + Ads tag fires' },
  { k: 'crm', title: 'CRM', body: 'Lead quality fed back' },
];

export const LOOP = [
  { day: 'MON', title: 'Search terms', body: 'Read every search that triggered an ad. Keep the buyers, cut the browsers.' },
  { day: 'MON', title: 'Negatives', body: 'Add negative keywords so the same wasted click never happens twice.' },
  { day: 'TUE', title: 'Bids & budgets', body: 'Move spend toward the keywords, hours and areas that bring leads.' },
  { day: 'WED', title: 'Ad copy', body: 'Write fresh headlines from what customers actually search and ask.' },
  { day: 'THU', title: 'A/B tests', body: 'Run one clean test at a time: offer, headline or landing page.' },
  { day: 'THU', title: 'Landing pages', body: 'Fix the leaks: load speed, form length, the message match.' },
  { day: 'FRI', title: 'Audiences', body: 'Tune remarketing lists, customer match and exclusions.' },
  { day: 'FRI', title: 'Weekly report', body: 'Spend, leads, cost per lead and next week’s plan, in plain words.' },
];

// Sample report layout. These are placeholder numbers, clearly labelled on the page.
export const REPORT_KPIS = [
  { k: 'Clicks', v: 1240, fmt: (n: number) => Math.round(n).toLocaleString('en-IN') },
  { k: 'Leads', v: 86, fmt: (n: number) => String(Math.round(n)) },
  { k: 'Cost per lead', v: 412, fmt: (n: number) => '₹' + Math.round(n).toLocaleString('en-IN') },
  { k: 'Conv. rate', v: 6.9, fmt: (n: number) => n.toFixed(1) + '%' },
];
export const REPORT_SERIES = [12, 15, 13, 18, 17, 22, 20, 26, 24, 29, 31, 30];
export const REPORT_TERMS = [
  { t: 'dentist near me', v: 1 },
  { t: 'teeth whitening price', v: 0.72 },
  { t: 'dental clinic open sunday', v: 0.55 },
  { t: 'root canal cost', v: 0.38 },
];
