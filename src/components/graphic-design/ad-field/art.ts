import * as THREE from 'three';

// Each ad creative drawn as the in-feed sponsored post it ran as: header, the untouched
// artwork at its own aspect ratio, the CTA strip and the action row. One canvas per card.

const SANS = '"Poppins", system-ui, sans-serif';

export type PostSpec = { client: string; src: string; w: number; h: number };

export function postLayout(W: number, spec: PostSpec) {
  const u = W / 100;
  const header = u * 13;
  const img = Math.round((W * spec.h) / spec.w);
  const strip = u * 11;
  const actions = u * 12;
  return { u, header, img, strip, actions, H: Math.round(header + img + strip + actions) };
}

function initials(name: string) {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function heart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.3);
  ctx.bezierCurveTo(x, y, x - s * 0.5, y - s * 0.05, x - s * 0.5, y + s * 0.28);
  ctx.bezierCurveTo(x - s * 0.5, y + s * 0.55, x - s * 0.15, y + s * 0.7, x, y + s * 0.85);
  ctx.bezierCurveTo(x + s * 0.15, y + s * 0.7, x + s * 0.5, y + s * 0.55, x + s * 0.5, y + s * 0.28);
  ctx.bezierCurveTo(x + s * 0.5, y - s * 0.05, x, y, x, y + s * 0.3);
  ctx.stroke();
}

export function drawPost(canvas: HTMLCanvasElement, spec: PostSpec, img: HTMLImageElement | null) {
  const W = canvas.width;
  const L = postLayout(W, spec);
  const { u } = L;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, W, canvas.height);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, W, canvas.height, u * 3.2);
  ctx.clip();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, canvas.height);

  // header: gradient ring avatar, client, "Sponsored", overflow dots
  const cy = L.header / 2;
  const g = ctx.createLinearGradient(u * 3, cy - u * 4, u * 11, cy + u * 4);
  g.addColorStop(0, '#052D69');
  g.addColorStop(1, '#0070B8');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(u * 7.5, cy, u * 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(u * 7.5, cy, u * 3.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1B1B1B';
  ctx.font = `600 ${u * 2.6}px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(initials(spec.client), u * 7.5, cy + u * 0.2);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `600 ${u * 3.6}px ${SANS}`;
  ctx.fillText(spec.client, u * 14.5, cy - u * 0.4);
  ctx.fillStyle = '#5D5D5D';
  ctx.font = `400 ${u * 3}px ${SANS}`;
  ctx.fillText('Sponsored', u * 14.5, cy + u * 3.6);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(W - u * 5 - i * u * 2, cy, u * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }

  // the artwork, never cropped
  const top = L.header;
  if (img) ctx.drawImage(img, 0, top, W, L.img);
  else {
    ctx.fillStyle = '#EEF1F5';
    ctx.fillRect(0, top, W, L.img);
  }

  // CTA strip
  const sy = top + L.img;
  ctx.fillStyle = '#1B1B1B';
  ctx.font = `600 ${u * 3.6}px ${SANS}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('Learn more', u * 4, sy + L.strip / 2);
  ctx.strokeStyle = '#1B1B1B';
  ctx.lineWidth = u * 0.55;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(W - u * 6, sy + L.strip / 2 - u * 1.5);
  ctx.lineTo(W - u * 4.5, sy + L.strip / 2);
  ctx.lineTo(W - u * 6, sy + L.strip / 2 + u * 1.5);
  ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  ctx.fillRect(0, sy + L.strip - u * 0.3, W, u * 0.3);

  // actions: like, comment, share, save
  const ay = sy + L.strip + L.actions / 2;
  const s = u * 4.6;
  ctx.lineWidth = u * 0.5;
  heart(ctx, u * 6.5, ay - s * 0.45, s);
  ctx.beginPath();
  ctx.arc(u * 15, ay, s * 0.42, 0.25 * Math.PI, 2.05 * Math.PI);
  ctx.lineTo(u * 15 + s * 0.48, ay + s * 0.5);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(u * 21, ay - s * 0.1);
  ctx.lineTo(u * 21 + s * 0.95, ay - s * 0.45);
  ctx.lineTo(u * 21 + s * 0.6, ay + s * 0.5);
  ctx.lineTo(u * 21 + s * 0.4, ay + s * 0.05);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(W - u * 8, ay - s * 0.45);
  ctx.lineTo(W - u * 4.4, ay - s * 0.45);
  ctx.lineTo(W - u * 4.4, ay + s * 0.5);
  ctx.lineTo(W - u * 6.2, ay + s * 0.2);
  ctx.lineTo(W - u * 8, ay + s * 0.5);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
  ctx.textBaseline = 'alphabetic';
}

/** Card texture that draws a placeholder now and the real artwork once it has loaded. */
export function postTexture(spec: PostSpec, W: number, onReady?: () => void) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = postLayout(W, spec).H;
  drawPost(canvas, spec, null);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    drawPost(canvas, spec, img);
    tex.needsUpdate = true;
    onReady?.();
  };
  img.src = spec.src;
  return { tex, aspect: canvas.height / canvas.width };
}

/** Brand-blue pool of light that travels under the raised card. */
export function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(0,112,184,0.9)');
  g.addColorStop(0.45, 'rgba(5,45,105,0.35)');
  g.addColorStop(1, 'rgba(5,45,105,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
