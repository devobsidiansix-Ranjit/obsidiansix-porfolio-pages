export type Swatch = {
  name: string;
  hex: string;
  cmyk: string;
};

export type ArtworkItem = {
  id: string;
  label: string;
  kind: 'identity' | 'packaging' | 'campaign' | 'typography' | (string & {});
  imageSrc?: string;
  /** Larger, un-padded image for the details modal */
  fullSrc?: string;
  /** Original video / gif / pdf for the details modal */
  mediaSrc?: string;
  /** Short muted mp4 used as the animated texture in the 3D gallery */
  previewSrc?: string;
  mediaType?: 'image' | 'video' | 'gif' | 'pdf';
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
};

export type ClientCluster = {
  id: string;
  index: string;
  client: string;
  industry: string;
  discipline: string;
  year: string;
  clusterX: number;
  clusterY: number;
  palette: [string, string, string];
  swatches: Swatch[];
  typefaces: [string, string];
  summary: string;
  outcome: string;
  artworks: ArtworkItem[];
};

export const CLIENT_CLUSTERS: ClientCluster[] = [
  {
    id: 'star-pacific-uk',
    index: '01',
    client: 'Star Pacific UK',
    industry: 'FMCG & Wholesale',
    discipline: 'Campaign & Packaging Visuals',
    year: '2025',
    clusterX: 0,
    clusterY: 0,
    palette: ['#4b0082', '#ffd100', '#ff2e63'],
    swatches: [
      { name: 'Royal Plum', hex: '#4B0082', cmyk: '82 / 100 / 0 / 12' },
      { name: 'Retail Yellow', hex: '#FFD100', cmyk: '0 / 18 / 100 / 0' },
      { name: 'Tropical Red', hex: '#FF2E63', cmyk: '0 / 92 / 55 / 0' },
    ],
    typefaces: ['Plus Jakarta Sans', 'Space Mono'],
    summary:
      'High-impact retail trade campaigns, seasonal Ramadan promotions, and product range flyers for UK wholesale distribution.',
    outcome: 'Boosted trade-buyer engagement across confectionery, beverage, and pet-care lines.',
    artworks: [
      {
        id: 'sp-swizzels',
        label: 'SWIZZELS RAMADAN CAMPAIGN',
        kind: 'campaign',
        imageSrc: '/graphic-design-portfolio/graphic-k/005.webp',
        offsetX: -1.45,
        offsetY: 0.75,
        width: 2.4,
        height: 3.0,
      },
      {
        id: 'sp-maoam',
        label: 'MAOAM 25TH BIRTHDAY PROMO',
        kind: 'packaging',
        imageSrc: '/graphic-design-portfolio/graphic-k/006.webp',
        offsetX: 1.5,
        offsetY: 0.55,
        width: 2.4,
        height: 3.0,
      },
      {
        id: 'sp-pepsi',
        label: 'PEPSI MAX TROPICAL LAUNCH',
        kind: 'campaign',
        imageSrc: '/graphic-design-portfolio/graphic-k/007.webp',
        offsetX: -0.1,
        offsetY: -1.35,
        width: 2.4,
        height: 3.0,
      },
      {
        id: 'sp-petcare',
        label: 'PET CARE ESSENTIALS RANGE',
        kind: 'packaging',
        imageSrc: '/graphic-design-portfolio/graphic-k/009.webp',
        offsetX: 1.6,
        offsetY: -1.25,
        width: 2.4,
        height: 3.0,
      },
    ],
  },
  {
    id: 'euro-future',
    index: '02',
    client: 'Euro Future Consulting',
    industry: 'International Education',
    discipline: 'Campaigns & Print Posters',
    year: '2025',
    clusterX: 8.5,
    clusterY: -2.2,
    palette: ['#c8102e', '#111827', '#f8fafc'],
    swatches: [
      { name: 'Crimson Red', hex: '#C8102E', cmyk: '12 / 98 / 86 / 4' },
      { name: 'Slate Ink', hex: '#111827', cmyk: '82 / 72 / 58 / 74' },
      { name: 'Alpine White', hex: '#F8FAFC', cmyk: '2 / 1 / 1 / 0' },
    ],
    typefaces: ['Plus Jakarta Sans', 'IBM Plex Mono'],
    summary:
      'Enrollment campaigns, European destination visuals, and visa-consulting collateral crafted for student outreach.',
    outcome: 'Increased international student inquiry rates across social and print channels.',
    artworks: [
      {
        id: 'ef-study',
        label: 'STUDY IN EUROPE POSTER',
        kind: 'campaign',
        imageSrc: '/graphic-design-portfolio/graphic-k/013.webp',
        offsetX: -1.3,
        offsetY: 0.65,
        width: 2.4,
        height: 3.0,
      },
      {
        id: 'ef-findway',
        label: 'FIND YOUR WAY TO EUROPE',
        kind: 'typography',
        imageSrc: '/graphic-design-portfolio/graphic-k/015.webp',
        offsetX: 1.45,
        offsetY: 0.35,
        width: 2.4,
        height: 3.0,
      },
      {
        id: 'ef-gateway',
        label: 'TOURIST GATEWAY CAMPAIGN',
        kind: 'campaign',
        imageSrc: '/graphic-design-portfolio/graphic-k/014.webp',
        offsetX: 0.1,
        offsetY: -1.35,
        width: 2.4,
        height: 3.0,
      },
    ],
  },
  {
    id: 'shim-institute',
    index: '03',
    client: 'SHIM Institute',
    industry: 'Higher Education',
    discipline: 'Institutional & Editorial Graphics',
    year: '2025',
    clusterX: -8.2,
    clusterY: 2.6,
    palette: ['#0b1c64', '#facc15', '#ffffff'],
    swatches: [
      { name: 'Academic Navy', hex: '#0B1C64', cmyk: '100 / 88 / 12 / 24' },
      { name: 'Crest Gold', hex: '#FACC15', cmyk: '2 / 20 / 95 / 0' },
      { name: 'Crisp White', hex: '#FFFFFF', cmyk: '0 / 0 / 0 / 0' },
    ],
    typefaces: ['Plus Jakarta Sans', 'IBM Plex Mono'],
    summary:
      'Admissions 2026–27 creative suite and editorial social graphics spotlighting leadership and women in sports.',
    outcome: 'Strengthened regional admissions visibility and social shareability.',
    artworks: [
      {
        id: 'shim-mba',
        label: 'ADMISSION OPEN 2026–27',
        kind: 'campaign',
        imageSrc: '/graphic-design-portfolio/graphic-k/004.webp',
        offsetX: -1.4,
        offsetY: 0.7,
        width: 2.4,
        height: 3.0,
      },
      {
        id: 'shim-cricket',
        label: 'WOMEN CRICKETERS EDITORIAL',
        kind: 'typography',
        imageSrc: '/graphic-design-portfolio/graphic-k/010.webp',
        offsetX: 1.4,
        offsetY: 0.45,
        width: 2.4,
        height: 3.0,
      },
    ],
  },
  {
    id: 'ab-capital',
    index: '04',
    client: 'AB Capital UAE',
    industry: 'Fintech & Tax Advisory',
    discipline: 'Social & Editorial Creative',
    year: '2025',
    clusterX: 7.8,
    clusterY: 5.8,
    palette: ['#03254c', '#10b981', '#ffffff'],
    swatches: [
      { name: 'Gulf Navy', hex: '#03254C', cmyk: '96 / 74 / 28 / 42' },
      { name: 'Fintech Emerald', hex: '#10B981', cmyk: '76 / 0 / 58 / 0' },
      { name: 'Pure White', hex: '#FFFFFF', cmyk: '0 / 0 / 0 / 0' },
    ],
    typefaces: ['Plus Jakarta Sans', 'IBM Plex Mono'],
    summary:
      'Cross-border digital payment announcement graphics for UAE tax and business advisory channels.',
    outcome: 'Drove high-intent consultation inquiries across LinkedIn and Instagram.',
    artworks: [
      {
        id: 'abc-upi',
        label: 'UPI DIGITAL PAYMENT EXPANSION',
        kind: 'campaign',
        imageSrc: '/graphic-design-portfolio/graphic-k/008.webp',
        offsetX: 0,
        offsetY: 0,
        width: 2.4,
        height: 3.0,
      },
    ],
  },
  {
    id: 'rez-my-tour',
    index: '05',
    client: 'Rez My Tour',
    industry: 'Travel & Tourism',
    discipline: 'Seasonal Brand Campaign',
    year: '2025',
    clusterX: -7.6,
    clusterY: -5.4,
    palette: ['#1e3a8a', '#f97316', '#16a34a'],
    swatches: [
      { name: 'Skyline Blue', hex: '#1E3A8A', cmyk: '94 / 76 / 10 / 8' },
      { name: 'Saffron Ribbon', hex: '#F97316', cmyk: '0 / 68 / 95 / 0' },
      { name: 'Emerald Ribbon', hex: '#16A34A', cmyk: '82 / 8 / 92 / 0' },
    ],
    typefaces: ['Cormorant Garamond', 'Plus Jakarta Sans'],
    summary:
      'Festive Republic Day key visual blending Dubai architectural landmarks with tricolour ribbon typography.',
    outcome: 'Delivered a standout seasonal greeting across travel partner networks.',
    artworks: [
      {
        id: 'rmt-republic',
        label: 'REPUBLIC DAY DUBAI VISUAL',
        kind: 'identity',
        imageSrc: '/graphic-design-portfolio/graphic-k/011.webp',
        offsetX: 0,
        offsetY: 0,
        width: 2.4,
        height: 3.0,
      },
    ],
  },
  {
    id: 'pioneer-acp',
    index: '06',
    client: 'Pioneer Metal Panel',
    industry: 'Architecture & Materials',
    discipline: 'Product & Infographic Design',
    year: '2025',
    clusterX: 0.4,
    clusterY: 7.4,
    palette: ['#334155', '#92400e', '#e2e8f0'],
    swatches: [
      { name: 'Architectural Slate', hex: '#334155', cmyk: '72 / 55 / 42 / 28' },
      { name: 'Corten Rust', hex: '#92400E', cmyk: '22 / 74 / 96 / 26' },
      { name: 'Brushed Alloy', hex: '#E2E8F0', cmyk: '10 / 4 / 3 / 0' },
    ],
    typefaces: ['Plus Jakarta Sans', 'IBM Plex Mono'],
    summary:
      'Clean architectural specification poster showcasing ACP finish textures and 5 core technical factors.',
    outcome: 'Used by B2B dealers and architects as a visual specification sheet.',
    artworks: [
      {
        id: 'pio-5factors',
        label: '5 FACTORS ACP SHOWCASE',
        kind: 'identity',
        imageSrc: '/graphic-design-portfolio/graphic-k/012.webp',
        offsetX: 0,
        offsetY: 0,
        width: 2.4,
        height: 3.0,
      },
    ],
  },
];
