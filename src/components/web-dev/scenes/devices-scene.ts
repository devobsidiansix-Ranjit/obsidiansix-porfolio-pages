import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createStage, smooth } from './stage';
import { screenTexture } from './textures';

// Responsive: a laptop opens, then a tablet and a phone slide in beside it, all showing
// the same site re-laid out for their screen. setActive(i) brings one device forward.

export function createDevicesScene(mount: HTMLElement) {
  let progress = 0;
  let p = 0;
  let active = -1;
  const focus = [0, 0, 0];

  const root = new THREE.Group();
  const lidPivot = new THREE.Group();
  const laptop = new THREE.Group();
  const tablet = new THREE.Group();
  const phone = new THREE.Group();
  const devices = [laptop, tablet, phone];

  const stage = createStage(mount, {
    fov: 32,
    tick(t, dt) {
      p += (progress - p) * (1 - Math.exp(-dt * 5));
      const small = stage!.small;
      stage!.camera.position.set(0, 1.2, small ? 14 : 15);
      stage!.camera.lookAt(0, small ? -0.4 : 0.2, 0);

      // Lid opens over the first third
      const open = smooth(0.02, 0.38, p);
      lidPivot.rotation.x = THREE.MathUtils.lerp(Math.PI / 2, -0.2, open);

      // Group turns from a low side view to a three-quarter view
      root.rotation.y = THREE.MathUtils.lerp(-0.9, 0.08, smooth(0, 0.5, p)) + stage!.mouse.x * 0.12 + Math.sin(t * 0.4) * 0.03;
      root.rotation.x = THREE.MathUtils.lerp(0.35, 0.08, smooth(0, 0.5, p)) - stage!.mouse.y * 0.06;

      const inTab = smooth(0.3, 0.62, p);
      const inPhone = smooth(0.4, 0.72, p);
      const k = 1 - Math.exp(-dt * 6);
      devices.forEach((d, i) => (focus[i] += ((active === i ? 1 : active < 0 ? 0 : -0.4) - focus[i]) * k));

      laptop.position.set(small ? 0 : -0.2, (small ? 0.4 : -0.9) + focus[0] * 0.1, focus[0] * 0.8);
      tablet.position.set(
        small ? 1.5 : 2.8,
        (small ? -2.5 : -0.35) + (1 - inTab) * -6 + Math.sin(t * 0.9) * 0.06,
        1.0 + focus[1] * 1.2,
      );
      tablet.rotation.set(-0.06, -0.35 + (1 - inTab) * -1.2, 0.03);
      phone.position.set(
        small ? -1.6 : -3.1,
        (small ? -2.5 : -0.6) + (1 - inPhone) * -6 + Math.sin(t * 1.1 + 1) * 0.06,
        1.6 + focus[2] * 1.2,
      );
      phone.rotation.set(-0.05, 0.4 + (1 - inPhone) * 1.4, -0.04);
      devices.forEach((d, i) => d.scale.setScalar((small ? 0.82 : 1) * (1 + Math.max(0, focus[i]) * 0.08)));
    },
  });
  if (!stage) return null;
  const { scene } = stage;
  scene.add(root);
  root.add(laptop, tablet, phone);

  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(-3, 6, 6);
  const rim = new THREE.DirectionalLight(0x0070b8, 1.2);
  rim.position.set(6, 2, -4);
  scene.add(key, rim, new THREE.AmbientLight(0xffffff, 0.25));

  const alu = new THREE.MeshPhysicalMaterial({ color: 0xd9dde6, metalness: 0.75, roughness: 0.28, clearcoat: 0.6 });
  const dark = new THREE.MeshPhysicalMaterial({ color: 0x15142e, metalness: 0.3, roughness: 0.4 });
  const screenMat = (kind: 'desktop' | 'tablet' | 'phone') =>
    new THREE.MeshBasicMaterial({ map: screenTexture(kind), toneMapped: false });

  // Laptop: base, keyboard well, trackpad, lid on a hinge pivot
  const base = new THREE.Mesh(new RoundedBoxGeometry(4.4, 0.16, 2.9, 4, 0.07), alu);
  const keys = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.3), dark);
  keys.rotation.x = -Math.PI / 2;
  keys.position.set(0, 0.081, -0.45);
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.8), new THREE.MeshPhysicalMaterial({ color: 0xc4c9d4, metalness: 0.6, roughness: 0.35 }));
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(0, 0.081, 0.85);
  lidPivot.position.set(0, 0.08, -1.42);
  const lid = new THREE.Mesh(new RoundedBoxGeometry(4.4, 2.8, 0.1, 4, 0.05), alu);
  lid.position.set(0, 1.4, 0);
  const bezel = new THREE.Mesh(new THREE.PlaneGeometry(4.24, 2.64), dark);
  bezel.position.set(0, 1.4, 0.051);
  const lScreen = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 2.5), screenMat('desktop'));
  lScreen.position.set(0, 1.42, 0.053);
  lidPivot.add(lid, bezel, lScreen);
  laptop.add(base, keys, pad, lidPivot);

  // Tablet and phone: dark slabs with an edge-to-edge screen
  const slab = (w: number, h: number, r: number, sw: number, sh: number, kind: 'tablet' | 'phone', g: THREE.Group) => {
    const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, 0.12, 4, r), dark);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), screenMat(kind));
    s.position.z = 0.062;
    const edge = new THREE.Mesh(new RoundedBoxGeometry(w + 0.04, h + 0.04, 0.08, 4, r), alu);
    edge.position.z = -0.03;
    g.add(edge, b, s);
  };
  slab(2.1, 2.8, 0.12, 1.92, 2.56, 'tablet', tablet);
  slab(1.1, 2.24, 0.16, 0.98, 2.06, 'phone', phone);

  return {
    setProgress(v: number) {
      progress = v;
    },
    setActive(i: number) {
      active = i;
    },
    destroy: stage.destroy,
  };
}
