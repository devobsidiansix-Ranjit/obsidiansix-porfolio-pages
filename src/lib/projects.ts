export type Project = {
  id: string;
  client: string;
  title: string;
  type: string;
  year: string;
  category: string;
  bgColors: [string, string, string];
  strokeColors: [string, string, string];
  accent: string;
  caption: string;
};

export const PROJECTS: Project[] = [
  {
    id: 'secret-sky',
    client: '[ = ◇ ^ ◇ = ]',
    title: 'SECRET\nSKY',
    type: 'Virtual Music Festival',
    year: '2021',
    category: 'MULTIPLAYER',
    bgColors: ['#3b544c', '#536e61', '#22332f'],
    strokeColors: ['#8fe3c4', '#4d7a69', '#d4f5e9'],
    accent: '#6ee7b7',
    caption: 'A misty virtual meadow & multiplayer music festival floating in the clouds.',
  },
  {
    id: 'kandinsky',
    client: 'Google',
    title: 'KANDINSKY',
    type: 'Interactive AI & WebGL',
    year: '2022',
    category: 'XR / VR / AI',
    bgColors: ['#4c4838', '#686048', '#2a332d'],
    strokeColors: ['#a62c2b', '#c4a124', '#3ec9b8'],
    accent: '#23e4cb',
    caption: 'Synesthetic painting experiment translating sound into living geometric color.',
  },
  {
    id: 'hogwarts',
    client: 'Harry Potter',
    title: 'WELCOME TO\nHOGWARTS',
    type: 'Interactive Web Experience',
    year: '2022',
    category: 'WEBSITES',
    bgColors: ['#13242b', '#1e3a42', '#0b151a'],
    strokeColors: ['#4cc9b0', '#e2b857', '#7b9acc'],
    accent: '#4cc9b0',
    caption: 'An enchanting 3D portal into the Wizarding World built with WebGL.',
  },
  {
    id: 'patronus',
    client: 'Harry Potter',
    title: 'DISCOVER\nYOUR\nPATRONUS',
    type: 'Spatial WebGL Experience',
    year: '2022',
    category: 'XR / VR / AI',
    bgColors: ['#0d1e2e', '#1a3852', '#08121c'],
    strokeColors: ['#6be3ff', '#9be8ff', '#4b78ff'],
    accent: '#6be3ff',
    caption: 'Conjure your own glowing Patronus in a misty interactive forest.',
  },
  {
    id: 'chile-20',
    client: 'adidas',
    title: 'CHILE 20',
    type: 'Interactive Campaign',
    year: '2021',
    category: 'WEBSITES',
    bgColors: ['#4a1216', '#7a1c22', '#1a0b0e'],
    strokeColors: ['#ff3b4e', '#ff8c66', '#ffffff'],
    accent: '#ff3b4e',
    caption: 'High-energy kinetic typography and 3D cloth simulation for adidas Originals.',
  },
  {
    id: 'paper-planes',
    client: 'Google',
    title: 'PAPER\nPLANES',
    type: 'Multiplayer WebGL',
    year: '2021',
    category: 'MULTIPLAYER',
    bgColors: ['#1d2838', '#334663', '#111824'],
    strokeColors: ['#8be0ff', '#f5a9cb', '#ffffff'],
    accent: '#8be0ff',
    caption: 'Fold and throw virtual paper planes across the globe in real time.',
  },
  {
    id: 'echo',
    client: 'U.S. AIR FORCE',
    title: 'E.C.H.O.',
    type: 'Interactive Installation',
    year: '2022',
    category: 'INSTALLATIONS',
    bgColors: ['#212c27', '#35453d', '#111715'],
    strokeColors: ['#7be0c3', '#c8d6cf', '#38a388'],
    accent: '#7be0c3',
    caption: 'Enhanced Cognitive Human Operations spatial simulation.',
  },
  {
    id: 'harmonic-state',
    client: 'IBM',
    title: 'HARMONIC\nSTATE',
    type: 'Game / Installation',
    year: '2021',
    category: 'GAMES',
    bgColors: ['#0f2d38', '#154754', '#081920'],
    strokeColors: ['#23e4cb', '#e879f9', '#38bdf8'],
    accent: '#23e4cb',
    caption: 'Explore three WebGL levels and learn how IBM transforms business operations from dissonance to harmony.',
  },
];

export const CATEGORIES = ['WEBSITES', 'INSTALLATIONS', 'XR / VR / AI', 'MULTIPLAYER', 'GAMES'];
