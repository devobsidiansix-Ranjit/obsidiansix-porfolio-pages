import * as THREE from 'three';
import { PILLARS } from '../pb-data';

// Canvas textures for the content-pillar cards: drawn in the browser once the fonts are ready.

type Pillar = (typeof PILLARS)[number];

const W = 768;
const H = 1000;

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  words.forEach((w) => {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width > max && line) {
      lines.push(line);
      line = w;
    } else line = next;
  });
  if (line) lines.push(line);
  return lines;
}

function motif(ctx: CanvasRenderingContext2D, kind: string, color: string, ink: string) {
  ctx.save();
  ctx.translate(W / 2, 330);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 6;
  if (kind === 'rings') {
    for (let i = 0; i < 5; i++) {
      ctx.globalAlpha = 1 - i * 0.17;
      ctx.beginPath();
      ctx.arc(0, 0, 40 + i * 34, -Math.PI * 0.1, Math.PI * (1.3 + i * 0.1));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'wave') {
    for (let k = 0; k < 4; k++) {
      ctx.globalAlpha = 1 - k * 0.2;
      ctx.beginPath();
      for (let x = -260; x <= 260; x += 6) {
        const y = Math.sin(x / 46 + k * 0.9) * (52 - k * 9) + (k - 1.5) * 38;
        if (x === -260) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  } else if (kind === 'quote') {
    ctx.font = 'italic 520px "Times New Roman", Times, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('“', 0, 150);
  } else if (kind === 'frames') {
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.rotate((i - 1) * 0.16);
      ctx.translate((i - 1) * 120, (i % 2) * 20);
      ctx.globalAlpha = i === 1 ? 1 : 0.55;
      ctx.lineWidth = 6;
      ctx.strokeRect(-90, -120, 180, 220);
      ctx.fillRect(-70, -100, 140, 140);
      ctx.restore();
    }
  } else if (kind === 'ticks') {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        const x = -195 + c * 130;
        const y = -130 + r * 130;
        ctx.globalAlpha = (r * 4 + c) % 3 === 0 ? 1 : 0.35;
        ctx.beginPath();
        ctx.arc(x, y, 46, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x - 20, y + 2);
        ctx.lineTo(x - 5, y + 18);
        ctx.lineTo(x + 22, y - 16);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

export function pillarTexture(p: Pillar, i: number, total: number) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, W, H);

  // Header row
  ctx.fillStyle = p.ink;
  ctx.globalAlpha = 0.7;
  ctx.font = '500 26px "IBM Plex Mono", monospace';
  ctx.textBaseline = 'top';
  ctx.fillText(`PILLAR ${String(i + 1).padStart(2, '0')}`, 56, 56);
  ctx.textAlign = 'right';
  ctx.fillText(`/${String(total).padStart(2, '0')}`, W - 56, 56);
  ctx.textAlign = 'left';
  ctx.globalAlpha = 1;
  ctx.fillRect(56, 104, W - 112, 2);

  motif(ctx, p.motif, p.accent, p.ink);

  // Title
  ctx.fillStyle = p.ink;
  ctx.font = '800 76px Unbounded, sans-serif';
  ctx.textBaseline = 'alphabetic';
  const tl = wrap(ctx, p.title, W - 112);
  let y = 640 - (tl.length - 1) * 84;
  tl.forEach((l) => {
    ctx.fillText(l, 56, y);
    y += 84;
  });

  // Body
  ctx.font = '500 30px "Plus Jakarta Sans", sans-serif';
  ctx.globalAlpha = 0.8;
  let by = 712;
  wrap(ctx, p.body, W - 112).forEach((l) => {
    ctx.fillText(l, 56, by);
    by += 42;
  });
  ctx.globalAlpha = 1;

  // Footer
  ctx.fillRect(56, H - 110, W - 112, 2);
  ctx.font = '500 24px "IBM Plex Mono", monospace';
  ctx.fillText(p.formats.toUpperCase(), 56, H - 60);

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
}

export const CARD_ASPECT = W / H;
