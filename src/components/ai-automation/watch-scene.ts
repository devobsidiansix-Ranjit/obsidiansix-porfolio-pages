import * as THREE from 'three';
import { createStage, damp, smooth } from '../branding/scenes/stage';
import { card, halo, room, screenFace, screenLoader, slab } from './studio';

// Sales opening: the 15 minute clock as a steel stopwatch. The new lead comes out of its dial, the
// screens of the app line up behind it, then the time runs out and the watch turns red and rings.

const mix = THREE.MathUtils.lerp;
const TAU = Math.PI * 2;
const PANELS = ['log-call', 'lead', 'pipeline']; // front to back
const YELLOW = new THREE.Color(0xffdd57);
const RED = new THREE.Color(0xff2d3f);

function dial() {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d')!;
  g.fillStyle = '#FFFFFF';
  g.fillRect(0, 0, 1024, 1024);
  g.translate(512, 512);
  g.fillStyle = '#12141D';
  for (let i = 0; i < 75; i++) {
    g.save();
    g.rotate((i / 75) * TAU);
    const big = i % 5 === 0;
    g.fillRect(big ? -5 : -2, -388, big ? 10 : 4, big ? 44 : 22);
    g.restore();
  }
  g.font = '700 64px Poppins, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let m = 0; m < 15; m += 3) {
    const a = (m / 15) * TAU;
    g.fillText(String(m || 15), Math.sin(a) * 288, -Math.cos(a) * 288 + 4);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function createWatchScene(mount: HTMLElement, { reduced }: { reduced: boolean }) {
  const small = window.innerWidth < 768;
  let target = 0;
  let p = 0;
  let ready = false;
  let dead = false;
  let shown = '';
  let wind = 0;
  const D = 11;
  const halfH = Math.tan(THREE.MathUtils.degToRad(15)) * D;
  const SEG = small ? 64 : 112;

  const watch = new THREE.Group();
  const hand = new THREE.Group();
  const button = new THREE.Group();
  const phone = new THREE.Group();
  const panels: THREE.Group[] = [];
  const waves: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>[] = [];
  const tint = new THREE.MeshBasicMaterial({ color: YELLOW.clone(), toneMapped: false, side: THREE.DoubleSide });
  let arc: THREE.Mesh;
  let glow: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;

  const read = document.createElement('canvas');
  read.width = 320;
  read.height = 112;
  const rg = read.getContext('2d')!;
  const readTex = new THREE.CanvasTexture(read);
  readTex.colorSpace = THREE.SRGBColorSpace;
  const write = (text: string) => {
    if (text === shown) return;
    shown = text;
    rg.fillStyle = '#FFFFFF';
    rg.fillRect(0, 0, 320, 112);
    rg.fillStyle = text === '00:00' ? '#C8102E' : '#12141D';
    rg.font = '800 92px Poppins, sans-serif';
    rg.textBaseline = 'middle';
    rg.textAlign = 'center';
    // Fixed places for the digits, so they do not jump about
    [...text].forEach((ch, i) => rg.fillText(ch, [42, 104, 160, 216, 278][i], 60));
    readTex.needsUpdate = true;
  };

  const stage = createStage(mount, {
    fov: 30,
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
      camera.position.set(mx * 0.6, my * 0.4, D);
      camera.lookAt(0, 0, 0);

      const open = smooth(0.16, 0.34, p); // the lead comes out of the dial
      const stack = smooth(0.46, 0.6, p); // the app's screens line up
      const late = smooth(0.74, 0.84, p); // back to the watch, time is over
      const ring = smooth(0.84, 0.88, p);

      // Pointing at the watch winds it
      const near = live && open < 0.02 && rawMouse.x > 0.15 && rawMouse.y < 0.5;
      wind = damp(wind, near ? 1 : 0, 4, dt);

      // The watch: beside the title, then behind the phone, then alone in front
      const x0 = small ? 0 : halfW * 0.62;
      const x1 = small ? 0 : halfW * 0.44;
      const s0 = small ? halfW / 2.25 : 1.16;
      const s1 = small ? halfW / 2.5 : 1.3;
      const s2 = small ? halfW / 2.05 : 1.36;
      const gone = stack * (1 - late);
      watch.position.set(
        mix(mix(x0, x1, open), x1, late),
        mix(mix(small ? -0.75 : -0.62, small ? -0.7 : -0.1, open), small ? -0.75 : -0.3, late) + Math.sin(time * 0.9) * 0.05 - gone * 0.6,
        -open * 1.6 * (1 - late) - gone * 5,
      );
      watch.scale.setScalar(mix(mix(s0, s1, open), s2, late) * (1 - gone * 0.5));
      const shake = ring * Math.sin(time * 42) * 0.035 * (0.5 + 0.5 * Math.sign(Math.sin(time * 3.6)));
      watch.rotation.set(
        -0.12 - my * 0.16 + open * 0.1,
        -0.42 + mx * 0.3 + Math.sin(time * 0.5) * 0.07 + open * (TAU + 0.2) - gone * 0.5 + late * 0.35,
        0.1 - open * 0.1 + shake,
      );
      watch.visible = gone < 0.98;

      // Time: a little is gone at rest, most of it after the screens, none at the end
      const used = Math.min(1, 0.06 + (time % 60) * 0.0006 + wind * 0.3 + p * 0.55 + late * 0.45);
      const left = Math.max(0, Math.round(900 * (1 - used)));
      write(`${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`);
      hand.rotation.z = -used * TAU;
      arc.geometry.setDrawRange(0, Math.round(used * SEG * 2) * 6);
      tint.color.copy(YELLOW).lerp(RED, late);
      button.position.y = -0.05 * (wind + smooth(0.14, 0.17, p) * (1 - smooth(0.17, 0.21, p)) * 1.6);
      waves.forEach((m, i) => {
        const k = (time * 0.55 + i / waves.length) % 1;
        m.visible = ring > 0.01;
        m.position.copy(watch.position).setZ(-0.6);
        m.scale.setScalar(watch.scale.x * (1.9 + k * 2.6));
        m.material.opacity = ring * (1 - k) * 0.75;
      });

      // The phone with the new lead
      const px = small ? 0 : halfW * 0.44;
      const pk = open * (1 - stack);
      phone.visible = pk > 0.01;
      phone.position.set(px, (small ? -0.75 : -0.12) + Math.sin(time * 1.1) * 0.05 - stack * stack * 7, mix(-1.4, small ? 0.6 : 1, open) - stack);
      phone.scale.setScalar(Math.max(0.001, mix(0.15, small ? 0.9 : 1.08, open) * (1 - stack * 0.3)));
      phone.rotation.set(-my * 0.08, (1 - open) * 1.3 - 0.3 + Math.sin(time * 0.6) * 0.06 + mx * 0.2, 0);
      glow.position.set(watch.position.x, watch.position.y, -2.4);
      glow.material.opacity = 0.5 * open * (1 - stack) + 0.16 + late * 0.5;
      glow.material.color.copy(tint.color);

      // Three screens in a row going back into depth; they slide past one after another
      const slide = smooth(0.56, 0.74, p) * 2;
      panels.forEach((g, i) => {
        const inn = smooth(0.44 + i * 0.03, 0.56 + i * 0.03, p);
        const d = i - slide;
        const out = smooth(0.73 + i * 0.012, 0.8 + i * 0.012, p);
        const k = inn * (1 - out);
        g.visible = k > 0.01;
        g.position.set(
          (small ? Math.max(d, 0) * 0.14 : halfW * 0.42 + Math.max(d, 0) * 0.6) + (1 - inn) * 5 + out * 5,
          (small ? -0.85 : -0.42) + (d > 0 ? d * (small ? 0.62 : 0.5) : d * (small ? 5.5 : 5)) + Math.sin(time * 0.8 + i) * 0.04,
          0.9 - Math.max(d, 0) * 1.35,
        );
        g.rotation.set(0.04 - my * 0.05 + Math.min(d, 0) * -0.7, -0.34 + mx * 0.14 - (1 - inn) * 0.9 - out * 0.9, 0.02);
        g.scale.setScalar(small ? 0.62 : 1);
      });
    },
  });
  if (!stage) return null;
  const { renderer, scene } = stage;
  const envMap = room(
    [[0, '#F2F5FF'], [0.2, '#CFD8F7'], [0.36, '#8C9DDB'], [0.46, '#152A7C'], [0.53, '#0A123A'], [0.58, '#2746BE'], [0.72, '#A9B9F5'], [1, '#14298A']],
    ['#FFE58A', 'rgba(255,221,87,0.8)', 'rgba(255,221,87,0)'], '#0A123A', '#FFF3C4',
  );
  const metal = (color: number) => new THREE.MeshBasicMaterial({ color, envMap, side: THREE.DoubleSide });
  const steel = metal(0xffffff);
  const V = (x: number, y: number) => new THREE.Vector2(x, y);
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D = watch) => {
    const o = new THREE.Mesh(g, m);
    parent.add(o);
    return o;
  };

  // Case, facing the camera
  const shell = new THREE.LatheGeometry([V(0, -0.34), V(1.3, -0.34), V(1.62, -0.24), V(1.78, -0.06), V(1.8, 0.08), V(1.74, 0.2), V(1.64, 0.26), V(1.56, 0.24), V(1.53, 0.12), V(1.5, 0.08)], SEG);
  mesh(shell.rotateX(Math.PI / 2), steel);
  const face = mesh(new THREE.CircleGeometry(1.53, SEG), new THREE.MeshBasicMaterial({ map: dial() }));
  face.position.z = 0.09;
  arc = mesh(new THREE.RingGeometry(1.22, 1.4, SEG * 2, 1, Math.PI / 2, TAU), tint);
  arc.scale.x = -1; // clockwise
  arc.position.z = 0.1;
  const num = mesh(new THREE.PlaneGeometry(0.86, 0.3), new THREE.MeshBasicMaterial({ map: readTex }));
  num.position.set(0, -0.42, 0.105);
  const ink = new THREE.MeshBasicMaterial({ color: 0x12141d });
  const needle = mesh(new THREE.PlaneGeometry(0.05, 1.62), ink, hand);
  needle.position.y = 0.52;
  mesh(new THREE.CircleGeometry(0.12, 32), ink, hand).position.z = 0.002;
  mesh(new THREE.CircleGeometry(0.05, 24), tint, hand).position.z = 0.004;
  hand.position.z = 0.15;
  watch.add(hand);

  // Crown, side buttons and the loop
  mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.3, 32), steel).position.y = 1.9;
  const cap = mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.26, 40), steel, button);
  cap.position.y = 2.2;
  const band = mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.07, 40), tint, button);
  band.position.y = 2.2;
  watch.add(button);
  [-0.72, 0.72].forEach((a) => {
    const b = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.34, 28), steel);
    b.position.set(Math.sin(a) * 1.92, Math.cos(a) * 1.92, 0);
    b.rotation.z = -a;
  });

  glow = mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: halo([[0, 'rgba(255,255,255,0.75)'], [0.5, 'rgba(255,255,255,0.22)'], [1, 'rgba(255,255,255,0)']]), transparent: true, depthWrite: false }), scene) as typeof glow;
  glow.renderOrder = -2;
  for (let i = 0; i < 3; i++) {
    const m = mesh(new THREE.RingGeometry(0.985, 1, 96), new THREE.MeshBasicMaterial({ color: RED, transparent: true, depthWrite: false }), scene) as (typeof waves)[number];
    m.renderOrder = -1;
    waves.push(m);
  }
  scene.add(watch, phone);

  const load = screenLoader(renderer, 'business', () => dead);
  const body = metal(0x2c3350);
  const ph = 4;
  const pw = (ph * 780) / 1688;
  phone.add(slab(pw + 0.12, ph + 0.12, 0.3, 0.16, body));
  mesh(card(pw, ph, 0.25).face, screenFace(load('phone')), phone).position.z = 0.012;
  const W = 4.5;
  const H = (W * 937) / 1500;
  PANELS.forEach((n) => {
    const g = new THREE.Group();
    g.add(slab(W + 0.06, H + 0.06, 0.13, 0.06, body));
    mesh(card(W, H, 0.1).face, screenFace(load(n)), g).position.z = 0.012;
    panels.push(g);
    scene.add(g);
  });

  write('14:06');
  scene.visible = false;
  renderer.compileAsync(scene, stage.camera).then(() => {
    if (!dead) ready = scene.visible = true;
  });

  return {
    setProgress(x: number) {
      if (!reduced) target = x;
    },
    destroy() {
      dead = true;
      envMap.dispose();
      stage.destroy();
    },
  };
}
