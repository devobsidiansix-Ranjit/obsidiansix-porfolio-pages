// Works out how far each part of the page moves, off the main thread, and returns it as two small pictures.
// The formulas are the reference page's own shaders ("liquid-ripple-agency"), so the water looks the same.

export type LiquidJob = {
  w: number; h: number; // map size, in cells
  cell: number; // screen pixels per cell
  amount: number; // how strongly the page bends
  fine: number; // range of the finer map, in screen pixels
  ripples: Float32Array; // x, y, radius, angle, strength for each ripple, in screen pixels
};
export type LiquidMaps = { urls: string[]; reaches: number[] };

const post = self as unknown as { onmessage: (e: MessageEvent<LiquidJob>) => void; postMessage: (m: LiquidMaps) => void };

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// One ripple, drawn once: an uneven ring that is softer in the middle
const N = 192;
const stamp = new Float32Array((N + 1) * (N + 1));
for (let j = 0; j < N; j++) {
  for (let i = 0; i < N; i++) {
    const x = (i / (N - 1)) * 2 - 1;
    const y = (j / (N - 1)) * 2 - 1;
    const a = Math.atan2(y, x);
    const r = Math.hypot(x, y) * (1 + 0.07 * Math.sin(a * 3) + 0.05 * Math.sin(a * 5 + 1.7));
    stamp[j * (N + 1) + i] = smooth(1, 0.5, r) * (0.45 + 0.55 * smooth(0, 0.55, r));
  }
}

let field = new Float32Array(0);
let dx = new Float32Array(0);
let dy = new Float32Array(0);

const bitmap = (w: number, h: number, reach: number) => {
  const stride = (w * 3 + 3) & ~3;
  const bytes = new Uint8Array(54 + stride * h);
  const head = new DataView(bytes.buffer);
  bytes[0] = 66;
  bytes[1] = 77;
  head.setUint32(2, bytes.length, true);
  head.setUint32(10, 54, true);
  head.setUint32(14, 40, true);
  head.setInt32(18, w, true);
  head.setInt32(22, -h, true); // top row first
  head.setUint16(26, 1, true);
  head.setUint16(28, 24, true);
  const k = 127.5 / reach;
  const limit = reach * 0.97;
  for (let y = 0; y < h; y++) {
    let o = 54 + y * stride;
    for (let i = y * w; i < (y + 1) * w; i++) {
      const X = dx[i];
      const Y = dy[i];
      bytes[o++] = X < limit && X > -limit && Y < limit && Y > -limit ? 255 : 0; // blue: within this map's range
      bytes[o++] = Math.min(255, Math.max(0, 128.5 + Y * k)); // green: up and down
      bytes[o++] = Math.min(255, Math.max(0, 128.5 + X * k)); // red: sideways
    }
  }
  return URL.createObjectURL(new Blob([bytes], { type: 'image/bmp' }));
};

post.onmessage = ({ data: { w, h, cell, amount, fine, ripples } }) => {
  if (field.length !== w * h) [field, dx, dy] = [0, 0, 0].map(() => new Float32Array(w * h));
  field.fill(0);

  for (let n = 0; n < ripples.length; n += 5) {
    const cx = ripples[n] / cell - 0.5;
    const cy = ripples[n + 1] / cell - 0.5;
    const radius = ripples[n + 2] / cell;
    const s = ripples[n + 4];
    const half = (N - 1) / 2;
    const c = (Math.cos(ripples[n + 3]) / radius) * half;
    const q = (Math.sin(ripples[n + 3]) / radius) * half;
    const box = radius * 1.14; // the ring's bulges reach slightly past its radius
    const x0 = Math.max(0, Math.ceil(cx - box));
    const x1 = Math.min(w - 1, Math.floor(cx + box));
    const y1 = Math.min(h - 1, Math.floor(cy + box));
    for (let y = Math.max(0, Math.ceil(cy - box)); y <= y1; y++) {
      let u = (x0 - cx) * c + (y - cy) * q + half;
      let v = -(x0 - cx) * q + (y - cy) * c + half;
      for (let i = y * w + x0; i <= y * w + x1; i++, u += c, v -= q) {
        if (u < 0 || v < 0 || u >= N - 1 || v >= N - 1) continue;
        const iu = u | 0;
        const iv = v | 0;
        const fu = u - iu;
        const fv = v - iv;
        const k = iv * (N + 1) + iu;
        const top = stamp[k] + (stamp[k + 1] - stamp[k]) * fu;
        const low = stamp[k + N + 1] + (stamp[k + N + 2] - stamp[k + N + 1]) * fu;
        field[i] += (top + (low - top) * fv) * s;
      }
    }
  }

  const W = w * cell;
  const H = h * cell;
  let reach = 2;
  for (let y = 0, i = 0; y < h; y++) {
    const Y = (y + 0.5) * cell;
    for (let x = 0; x < w; x++, i++) {
      const v = field[i];
      if (v < 1e-4) {
        dx[i] = 0;
        dy[i] = 0;
        continue;
      }
      // Pixels pulled in from beyond the window's edge come from the page's mirror image
      const X = (x + 0.5) * cell;
      const a = v * Math.PI * 2;
      dx[i] = W - Math.abs(W - Math.abs(X + Math.sin(a) * v * amount)) - X;
      dy[i] = H - Math.abs(H - Math.abs(Y + Math.cos(a) * v * amount)) - Y;
      reach = Math.max(reach, Math.abs(dx[i]), Math.abs(dy[i]));
    }
  }
  const reaches = [reach * 1.04, Math.min(reach * 1.04, fine)];
  post.postMessage({ urls: reaches.map((r) => bitmap(w, h, r)), reaches });
};
