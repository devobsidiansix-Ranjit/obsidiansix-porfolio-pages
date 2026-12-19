import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createStage, damp, smooth } from './stage';
import { boxFace, cardBack, cardFront, phoneScreen, shadowTexture, signFace, toteFace } from './art';

// Touchpoints: one identity applied to five real objects standing on a turntable.
// Scroll turns the table so each object swings to the front, grows and turns to face you.

export function createTouchScene(mount: HTMLElement, opts: { reduced: boolean; onActive?: (i: number) => void }) {
  let enter = opts.reduced ? 1 : 0;
  let progress = 0;
  let p = 0;
  let e = enter;
  let active = -1;
  const items: { g: THREE.Group; spin: THREE.Object3D; seed: number; shadow: THREE.Mesh }[] = [];
  const table = new THREE.Group();
  const ring = new THREE.Group();
  const N = 5;

  const stage = createStage(mount, {
    fov: 30,
    env: true,
    tick(t, dt) {
      const k = opts.reduced ? 1 : dt;
      p = opts.reduced ? progress : damp(p, progress, 5, k);
      e = opts.reduced ? enter : damp(e, enter, 5, k);
      const f = p * (N - 1);
      const now = Math.round(f);
      if (now !== active) {
        active = now;
        opts.onActive?.(now);
      }
      const step = (Math.PI * 2) / N;
      table.rotation.y = -f * step + (1 - e) * 1.4 + stage!.mouse.x * 0.08;
      table.position.y = (1 - e) * -2.5;
      ring.rotation.z = t * 0.05;
      items.forEach((it, i) => {
        // 1 when this object is at the front of the table
        const d = Math.abs(f - i);
        const front = Math.max(0, 1 - d);
        const fs = front * front * (3 - 2 * front);
        const s = 0.82 + fs * 0.33;
        it.g.scale.setScalar(s * e);
        it.g.position.y = Math.sin(t * 0.9 + it.seed * 6) * 0.06 + fs * 0.15;
        // Objects turn slowly; the front one squares up toward the camera, then leans to the cursor
        const idle = Math.sin(t * 0.4 + it.seed * 5) * 0.5 + (opts.reduced ? 0 : t * 0.15 * (1 - fs));
        it.spin.rotation.y = THREE.MathUtils.lerp(idle, stage!.mouse.x * 0.35, fs);
        it.spin.rotation.x = THREE.MathUtils.lerp(0, -stage!.mouse.y * 0.15, fs);
        it.shadow.scale.setScalar(0.9 + fs * 0.4);
        (it.shadow.material as THREE.MeshBasicMaterial).opacity = (0.5 + fs * 0.5) * e;
      });
    },
  });
  if (!stage) return null;
  const { scene, camera, small } = stage;
  const R = small ? 2.3 : 3.6;
  camera.position.set(0, small ? 2.2 : 1.9, small ? 13.5 : 12);
  camera.lookAt(0, small ? -0.3 : -0.55, 0);
  scene.add(table);
  const key = new THREE.DirectionalLight(0xffffff, 1.2);
  key.position.set(3, 6, 6);
  scene.add(key, new THREE.AmbientLight(0xffffff, 0.25));

  const std = (map: THREE.Texture | null, color = '#ffffff', rough = 0.55) =>
    new THREE.MeshStandardMaterial({ map, color, roughness: rough, metalness: 0, envMapIntensity: 0.55 });
  const inkMat = std(null, '#19183A', 0.4);
  const orangeMat = std(null, '#FD7B28', 0.5);
  const creamMat = std(null, '#EDE4D3', 0.8);

  const builders: (() => THREE.Object3D)[] = [
    // Business cards: a pair, front and back
    () => {
      const g = new THREE.Group();
      const geo = new THREE.BoxGeometry(1.9, 1.09, 0.025);
      const a = new THREE.Mesh(geo, [creamMat, creamMat, creamMat, creamMat, std(cardFront(), '#fff', 0.35), std(cardBack(), '#fff', 0.45)]);
      const b = new THREE.Mesh(geo, [creamMat, creamMat, creamMat, creamMat, std(cardBack(), '#fff', 0.45), std(cardFront(), '#fff', 0.35)]);
      a.rotation.set(-0.12, 0, 0.08);
      a.position.set(0.05, 0.1, 0.12);
      b.rotation.set(0.1, 0, -0.18);
      b.position.set(-0.22, -0.28, -0.12);
      g.add(a, b);
      return g;
    },
    // Packaging: a box with printed faces
    () => {
      const front = std(boxFace('front'));
      const side = std(boxFace('side'));
      const top = std(boxFace('top'));
      const m = new THREE.Mesh(new RoundedBoxGeometry(1.35, 1.35, 1.35, 3, 0.03), [side, side, top, top, front, front]);
      m.rotation.x = 0.12;
      return m;
    },
    // Signage: a round blade sign on a bracket
    () => {
      const g = new THREE.Group();
      const face = std(signFace(), '#fff', 0.4);
      const disk = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.07, 64), [orangeMat, face, face]);
      disk.rotation.x = Math.PI / 2;
      disk.position.y = -0.15;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.0), inkMat);
      arm.position.set(0, 0.88, -0.25);
      arm.rotation.x = Math.PI / 2;
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.36, 8), inkMat);
      rod.position.set(0, 0.79, 0);
      g.add(disk, arm, rod);
      return g;
    },
    // Phone: the app screen
    () => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new RoundedBoxGeometry(1.0, 2.05, 0.1, 4, 0.12), std(null, '#19183A', 0.25));
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.87), new THREE.MeshBasicMaterial({ map: phoneScreen() }));
      screen.position.z = 0.052;
      g.add(body, screen);
      return g;
    },
    // Tote bag
    () => {
      const g = new THREE.Group();
      const face = std(toteFace(), '#fff', 0.9);
      const bag = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.6, 0.08), [creamMat, creamMat, creamMat, creamMat, face, face]);
      bag.position.y = -0.2;
      const hGeo = new THREE.TorusGeometry(0.36, 0.035, 12, 48, Math.PI);
      const h1 = new THREE.Mesh(hGeo, inkMat);
      h1.position.set(0, 0.6, 0.03);
      const h2 = new THREE.Mesh(hGeo, inkMat);
      h2.position.set(0, 0.6, -0.03);
      g.add(bag, h1, h2);
      return g;
    },
  ];

  const shadowTex = shadowTexture();
  const shadowGeo = new THREE.PlaneGeometry(2.2, 2.2);
  builders.forEach((build, i) => {
    const a = (i * Math.PI * 2) / N;
    const g = new THREE.Group();
    const spin = new THREE.Group();
    spin.add(build());
    g.add(spin);
    const holder = new THREE.Group();
    holder.position.set(Math.sin(a) * R, 0, Math.cos(a) * R);
    holder.rotation.y = a;
    holder.add(g);
    const shadow = new THREE.Mesh(shadowGeo, new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -1.3;
    holder.add(shadow);
    table.add(holder);
    items.push({ g, spin, seed: (i * 0.37) % 1, shadow });
  });

  // The table itself: two thin rings drawn on the floor
  const ringMat = new THREE.MeshBasicMaterial({ color: '#FD7B28' });
  const ringMat2 = new THREE.MeshBasicMaterial({ color: '#19183A', transparent: true, opacity: 0.25 });
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(R, 0.012, 6, 160), ringMat);
  const r2 = new THREE.Mesh(new THREE.TorusGeometry(R * 1.32, 0.008, 6, 160), ringMat2);
  ring.add(r1, r2);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -1.3;
  table.add(ring);

  return {
    setEnter(v: number) {
      if (!opts.reduced) enter = v;
    },
    setProgress(v: number) {
      progress = v;
    },
    destroy: stage.destroy,
  };
}
