import * as THREE from 'three';

export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Canvas-drawn website mockups, used as Three.js textures and as <img> sources.

const FONT = '"Poppins", "Plus Jakarta Sans", system-ui, sans-serif';

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return { c, ctx };
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function toTexture(c: HTMLCanvasElement, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
const C = {
  navy: '#052D69',
  indigo: '#19183A',
  orange: '#FD7B28',
  orangeSoft: '#FF914D',
  peach: '#FCEBE0',
  sky: '#E7F5FD',
  blue: '#086DDD',
  light: '#FAFBFD',
};

function browserChrome(ctx: CanvasRenderingContext2D, w: number, dark: boolean) {
  rr(ctx, 0, 0, w, 54, 0, dark ? '#0f0e24' : '#ffffff');
  [C.orange, C.peach, C.sky].forEach((col, i) => rr(ctx, 24 + i * 22, 20, 13, 13, 7, col));
  rr(ctx, w / 2 - 170, 14, 340, 26, 13, dark ? '#1d1c3d' : '#eef3fa');
  ctx.fillStyle = dark ? 'rgba(255,255,255,0.55)' : 'rgba(5,45,105,0.55)';
  ctx.font = `500 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('your-next-site.com', w / 2, 32);
  ctx.textAlign = 'left';
}

function title(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string, weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

// One mockup per service, 1024 × 640
export function mockupTexture(kind: string) {
  const W = 1024;
  const H = 640;
  const { c, ctx } = canvas(W, H);
  const dark = kind === 'webgl' || kind === 'cms';
  ctx.fillStyle = dark ? C.indigo : C.light;
  ctx.fillRect(0, 0, W, H);
  browserChrome(ctx, W, dark);
  const r = rng(kind.length * 97);

  if (kind === 'grid') {
    // Web design: wireframe board with sticky notes and a component grid
    ctx.strokeStyle = 'rgba(5,45,105,0.12)';
    for (let x = 0; x < W; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 54);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 54; y < H; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    title(ctx, 'Design system', 60, 130, 44, C.indigo);
    const sw = [C.orange, C.navy, C.blue, C.sky, C.peach, C.indigo];
    sw.forEach((col, i) => rr(ctx, 60 + i * 74, 160, 62, 62, 14, col));
    ['Aa  Display', 'Aa  Heading', 'Aa  Body'].forEach((t, i) => title(ctx, t, 60, 280 + i * 46, 30 - i * 6, C.indigo, 600 - i * 100));
    for (let i = 0; i < 6; i++) {
      const x = 560 + (i % 3) * 145;
      const y = 110 + Math.floor(i / 3) * 190;
      rr(ctx, x, y, 128, 170, 16, '#ffffff');
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(5,45,105,0.35)';
      ctx.strokeRect(x + 12, y + 12, 104, 70);
      ctx.setLineDash([]);
      rr(ctx, x + 12, y + 96, 80, 10, 5, 'rgba(25,24,58,0.6)');
      rr(ctx, x + 12, y + 116, 104, 8, 4, 'rgba(25,24,58,0.2)');
      rr(ctx, x + 12, y + 138, 50, 18, 9, i % 2 ? C.orange : C.navy);
    }
    rr(ctx, 60, 470, 300, 110, 10, '#FFE9A8');
    title(ctx, 'Hero needs more air ✦', 80, 520, 22, C.indigo, 500);
  } else if (kind === 'code') {
    // Front-end: editor + live preview
    rr(ctx, 0, 54, 520, H - 54, 0, '#141331');
    ctx.font = '500 17px "IBM Plex Mono", monospace';
    const code = [
      ['export default function Page() {', '#c9b8ff'],
      ['  const { data } = useProducts();', '#e7f5fd'],
      ['  return (', '#e7f5fd'],
      ['    <main className="grid gap-8">', '#8fd0ff'],
      ['      <Hero title="Fast by default" />', '#8fd0ff'],
      ['      {data.map((p) => (', '#e7f5fd'],
      ['        <Card key={p.id} {...p} />', '#8fd0ff'],
      ['      ))}', '#e7f5fd'],
      ['    </main>', '#8fd0ff'],
      ['  );', '#e7f5fd'],
      ['}', '#c9b8ff'],
    ];
    code.forEach(([t, col], i) => {
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillText(String(i + 1).padStart(2, ' '), 20, 110 + i * 36);
      ctx.fillStyle = col;
      ctx.fillText(t, 60, 110 + i * 36);
    });
    rr(ctx, 60 + 9 * 10, 470, 10, 22, 2, C.orange);
    title(ctx, 'Fast by', 570, 190, 54, C.indigo);
    title(ctx, 'default.', 570, 250, 54, C.orange, 400);
    rr(ctx, 570, 290, 150, 44, 22, C.indigo);
    title(ctx, 'Get started', 595, 318, 17, '#fff', 600);
    for (let i = 0; i < 3; i++) rr(ctx, 570 + i * 140, 390, 124, 190, 16, [C.peach, C.sky, '#FFE3CF'][i]);
  } else if (kind === 'cart') {
    // E-commerce: product grid with prices and a cart badge
    title(ctx, 'Shop', 50, 120, 42, C.indigo);
    rr(ctx, W - 160, 80, 110, 44, 22, C.indigo);
    title(ctx, 'Cart · 2', W - 140, 109, 17, '#fff', 600);
    const prices = ['₹2,499', '₹1,299', '₹3,999', '₹899'];
    for (let i = 0; i < 4; i++) {
      const x = 50 + i * 238;
      const g = ctx.createLinearGradient(x, 160, x + 220, 420);
      g.addColorStop(0, [C.blue, C.orange, C.navy, C.orangeSoft][i]);
      g.addColorStop(1, [C.navy, C.peach, C.indigo, C.sky][i]);
      rr(ctx, x, 160, 220, 260, 20, g);
      ctx.beginPath();
      ctx.arc(x + 110, 290, 56, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fill();
      title(ctx, ['Runner', 'Tote', 'Lamp', 'Cap'][i], x, 460, 24, C.indigo, 600);
      title(ctx, prices[i], x, 492, 20, C.orange, 600);
      rr(ctx, x, 515, 220, 46, 23, i === 0 ? C.orange : 'rgba(25,24,58,0.08)');
      title(ctx, 'Add to cart', x + 62, 545, 16, i === 0 ? '#fff' : C.indigo, 600);
    }
  } else if (kind === 'blocks') {
    // CMS: block editor (dark)
    rr(ctx, 0, 54, 250, H - 54, 0, '#0f0e24');
    ['Pages', 'Home', 'About', 'Journal', 'Products', 'Settings'].forEach((t, i) => {
      if (i === 1) rr(ctx, 16, 92 + i * 44, 218, 36, 10, 'rgba(253,123,40,0.18)');
      title(ctx, t, 34, 116 + i * 44, 17, i === 0 ? 'rgba(255,255,255,0.4)' : i === 1 ? C.orange : '#ffffffcc', i === 0 ? 500 : 600);
    });
    const blocks = ['Hero', 'Logos', 'Features', 'Testimonials', 'Call to action'];
    blocks.forEach((b, i) => {
      const y = 92 + i * 104;
      rr(ctx, 290, y, 690, 88, 16, i === 2 ? '#26245a' : '#1d1c3d');
      if (i === 2) {
        ctx.strokeStyle = C.orange;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(290, y, 690, 88, 16);
        ctx.stroke();
      }
      title(ctx, '⋮⋮', 312, y + 52, 20, 'rgba(255,255,255,0.35)', 500);
      title(ctx, b, 350, y + 40, 22, '#fff', 600);
      rr(ctx, 350, y + 54, 200 + r() * 200, 9, 4, 'rgba(255,255,255,0.18)');
      rr(ctx, 880, y + 28, 72, 32, 16, i === 2 ? C.orange : 'rgba(255,255,255,0.1)');
    });
  } else if (kind === 'orb') {
    // WebGL: glowing orb scene (dark)
    const g = ctx.createRadialGradient(W / 2, H / 2 + 30, 20, W / 2, H / 2 + 30, 300);
    g.addColorStop(0, '#ffd2b0');
    g.addColorStop(0.25, C.orange);
    g.addColorStop(0.55, '#3b2a8a');
    g.addColorStop(1, 'rgba(25,24,58,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 54, W, H - 54);
    ctx.strokeStyle = 'rgba(231,245,253,0.35)';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse(W / 2, H / 2 + 30, 150 + i * 60, 40 + i * 18, -0.25, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = `rgba(255,255,255,${r() * 0.8})`;
      ctx.fillRect(r() * W, 54 + r() * (H - 54), 2, 2);
    }
    title(ctx, 'Immersive', 50, 140, 46, '#fff');
    title(ctx, 'by design.', 50, 194, 46, C.orange, 400);
  } else {
    // Performance: Lighthouse-style report
    title(ctx, 'Lighthouse report', 50, 120, 34, C.indigo);
    ['Performance', 'Accessibility', 'Best practices', 'SEO'].forEach((label, i) => {
      const cx = 140 + i * 240;
      const cy = 280;
      ctx.lineWidth = 14;
      ctx.strokeStyle = 'rgba(5,45,105,0.1)';
      ctx.beginPath();
      ctx.arc(cx, cy, 78, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#0cce6b';
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, 78, -Math.PI / 2, Math.PI * 1.5);
      ctx.stroke();
      ctx.textAlign = 'center';
      title(ctx, '100', cx, cy + 16, 46, '#0a8a48');
      title(ctx, label, cx, cy + 130, 18, C.indigo, 500);
      ctx.textAlign = 'left';
    });
    rr(ctx, 50, 470, 924, 110, 18, '#eef3fa');
    ['LCP 1.1s', 'INP 64ms', 'CLS 0.01', 'TBT 0ms'].forEach((t, i) => title(ctx, t, 90 + i * 230, 535, 26, C.navy, 600));
  }
  return toTexture(c);
}

// Responsive layouts for the device screens
export function screenTexture(kind: 'desktop' | 'tablet' | 'phone') {
  const size = kind === 'desktop' ? [1024, 640] : kind === 'tablet' ? [600, 800] : [390, 820];
  const [W, H] = size;
  const { c, ctx } = canvas(W, H);
  ctx.fillStyle = C.light;
  ctx.fillRect(0, 0, W, H);
  const pad = W * 0.06;
  // Nav
  title(ctx, 'Brand.', pad, 52, kind === 'phone' ? 26 : 28, C.indigo, 800);
  if (kind === 'phone') {
    [0, 10, 20].forEach((o) => rr(ctx, W - pad - 30, 32 + o, 30, 4, 2, C.indigo));
  } else {
    rr(ctx, W - pad - 110, 26, 110, 38, 19, C.indigo);
    title(ctx, 'Contact', W - pad - 88, 51, 16, '#fff', 600);
    if (kind === 'desktop') ['Work', 'Studio', 'Journal'].forEach((t, i) => title(ctx, t, W - pad - 420 + i * 95, 51, 16, C.navy, 500));
  }
  const heroText = (x: number, y: number, s: number) => {
    title(ctx, 'NEW COLLECTION', x, y, s * 0.24, C.orange, 600);
    title(ctx, 'Your site,', x, y + s * 1.05, s, C.indigo, 700);
    title(ctx, 'every screen.', x, y + s * 2.05, s, C.blue, 400);
    rr(ctx, x, y + s * 2.6, s * 2.6, s * 0.85, s * 0.42, C.orange);
    title(ctx, 'Shop now', x + s * 0.5, y + s * 3.15, s * 0.32, '#fff', 600);
  };
  const orb = (x: number, y: number, w: number, h: number) => {
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, C.blue);
    g.addColorStop(0.6, C.navy);
    g.addColorStop(1, C.indigo);
    rr(ctx, x, y, w, h, 22, g);
    const rg = ctx.createRadialGradient(x + w / 2, y + h / 2, 4, x + w / 2, y + h / 2, Math.min(w, h) * 0.32);
    rg.addColorStop(0, '#ffd2b0');
    rg.addColorStop(0.5, C.orange);
    rg.addColorStop(1, 'rgba(253,123,40,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x, y, w, h);
  };
  if (kind === 'desktop') {
    heroText(pad, 170, 62);
    orb(W * 0.55, 110, W * 0.39, 340);
    [C.peach, C.sky, '#FFE3CF'].forEach((col, i) => rr(ctx, pad + i * ((W - pad * 2 + 24) / 3), 480, (W - pad * 2 - 48) / 3, 120, 18, col));
  } else if (kind === 'tablet') {
    heroText(pad, 160, 54);
    orb(pad, 430, W - pad * 2, 200);
    [C.peach, C.sky].forEach((col, i) => rr(ctx, pad + i * ((W - pad * 2 + 20) / 2), 660, (W - pad * 2 - 20) / 2, 110, 18, col));
  } else {
    heroText(pad, 160, 40);
    orb(pad, 380, W - pad * 2, 220);
    rr(ctx, pad, 630, W - pad * 2, 140, 18, C.peach);
  }
  return toTexture(c);
}

// Same mockups as data URLs for plain <img> tags
export function mockupImage(kind: string) {
  const tex = mockupTexture(kind);
  const url = (tex.image as HTMLCanvasElement).toDataURL('image/webp', 0.9);
  tex.dispose();
  return url;
}
