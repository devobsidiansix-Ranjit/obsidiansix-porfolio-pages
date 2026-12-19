import * as THREE from 'three';

// Canvas-drawn ad creatives (feed posts, Stories, Reels, carousels, offers, lead forms).
// One drawing routine feeds both the WebGL tunnel (as textures) and the DOM (as data URLs),
// so the page never downloads an image. Brand names are placeholders ("yourbrand").

export type Kind = 'feed' | 'story' | 'reel' | 'carousel' | 'offer' | 'lead';
export type Spec = { kind: Kind; bg: string; bg2: string; fg: string; accent: string; head: string; cta: string; shape: number };

const SANS = '"Plus Jakarta Sans", system-ui, sans-serif';
const DISPLAY = '"Unbounded", "Plus Jakarta Sans", sans-serif';

export const SPECS: Spec[] = [
  { kind: 'feed', bg: '#F6EFE2', bg2: '#FCEBE0', fg: '#19183A', accent: '#FD7B28', head: 'Made for mornings', cta: 'Shop now', shape: 0 },
  { kind: 'reel', bg: '#FD7B28', bg2: '#FFB27F', fg: '#19183A', accent: '#FFFFFF', head: 'Watch it in 15s', cta: 'Learn more', shape: 1 },
  { kind: 'story', bg: '#052D69', bg2: '#2F6BFF', fg: '#FFFFFF', accent: '#FD7B28', head: 'New season drop', cta: 'Shop now', shape: 2 },
  { kind: 'carousel', bg: '#E7F5FD', bg2: '#FFFFFF', fg: '#19183A', accent: '#2F6BFF', head: 'Pick your colour', cta: 'See all', shape: 3 },
  { kind: 'offer', bg: '#FCEBE0', bg2: '#F6EFE2', fg: '#19183A', accent: '#FD7B28', head: 'Free delivery this week', cta: 'Order now', shape: 0 },
  { kind: 'lead', bg: '#FFFFFF', bg2: '#E7F5FD', fg: '#19183A', accent: '#2F6BFF', head: 'Get a free quote', cta: 'Sign up', shape: 2 },
  { kind: 'reel', bg: '#19183A', bg2: '#2F6BFF', fg: '#FFFFFF', accent: '#FD7B28', head: '3 ways to use it', cta: 'Watch more', shape: 3 },
  { kind: 'feed', bg: '#2F6BFF', bg2: '#7FA4FF', fg: '#FFFFFF', accent: '#FD7B28', head: 'Built to last', cta: 'Learn more', shape: 1 },
  { kind: 'story', bg: '#FFB27F', bg2: '#FD7B28', fg: '#19183A', accent: '#19183A', head: 'Last chance', cta: 'Book now', shape: 0 },
  { kind: 'carousel', bg: '#19183A', bg2: '#052D69', fg: '#FFFFFF', accent: '#FD7B28', head: 'Before & after', cta: 'Swipe', shape: 2 },
  { kind: 'offer', bg: '#052D69', bg2: '#19183A', fg: '#FFFFFF', accent: '#FFB27F', head: 'Try it for 14 days', cta: 'Start now', shape: 1 },
  { kind: 'lead', bg: '#F6EFE2', bg2: '#FFFFFF', fg: '#19183A', accent: '#FD7B28', head: 'Book a call', cta: 'Get in touch', shape: 3 },
];

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number) {
  let line = '';
  for (const w of text.split(' ')) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > maxW && line) {
      ctx.fillText(line, x, y);
      line = w;
      y += lh;
    } else line = t;
  }
  if (line) ctx.fillText(line, x, y);
  return y + lh;
}

// The "product": a glossy object built from circles and rounded shapes, with a soft floor shadow
function product(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, spec: Spec) {
  ctx.save();
  ctx.fillStyle = 'rgba(25,24,58,0.18)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + s * 0.62, s * 0.62, s * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createLinearGradient(cx - s, cy - s, cx + s, cy + s);
  g.addColorStop(0, spec.accent);
  g.addColorStop(1, shade(spec.accent, -0.35));
  ctx.fillStyle = g;
  if (spec.shape === 0) {
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.55, 0, Math.PI * 2);
    ctx.fill();
  } else if (spec.shape === 1) {
    rr(ctx, cx - s * 0.32, cy - s * 0.62, s * 0.64, s * 1.2, s * 0.16);
    ctx.fill();
    ctx.fillStyle = spec.fg;
    rr(ctx, cx - s * 0.16, cy - s * 0.78, s * 0.32, s * 0.2, s * 0.06);
    ctx.fill();
  } else if (spec.shape === 2) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - s * 0.62);
    ctx.lineTo(cx + s * 0.58, cy + s * 0.5);
    ctx.lineTo(cx - s * 0.58, cy + s * 0.5);
    ctx.closePath();
    ctx.fill();
  } else {
    rr(ctx, cx - s * 0.52, cy - s * 0.4, s * 1.04, s * 0.84, s * 0.42);
    ctx.fill();
  }
  // highlight
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(cx - s * 0.16, cy - s * 0.2, s * 0.14, s * 0.07, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.round(Math.min(255, Math.max(0, k < 0 ? c * (1 + k) : c + (255 - c) * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

function button(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, w: number, h: number, fill: string, color: string) {
  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.fillStyle = color;
  ctx.font = `700 ${h * 0.4}px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2 + 1);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

function header(ctx: CanvasRenderingContext2D, w: number, u: number, fg: string, accent: string) {
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(u * 5.5, u * 5.5, u * 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.font = `700 ${u * 2.6}px ${SANS}`;
  ctx.fillText('yourbrand', u * 10.5, u * 5);
  ctx.globalAlpha = 0.6;
  ctx.font = `500 ${u * 2.1}px ${SANS}`;
  ctx.fillText('Sponsored', u * 10.5, u * 8);
  ctx.globalAlpha = 1;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(w - u * 4 - i * u * 1.6, u * 5.5, u * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawCreative(spec: Spec, w: number, h: number, round = false) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const u = w / 100;
  if (round) {
    rr(ctx, 0, 0, w, h, u * 6);
    ctx.clip();
  }
  const bg = ctx.createLinearGradient(0, 0, w * 0.4, h);
  bg.addColorStop(0, spec.bg);
  bg.addColorStop(1, spec.bg2);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  // soft blobs
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = spec.accent;
  ctx.beginPath();
  ctx.arc(w * 0.85, h * 0.18, w * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  const { kind } = spec;
  if (kind === 'feed' || kind === 'carousel') {
    // header / image / cta strip / reactions
    ctx.fillStyle = kind === 'feed' && spec.fg === '#FFFFFF' ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.55)';
    ctx.fillRect(0, 0, w, u * 11);
    header(ctx, w, u, spec.fg, spec.accent);
    const imgTop = u * 11;
    const stripH = u * 13;
    const imgH = h - imgTop - stripH - u * 9;
    product(ctx, w / 2, imgTop + imgH * 0.56, Math.min(w * 0.42, imgH * 0.5), spec);
    ctx.fillStyle = spec.fg;
    ctx.font = `800 ${u * 7}px ${DISPLAY}`;
    wrap(ctx, spec.head, u * 6, imgTop + u * 12, w * 0.8, u * 8);
    if (kind === 'carousel') {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(w - u * 7, imgTop + imgH / 2, u * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#19183A';
      ctx.font = `700 ${u * 4}px ${SANS}`;
      ctx.textAlign = 'center';
      ctx.fillText('›', w - u * 7, imgTop + imgH / 2 + u * 1.5);
      ctx.textAlign = 'left';
      for (let i = 0; i < 5; i++) {
        ctx.globalAlpha = i === 0 ? 1 : 0.35;
        ctx.fillStyle = spec.fg;
        ctx.beginPath();
        ctx.arc(w / 2 - u * 6 + i * u * 3, imgTop + imgH - u * 3, u * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    const sy = imgTop + imgH;
    ctx.fillStyle = spec.fg === '#FFFFFF' ? 'rgba(0,0,0,0.25)' : '#FFFFFF';
    ctx.fillRect(0, sy, w, stripH);
    ctx.fillStyle = spec.fg;
    ctx.font = `600 ${u * 3}px ${SANS}`;
    ctx.fillText('yourbrand.com', u * 5, sy + stripH * 0.42);
    ctx.globalAlpha = 0.6;
    ctx.font = `500 ${u * 2.6}px ${SANS}`;
    ctx.fillText(spec.head, u * 5, sy + stripH * 0.74);
    ctx.globalAlpha = 1;
    button(ctx, spec.cta, w - u * 31, sy + stripH * 0.22, u * 26, stripH * 0.56, spec.accent, spec.accent === '#FFFFFF' ? '#19183A' : '#FFFFFF');
    // reactions row
    ctx.fillStyle = spec.fg;
    ctx.globalAlpha = 0.75;
    const ry = sy + stripH + u * 4.5;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(u * 7 + i * u * 8, ry, u * 2, 0, Math.PI * 2);
      ctx.lineWidth = u * 0.7;
      ctx.strokeStyle = spec.fg;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (kind === 'story' || kind === 'reel') {
    product(ctx, w / 2, h * 0.46, w * 0.42, spec);
    if (kind === 'story') {
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i === 0 ? spec.fg : 'rgba(255,255,255,0.35)';
        rr(ctx, u * 4 + i * u * 23.3, u * 3, u * 21.5, u * 0.9, u * 0.5);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = spec.accent;
      ctx.beginPath();
      ctx.arc(u * 8, u * 10, u * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = spec.fg;
      ctx.font = `700 ${u * 3}px ${SANS}`;
      ctx.fillText('yourbrand · Sponsored', u * 13, u * 11);
      ctx.font = `800 ${u * 9}px ${DISPLAY}`;
      wrap(ctx, spec.head, u * 7, h * 0.72, w * 0.86, u * 10);
      button(ctx, `${spec.cta} ↑`, w / 2 - u * 22, h - u * 18, u * 44, u * 10, spec.fg, spec.bg);
    } else {
      // right rail
      ctx.fillStyle = spec.fg;
      for (let i = 0; i < 4; i++) {
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.arc(w - u * 8, h * 0.5 + i * u * 11, u * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // play button
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(w / 2, h * 0.46, u * 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#19183A';
      ctx.beginPath();
      ctx.moveTo(w / 2 - u * 2.4, h * 0.46 - u * 3.6);
      ctx.lineTo(w / 2 + u * 4, h * 0.46);
      ctx.lineTo(w / 2 - u * 2.4, h * 0.46 + u * 3.6);
      ctx.fill();
      ctx.fillStyle = spec.fg;
      ctx.font = `700 ${u * 3.4}px ${SANS}`;
      ctx.fillText('@yourbrand', u * 6, h - u * 30);
      ctx.font = `800 ${u * 7.5}px ${DISPLAY}`;
      wrap(ctx, spec.head, u * 6, h - u * 20, w * 0.7, u * 8.5);
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.fillRect(0, h - u * 2, w, u * 2);
      ctx.fillStyle = spec.accent;
      ctx.fillRect(0, h - u * 2, w * 0.38, u * 2);
      ctx.font = `800 ${u * 3.4}px ${SANS}`;
      ctx.fillStyle = spec.fg;
      ctx.fillText('Reels', u * 6, u * 8);
    }
  } else if (kind === 'offer') {
    header(ctx, w, u, spec.fg, spec.accent);
    ctx.fillStyle = spec.fg;
    ctx.font = `900 ${u * 11}px ${DISPLAY}`;
    const end = wrap(ctx, spec.head, u * 7, h * 0.3, w * 0.86, u * 12);
    product(ctx, w * 0.62, Math.min(h * 0.72, end + h * 0.2), w * 0.34, spec);
    ctx.save();
    ctx.translate(w * 0.24, Math.min(h * 0.7, end + h * 0.16));
    ctx.rotate(-0.2);
    ctx.fillStyle = spec.accent;
    ctx.beginPath();
    ctx.arc(0, 0, u * 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = spec.accent === '#FFB27F' ? '#19183A' : '#FFFFFF';
    ctx.font = `800 ${u * 4.2}px ${DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.fillText('NEW', 0, u * 1.5);
    ctx.restore();
    ctx.textAlign = 'left';
    button(ctx, spec.cta, u * 7, h - u * 16, w - u * 14, u * 10, spec.fg, spec.bg);
  } else {
    // lead form
    header(ctx, w, u, spec.fg, spec.accent);
    ctx.fillStyle = spec.fg;
    ctx.font = `800 ${u * 8}px ${DISPLAY}`;
    let y = wrap(ctx, spec.head, u * 7, h * 0.22, w * 0.86, u * 9.5);
    y += u * 2;
    ['Full name', 'Email', 'Phone'].forEach((f) => {
      rr(ctx, u * 7, y, w - u * 14, u * 10, u * 2.4);
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fill();
      ctx.lineWidth = u * 0.4;
      ctx.strokeStyle = 'rgba(25,24,58,0.15)';
      ctx.stroke();
      ctx.fillStyle = 'rgba(25,24,58,0.45)';
      ctx.font = `500 ${u * 3.2}px ${SANS}`;
      ctx.fillText(f, u * 11, y + u * 6.2);
      y += u * 13;
    });
    button(ctx, spec.cta, u * 7, Math.min(y + u * 2, h - u * 16), w - u * 14, u * 10, spec.accent, '#FFFFFF');
  }
  return c;
}

export function creativeURL(spec: Spec, w: number, h: number) {
  return drawCreative(spec, w, h).toDataURL('image/jpeg', 0.86);
}

export function creativeTexture(spec: Spec, w: number, h: number) {
  const t = new THREE.CanvasTexture(drawCreative(spec, w, h, true));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
