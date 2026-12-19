import * as THREE from 'three';
import { createStage, damp, smooth } from './stage';
import { anatomyLayer } from './art';

// Brand anatomy: six layers of a brand (mark, colour, type, voice, motion, guidelines) start
// pressed together as one thick slab, then fan apart in depth like an exploded diagram while the
// camera orbits. A highlight travels down the stack: each layer slides out toward you in turn.
// DOM labels are pinned to the right edge of each layer by projecting it to the screen.

export function createAnatomyScene(mount: HTMLElement, opts: { labels: HTMLElement[]; reduced: boolean; onActive?: (i: number) => void }) {
  let enter = opts.reduced ? 1 : 0;
  let progress = 0;
  let p = 0;
  let e = enter;
  let active = -1;
  const N = 6;
  const layers: { g: THREE.Group; mats: THREE.MeshBasicMaterial[]; out: number }[] = [];
  const root = new THREE.Group();
  const v = new THREE.Vector3();

  const stage = createStage(mount, {
    fov: 32,
    tick(t, dt) {
      const k = opts.reduced ? 1 : dt;
      p = opts.reduced ? progress : damp(p, progress, 6, k);
      e = opts.reduced ? enter : damp(e, enter, 6, k);
      const small = stage!.small;
      const spread = smooth(0.04, 0.3, p);
      const gap = THREE.MathUtils.lerp(0.07, small ? 0.6 : 0.78, spread);
      // Continuous highlight position: 0..N-1 across the middle of the pin
      const f = smooth(0.3, 0.94, p) * (N - 1);
      const now = Math.round(f);
      if (now !== active && spread > 0.6) {
        active = now;
        opts.onActive?.(now);
      } else if (spread <= 0.6 && active !== -1) {
        active = -1;
        opts.onActive?.(-1);
      }

      // Orbit: the whole diagram turns as you scroll, and leans toward the cursor
      root.rotation.set(
        -1.02 + (1 - e) * 0.5 + stage!.mouse.y * 0.06,
        0,
        0,
      );
      const orbit = THREE.MathUtils.lerp(0.75, -0.35, p) + stage!.mouse.x * 0.12 + (1 - e) * 0.8;
      const spin = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), orbit);
      root.quaternion.premultiply(spin);
      root.position.y = (1 - e) * 4 + Math.sin(t * 0.6) * 0.05;
      root.scale.setScalar((small ? 0.95 : 0.86) * (0.85 + e * 0.15));
      root.position.x = small ? -0.35 : -0.5;

      layers.forEach((L, i) => {
        const bell = Math.max(0, 1 - Math.abs(f - i));
        const target = spread > 0.6 ? bell * bell * (3 - 2 * bell) : 0;
        L.out = damp(L.out, target, 8, k);
        // Mark sits on top of the stack, guidelines at the bottom
        L.g.position.set(L.out * (small ? 0.7 : 1.0), 0, ((N - 1) / 2 - i) * gap + L.out * 0.25);
        L.g.rotation.z = L.out * -0.06;
        const shade = THREE.MathUtils.lerp(spread > 0.6 ? 0.72 : 1, 1, L.out);
        L.mats.forEach((m, mi) => mi === 4 && m.color.setScalar(shade));
      });

      root.updateMatrixWorld(true);
      const { w, h } = stage!.size();
      const labelsOn = small ? 0 : smooth(0.12, 0.28, p) * e;
      opts.labels.forEach((el, i) => {
        const L = layers[i];
        if (!L) return;
        v.set(1.8, 1.2, 0).applyMatrix4(L.g.matrixWorld).project(stage!.camera);
        const x = (v.x * 0.5 + 0.5) * w;
        const y = (-v.y * 0.5 + 0.5) * h;
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
        el.style.opacity = String(labelsOn * (active === -1 || active === i ? 1 : 0.45));
      });
    },
  });
  if (!stage) return null;
  const { scene, camera, small } = stage;
  camera.position.set(0, 0.6, small ? 14 : 13.5);
  camera.lookAt(0, 0, 0);
  scene.add(root);

  const geo = new THREE.BoxGeometry(3.6, 2.47, 0.035);
  for (let i = 0; i < N; i++) {
    const side = new THREE.MeshBasicMaterial({ color: '#19183A' });
    const face = new THREE.MeshBasicMaterial({ map: anatomyLayer(i) });
    const back = new THREE.MeshBasicMaterial({ color: '#2a2950' });
    const mats = [side, side, side, side, face, back];
    const mesh = new THREE.Mesh(geo, mats);
    const g = new THREE.Group();
    g.add(mesh);
    root.add(g);
    layers.push({ g, mats, out: 0 });
  }

  return {
    setEnter(v2: number) {
      if (!opts.reduced) enter = v2;
    },
    setProgress(v2: number) {
      progress = v2;
    },
    destroy: stage.destroy,
  };
}
