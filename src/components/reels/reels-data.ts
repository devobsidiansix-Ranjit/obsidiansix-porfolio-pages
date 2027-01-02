// Reels page content. Every clip is a compressed copy in /public/reels/web/<category>: either a file
// from /public/reels/<category>, or a reel downloaded from the Instagram link sheet in that folder.

export const NAV = [
  { href: '/', label: 'Graphic design' },
  { href: '/social-media', label: 'Social media' },
  { href: '/website-development', label: 'Website' },
  { href: '/branding', label: 'Branding' },
  { href: '/meta-ads', label: 'Meta Ads' },
  { href: '/google-ads', label: 'Google Ads' },
  { href: '/personal-branding', label: 'Personal branding' },
  { href: '/ai-automation', label: 'AI' },
];

export const MAIL = 'mailto:info@obsidiansix.com?subject=Reels%20enquiry';

export type LocalReel = {
  kind: 'local';
  /** full clip with sound, for the player */
  src: string;
  /** 6 second muted loop, for 3D scenes and hover */
  preview: string;
  poster: string;
  title: string;
  client: string;
  /** seconds */
  dur: number;
  /** a 16:9 clip among the 9:16 reels */
  land?: boolean;
};

const local = (cat: string, n: number, client: string, title: string, dur: number, land = false): LocalReel => {
  const base = `/reels/web/${cat}/${String(n).padStart(2, '0')}`;
  return { kind: 'local', src: `${base}.mp4`, preview: `${base}-p.mp4`, poster: `${base}.webp`, title, client, dur, land };
};

export const fmtDur = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

/* ───────────── AI Reels ───────────── */
export const AI_REELS: LocalReel[] = [
  local('ai', 1, 'Star Pacific', 'New Year 2027, London', 19.6),
  local('ai', 2, 'Holiday concept', 'Santa takes the wheel', 18),
  local('ai', 3, 'AB Capital', 'Very big news', 24.2),
  local('ai', 4, 'SHIM', 'Christmas lights up SHIM', 50.3),
  local('ai', 5, 'AB Capital', 'The next founder', 50.9),
  local('ai', 6, 'AB Capital', 'Christmas greeting', 12),
  local('ai', 7, 'AB Capital', 'Santa visits AB Capital', 15.6),
  local('ai', 8, 'AB Capital', 'Animated mascot explainer', 72.5),
  local('ai', 9, 'AI trend', 'Suit-up trend edit', 26.3),
  local('ai', 10, 'AB Capital', 'What your company misses', 68),
  // From the Instagram links in the "Ai reels" sheet
  local('ai', 11, 'SHIM', 'Diwali on campus', 23.6),
  local('ai', 12, 'SHIM', 'Dussehra, good over evil', 37.8),
  local('ai', 13, 'Bhavishya', 'The future of Bhopal', 62.3),
  local('ai', 14, 'Bhavishya', 'Soorma Bhopali’s plot advice', 72),
  local('ai', 15, 'Bhavishya', 'Gold, shares or property?', 67.1),
  // The two longer, fully generated films from the AI VIDEOS folder
  local('ai-videos', 1, 'Pet care', 'Safe fruits for your dog', 47.4),
  local('ai-videos', 2, 'Pet care', 'Please don’t demolish my home', 46.4),
];

/* ───────────── Talking head ───────────── */
export const TALKING_HEAD: LocalReel[] = [
  local('talking-head', 1, 'AB Capital', 'Your dream business in Dubai', 35.6),
  local('talking-head', 2, 'AB Capital', 'Business bank account', 8.4),
  local('talking-head', 3, 'Ten On Ten Stays', 'A stay in the hills', 11.5),
  local('talking-head', 4, 'Hotel Bhopal Inn', 'Welcome to Bhopal Inn', 29.1),
  local('talking-head', 5, 'Hotel Bhopal Inn', 'Room by room', 63.9),
  local('talking-head', 6, 'Hotel Bhopal Inn', 'A stay from ₹1,500', 55.6),
  local('talking-head', 7, 'Hotel Bhopal Inn', 'Hotel walkthrough', 66),
  local('talking-head', 8, 'Ten On Ten Stays', 'Swings, bonfires and the valley', 58),
  local('talking-head', 9, 'ARK Hotels', 'Aao Kabhi Pachmarhi', 59.2),
  local('talking-head', 10, 'Bhavishya', 'Metro Sector A', 59.7),
  local('talking-head', 11, 'Ten On Ten Stays', 'The cottage garden', 76),
  local('talking-head', 12, 'Bhavishya', 'Bhopal’s biggest township', 76.1),
  local('talking-head', 13, 'SHIM', 'A day on campus', 55.4),
  // From the Instagram links in Talking head Reels/Links
  local('talking-head', 14, 'AB Capital', 'Celebrating the UAE', 53.5),
  local('talking-head', 15, 'AB Capital', 'Free Zone or Mainland?', 38.4),
  local('talking-head', 16, 'AB Capital', 'Accounts from AED 599 a month', 36.7),
];

/* ───────────── Motion clips ───────────── */
export const MOTION_CLIPS: LocalReel[] = [
  local('motion-clips', 1, 'AB Capital', 'Christmas at the office', 12.3),
  local('motion-clips', 2, 'AB Capital', 'Holiday wreath', 23.1),
  local('motion-clips', 3, 'Hotel Bhopal Inn', 'Relax, it’s just a hotel', 19.4),
  local('motion-clips', 4, 'SHIM', 'The auditorium', 22.7),
  // From the Instagram links in Motion Clips
  local('motion-clips', 5, 'SHIM', 'Jigyasa 2025: one day to go', 28),
  local('motion-clips', 6, 'SHIM', 'Jigyasa 2025: three days to go', 17.3),
  local('motion-clips', 7, 'SHIM', 'Freshers & Farewell 2025', 30.3),
];

/* ───────────── Graphic motion ───────────── */
export const GRAPHIC_MOTION: LocalReel = local('graphic-motion', 1, 'AB Capital', 'We help your business move forward', 13.6);
// From the Instagram links in Graphic Motion Reels
export const GRAPHIC_MOTION_MORE: LocalReel[] = [
  local('graphic-motion', 2, 'SHIM', '5 reasons to choose SHIM for your MBA', 36),
  local('graphic-motion', 3, 'MoneyBiz', 'Free Zone or Mainland?', 27.8),
  local('graphic-motion', 4, 'SHIM', 'SHIM Sandesh newsletter', 101.4),
  local('graphic-motion', 5, 'SHIM', 'Which MBA specialisation is right for you?', 46.1),
  local('graphic-motion', 6, 'AB Capital', 'Planning to start a business in the UAE?', 44.1),
  local('graphic-motion', 7, 'SHIM', 'Guru Nanak Jayanti', 15.8),
  local('graphic-motion', 8, 'MoneyBiz', 'Accounting mistakes to avoid', 46.5),
  local('graphic-motion', 9, 'SHIM', 'What skills does your career demand?', 34.9),
  local('graphic-motion', 10, 'AB Capital', 'Filed your Corporate Tax return?', 32.2),
  local('graphic-motion', 11, 'SHIM', 'Govardhan Puja', 10.1),
  local('graphic-motion', 12, 'AB Capital', 'Expand your business to the UAE', 37.2),
  local('graphic-motion', 13, 'MoneyBiz', 'One bank question to ask first', 45.7),
  local('graphic-motion', 14, 'SHIM', 'Before you enter the corporate world', 42.8),
  local('graphic-motion', 15, 'AB Capital', 'Five years of AB Capital', 56.3),
  local('graphic-motion', 16, 'MoneyBiz', 'Why does the bank ask so many questions?', 30.4),
  local('graphic-motion', 17, 'MoneyBiz', 'Bank account rejected? Five reasons why', 32.8),
  local('graphic-motion', 18, 'Masx Properties', 'Tilal Binghatti villas', 45.5),
  local('graphic-motion', 19, 'Masx Properties', 'The Vault by Imtiaz', 21.4),
  local('graphic-motion', 20, 'Euro Future', 'Business immigration to Europe', 31.1),
  local('graphic-motion', 21, 'Euro Future', '5 reasons to study in Europe', 23.2),
];

/* ───────────── Trending ───────────── */
// From the Instagram links in Trending Reels
export const TRENDING: LocalReel[] = [
  local('trending', 1, 'AB Capital', 'POV: the office goes 80s', 27.4),
  local('trending', 2, 'AB Capital', 'Oh welcome hai ji', 12.8),
  local('trending', 3, 'AB Capital', 'Team with the trend', 55.7, true),
  local('trending', 4, 'AB Capital', 'Penalty waiver, still possible', 10),
  local('trending', 5, 'AB Capital', 'Success starts with the right partner', 16.3),
  local('trending', 6, 'AB Capital', 'Moving your business forward', 13.7),
  local('trending', 7, 'AB Capital', 'Business, in style', 26.4),
  local('trending', 8, 'SHIM', 'Sochna band karo', 9.8),
  local('trending', 9, 'SHIM', 'On stage at SHIM', 178.5),
];

/* ───────────── YouTube ───────────── */
export const YOUTUBE_VIDEO: LocalReel = local('youtube', 1, 'AB Capital', 'Can non-residents open a UAE bank account?', 55.1);

/* ───────────── Chapters, in page order ───────────── */
export const CHAPTERS = [
  { id: 'ai', sel: '.rl-ai', label: 'AI reels', count: AI_REELS.length },
  { id: 'talking', sel: '.rl-talk', label: 'Talking head', count: TALKING_HEAD.length },
  { id: 'motion', sel: '.rl-motion', label: 'Motion clips', count: MOTION_CLIPS.length },
  { id: 'graphic', sel: '.rl-graphic', label: 'Graphic motion', count: 1 + GRAPHIC_MOTION_MORE.length },
  { id: 'trending', sel: '.rl-trend', label: 'Trending', count: TRENDING.length },
  { id: 'youtube', sel: '.rl-long', label: 'YouTube', count: 1 },
] as const;

export const TOTAL_REELS = CHAPTERS.reduce((s, c) => s + c.count, 0);
