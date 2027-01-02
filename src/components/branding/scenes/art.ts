import * as THREE from 'three';

// Canvas artwork for the 3D scenes: the six "brand anatomy" layers and the touchpoint mockups.
// Drawn in the browser after fonts load, so they cost no network requests.

const DISPLAY = '"Unbounded", "Arial Black", sans-serif';
const SANS = '"Poppins", system-ui, sans-serif';
const MONO = '"IBM Plex Mono", ui-monospace, monospace';
const SERIF = '"Times New Roman", Times, Georgia, serif';
export const INK = '#19183A';
export const NAVY = '#052D69';
export const ORANGE = '#0070B8';
export const CREAM = '#FFFFFF';
export const SKY = '#E7F5FD';
export const PEACH = '#FCEBE0';

function make(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext('2d')! };
}

export function toTexture(c: HTMLCanvasElement, anisotropy = 8) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = anisotropy;
  return t;
}

function mark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${size}px ${DISPLAY}`;
  ctx.fillText('O6', x, y + size * 0.04);
  ctx.restore();
}

function label(ctx: CanvasRenderingContext2D, n: string, title: string, color: string, w: number) {
  ctx.fillStyle = color;
  ctx.font = `500 30px ${MONO}`;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillText(`${n} / ${title.toUpperCase()}`, 70, 100);
  ctx.textAlign = 'right';
  ctx.fillText('OBSIDIAN SIX — BRAND SYSTEM', w - 70, 100);
  ctx.textAlign = 'left';
}

function frame(ctx: CanvasRenderingContext2D, w: number, h: number, bg: string) {
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, 44);
  ctx.fill();
}

// ---------- Brand anatomy layers ----------
export function anatomyLayer(i: number) {
  const W = 1400;
  const H = 960;
  const { c, ctx } = make(W, H);
  const line = (color: string, lw = 3) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
  };
  if (i === 0) {
    frame(ctx, W, H, CREAM);
    label(ctx, '01', 'Mark', INK, W);
    // construction geometry behind the monogram
    line('rgba(0, 112, 184,0.8)', 3);
    ctx.beginPath();
    ctx.arc(W / 2 - 170, H / 2 + 30, 250, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(W / 2 + 190, H / 2 + 30, 250, 0, Math.PI * 2);
    ctx.stroke();
    line('rgba(25,24,58,0.18)', 2);
    for (let k = 0; k < 7; k++) {
      ctx.beginPath();
      ctx.moveTo(140, 220 + k * 100);
      ctx.lineTo(W - 140, 220 + k * 100);
      ctx.stroke();
    }
    mark(ctx, W / 2, H / 2 + 30, 400, INK);
  } else if (i === 1) {
    frame(ctx, W, H, '#FFFFFF');
    label(ctx, '02', 'Colour', INK, W);
    const sw = [
      [INK, 'Ink', '#19183A', '#fff'], [NAVY, 'Deep blue', '#052D69', '#fff'], [ORANGE, 'Bright blue', '#0070B8', '#fff'],
      [CREAM, 'White', '#FFFFFF', INK], [PEACH, 'Peach', '#FCEBE0', INK], [SKY, 'Sky', '#E7F5FD', INK],
    ];
    const bw = (W - 140 - 5 * 18) / 6;
    sw.forEach(([col, name, hex, txt], k) => {
      const x = 70 + k * (bw + 18);
      const hh = 620 - (k % 3) * 70;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.roundRect(x, H - 90 - hh, bw, hh, 26);
      ctx.fill();
      if (k >= 3) {
        line('rgba(25,24,58,0.12)', 2);
        ctx.stroke();
      }
      ctx.fillStyle = txt;
      ctx.font = `700 34px ${SANS}`;
      ctx.fillText(name, x + 26, H - 90 - hh + 64);
      ctx.font = `500 24px ${MONO}`;
      ctx.fillText(hex, x + 26, H - 130);
    });
  } else if (i === 2) {
    frame(ctx, W, H, INK);
    label(ctx, '03', 'Type', CREAM, W);
    ctx.fillStyle = CREAM;
    ctx.font = `900 440px ${DISPLAY}`;
    ctx.fillText('Aa', 70, 650);
    ctx.fillStyle = ORANGE;
    ctx.font = `italic 400 150px ${SERIF}`;
    ctx.fillText('Gg', 980, 560);
    ctx.fillStyle = 'rgba(255, 255, 255,0.75)';
    const rows: [string, string][] = [['Display', `900 44px ${DISPLAY}`], ['Heading', `700 40px ${SANS}`], ['Body copy', `400 34px ${SANS}`], ['Caption', `500 28px ${MONO}`]];
    rows.forEach(([t, f], k) => {
      ctx.font = f;
      ctx.fillText(t, 70 + k * 330, 840);
    });
  } else if (i === 3) {
    frame(ctx, W, H, ORANGE);
    label(ctx, '04', 'Voice', INK, W);
    ctx.fillStyle = INK;
    ctx.font = `italic 400 150px ${SERIF}`;
    ctx.fillText('Clear.', 70, 380);
    ctx.fillText('Confident.', 70, 530);
    ctx.fillText('Human.', 70, 680);
    ctx.font = `700 34px ${SANS}`;
    ctx.fillText('We say', 900, 330);
    ctx.fillText('We avoid', 900, 600);
    ctx.font = `400 30px ${SANS}`;
    ['Short sentences', 'Plain words', 'One idea at a time'].forEach((t, k) => ctx.fillText(`+  ${t}`, 900, 390 + k * 50));
    ['Jargon', 'Hype', 'Filler'].forEach((t, k) => ctx.fillText(`−  ${t}`, 900, 660 + k * 50));
  } else if (i === 4) {
    frame(ctx, W, H, NAVY);
    label(ctx, '05', 'Motion', SKY, W);
    line('rgba(231,245,253,0.15)', 2);
    ctx.strokeRect(120, 200, 1160, 620);
    const curves: [number, number, number, number, string][] = [
      [0.16, 1, 0.3, 1, ORANGE], [0.7, 0, 0.2, 1, SKY], [0.4, 0, 0.6, 1, 'rgba(231,245,253,0.5)'],
    ];
    curves.forEach(([a, b, cc, d, col]) => {
      line(col, 8);
      ctx.beginPath();
      ctx.moveTo(120, 820);
      ctx.bezierCurveTo(120 + a * 1160, 820 - b * 620, 120 + cc * 1160, 820 - d * 620, 1280, 200);
      ctx.stroke();
    });
    ctx.fillStyle = ORANGE;
    ctx.beginPath();
    ctx.arc(1280, 200, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = SKY;
    ctx.font = `500 28px ${MONO}`;
    ctx.fillText('ease: expo.out   ·   600ms', 140, 890);
  } else {
    frame(ctx, W, H, SKY);
    label(ctx, '06', 'Guidelines', INK, W);
    for (let k = 0; k < 4; k++) {
      const x = 70 + k * 322;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(x, 180, 300, 700, 22);
      ctx.fill();
      ctx.fillStyle = k === 0 ? INK : k === 2 ? ORANGE : 'rgba(25,24,58,0.1)';
      ctx.beginPath();
      ctx.roundRect(x + 24, 204, 252, 260, 14);
      ctx.fill();
      if (k === 0) mark(ctx, x + 150, 334, 110, CREAM);
      ctx.fillStyle = 'rgba(25,24,58,0.55)';
      for (let r = 0; r < 7; r++) ctx.fillRect(x + 24, 500 + r * 46, r === 0 ? 180 : 252 - ((r * 37) % 90), r === 0 ? 18 : 10);
      ctx.font = `500 22px ${MONO}`;
      ctx.fillText(`p.${String(k * 12 + 4).padStart(2, '0')}`, x + 24, 850);
    }
  }
  return toTexture(c);
}

// ---------- Touchpoints: photos of client work ----------
export function photo(name: string) {
  const t = new THREE.TextureLoader().load(`/branding/${name}.webp`);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// A phone screen showing one post, with the same post enlarged and dimmed behind it
export function postScreen(name: string) {
  const { c, ctx } = make(540, 1120);
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, 540, 1120);
  const t = toTexture(c);
  const im = new Image();
  im.onload = () => {
    const h = (540 * im.height) / im.width;
    const s = 1120 / im.height;
    ctx.drawImage(im, (540 - im.width * s) / 2, 0, im.width * s, 1120);
    ctx.fillStyle = 'rgba(25,24,58,0.78)';
    ctx.fillRect(0, 0, 540, 1120);
    ctx.drawImage(im, 0, (1120 - h) / 2, 540, h);
    ctx.fillStyle = CREAM;
    ctx.font = `600 24px ${SANS}`;
    ctx.fillText('9:41', 40, 60);
    t.needsUpdate = true;
  };
  im.src = `/branding/${name}.webp`;
  return t;
}

// Soft contact shadow for objects standing on the turntable
export function shadowTexture() {
  const { c, ctx } = make(256, 256);
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(25,24,58,0.45)');
  g.addColorStop(1, 'rgba(25,24,58,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return toTexture(c, 1);
}
