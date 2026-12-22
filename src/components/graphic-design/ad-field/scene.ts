import * as THREE from 'three';
import { createStage, clamp01, smooth, rng } from '@/components/meta-ads/scenes/stage';
import { glowTexture, postTexture, type PostSpec } from './art';

// The ad deck: one pinned section, five acts, every sponsored post a real 3D card.
//   deck  - all the posts sit in one stack, only the top one shows
//   fan   - the stack fans out like a hand of cards
//   wall  - the fan opens into a wall: every post side by side
//   feed  - the wall closes into a line and the posts slide through the centre one at a time,
//           each holding big enough to read
//   deck  - at the end they gather back into the stack
// setEnter(0..1) brings the deck up into frame as the section arrives; setProgress(0..1) is the
// pinned scroll. Cards move between acts one after another, lifting toward the camera mid-flight
// so they never pass through each other.

export type AdField = {
  setEnter: (e: number) => void;
  setProgress: (p: number) => void;
  pick: (clientX: number, clientY: number) => number;
  setHover: (i: number) => void;
  destroy: () => void;
};

export type Act = 'deck' | 'fan' | 'wall' | 'feed' | 'end';

type Layout = 'stack' | 'fan' | 'wall' | 'rail' | 'restack';
const KEYS: { p: number; l: Layout }[] = [
  { p: 0, l: 'stack' },
  { p: 0.035, l: 'stack' },
  { p: 0.11, l: 'fan' },
  { p: 0.15, l: 'fan' },
  { p: 0.23, l: 'wall' },
  { p: 0.28, l: 'wall' },
  { p: 0.34, l: 'rail' },
  { p: 0.94, l: 'rail' },
  { p: 1, l: 'restack' },
];
export const FEED_START = 0.34;
export const FEED_END = 0.94;

export function actAt(p: number): Act {
  if (p < 0.075) return 'deck';
  if (p < 0.19) return 'fan';
  if (p < 0.31) return 'wall';
  if (p < 0.97) return 'feed';
  return 'end';
}

/** Scroll progress (0..1) at which post i sits in the centre of the feed. */
export function progressFor(i: number, n: number) {
  return FEED_START + (i / Math.max(1, n - 1)) * (FEED_END - FEED_START);
}

const CARD_W = 1;
const CAM_Z = 10;
const FOV = 35;

type Pose = { pos: THREE.Vector3; q: THREE.Quaternion; s: number; b: number }; // b: brightness 0..1
const pose = (): Pose => ({ pos: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1, b: 1 });

export function createAdField(mount: HTMLElement, posts: PostSpec[], onActive: (i: number) => void): AdField | null {
  const n = posts.length;
  let enterT = 0;
  let progressT = 0;
  let enter = 0;
  let progress = 0;
  let hover = -1;
  let active = -1;

  const cards: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
  const hoverAmt = new Float32Array(n);
  const A = pose();
  const B = pose();
  const e3 = new THREE.Euler();
  const rise = new THREE.Quaternion(); // reused every frame for the entrance tilt
  const jitter = posts.map((_, i) => {
    const r = rng(i + 3);
    return { x: (r() - 0.5) * 0.06, y: (r() - 0.5) * 0.06, z: (r() - 0.5) * 0.09 };
  });

  const stage = createStage(mount, { fov: FOV, antialias: true, tick });
  if (!stage) return null;
  const { scene, camera, mouse } = stage;
  camera.position.set(0, 0, CAM_Z);
  camera.lookAt(0, 0, 0);

  const texW = stage.small ? 460 : 720;
  const made = posts.map((p) => postTexture(p, texW));
  const maxAspect = Math.max(...made.map((m) => m.aspect));

  const root = new THREE.Group();
  scene.add(root);

  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
  );
  glow.position.z = -3;
  scene.add(glow);

  made.forEach((m, i) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(CARD_W, CARD_W * m.aspect),
      // opaque with an alpha cut-out: exact depth ordering, crisp rounded corners.
      // "Fading" is done by darkening toward the page's black.
      new THREE.MeshBasicMaterial({ map: m.tex, alphaTest: 0.5, side: THREE.DoubleSide, toneMapped: false }),
    );
    mesh.userData.i = i;
    root.add(mesh);
    cards.push(mesh);
  });

  // visible world size at z = 0
  const view = () => {
    const vh = 2 * CAM_Z * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    return { vw: vh * camera.aspect, vh };
  };
  const H = CARD_W * maxAspect; // tallest card's height at scale 1

  // ---- layouts -------------------------------------------------------------------------------

  function stackPose(i: number, out: Pose, topIsLast: boolean) {
    const { vw, vh } = view();
    const s = Math.min((0.56 * vh) / H, (0.7 * vw) / CARD_W);
    const depth = topIsLast ? n - 1 - i : i;
    const j = jitter[i];
    out.pos.set(j.x * s, j.y * s + vh * 0.02, -depth * 0.025);
    out.q.setFromEuler(e3.set(0, 0, depth === 0 ? 0 : j.z));
    out.s = s;
    out.b = depth === 0 ? 1 : Math.max(0.35, 1 - depth * 0.08);
  }

  function fanPose(i: number, out: Pose) {
    const { vw, vh } = view();
    const s = Math.min((0.3 * vh) / H, (0.26 * vw) / CARD_W);
    const spread = camera.aspect < 1 ? 0.05 : 0.068;
    const total = spread * (n - 1);
    const a = (i - (n - 1) / 2) * spread;
    const R = Math.max((0.34 * vw) / Math.sin(total / 2), 2.2);
    const top = vh * 0.14;
    out.pos.set(Math.sin(a) * R, Math.cos(a) * R - R + top, i * 0.02);
    out.q.setFromEuler(e3.set(0, 0, -a));
    out.s = s;
    out.b = 1;
  }

  function wallGrid() {
    const { vw, vh } = view();
    const availW = vw * 0.9;
    const availH = vh * 0.58;
    let best = { cols: 5, rows: 5, s: 0 };
    for (let cols = 3; cols <= 10; cols++) {
      const rows = Math.ceil(n / cols);
      const s = Math.min(availW / (cols * CARD_W * 1.1), availH / (rows * H * 1.08));
      if (s > best.s) best = { cols, rows, s };
    }
    return best;
  }

  function wallPose(i: number, out: Pose) {
    const { vh } = view();
    const g = wallGrid();
    const row = Math.floor(i / g.cols);
    const inRow = row === g.rows - 1 ? n - row * g.cols : g.cols;
    const col = i % g.cols;
    const cw = CARD_W * 1.1 * g.s;
    const ch = H * 1.08 * g.s;
    out.pos.set((col - (inRow - 1) / 2) * cw, ((g.rows - 1) / 2 - row) * ch + vh * 0.02, 0);
    out.q.identity();
    out.s = g.s;
    out.b = 1;
  }

  function railPose(i: number, sIdx: number, out: Pose) {
    const { vw, vh } = view();
    const sc = Math.min((0.56 * vh) / H, (0.66 * vw) / CARD_W);
    const side = 0.58;
    const d = i - sIdx;
    const ad = Math.abs(d);
    const near = Math.min(ad, 1);
    const w = CARD_W * sc;
    const x = near * (w * 0.5 + w * side * 0.5 + 0.12) + Math.max(0, ad - 1) * w * side * 0.42;
    out.pos.set(Math.sign(d) * x, vh * 0.02, -near * 1.1 - Math.max(0, ad - 1) * 0.12);
    out.q.setFromEuler(e3.set(0, -Math.sign(d) * near * 0.7, 0));
    out.s = sc * (1 - near * (1 - side));
    out.b = (1 - near * 0.45) * (1 - smooth(4, 7, ad));
  }

  function layoutPose(l: Layout, i: number, sIdx: number, out: Pose) {
    if (l === 'stack') stackPose(i, out, false);
    else if (l === 'restack') stackPose(i, out, true);
    else if (l === 'fan') fanPose(i, out);
    else if (l === 'wall') wallPose(i, out);
    else railPose(i, sIdx, out);
  }

  // hold on each post, then glide to the next
  const held = (x: number) => {
    const f = Math.floor(x);
    return Math.min(n - 1, f + smooth(0.3, 0.7, x - f));
  };

  function tick(t: number, dt: number) {
    const k = 1 - Math.exp(-dt * 6);
    enter += (enterT - enter) * (1 - Math.exp(-dt * 5));
    progress += (progressT - progress) * k;
    const p = progress;

    const q = clamp01((p - FEED_START) / (FEED_END - FEED_START));
    const sIdx = held(q * (n - 1));
    const now = Math.round(sIdx);
    if (now !== active) {
      active = now;
      onActive(now);
    }

    let seg = 0;
    while (seg < KEYS.length - 2 && p > KEYS[seg + 1].p) seg++;
    const ka = KEYS[seg];
    const kb = KEYS[seg + 1];
    const u = clamp01((p - ka.p) / (kb.p - ka.p));
    const moving = ka.l !== kb.l;

    const { vw, vh } = view();
    glow.scale.set(vw * 1.1, vh * 1.1, 1);
    (glow.material as THREE.MeshBasicMaterial).opacity = 0.32 * enter;

    const ee = enter * enter * (3 - 2 * enter);
    for (let i = 0; i < n; i++) {
      const card = cards[i];
      layoutPose(ka.l, i, sIdx, A);
      let ui = 0;
      if (moving) {
        layoutPose(kb.l, i, sIdx, B);
        // cards leave one after another; the order follows where they are headed
        const order = kb.l === 'rail' || kb.l === 'restack' ? i / n : (n - 1 - i) / n;
        const st = order * 0.45;
        ui = smooth(st, st + 0.55, u);
        A.pos.lerp(B.pos, ui);
        A.q.slerp(B.q, ui);
        A.s += (B.s - A.s) * ui;
        A.b += (B.b - A.b) * ui;
        // lift toward the camera mid-flight, each card at its own height
        A.pos.z += Math.sin(Math.PI * ui) * (0.8 + (i % 5) * 0.18);
      }

      // idle float, hover lift
      hoverAmt[i] += ((hover === i ? 1 : 0) - hoverAmt[i]) * (1 - Math.exp(-dt * 10));
      const hv = hoverAmt[i];
      A.pos.y += Math.sin(t * 0.9 + i * 0.7) * 0.025 * A.s;
      A.pos.z += hv * 0.25;

      // entrance: the deck rises into frame, the bottom cards a beat behind the top ones
      const di = smooth(i * 0.012, 0.6 + i * 0.012, ee);
      A.pos.y -= (1 - di) * vh * 0.95;
      A.q.multiply(rise.setFromEuler(e3.set(-(1 - di) * 1.1, 0, (1 - di) * 0.25)));

      card.position.copy(A.pos);
      card.quaternion.copy(A.q);
      card.scale.setScalar(A.s * (1 + hv * 0.04));
      card.material.color.setScalar(Math.min(1, Math.max(A.b, hv)) * smooth(0, 0.4, di));
      card.visible = A.b > 0.01 && di > 0.001;
    }

    root.rotation.y = mouse.x * 0.08;
    root.rotation.x = -mouse.y * 0.05;
  }

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  return {
    setEnter: (x) => (enterT = clamp01(x)),
    setProgress: (x) => (progressT = clamp01(x)),
    setHover: (i) => (hover = i),
    pick(clientX, clientY) {
      const r = mount.getBoundingClientRect();
      ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(cards.filter((c) => c.visible && c.material.color.r > 0.3), false)[0];
      return hit ? (hit.object.userData.i as number) : -1;
    },
    destroy: () => stage.destroy(),
  };
}
