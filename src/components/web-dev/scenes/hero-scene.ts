import * as THREE from 'three';
import gsap from 'gsap';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createStage, smooth } from './stage';
import { mockupTexture, rng } from './textures';

// Hero: website screens float scattered in space, snap into one ordered grid as you scroll
// ("scattered ideas → one clear website"), then burst toward the camera so you fly through
// them into the next section. Glossy accent shapes drift around and spin faster with scroll.
// setIntro(0..1) flies everything in on load; setProgress(0..1) is the scroll.

type V3 = [number, number, number];

const KINDS = ['grid', 'cart', 'orb', 'blocks', 'code', 'gauge'];

const SCATTER_DESKTOP: [V3, V3][] = [
  [[3.1, 1.9, -0.6], [0.18, -0.5, 0.08]],
  [[6.3, 0.1, -2.6], [-0.1, -0.7, -0.05]],
  [[2.4, -1.5, 1.4], [-0.22, -0.3, 0.06]],
  [[5.6, -2.9, -1.2], [0.3, -0.62, 0.1]],
  [[0.3, 3.1, -3.6], [0.16, 0.22, -0.08]],
  [[7.6, 3.0, -5.2], [0.1, -0.8, 0]],
];
const SCATTER_MOBILE: [V3, V3][] = [
  [[-1.1, 3.0, -1], [0.18, 0.4, 0.08]],
  [[1.5, 1.9, -2], [-0.1, -0.5, -0.05]],
  [[-0.2, 0.8, 0.8], [-0.22, -0.2, 0.06]],
  [[1.7, 4.4, -3], [0.3, -0.5, 0.1]],
  [[-1.9, 5.1, -4], [0.16, 0.4, -0.08]],
  [[0.6, -0.4, -2.5], [0.1, -0.6, 0]],
];

// opts.onFrame(p) gets the smoothed scroll progress every frame, so DOM overlays can sync to what's on screen.
export function createHeroScene(mount: HTMLElement, opts: { onFrame?: (p: number) => void } = {}) {
  let intro = 0;
  let progress = 0;
  let p = 0; // smoothed progress
  let vel = 0;

  const panels: { mesh: THREE.Group; from: V3; fromRot: V3; to: V3; seed: number }[] = [];
  const accents: { mesh: THREE.Mesh; from: V3; to: V3; spin: V3 }[] = [];
  const root = new THREE.Group();
  const fadeMats: THREE.Material[] = []; // everything fades out as it bursts past, leaving a clean stage

  const stage = createStage(mount, {
    fov: 35,
    tick(t, dt) {
      const prevP = p;
      p += (progress - p) * (1 - Math.exp(-dt * 6));
      // Scroll speed in "progress per second": drives a wobble on the floating screens
      vel += ((p - prevP) / Math.max(dt, 1e-3) - vel) * 0.1;
      const small = stage!.small;
      const camZ = small ? 17 : 14;
      stage!.camera.position.set(0, 0, camZ + (1 - intro) * 4);
      stage!.camera.lookAt(0, small ? 1.2 : 0, 0);

      // Acts: 0–0.67 scattered screens assemble · 0.45–0.7 the wall leans back · 0.72–0.87 it bursts toward you
      const burst = smooth(0.72, 0.87, p);
      const b2 = burst * burst;
      const fade = 1 - smooth(0.74, 0.86, p);
      fadeMats.forEach((m) => { m.opacity = fade; m.visible = fade > 0.01; });
      root.rotation.y = stage!.mouse.x * 0.2 * (1 - p * 0.5);
      root.rotation.x = -stage!.mouse.y * 0.12 * (1 - p * 0.5);
      const lean = smooth(0.45, 0.7, p) * (1 - burst);
      root.rotation.x += -lean * 0.32;
      root.rotation.z = lean * 0.04;

      panels.forEach((o, i) => {
        const k = smooth(i * 0.05, 0.42 + i * 0.05, p);
        const fl = 1 - k;
        const bob = Math.sin(t * 0.8 + o.seed * 6) * 0.18 * fl;
        const inK = smooth(i * 0.08, 0.55 + i * 0.08, intro);
        const x = THREE.MathUtils.lerp(o.from[0], o.to[0], k);
        const y = THREE.MathUtils.lerp(o.from[1], o.to[1], k);
        const cy = small ? 1.2 : 0;
        const len = Math.hypot(o.to[0], o.to[1] - cy) || 1;
        o.mesh.position.set(
          x + (o.to[0] / len) * b2 * 9,
          y + bob - (1 - inK) * 7 + ((o.to[1] - cy) / len) * b2 * 7,
          THREE.MathUtils.lerp(o.from[2], o.to[2], k) + Math.pow(burst, 1.6) * (13 + o.seed * 4),
        );
        const wob = gsap.utils.clamp(-1, 1, vel * 2) * Math.sin(o.seed * 9 + i);
        o.mesh.rotation.set(
          o.fromRot[0] * fl + Math.sin(t * 0.6 + o.seed * 4) * 0.05 * fl - (1 - inK) * 0.8 + wob * 0.25 * fl + b2 * (o.seed - 0.5) * 2.4,
          o.fromRot[1] * fl + Math.cos(t * 0.5 + o.seed * 3) * 0.06 * fl + b2 * (o.to[0] > 0 ? 1.4 : -1.4),
          o.fromRot[2] * fl + wob * 0.1 * fl + b2 * (o.seed - 0.5) * 1.5,
        );
        o.mesh.scale.setScalar((small ? 0.72 : 1) * (0.6 + inK * 0.4));
      });

      accents.forEach((a, i) => {
        const k = smooth(0.1, 0.7, p);
        const inK = smooth(0.25 + i * 0.08, 0.9, intro);
        const tx = THREE.MathUtils.lerp(a.from[0], a.to[0], k);
        const ty = THREE.MathUtils.lerp(a.from[1], a.to[1], k);
        a.mesh.position.set(
          tx * (1 + b2 * 1.4),
          ty * (1 + b2 * 1.4) + Math.sin(t * 1.1 + i) * 0.22,
          THREE.MathUtils.lerp(a.from[2], a.to[2], k) + Math.pow(burst, 1.6) * 10,
        );
        a.mesh.rotation.x += dt * a.spin[0] * (1 + Math.abs(vel) * 6);
        a.mesh.rotation.y += dt * a.spin[1] * (1 + Math.abs(vel) * 6);
        a.mesh.scale.setScalar(inK * (1 + b2 * 0.6));
      });
      opts.onFrame?.(p);
    },
  });
  if (!stage) return null;
  const { scene, small } = stage;
  scene.add(root);

  // Soft key light for highlights on the glossy shapes
  const key = new THREE.DirectionalLight(0xffffff, 1.4);
  key.position.set(4, 6, 8);
  scene.add(key, new THREE.AmbientLight(0xffffff, 0.35));

  // Screens
  const W = 2.4;
  const H = 1.5;
  const body = new RoundedBoxGeometry(W + 0.12, H + 0.12, 0.08, 4, 0.06);
  const face = new THREE.PlaneGeometry(W, H);
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.15, transparent: true });
  fadeMats.push(bodyMat);
  const scatter = small ? SCATTER_MOBILE : SCATTER_DESKTOP;
  const cols = small ? 2 : 3;
  const gap = 0.22;
  KINDS.forEach((kind, i) => {
    const g = new THREE.Group();
    const frame = new THREE.Mesh(body, bodyMat);
    const tex = mockupTexture(kind);
    const screen = new THREE.Mesh(face, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true }));
    screen.position.z = 0.045;
    fadeMats.push(screen.material);
    g.add(frame, screen);
    root.add(g);
    const c = i % cols;
    const r = Math.floor(i / cols);
    const rows = Math.ceil(KINDS.length / cols);
    const to: V3 = [
      (c - (cols - 1) / 2) * (W + gap),
      ((rows - 1) / 2 - r) * (H + gap) + (small ? 1.2 : 0),
      0,
    ];
    panels.push({ mesh: g, from: scatter[i][0], fromRot: scatter[i][1], to, seed: rng(i + 3)() });
  });

  // Accent shapes: glossy, colourful, no glow
  const phys = (color: string, extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}) =>
    new THREE.MeshPhysicalMaterial({ color, roughness: 0.18, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08, transparent: true, ...extra });
  const s = small ? 0.7 : 1;
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, from: V3, to: V3, spin: V3) => {
    const m = new THREE.Mesh(geo, mat);
    fadeMats.push(mat);
    root.add(m);
    accents.push({ mesh: m, from, to, spin });
  };
  add(new THREE.SphereGeometry(0.62 * s, 48, 48), phys('#0070B8'),
    small ? [1.7, 0.9, 1.5] : [0.9, -2.7, 2.2], small ? [1.9, 4.3, 1] : [4.7, 2.3, 1.2], [0, 0.4, 0]);
  add(new THREE.TorusGeometry(0.62 * s, 0.2 * s, 32, 96), phys('#052D69'),
    small ? [-1.8, 2.6, 0.5] : [8.4, -1.3, -0.5], small ? [-1.8, -2.2, 1] : [-4.9, -1.9, 1.4], [0.6, 0.9, 0]);
  add(new RoundedBoxGeometry(0.8 * s, 0.8 * s, 0.8 * s, 4, 0.16 * s), phys('#086DDD'),
    small ? [1.7, 5.0, -2] : [-0.8, 0.6, -2.5], small ? [1.6, -2.4, 0.5] : [4.9, -2.2, 0.8], [0.5, 0.7, 0.2]);
  add(new THREE.SphereGeometry(0.3 * s, 32, 32), phys('#19183A'),
    small ? [-1.6, 4.5, 0] : [1.4, 2.7, 0.5], small ? [-1.9, 4.6, 0.8] : [-4.6, 2.4, 1], [0, 0, 0]);
  add(new THREE.TorusGeometry(0.34 * s, 0.11 * s, 24, 64), phys('#FCEBE0', { roughness: 0.35 }),
    small ? [0.2, 3.5, 1.2] : [9.6, 1.8, -3], small ? [0.2, -3.0, 1] : [0.2, 2.9, 1.6], [1.2, 0.4, 0]);

  return {
    setIntro(v: number) {
      intro = v;
    },
    setProgress(v: number) {
      progress = v;
    },
    destroy: stage.destroy,
  };
}
