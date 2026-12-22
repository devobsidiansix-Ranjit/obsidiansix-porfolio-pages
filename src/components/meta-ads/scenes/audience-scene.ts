import * as THREE from 'three';
import { createStage, smooth, rng } from './stage';

// Audiences: a constellation that grows outward from one glossy seed node. Lookalike rings
// branch out layer by layer, interest clusters bloom at the edges, then orange retargeting
// nodes fly back in toward the seed. The camera pulls back as it grows; the cursor tilts it.
// setProgress(0..1) is the scroll; onLabels gets screen positions for four HTML labels.

type Node = { target: THREE.Vector3; parent: number; a: number; b: number; mesh: 0 | 1 | 2; idx: number; home?: THREE.Vector3 };

const SIZES = [0.13, 0.1, 0.09];

export type LabelPos = { x: number; y: number; o: number };

export function createAudienceScene(mount: HTMLElement, opts: { onLabels?: (l: LabelPos[]) => void } = {}) {
  let progress = 0;
  let p = 0;
  const group = new THREE.Group();
  const nodes: Node[] = [];
  const pos: THREE.Vector3[] = [];
  const tmp = new THREE.Object3D();
  const v = new THREE.Vector3();
  const anchors: number[] = [];

  const st = createStage(mount, {
    fov: 40,
    env: true,
    tick(t, dt) {
      p += (progress - p) * (1 - Math.exp(-dt * 5));
      const cam = st!.camera;
      const small = st!.small;
      const z = THREE.MathUtils.lerp(small ? 8 : 6, small ? 21 : 15.5, smooth(0, 0.75, p));
      cam.position.set(0, THREE.MathUtils.lerp(0.4, 2.2, p), z);
      cam.lookAt(0, 0, 0);
      group.rotation.y = t * 0.06 + st!.mouse.x * 0.45;
      group.rotation.x = -st!.mouse.y * 0.25;

      seed.scale.setScalar(1 + Math.sin(t * 2) * 0.03);
      halo.scale.setScalar(1.6 + ((t * 0.6) % 1) * 2.2);
      (halo.material as THREE.MeshBasicMaterial).opacity = 0.35 * (1 - ((t * 0.6) % 1));

      nodes.forEach((n, i) => {
        const k = smooth(n.a, n.b, p);
        const e = 1 - Math.pow(1 - k, 3);
        const from = n.home ?? pos[n.parent] ?? ORIGIN;
        const wob = Math.sin(t * 0.8 + i) * 0.06;
        pos[i].lerpVectors(from, n.target, e);
        pos[i].y += wob * e;
        tmp.position.copy(pos[i]);
        const sc = n.home ? smooth(n.a - 0.04, n.a, p) : e;
        tmp.scale.setScalar(Math.max(0.0001, sc) * SIZES[n.mesh]);
        tmp.updateMatrix();
        inst[n.mesh].setMatrixAt(n.idx, tmp.matrix);
      });
      inst.forEach((m) => (m.instanceMatrix.needsUpdate = true));

      const arr = lineGeo.attributes.position.array as Float32Array;
      nodes.forEach((n, i) => {
        const from = n.parent < 0 ? ORIGIN : pos[n.parent];
        const to = n.home ? (smooth(n.a, n.b, p) > 0.98 ? pos[i] : from) : pos[i];
        arr.set([from.x, from.y, from.z, to.x, to.y, to.z], i * 6);
      });
      lineGeo.attributes.position.needsUpdate = true;
      lineMat.opacity = 0.18 + p * 0.25;

      if (opts.onLabels) {
        const w = mount.clientWidth;
        const h = mount.clientHeight;
        const out = anchors.map((ai, li) => {
          if (ai < 0) group.localToWorld(v.set(0, 0, 0));
          else group.localToWorld(v.copy(pos[ai]));
          v.project(cam);
          const ranges = [[0, 0.06], [0.14, 0.26], [0.5, 0.64], [0.78, 0.9]][li];
          return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, o: smooth(ranges[0], ranges[1], p) * (v.z < 1 ? 1 : 0) };
        });
        opts.onLabels(out);
      }
    },
  });
  if (!st) return null;
  const { scene, small } = st;
  scene.add(group);
  const ORIGIN = new THREE.Vector3();

  scene.add(new THREE.AmbientLight(0xffffff, 0.4));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(3, 5, 6);
  scene.add(key);

  const phys = (color: string, rough = 0.2) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: 1, clearcoatRoughness: 0.1 });
  const seed = new THREE.Mesh(new THREE.SphereGeometry(0.5, 48, 48), phys('#0070B8'));
  group.add(seed);
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.53, 64), new THREE.MeshBasicMaterial({ color: 0x0070b8, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  group.add(halo);

  const r = rng(11);
  const dir = () => {
    const a = r() * Math.PI * 2;
    const y = (r() * 2 - 1) * 0.55;
    const s = Math.sqrt(1 - y * y);
    return new THREE.Vector3(Math.cos(a) * s, y, Math.sin(a) * s);
  };
  const counts = { white: 0, blue: 0, orange: 0 };
  const add = (target: THREE.Vector3, parent: number, a: number, b: number, mesh: 0 | 1 | 2, home?: THREE.Vector3) => {
    const idx = mesh === 0 ? counts.white++ : mesh === 1 ? counts.blue++ : counts.orange++;
    nodes.push({ target, parent, a, b, mesh, idx, home });
    pos.push(new THREE.Vector3());
    return nodes.length - 1;
  };
  const nearest = (p0: THREE.Vector3, from: number, to: number) => {
    let best = -1;
    let bd = Infinity;
    for (let i = from; i < to; i++) {
      const d = nodes[i].target.distanceToSquared(p0);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  };

  // Lookalike layers: 1%, 3%, 5%
  const layers = small ? [[6, 1.6], [10, 2.7], [14, 3.8]] : [[8, 1.6], [14, 2.8], [22, 4.0]];
  const ranges = [[0.1, 0.24], [0.22, 0.38], [0.34, 0.52]];
  let prevFrom = -1;
  let prevTo = -1;
  layers.forEach(([n, rad], li) => {
    const start = nodes.length;
    for (let i = 0; i < n; i++) {
      const tgt = dir().multiplyScalar(rad * (0.9 + r() * 0.2));
      const parent = li === 0 ? -1 : nearest(tgt, prevFrom, prevTo);
      const j = i / n;
      add(tgt, parent, ranges[li][0] + j * 0.06, ranges[li][1] + j * 0.06, 0);
    }
    if (li === 0) anchors.push(-1, start + 1);
    prevFrom = start;
    prevTo = nodes.length;
  });
  // Interest clusters
  const clusters = small ? 4 : 6;
  const per = small ? 6 : 9;
  for (let c = 0; c < clusters; c++) {
    const centre = dir().multiplyScalar(small ? 5 : 6);
    const hub = add(centre, nearest(centre, prevFrom, prevTo), 0.5 + c * 0.025, 0.62 + c * 0.025, 1);
    if (c === 0) anchors.push(hub);
    for (let i = 0; i < per; i++) {
      add(centre.clone().add(dir().multiplyScalar(0.5 + r() * 0.7)), hub, 0.56 + c * 0.025 + i * 0.005, 0.7 + c * 0.025, 1);
    }
  }
  // Retargeting: nodes leave the edges and settle in an orbit around the seed
  const RT = small ? 8 : 12;
  for (let i = 0; i < RT; i++) {
    const a = (i / RT) * Math.PI * 2;
    const tgt = new THREE.Vector3(Math.cos(a) * 1.05, Math.sin(a * 3) * 0.15, Math.sin(a) * 1.05);
    const home = dir().multiplyScalar(small ? 5 : 6.2);
    const id = add(tgt, -1, 0.74 + i * 0.008, 0.9 + i * 0.004, 2, home);
    if (i === 0) anchors.push(id);
  }

  const sphere = new THREE.SphereGeometry(1, 20, 20);
  const inst = [
    new THREE.InstancedMesh(sphere, phys('#FFFFFF', 0.3), counts.white),
    new THREE.InstancedMesh(sphere, phys('#0070B8'), counts.blue),
    new THREE.InstancedMesh(sphere, phys('#A39CB8'), counts.orange),
  ];
  inst.forEach((m) => {
    m.frustumCulled = false;
    group.add(m);
  });

  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nodes.length * 6), 3));
  const lineMat = new THREE.LineBasicMaterial({ color: 0xe7f5fd, transparent: true, opacity: 0.25, depthWrite: false });
  const lines = new THREE.LineSegments(lineGeo, lineMat);
  lines.frustumCulled = false;
  group.add(lines);

  // Dust for depth
  const DN = small ? 300 : 700;
  const dust = new Float32Array(DN * 3);
  for (let i = 0; i < DN; i++) dust.set(dir().multiplyScalar(4 + r() * 14).toArray(), i * 3);
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.BufferAttribute(dust, 3));
  group.add(new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xe7f5fd, size: 0.04, transparent: true, opacity: 0.5, depthWrite: false })));

  return {
    setProgress(x: number) {
      progress = x;
    },
    destroy: st.destroy,
  };
}
