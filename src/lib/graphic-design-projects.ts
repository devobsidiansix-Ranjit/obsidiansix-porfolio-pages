export type Swatch = {
  name: string;
  hex: string;
  cmyk: string;
};

export type ArtworkItem = {
  id: string;
  label: string;
  kind: 'identity' | 'packaging' | 'campaign' | 'typography';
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
    id: 'ten-on-ten',
    index: '01',
    client: 'Ten On Ten Stays',
    industry: 'Luxury Hospitality',
    discipline: 'Brand Identity',
    year: '2025',
    clusterX: 0,
    clusterY: 0,
    palette: ['#1c1917', '#c8a97e', '#f5efe6'],
    swatches: [
      { name: 'Obsidian Stone', hex: '#1C1917', cmyk: '72 / 68 / 67 / 80' },
      { name: 'Warm Travertine', hex: '#C8A97E', cmyk: '21 / 31 / 53 / 0' },
      { name: 'Linen Cream', hex: '#F5EFE6', cmyk: '3 / 4 / 8 / 0' },
    ],
    typefaces: ['Cormorant Garamond', 'Space Mono'],
    summary: 'Bespoke hospitality identity, architectural monogram, and print-to-digital booking collateral.',
    outcome: 'Elevated luxury brand positioning and direct-booking conversion.',
    artworks: [
      { id: 'tot-1', label: 'MONOGRAM & GRID', kind: 'identity', offsetX: -1.45, offsetY: 0.75, width: 2.6, height: 1.85 },
      { id: 'tot-2', label: 'KEYCARD & PRINT SUITE', kind: 'packaging', offsetX: 1.5, offsetY: 0.55, width: 2.4, height: 1.65 },
      { id: 'tot-3', label: 'TYPOGRAPHIC SPECIMEN', kind: 'typography', offsetX: -0.1, offsetY: -1.35, width: 2.8, height: 1.6 },
    ],
  },
  {
    id: 'pachmarhi-ayurveda',
    index: '02',
    client: 'Pachmarhi Ayurveda',
    industry: 'Healthcare & Botanicals',
    discipline: 'Packaging & Identity',
    year: '2025',
    clusterX: 8.5,
    clusterY: -2.2,
    palette: ['#132a1e', '#4f772d', '#ecf39e'],
    swatches: [
      { name: 'Forest Bark', hex: '#132A1E', cmyk: '82 / 48 / 76 / 54' },
      { name: 'Herbarium Sage', hex: '#4F772D', cmyk: '71 / 28 / 95 / 12' },
      { name: 'Botanical Mist', hex: '#ECF39E', cmyk: '10 / 0 / 45 / 0' },
    ],
    typefaces: ['Playfair Display', 'Space Grotesk'],
    summary: 'Earthy apothecary packaging system, botanical emblem, and D2C product label hierarchy.',
    outcome: 'Unified offline herbal heritage with modern e-commerce shelf presence.',
    artworks: [
      { id: 'pa-1', label: 'APOTHECARY LABEL', kind: 'packaging', offsetX: -1.3, offsetY: 0.65, width: 2.5, height: 1.9 },
      { id: 'pa-2', label: 'BOTANICAL SEAL', kind: 'identity', offsetX: 1.45, offsetY: 0.35, width: 2.2, height: 1.6 },
      { id: 'pa-3', label: 'CARTON DIELINE', kind: 'campaign', offsetX: 0.1, offsetY: -1.35, width: 2.7, height: 1.55 },
    ],
  },
  {
    id: 'd2c-pet-skincare',
    index: '03',
    client: 'D2C Pet & Skincare',
    industry: 'D2C E-Commerce',
    discipline: 'Performance Creatives',
    year: '2025',
    clusterX: -8.2,
    clusterY: 2.6,
    palette: ['#2b193d', '#ff6b6b', '#ffe66d'],
    swatches: [
      { name: 'Plum Ink', hex: '#2B193D', cmyk: '78 / 92 / 38 / 42' },
      { name: 'Coral Punch', hex: '#FF6B6B', cmyk: '0 / 70 / 52 / 0' },
      { name: 'Citrus Pop', hex: '#FFE66D', cmyk: '2 / 7 / 68 / 0' },
    ],
    typefaces: ['Space Grotesk', 'Space Mono'],
    summary: 'High-velocity Meta & Google ad creative systems engineered for creative testing and thumb-stop clarity.',
    outcome: 'Reduced wasted ad spend and scaled daily D2C order volume.',
    artworks: [
      { id: 'd2c-1', label: 'AD CREATIVE MATRIX', kind: 'campaign', offsetX: -1.4, offsetY: 0.7, width: 2.5, height: 1.85 },
      { id: 'd2c-2', label: 'SKU PACKAGING', kind: 'packaging', offsetX: 1.4, offsetY: 0.45, width: 2.3, height: 1.7 },
      { id: 'd2c-3', label: 'TYPE & BADGE SYSTEM', kind: 'typography', offsetX: 0.0, offsetY: -1.35, width: 2.65, height: 1.55 },
    ],
  },
  {
    id: 'sportsxcoin',
    index: '04',
    client: 'SportsXCoin',
    industry: 'Web3 & Sports',
    discipline: 'Brand & Campaign',
    year: '2024',
    clusterX: 7.8,
    clusterY: 5.8,
    palette: ['#091526', '#23e4cb', '#7b2cbf'],
    swatches: [
      { name: 'Midnight Pitch', hex: '#091526', cmyk: '92 / 76 / 48 / 64' },
      { name: 'Kinetic Teal', hex: '#23E4CB', cmyk: '65 / 0 / 34 / 0' },
      { name: 'Ultraviolet', hex: '#7B2CBF', cmyk: '68 / 88 / 0 / 0' },
    ],
    typefaces: ['Space Grotesk', 'Space Mono'],
    summary: 'Futuristic sports-token emblem, 3D launch key visuals, and pre-sale campaign graphics.',
    outcome: 'Built a cohesive Web3 visual ecosystem driving pre-sale momentum.',
    artworks: [
      { id: 'sxc-1', label: 'TOKEN EMBLEM', kind: 'identity', offsetX: -1.35, offsetY: 0.7, width: 2.45, height: 1.75 },
      { id: 'sxc-2', label: 'LAUNCH KEY VISUAL', kind: 'campaign', offsetX: 1.45, offsetY: 0.5, width: 2.5, height: 1.75 },
      { id: 'sxc-3', label: 'SOCIAL MODULES', kind: 'typography', offsetX: 0.0, offsetY: -1.3, width: 2.7, height: 1.5 },
    ],
  },
  {
    id: 'prime-play',
    index: '05',
    client: 'Prime Play',
    industry: 'Sports Technology',
    discipline: 'Identity & UI Graphics',
    year: '2024',
    clusterX: -7.6,
    clusterY: -5.4,
    palette: ['#101820', '#fee715', '#00a896'],
    swatches: [
      { name: 'Carbon Turf', hex: '#101820', cmyk: '85 / 68 / 55 / 72' },
      { name: 'Volt Yellow', hex: '#FEE715', cmyk: '4 / 5 / 92 / 0' },
      { name: 'Stadium Mint', hex: '#00A896', cmyk: '82 / 5 / 52 / 0' },
    ],
    typefaces: ['Space Grotesk', 'Space Mono'],
    summary: 'Bold athletic visual language, custom icon suite, and modular commerce promo banners.',
    outcome: 'Delivered a scalable visual system across ReactJS storefront & campaigns.',
    artworks: [
      { id: 'pp-1', label: 'ATHLETIC WORDMARK', kind: 'identity', offsetX: -1.35, offsetY: 0.65, width: 2.45, height: 1.7 },
      { id: 'pp-2', label: 'PROMO SYSTEM', kind: 'campaign', offsetX: 1.4, offsetY: 0.45, width: 2.4, height: 1.7 },
      { id: 'pp-3', label: 'ICONOGRAPHY GRID', kind: 'typography', offsetX: 0.0, offsetY: -1.3, width: 2.6, height: 1.5 },
    ],
  },
  {
    id: 'book-publisher',
    index: '06',
    client: 'Legacy Book Publisher',
    industry: 'Publishing & Education',
    discipline: 'Editorial & Social',
    year: '2024',
    clusterX: 0.4,
    clusterY: 7.4,
    palette: ['#22181c', '#e07a5f', '#f4f1de'],
    swatches: [
      { name: 'Press Ink', hex: '#22181C', cmyk: '68 / 72 / 64 / 76' },
      { name: 'Terracotta', hex: '#E07A5F', cmyk: '8 / 62 / 62 / 0' },
      { name: 'Editorial Rag', hex: '#F4F1DE', cmyk: '4 / 4 / 12 / 0' },
    ],
    typefaces: ['Playfair Display', 'Space Grotesk'],
    summary: 'Editorial-to-digital visual transformation turning print catalogs into viral social carousels.',
    outcome: 'Generated millions in organic reach and sustained reader engagement.',
    artworks: [
      { id: 'bp-1', label: 'EDITORIAL COVERS', kind: 'packaging', offsetX: -1.4, offsetY: 0.65, width: 2.45, height: 1.85 },
      { id: 'bp-2', label: 'CAROUSEL TEMPLATES', kind: 'campaign', offsetX: 1.4, offsetY: 0.5, width: 2.4, height: 1.65 },
      { id: 'bp-3', label: 'SERIF TYPE SYSTEM', kind: 'typography', offsetX: 0.0, offsetY: -1.3, width: 2.65, height: 1.5 },
    ],
  },
  {
    id: 'us-ngo',
    index: '07',
    client: 'US-Based NGO',
    industry: 'Non-Profit',
    discipline: 'Campaigns & Visuals',
    year: '2024',
    clusterX: -0.6,
    clusterY: -7.6,
    palette: ['#0f2936', '#3a86ff', '#e0fbfc'],
    swatches: [
      { name: 'Civic Navy', hex: '#0F2936', cmyk: '90 / 62 / 46 / 52' },
      { name: 'Impact Blue', hex: '#3A86FF', cmyk: '72 / 42 / 0 / 0' },
      { name: 'Clean Sky', hex: '#E0FBFC', cmyk: '12 / 0 / 4 / 0' },
    ],
    typefaces: ['Space Grotesk', 'Space Mono'],
    summary: 'Human-centered impact graphics, donor report layouts, and accessible campaign posters.',
    outcome: 'Streamlined visual storytelling to boost recurring donor contributions.',
    artworks: [
      { id: 'ngo-1', label: 'IMPACT REPORT', kind: 'typography', offsetX: -1.35, offsetY: 0.65, width: 2.45, height: 1.8 },
      { id: 'ngo-2', label: 'DONOR CAMPAIGN', kind: 'campaign', offsetX: 1.4, offsetY: 0.45, width: 2.4, height: 1.65 },
      { id: 'ngo-3', label: 'BADGE & SEAL', kind: 'identity', offsetX: 0.0, offsetY: -1.3, width: 2.6, height: 1.5 },
    ],
  },
  {
    id: 'girls-mba',
    index: '08',
    client: 'Girls MBA Institute',
    industry: 'Higher Education',
    discipline: 'Institutional Branding',
    year: '2024',
    clusterX: 15.2,
    clusterY: 1.8,
    palette: ['#2c1638', '#d90429', '#edf2f4'],
    swatches: [
      { name: 'Academic Plum', hex: '#2C1638', cmyk: '76 / 92 / 34 / 45' },
      { name: 'Crimson Crest', hex: '#D90429', cmyk: '6 / 98 / 88 / 0' },
      { name: 'Parchment', hex: '#EDF2F4', cmyk: '6 / 2 / 3 / 0' },
    ],
    typefaces: ['Cormorant Garamond', 'Space Mono'],
    summary: 'Modern academic crest, admissions prospectus design, and multi-channel enrollment visuals.',
    outcome: 'Modernized institutional prestige across print and digital admissions.',
    artworks: [
      { id: 'gmba-1', label: 'ACADEMIC CREST', kind: 'identity', offsetX: -1.35, offsetY: 0.65, width: 2.45, height: 1.8 },
      { id: 'gmba-2', label: 'PROSPECTUS SPREAD', kind: 'packaging', offsetX: 1.4, offsetY: 0.45, width: 2.4, height: 1.65 },
      { id: 'gmba-3', label: 'ADMISSION POSTERS', kind: 'campaign', offsetX: 0.0, offsetY: -1.3, width: 2.6, height: 1.5 },
    ],
  },
];
