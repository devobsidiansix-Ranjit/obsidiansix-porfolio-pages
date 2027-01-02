// Personal Branding page content. No client names, testimonials or result numbers.

export const NAV = [
  { href: '/', label: 'Graphic design' },
  { href: '/reels', label: 'Reels' },
  { href: '/social-media', label: 'Social media' },
  { href: '/website-development', label: 'Website' },
  { href: '/branding', label: 'Branding' },
  { href: '/meta-ads', label: 'Meta ads' },
  { href: '/google-ads', label: 'Google ads' },
  { href: '/ai-automation', label: 'AI' },
];

export const MAIL = 'mailto:info@obsidiansix.com?subject=Personal%20branding';

// Positioning: each row sharpens from vague to specific, then the three answers become one line
export const POSITION_ROWS = [
  { label: 'Who', q: 'are you?', options: ['someone', 'a professional', 'an expert', 'The founder'] },
  { label: 'What', q: 'are you known for?', options: ['everything', 'a bit of it all', 'good advice', 'clear thinking'] },
  { label: 'Why', q: 'should they trust you?', options: ['luck', 'big claims', 'hype', 'the proof'] },
];
// The sentence the three answers settle into. {0} {1} {2} are the rows' final words.
export const POSITION_SENTENCE = ['{0}', ' known for ', '{1}', ', trusted because of ', '{2}', '.'];

export const PILLARS = [
  {
    title: 'Expertise',
    body: 'Teach what you know. Frameworks, breakdowns and lessons only you can give.',
    formats: 'Carousels · Explainers · Threads',
    bg: '#FFFFFF', ink: '#19183A', accent: '#0070B8', motif: 'rings',
  },
  {
    title: 'Story',
    body: 'Where you started, what went wrong, what you learned. People remember stories, not résumés.',
    formats: 'Long posts · Reels · Talks',
    bg: '#0070B8', ink: '#FFFFFF', accent: '#19183A', motif: 'wave',
  },
  {
    title: 'Opinions',
    body: 'Take a side on your industry. A clear point of view is what makes people follow, not just nod.',
    formats: 'Hot takes · Essays · Podcasts',
    bg: '#E7F5FD', ink: '#052D69', accent: '#0070B8', motif: 'quote',
  },
  {
    title: 'Behind the scenes',
    body: 'The desk, the drafts, the decisions. Letting people in is how followers become fans.',
    formats: 'Stories · Vlogs · Photo dumps',
    bg: '#FCEBE0', ink: '#19183A', accent: '#052D69', motif: 'frames',
  },
  {
    title: 'Proof',
    body: 'Show the work, the process and what changed. Proof turns attention into trust.',
    formats: 'Case notes · Demos · Wins',
    bg: '#FFFFFF', ink: '#19183A', accent: '#0070B8', motif: 'ticks',
  },
];

export const PLATFORMS = [
  {
    name: 'LinkedIn', icon: 'briefcase', role: 'Your boardroom',
    body: 'Thought leadership, founder stories and document posts that reach buyers, investors and future hires.',
    formats: ['Text posts', 'Documents', 'Newsletters'],
    bg: '#052D69', ink: '#FFFFFF', accent: '#0070B8',
  },
  {
    name: 'Instagram', icon: 'camera', role: 'Your living room',
    body: 'The human side: reels, carousels and stories that make people feel they know you.',
    formats: ['Reels', 'Carousels', 'Stories'],
    bg: '#0070B8', ink: '#FFFFFF', accent: '#19183A',
  },
  {
    name: 'YouTube', icon: 'play', role: 'Your stage',
    body: 'Long-form talks, explainers and shorts that keep working for years after you publish them.',
    formats: ['Long-form', 'Shorts', 'Series'],
    bg: '#FFFFFF', ink: '#19183A', accent: '#0070B8',
  },
  {
    name: 'X', icon: 'at', role: 'Your town square',
    body: 'Fast opinions and threads that put you in the middle of your industry’s conversation.',
    formats: ['Threads', 'Replies', 'Spaces'],
    bg: '#19183A', ink: '#FFFFFF', accent: '#0070B8',
  },
  {
    name: 'Podcast', icon: 'mic', role: 'Your fireside',
    body: 'Hosting or guesting. An hour of your thinking, then clipped into a month of content.',
    formats: ['Guest spots', 'Own show', 'Clips'],
    bg: '#FFFFFF', ink: '#19183A', accent: '#052D69',
  },
];

export const GROWTH = [
  { stage: 'Unknown', body: 'Great at the work. Invisible online.' },
  { stage: 'Known', body: 'A clear profile and a steady rhythm. People start to recognise the name.' },
  { stage: 'Trusted', body: 'Opinions backed by proof. Invites, intros and inbound start to arrive.' },
  { stage: 'Go-to name', body: 'The first name that comes up when your topic does.' },
];

export const DELIVERABLES = [
  { title: 'Ghostwriting', icon: 'pen', body: 'Posts, threads and newsletters written in your voice from short weekly calls.' },
  { title: 'Profile optimisation', icon: 'user', body: 'Bios, banners, featured sections and headlines that say what you do in one look.' },
  { title: 'Shoot days', icon: 'camera', body: 'Half-day shoots that produce a month of photos and talking-head video.' },
  { title: 'Video editing', icon: 'clapper', body: 'Reels, shorts and long-form cut with captions, pacing and your brand style.' },
  { title: 'Speaking kits', icon: 'mic', body: 'Bio, headshots, talk abstracts and a one-page sheet for event organisers.' },
  { title: 'PR & features', icon: 'news', body: 'Story angles and pitches for podcasts, panels and publications in your field.' },
];

export const MARQUEE_A = ['Ghostwriting', 'Profile optimisation', 'Shoot days', 'Video editing'];
export const MARQUEE_B = ['Speaking kits', 'PR & features', 'Content strategy', 'Newsletters'];
