export type ReelProject = {
  id: string;
  index: string;
  client: string;
  title: string;
  format: '9:16 REEL' | '16:9 FILM' | '3D MOTION';
  orientation?: 'landscape' | 'portrait';
  posterSrc?: string;
  videoSrc?: string;
  duration: string;
  year: string;
  bpm: number;
  colors: [string, string, string];
  soundNote: string;
  brief: string;
};

export const REEL_PROJECTS: ReelProject[] = [
  {
    id: 'ten-on-ten-reel',
    index: '01',
    client: 'Ten On Ten Stays',
    title: 'ARCHITECTURE OF SILENCE',
    format: '9:16 REEL',
    orientation: 'portrait',
    posterSrc: '/reels/reel-2.jpg',
    videoSrc: '/reels/reel-2.mp4',
    duration: '00:28',
    year: '2025',
    bpm: 92,
    colors: ['#161311', '#c8a97e', '#f5efe6'],
    soundNote: 'Warm vinyl crackle, spatial room tone & soft analog Rhodes chords.',
    brief: 'Vertical luxury hospitality launch reel blending architectural match-cuts with tactile sound design.',
  },
  {
    id: 'pachmarhi-botanical',
    index: '02',
    client: 'Pachmarhi Ayurveda',
    title: 'BOTANICAL RITUALS',
    format: '16:9 FILM',
    orientation: 'landscape',
    posterSrc: '/reels/reel-1.jpg',
    videoSrc: '/reels/reel-1.mp4',
    duration: '00:22',
    year: '2025',
    bpm: 105,
    colors: ['#0f2218', '#52b788', '#ecf39e'],
    soundNote: 'Foley mortar-and-pestle percussion layered with forest ambience.',
    brief: 'High-retention D2C product film translating herbal craftsmanship into rhythmic macro motion.',
  },
  {
    id: 'd2c-hook-lab',
    index: '03',
    client: 'D2C Pet & Skincare',
    title: 'KINETIC AD HOOKS',
    format: '9:16 REEL',
    duration: '00:18',
    year: '2025',
    bpm: 124,
    colors: ['#241134', '#ff6b6b', '#ffe66d'],
    soundNote: 'Punchy percussive risers, whoosh cuts & sub-bass drops.',
    brief: 'Frame-accurate performance reels engineered for 3-second thumb-stop and Meta/Instagram conversion.',
  },
  {
    id: 'sportsxcoin-3d',
    index: '04',
    client: 'SportsXCoin',
    title: 'TOKEN GENESIS 3D',
    format: '3D MOTION',
    duration: '00:34',
    year: '2024',
    bpm: 128,
    colors: ['#071222', '#23e4cb', '#8338ec'],
    soundNote: 'Modular synth arpeggio with metallic stadium impact hits.',
    brief: 'Real-time 3D metallic coin reveal and kinetic typography teaser for Web3 pre-sale launch.',
  },
  {
    id: 'prime-play-motion',
    index: '05',
    client: 'Prime Play',
    title: 'VELOCITY & IMPACT',
    format: '16:9 FILM',
    duration: '00:40',
    year: '2024',
    bpm: 132,
    colors: ['#0c1218', '#fee715', '#00a896'],
    soundNote: 'Clockwork transients, crowd swells & glitch stutters.',
    brief: 'High-tempo sports tech brand film combining kinetic 2D HUD overlays with dynamic camera whips.',
  },
  {
    id: 'publisher-stories',
    index: '06',
    client: 'Legacy Book Publisher',
    title: 'PAGES IN MOTION',
    format: '9:16 REEL',
    duration: '00:25',
    year: '2024',
    bpm: 88,
    colors: ['#1e1518', '#e07a5f', '#f4f1de'],
    soundNote: 'Crisp paper-turn foley & minimalist piano motifs.',
    brief: 'Editorial book-trailer reels that drove millions of organic views across Instagram & YouTube Shorts.',
  },
  {
    id: 'ngo-voices',
    index: '07',
    client: 'US-Based NGO',
    title: 'STORIES OF CHANGE',
    format: '16:9 FILM',
    duration: '00:48',
    year: '2024',
    bpm: 84,
    colors: ['#0b1f29', '#3a86ff', '#e0fbfc'],
    soundNote: 'Emotional cello swells & clean documentary voiceover mix.',
    brief: 'Human-centered fundraising campaign film pairing documentary pacing with clean typographic stats.',
  },
  {
    id: 'girls-mba-campus',
    index: '08',
    client: 'Girls MBA Institute',
    title: 'NEXT-GEN LEADERS',
    format: '9:16 REEL',
    duration: '00:30',
    year: '2024',
    bpm: 114,
    colors: ['#24112e', '#d90429', '#edf2f4'],
    soundNote: 'Modern percussive groove & crisp kinetic text pops.',
    brief: 'Admissions reel series blending campus energy with bold editorial title cards.',
  },
];
