import * as THREE from 'three';
import { createStage, damp, smooth } from '../branding/scenes/stage';
import { card, halo, room, screenFace, screenLoader, slab } from './studio';

// Restaurant opening: a steel cloche on a plate. The scroll lifts it, the owner's phone is served,
// the software's screens circle it, the repeated bill comes forward, then the phone shows the profit.

const SCREENS = ['manager-duplicate', 'manager-suppliers', 'office-closes', 'manager-today', 'office-overview'];
const RATIO = 937 / 1500;
const mix = THREE.MathUtils.lerp;

export function createClocheScene(mount: HTMLElement, { reduced }: { reduced: boolean }) {
  const small = window.innerWidth < 768;
  let target = 0;
  let p = 0;
  let peek = 0;
  let ready = false;
  const D = 11;
  const halfH = Math.tan(THREE.MathUtils.degToRad(15)) * D;

  const set = new THREE.Group(); // plate, cloche and everything served on it
  const lid = new THREE.Group();
  const phone = new THREE.Group();
  const panels: THREE.Group[] = [];
  const a = new THREE.Vector3();
  let glow: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  let screen: THREE.MeshBasicMaterial;
  let drawer: THREE.Mesh;
  let review: THREE.Texture;
  let home: THREE.Texture;

  const stage = createStage(mount, {
    fov: 30,
    aces: true,
    maxDpr: 1.5,
    tick(t, dt) {
      if (!ready) return;
      p = damp(p, target, 6, dt);
      const { camera, mouse, rawMouse } = stage!;
      const { w, h } = stage!.size();
      const halfW = (halfH * w) / h;
      const time = reduced ? 0 : t;
      const live = !small && !reduced && Math.abs(rawMouse.x) < 1.5;
      const mx = live ? mouse.x : 0;
      const my = live ? mouse.y : 0;

      const lift = smooth(0.09, 0.34, p);
      const serve = smooth(0.17, 0.33, p);
      const ring = smooth(0.44, 0.56, p);
      const twice = smooth(0.68, 0.77, p);
      const end = smooth(0.87, 0.95, p);

      camera.position.set(mx * 0.9, 1.5 + my * 0.5 - serve * 0.5, D);
      camera.lookAt(0, 0, 0);

      // First above the title in the middle, then beside the words
      const s0 = small ? halfW / 2.45 : Math.min(1.28, halfW / 4);
      const s1 = small ? 0.62 : 0.92;
      set.position.set(small ? 0 : mix(0, halfW * 0.45, serve), mix(small ? 0 : -0.12, small ? -0.55 : -2.05, serve), 0);
      set.scale.setScalar(mix(s0, s1, serve));
      set.rotation.y = mx * 0.25;

      // Pointing at the cloche opens it a little
      const near = live && lift < 0.02 && Math.abs(rawMouse.x) < 0.5 && rawMouse.y > -0.25;
      peek = damp(peek, near ? 1 : 0, 5, dt);
      const idle = (0.5 + 0.5 * Math.sin(time * 1.4)) * 0.035;
      lid.position.set(lift * lift * 1.6, 0.1 + (peek * 0.34 + idle) * (1 - lift) + lift * 8.5, -lift * 0.8);
      lid.rotation.set(-peek * 0.16 * (1 - lift), time * 0.15, -lift * 0.75);
      lid.visible = lift < 0.999;
      glow.material.opacity = Math.min(1, peek * 0.6 + idle * 4 + lift * 1.6) * (0.5 - ring * 0.25);

      // The phone rises turning; its screen changes while its back is to us
      const aside = ring * (1 - end);
      const turn = (1 - serve) * -0.85 + end * Math.PI * 2;
      phone.visible = serve > 0.01;
      phone.position.set(0, mix(0.9, 2.5, serve) + Math.sin(time * 1.1) * 0.05 - twice * (1 - end) * 0.4, -twice * (1 - end) * 3);
      phone.scale.setScalar(Math.max(0.001, mix(0.3, 1, serve) * (1 - aside * 0.3) * (1 + end * 0.06)));
      phone.rotation.set(-0.04 - my * 0.06, turn - 0.32 * (1 - end * 0.35) + Math.sin(time * 0.6) * 0.06 + mx * 0.2, 0);
      const map = end > 0.5 ? home : review;
      if (screen.map !== map) screen.map = map;

      // The screens circle the phone; the one with the repeated bill is brought to the front
      const spin = p * 9 + time * 0.05;
      const land = Math.round((0.72 * 9) / (Math.PI * 2)) * Math.PI * 2;
      const around = mix(spin, land, smooth(0.6, 0.75, p));
      panels.forEach((g, i) => {
        const th = (i / panels.length) * Math.PI * 2 + around;
        const R = (small ? 2.5 : 3.5) * ring;
        const first = i === 0;
        g.position.set(Math.sin(th) * R, 2.75 + Math.sin(time * 0.8 + i * 1.7) * 0.07 + (small ? 0 : Math.cos(th) * -0.35), Math.cos(th) * R * 0.85 - 0.3);
        g.rotation.set(0, Math.sin(th) * 0.75, 0); // always facing us, so no blank backs
        let k = ring * (small ? 0.85 : 1);
        if (first) {
          // Out of the circle, towards the reader, then away past the camera
          a.set(small ? 0 : -0.4, small ? 2.9 : 2.35, small ? 1.2 : 2.2);
          g.position.lerp(a, twice);
          g.rotation.y = mix(g.rotation.y, -0.16 + mx * 0.12, twice);
          k *= 1 + twice * (small ? 0.42 : 0.52);
          g.position.x -= end * end * 14;
          g.rotation.y -= end * 1.2;
        } else {
          k *= 1 - twice * 0.999;
        }
        g.scale.setScalar(Math.max(0.001, k));
        g.visible = k > 0.01 && (!first || end < 0.99);
      });
      drawer.position.z = 0.05 + twice * 0.42;
      drawer.scale.setScalar(1 + twice * 0.07);
    },
  });
  if (!stage) return null;
  const { renderer, scene } = stage;
  const envMap = room(
    [[0, '#E6DEDA'], [0.2, '#CFC5C0'], [0.36, '#948681'], [0.46, '#3A1715'], [0.53, '#1D0807'], [0.58, '#7A251F'], [0.72, '#C98E7B'], [1, '#5A1312']],
    ['#FF8A5C', 'rgba(255,110,70,0.8)', 'rgba(255,90,60,0)'], '#1D0807',
  );
  const sun = new THREE.DirectionalLight(0xfff1e4, 2.2);
  sun.position.set(-3, 6, 5);
  scene.add(sun, new THREE.HemisphereLight(0xffffff, 0xa3201f, 1.5));
  scene.add(set);

  const V = (x: number, y: number) => new THREE.Vector2(x, y);
  const seg = small ? 64 : 112;
  const metal = (color: number) => new THREE.MeshBasicMaterial({ color, envMap, toneMapped: false, side: THREE.DoubleSide });
  const steel = metal(0xffffff);
  const gold = metal(0xffb45e);
  const china = new THREE.MeshLambertMaterial({ color: 0xfff0e2, side: THREE.DoubleSide });

  set.add(new THREE.Mesh(new THREE.LatheGeometry([V(0, 0), V(1.45, 0), V(1.6, 0.03), V(1.8, 0.12), V(2.25, 0.2), V(2.33, 0.21), V(2.34, 0.18), V(2.25, 0.14), V(1.7, 0), V(1.4, -0.08), V(0, -0.08)], seg), china));
  const line = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.014, 8, seg), gold);
  line.rotation.x = Math.PI / 2;
  line.position.y = 0.2;
  set.add(line);

  const dome = [V(1.74, 0), V(1.76, 0.03), V(1.74, 0.07), V(1.62, 0.09), V(1.6, 0.14)];
  for (let i = 1; i <= 26; i++) {
    const th = (i / 26) * (Math.PI / 2);
    dome.push(V(Math.cos(th) * 1.6, 0.14 + Math.sin(th) * 1.36));
  }
  lid.add(new THREE.Mesh(new THREE.LatheGeometry(dome, seg), steel));
  lid.add(new THREE.Mesh(new THREE.LatheGeometry([V(0.24, 1.47), V(0.2, 1.52), V(0.07, 1.55), V(0.06, 1.63), V(0.13, 1.67), V(0.18, 1.75), V(0.16, 1.84), V(0.08, 1.9), V(0, 1.91)], 48), gold));
  set.add(lid);

  glow = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 5.4), new THREE.MeshBasicMaterial({
    map: halo([[0, 'rgba(255,214,150,1)'], [0.45, 'rgba(255,160,80,0.55)'], [1, 'rgba(255,120,60,0)']]), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  }));
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.23;
  set.add(glow);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 7.4), new THREE.MeshBasicMaterial({ map: halo([[0, 'rgba(40,4,4,0.75)'], [0.55, 'rgba(40,4,4,0.5)'], [1, 'rgba(40,4,4,0)']]), transparent: true, depthWrite: false }));
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = -0.35;
  shade.renderOrder = -1;
  set.add(shade);

  const load = screenLoader(renderer, 'restaurant', () => dead);
  let dead = false;
  const body = metal(0x4a3a37);
  review = load('owner-review');
  home = load('owner-home');
  screen = screenFace(review);
  const ph = 4.1;
  const pw = (ph * 780) / 1688;
  phone.add(slab(pw + 0.12, ph + 0.12, 0.3, 0.16, body));
  const glass = new THREE.Mesh(card(pw, ph, 0.25).face, screen);
  glass.position.z = 0.012;
  phone.add(glass);
  set.add(phone);

  const W = 2.9;
  const H = W * RATIO;
  SCREENS.forEach((n, i) => {
    const g = new THREE.Group();
    const mat = screenFace(load(n));
    g.add(slab(W + 0.05, H + 0.05, 0.1, 0.05, body));
    const f = new THREE.Mesh(card(W, H, 0.08).face, mat);
    f.position.z = 0.012;
    g.add(f);
    if (!i) {
      // The warning drawer of that screen is its own layer, so it can step forward
      const x0 = 0.612;
      drawer = new THREE.Mesh(card(W * (1 - x0), H * 0.975, 0.06, [x0, 0.025, 1, 1]).face, mat);
      drawer.position.set(W * (x0 / 2), -H * 0.0125, 0.05);
      g.add(drawer);
    }
    panels.push(g);
    set.add(g);
  });
  // Shaders are built in the background; nothing is drawn until they are done, so the scroll never waits
  renderer.compileAsync(scene, stage.camera).then(() => {
    if (!dead) ready = scene.visible = true;
  });
  scene.visible = false;

  return {
    setProgress(x: number) {
      if (!reduced) target = x;
    },
    destroy() {
      dead = true;
      review.dispose();
      home.dispose();
      envMap.dispose();
      stage.destroy();
    },
  };
}
