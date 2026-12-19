import * as THREE from 'three';
import { createStage } from './stage';
import { LOOP } from '../google-ads-data';

// Optimisation loop: the week's tasks stand on a slowly tilting carousel ring. Scroll turns
// the ring one task at a time; the task facing you lights up, the rest dim into the dark.
// An orange orbit and a counter-rotating ring of dots give the loop its momentum.

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number) {
  const words = text.split(' ');
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > max && line) {
      ctx.fillText(line, x, y);
      line = w;
      y += lh;
    } else line = test;
  }
  ctx.fillText(line, x, y);
  return y;
}

function taskCard(i: number) {
  const t = LOOP[i];
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 820;
  const ctx = c.getContext('2d')!;
  const hot = i === LOOP.length - 1;
  ctx.fillStyle = hot ? '#FD7B28' : i % 2 ? '#E7F5FD' : '#F6EFE2';
  ctx.beginPath();
  ctx.roundRect(0, 0, 640, 820, 48);
  ctx.fill();
  // day pill
  ctx.fillStyle = '#19183A';
  ctx.beginPath();
  ctx.roundRect(44, 44, 128, 56, 28);
  ctx.fill();
  ctx.fillStyle = '#F6EFE2';
  ctx.font = '600 26px "IBM Plex Mono", monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText(t.day, 74, 73);
  ctx.fillStyle = '#19183A';
  ctx.textAlign = 'right';
  ctx.fillText(`${String(i + 1).padStart(2, '0')} / ${String(LOOP.length).padStart(2, '0')}`, 596, 73);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '800 64px "Unbounded", sans-serif';
  const end = wrap(ctx, t.title, 44, 250, 560, 74);
  ctx.font = '500 30px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = 'rgba(25,24,58,0.72)';
  wrap(ctx, t.body, 44, end + 66, 552, 42);
  // checklist
  for (let k = 0; k < 3; k++) {
    const y = 610 + k * 58;
    ctx.fillStyle = k < 2 ? '#19183A' : 'rgba(25,24,58,0.15)';
    ctx.beginPath();
    ctx.roundRect(44, y, 36, 36, 10);
    ctx.fill();
    if (k < 2) {
      ctx.strokeStyle = hot ? '#FD7B28' : '#F6EFE2';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(52, y + 18);
      ctx.lineTo(60, y + 26);
      ctx.lineTo(73, y + 10);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(25,24,58,0.14)';
    ctx.beginPath();
    ctx.roundRect(100, y + 10, [380, 300, 340][k], 16, 8);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createRingScene(mount: HTMLElement, opts: { reduced?: boolean; onActive?: (i: number) => void } = {}) {
  const N = LOOP.length;
  let progress = 0;
  let p = 0;
  let last = -1;
  const ring = new THREE.Group();
  const panels: THREE.Mesh[] = [];

  const stage = createStage(mount, {
    fov: 38,
    tick(t, dt) {
      p += (progress - p) * (1 - Math.exp(-dt * 5));
      const small = stage!.small;
      const step = (Math.PI * 2) / N;
      const turn = p * (N - 1);
      ring.rotation.y = -turn * step;
      ring.rotation.x = 0.16 + stage!.mouse.y * 0.06;
      ring.rotation.z = Math.sin(t * 0.3) * (opts.reduced ? 0 : 0.03) + stage!.mouse.x * 0.04;
      stage!.camera.position.set(0, small ? 0.9 : 1.1, small ? 13.5 : 12.6);
      stage!.camera.lookAt(0, 0, 0);
      orbit.rotation.z += dt * 0.2 * (opts.reduced ? 0 : 1);
      dots.rotation.y = -ring.rotation.y * 0.5 + t * (opts.reduced ? 0 : 0.05);

      panels.forEach((m, i) => {
        // how directly the panel faces the camera: 1 front, -1 back
        const a = i * step + ring.rotation.y;
        const facing = Math.cos(a);
        const mat = m.material as THREE.MeshBasicMaterial;
        mat.opacity = THREE.MathUtils.clamp(0.12 + Math.max(0, facing) ** 3 * 0.88, 0.08, 1);
        const s = 0.82 + Math.max(0, facing) ** 4 * 0.22;
        m.scale.setScalar(s);
      });
      const idx = Math.round(turn) % N;
      if (idx !== last) {
        last = idx;
        opts.onActive?.(idx);
      }
    },
  });
  if (!stage) return null;
  const { scene, small } = stage;
  scene.add(ring);

  const R = small ? 3.6 : 4.6;
  const w = small ? 1.9 : 2.15;
  const geo = new THREE.PlaneGeometry(w, w * (820 / 640));
  for (let i = 0; i < N; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: taskCard(i), transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    const a = (i * Math.PI * 2) / N;
    m.position.set(Math.sin(a) * R, 0, Math.cos(a) * R);
    m.rotation.y = a;
    ring.add(m);
    panels.push(m);
  }

  const orbit = new THREE.Mesh(
    new THREE.TorusGeometry(R + 0.4, 0.018, 8, 220),
    new THREE.MeshBasicMaterial({ color: '#FD7B28', transparent: true, opacity: 0.9 }),
  );
  orbit.rotation.x = Math.PI / 2;
  orbit.position.y = -w * 0.72;
  ring.add(orbit);

  const count = small ? 220 : 420;
  const pts = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const r = R + 1.2 + Math.sin(i * 12.9898) * 0.25;
    pts.set([Math.sin(a) * r, Math.cos(i * 78.233) * 0.25 - w * 0.72, Math.cos(a) * r], i * 3);
  }
  const dots = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pts, 3)),
    new THREE.PointsMaterial({ color: '#E7F5FD', size: small ? 0.05 : 0.04, transparent: true, opacity: 0.6 }),
  );
  scene.add(dots);

  return {
    setProgress(v: number) {
      progress = v;
    },
    destroy: stage.destroy,
  };
}
