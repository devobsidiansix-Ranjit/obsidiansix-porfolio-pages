import * as THREE from 'three';
import { mockupTexture } from './textures';

// Canvas artwork for the 3D cards: service cards, format cards, process cards and a shared back.
// Drawn after fonts load, at high resolution so the text stays sharp in 3D.

const SANS = '"Poppins", "Plus Jakarta Sans", system-ui, sans-serif';
const SERIF = '"Times New Roman", Times, Georgia, serif';
const INK = '#19183A';
const NAVY = '#052D69';
const ORANGE = '#FD7B28';

function make(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext('2d')! };
}

function tex(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace; // shaders pass colours straight through
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

// Wraps text to a width; returns the y after the last line
function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number) {
  const words = text.split(' ');
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y);
      line = w;
      y += lh;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, y);
  return y + lh;
}

function pill(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, fill: string | null, color: string, stroke?: string) {
  ctx.font = `600 ${size}px ${SANS}`;
  const w = ctx.measureText(text).width + size * 1.4;
  const h = size * 2;
  rr(ctx, x, y, w, h, h / 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + size * 0.7, y + h / 2 + 1);
  ctx.textBaseline = 'alphabetic';
  return w;
}

function shot(ctx: CanvasRenderingContext2D, kind: string, x: number, y: number, w: number, h: number, r: number) {
  const m = mockupTexture(kind);
  ctx.save();
  ctx.shadowColor = 'rgba(25,24,58,0.28)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.restore();
  ctx.save();
  rr(ctx, x, y, w, h, r);
  ctx.clip();
  ctx.drawImage(m.image as HTMLCanvasElement, x, y, w, h);
  ctx.restore();
  m.dispose();
}

// Format card, 1200 × 920: framed mockup with a caption
export function formatCard(f: { title: string; body: string; art: string; tone: string }, i: number) {
  const W = 1200;
  const H = 920;
  const { c, ctx } = make(W, H);
  const dark = f.tone === INK;
  ctx.fillStyle = f.tone;
  ctx.fillRect(0, 0, W, H);
  shot(ctx, f.art, 44, 44, W - 88, (W - 88) * 0.625, 30);
  ctx.fillStyle = dark ? '#fff' : INK;
  ctx.font = `600 56px ${SANS}`;
  ctx.fillText(f.title, 56, 820);
  ctx.font = `400 28px ${SANS}`;
  ctx.fillStyle = dark ? 'rgba(255,255,255,0.7)' : 'rgba(25,24,58,0.68)';
  ctx.fillText(f.body, 56, 868);
  pill(ctx, `0${i + 1}`, W - 140, 776, 26, dark ? ORANGE : INK, dark ? INK : '#fff');
  return tex(c);
}

// Process card, 1200 × 820
export function processCard(p: { title: string; weeks: string; body: string }, i: number, n: number, bg: string) {
  const W = 1200;
  const H = 820;
  const { c, ctx } = make(W, H);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const P = 72;
  const onOrange = bg === ORANGE;
  ctx.font = `600 240px ${SANS}`;
  ctx.lineWidth = 3;
  ctx.strokeStyle = onOrange ? INK : ORANGE;
  ctx.strokeText(`0${i + 1}`, W - 440, 270);
  ctx.fillStyle = onOrange ? INK : NAVY;
  ctx.font = `600 30px ${SANS}`;
  ctx.fillText(p.weeks.toUpperCase(), P, P + 30);
  ctx.fillStyle = INK;
  ctx.font = `600 120px ${SANS}`;
  ctx.fillText(p.title, P, 330);
  ctx.font = `400 36px ${SANS}`;
  ctx.fillStyle = 'rgba(25,24,58,0.8)';
  wrap(ctx, p.body, P, 430, 820, 54);
  // Step dots
  for (let k = 0; k < n; k++) {
    rr(ctx, P + k * 70, H - P - 12, k === i ? 56 : 14, 14, 7);
    ctx.fillStyle = k <= i ? (onOrange ? INK : ORANGE) : 'rgba(25,24,58,0.15)';
    ctx.fill();
  }
  return tex(c);
}

// Shared card back: navy with an orange dot field and the wordmark
export function cardBack(w: number, h: number) {
  const { c, ctx } = make(w, h);
  ctx.fillStyle = NAVY;
  ctx.fillRect(0, 0, w, h);
  for (let y = 30; y < h; y += 44) {
    for (let x = 30; x < w; x += 44) {
      const d = Math.hypot(x - w / 2, y - h / 2) / Math.hypot(w / 2, h / 2);
      ctx.fillStyle = `rgba(253,123,40,${0.08 + (1 - d) * 0.35})`;
      ctx.beginPath();
      ctx.arc(x, y, 3 + (1 - d) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = `600 ${Math.round(h * 0.11)}px ${SANS}`;
  const word = 'Obsidian';
  const ww = ctx.measureText(word).width;
  ctx.font = `italic 400 ${Math.round(h * 0.12)}px ${SERIF}`;
  const sw = ctx.measureText('Six').width;
  const x0 = w / 2 - (ww + sw) / 2;
  ctx.textAlign = 'left';
  ctx.font = `600 ${Math.round(h * 0.11)}px ${SANS}`;
  ctx.fillText(word, x0, h / 2 + h * 0.04);
  ctx.font = `italic 400 ${Math.round(h * 0.12)}px ${SERIF}`;
  ctx.fillStyle = ORANGE;
  ctx.fillText('Six', x0 + ww + 6, h / 2 + h * 0.04);
  return tex(c);
}

// Service tile, portrait 1000 × 1240, for the curved ribbon: a big mockup, the title and tags.
// The longer description lives in the page text below the ribbon.
export function serviceTile(s: { title: string; tags: readonly string[]; art: string }, i: number, n: number, bg: string) {
  const W = 1000;
  const H = 1240;
  const { c, ctx } = make(W, H);
  const dark = bg === NAVY || bg === INK;
  const ink = dark ? '#fff' : INK;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const P = 60;
  pill(ctx, `0${i + 1}`, P, P, 26, null, ink, ink);
  ctx.font = `600 24px ${SANS}`;
  ctx.fillStyle = dark ? 'rgba(255,255,255,0.6)' : 'rgba(25,24,58,0.55)';
  ctx.textAlign = 'right';
  ctx.fillText(`SERVICE / 0${n}`, W - P, P + 34);
  ctx.textAlign = 'left';
  shot(ctx, s.art, P, 170, W - P * 2, (W - P * 2) * 0.64, 26);
  ctx.fillStyle = bg === ORANGE ? INK : ORANGE;
  rr(ctx, P, 790, 90, 6, 3);
  ctx.fill();
  ctx.fillStyle = ink;
  ctx.font = `600 78px ${SANS}`;
  wrap(ctx, s.title, P, 900, W - P * 2, 84);
  let x = P;
  s.tags.forEach((t) => (x += pill(ctx, t, x, H - P - 52, 22, dark ? '#fff' : INK, dark ? INK : '#fff') + 10));
  return tex(c);
}
