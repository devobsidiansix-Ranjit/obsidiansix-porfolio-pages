import * as THREE from 'three';
import { createStage, damp, smooth } from '../branding/scenes/stage';
import { img, STOPS } from './ai-data';

// Hero: a small city at night with one building per automation. Scrolling walks the camera from the
// office to the restaurant to the hotel; each one lights up as the camera arrives, with the real
// software on its roof. The last act flies through the hotel door into the morning.

const DOOR = '#FCEBE0'; // the colour the next section starts with
const SKY = 0x14132f;

// Scroll positions: [arrive, leave] for each stop, in the order of STOPS
export const STOP_AT: [number, number][] = [[0.2, 0.3], [0.43, 0.53], [0.66, 0.76]];
const START = 0.03;

const WIN_VERT = /* glsl */ `
  attribute float aSeed;
  varying vec2 vUv;
  varying float vSeed;
  void main() {
    vUv = uv;
    vSeed = aSeed;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`;
const WIN_FRAG = /* glsl */ `
  uniform float uLit, uTime;
  uniform vec3 uWarm;
  varying vec2 vUv;
  varying float vSeed;
  void main() {
    float on = smoothstep(vSeed - 0.04, vSeed + 0.04, uLit * 1.1);
    float k = fract(vSeed * 37.0);
    // Curtains on some, a ceiling light on the rest
    float curtain = k > 0.6 ? 0.55 + 0.45 * step(0.5 - (k - 0.6), abs(vUv.x - 0.5)) : 1.0;
    float light = mix(0.62, 1.15, vUv.y) * curtain;
    light *= 0.96 + 0.04 * sin(uTime * (1.0 + k * 3.0) + vSeed * 60.0);
    vec3 dark = vec3(0.07, 0.075, 0.16) + 0.05 * vUv.y;
    gl_FragColor = vec4(mix(dark, uWarm * light, on), 1.0);
  }
`;
const WIRE_VERT = /* glsl */ `
  varying float vX;
  void main() {
    vX = uv.x;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const WIRE_FRAG = /* glsl */ `
  uniform float uTime, uOn, uOff;
  uniform vec3 uColor;
  varying float vX;
  void main() {
    float d = fract(vX * 2.0 - uTime * 0.22 - uOff);
    float pulse = smoothstep(0.86, 1.0, d);
    gl_FragColor = vec4(uColor * (0.14 + 0.25 * uOn + pulse * (0.6 + uOn * 1.2)), 1.0);
  }
`;

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,0.9)');
  r.addColorStop(0.4, 'rgba(255,255,255,0.25)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function signTexture(text: string, color: string, vertical: boolean) {
  const c = document.createElement('canvas');
  c.width = vertical ? 128 : 1024;
  c.height = vertical ? 128 * text.length : 150;
  const g = c.getContext('2d')!;
  g.font = `900 ${vertical ? 96 : 104}px "Unbounded", "Arial Black", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = color;
  g.shadowColor = color;
  g.shadowBlur = 16;
  if (vertical) text.split('').forEach((ch, i) => g.fillText(ch, 64, 64 + i * 128));
  else g.fillText(text, 512, 78, 980);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

type Building = {
  group: THREE.Group; at: THREE.Vector3; h: number; front: number; lit: number; wins: THREE.ShaderMaterial[];
  wire: THREE.ShaderMaterial; board: THREE.MeshBasicMaterial; phone: THREE.MeshBasicMaterial; sign: THREE.MeshBasicMaterial; glow: THREE.MeshBasicMaterial; hit: THREE.Mesh;
};

export function createCityScene(
  mount: HTMLElement,
  opts: { reduced: boolean; onFocus: (i: number) => void; onOpen: (i: number) => void; onFrame?: (p: number) => void },
) {
  const small = window.innerWidth < 768;
  const fine = window.matchMedia('(pointer: fine)').matches;
  let progress = 0;
  let p = 0;
  let wake = 0; // lights coming on after load
  let focus = -1;
  let asked = -1;
  let over = false;
  let dead = false;
  let ready = false;
  const list: Building[] = [];
  const ray = new THREE.Raycaster();
  const eye = new THREE.Vector3();
  const look = new THREE.Vector3();
  const mouse = new THREE.Vector2();
  let cars: THREE.InstancedMesh;
  const dummy = new THREE.Object3D();
  let carData: number[][] = [];
  let keys: { p: number; eye: THREE.Vector3; look: THREE.Vector3 }[] = [];
  let aspect = 0;

  // Camera stops depend on the shape of the screen, so they are rebuilt when it changes
  const plan = (a: number) => {
    aspect = a;
    const tall = a < 1;
    const half = Math.tan(THREE.MathUtils.degToRad(17.5));
    const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    keys = [];
    const d0 = tall ? 27 : Math.max(25, 43 / a);
    const shift = tall ? 0 : d0 * half * a * 0.45;
    const low = tall ? d0 * half * 0.42 : 0;
    keys.push({ p: START, eye: V(-shift, tall ? 5.5 : 4.2, d0), look: V(-shift, (tall ? 4.2 : 4) - low, 0) });
    STOPS.forEach((_, i) => {
      const b = list[i];
      const top = b.h + 3.1; // roof plus billboard
      const d = tall ? Math.max(top / (half * 1.05), 5.6 / (2 * half * a)) : Math.max(top / (half * 1.7), 11 / (half * 2 * a));
      const side = tall ? 0 : d * half * a * 0.42;
      const drop = tall ? d * half * 0.42 : 0;
      const cam = V(b.at.x - side * 0.5, top * 0.36, b.at.z + b.front + d);
      const tgt = V(b.at.x - side, top * 0.48 - drop, b.at.z + b.front);
      keys.push({ p: STOP_AT[i][0], eye: cam, look: tgt });
      const cam2 = cam.clone().add(V(tall ? 0.15 : 0.5, 0.12, -0.7));
      keys.push({ p: STOP_AT[i][1], eye: cam2, look: tgt.clone().add(V(0.12, 0, 0)) });
    });
    const h = list[2];
    const z = h.at.z + h.front;
    keys.push({ p: 0.89, eye: V(h.at.x, 0.95, z + 4), look: V(h.at.x, 0.8, z) });
    keys.push({ p: 0.985, eye: V(h.at.x, 0.72, z + 0.2), look: V(h.at.x, 0.72, z - 1) });
  };

  const stage = createStage(mount, {
    fov: 35, maxDpr: 1.75,
    tick(t, dt) {
      if (!ready) return;
      p = opts.reduced ? 0 : damp(p, progress, 6, dt);
      wake = opts.reduced ? 1 : Math.min(1, wake + dt * 0.4);
      const { w, h } = stage!.size();
      if (Math.abs(w / h - aspect) > 0.01) plan(w / h);
      const { camera, rawMouse } = stage!;
      const here = fine && Math.abs(rawMouse.x) < 2;
      mouse.x = damp(mouse.x, here ? THREE.MathUtils.clamp(rawMouse.x, -1, 1) : 0, 3, dt);
      mouse.y = damp(mouse.y, here ? THREE.MathUtils.clamp(rawMouse.y, -1, 1) : 0, 3, dt);

      // Camera along its stops
      let k = 0;
      while (k < keys.length - 2 && p > keys[k + 1].p) k++;
      const a = keys[k];
      const b = keys[k + 1];
      const last = k === keys.length - 2;
      const u = THREE.MathUtils.clamp((p - a.p) / (b.p - a.p), 0, 1);
      const e = last ? 1 - (1 - u) * (1 - u) : u * u * (3 - 2 * u);
      eye.lerpVectors(a.eye, b.eye, e);
      look.lerpVectors(a.look, b.look, e);
      // Swing out a little between buildings
      if (!last && eye.distanceTo(a.eye) > 0.8) eye.z += Math.sin(e * Math.PI) * 1.6;
      const free = 1 - smooth(0.78, 0.9, p);
      camera.position.set(eye.x + mouse.x * 0.7 * free, Math.max(0.5, eye.y + mouse.y * 0.35 * free), eye.z);
      camera.lookAt(look);

      // Which building is under the pointer
      const open = p < START + 0.05;
      let hit = -1;
      if (open && over && fine) {
        ray.setFromCamera(rawMouse, camera);
        const first = ray.intersectObjects(list.map((x) => x.hit), false)[0];
        if (first) hit = list.findIndex((x) => x.hit === first.object);
      }
      const next = !open ? -1 : asked >= 0 ? asked : hit;
      if (next !== focus) {
        focus = next;
        opts.onFocus(next);
        mount.dataset.cursor = next >= 0 ? 'Open' : '';
        window.dispatchEvent(new Event('br-cursor'));
      }

      list.forEach((x, i) => {
        const arrive = smooth(STOP_AT[i][0] - 0.1, STOP_AT[i][0] + 0.02, p);
        const idle = 0.56 * smooth(i * 0.15, 0.5 + i * 0.15, wake);
        const want = Math.max(idle, arrive, focus === i ? 1 : 0);
        x.lit = damp(x.lit, want, 3.5, dt);
        x.wins.forEach((m) => {
          m.uniforms.uLit.value = x.lit;
          m.uniforms.uTime.value = t;
        });
        x.wire.uniforms.uTime.value = t;
        x.wire.uniforms.uOn.value = x.lit;
        const s = 0.25 + 0.75 * smooth(0.15, 0.95, x.lit);
        x.board.color.setScalar(s);
        x.phone.color.setScalar(s);
        x.sign.opacity = 0.35 + 0.65 * x.lit;
        x.glow.opacity = 0.12 + 0.4 * x.lit;
      });

      if (p < 0.9) {
        carData.forEach(([speed, z, off], i) => {
          const span = 60;
          const x = ((((off + t * speed) % span) + span) % span) - span / 2;
          dummy.position.set(x, 0.16, z);
          dummy.scale.set(0.5 + Math.abs(speed) * 0.25, 0.05, 0.05);
          dummy.updateMatrix();
          cars.setMatrixAt(i, dummy.matrix);
        });
        cars.instanceMatrix.needsUpdate = true;
      }
      opts.onFrame?.(p);
    },
  });
  if (!stage) return null;
  const { scene, renderer } = stage;
  stage.camera.near = 0.05;
  scene.fog = new THREE.Fog(SKY, 24, 62);
  scene.add(new THREE.HemisphereLight(0xb9c4f2, 0x5a3a5c, 2.5));
  const moon = new THREE.DirectionalLight(0xdfe8ff, 2.3);
  moon.position.set(-8, 14, 12);
  scene.add(moon);

  const loader = new THREE.TextureLoader();
  const picture = (name: string) => {
    const m = new THREE.MeshBasicMaterial({ color: 0x555566, toneMapped: false });
    loader.load(img(name), (tex) => {
      if (dead) return tex.dispose();
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      renderer.initTexture(tex);
      m.map = tex;
      m.needsUpdate = true;
    });
    return m;
  };
  const glowTex = glowTexture();
  const mat = (color: number, rough = 0.8) => new THREE.MeshStandardMaterial({ color, roughness: rough });
  const dark = mat(0x121129, 0.6);
  const box = (g: THREE.Group, w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    g.add(mesh);
    return mesh;
  };

  // Grid of windows on a wall. `turn` rotates it onto a side wall.
  const windows = (g: THREE.Group, cols: number, rows: number, ww: number, wh: number, gx: number, gy: number, y0: number, z: number, warm: string, turn = 0, skip?: (c: number, r: number) => boolean) => {
    const cells: [number, number][] = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (!skip?.(c, r)) cells.push([(c - (cols - 1) / 2) * gx, y0 + r * gy]);
    const geo = new THREE.PlaneGeometry(ww, wh);
    // Lights climb from the ground floor, with some chance mixed in
    geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(cells.map(([, y]) => 0.05 + 0.5 * ((y - y0) / Math.max(1, rows * gy)) + Math.random() * 0.42)), 1));
    const m = new THREE.ShaderMaterial({ vertexShader: WIN_VERT, fragmentShader: WIN_FRAG, uniforms: { uLit: { value: 0 }, uTime: { value: 0 }, uWarm: { value: new THREE.Color(warm).convertLinearToSRGB() } } });
    const mesh = new THREE.InstancedMesh(geo, m, cells.length);
    const o = new THREE.Object3D();
    cells.forEach(([x, y], i) => {
      o.position.set(x, y, z);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.rotation.y = turn;
    mesh.frustumCulled = false;
    g.add(mesh);
    return m;
  };

  const SPOT: [number, number, number][] = small ? [[4.7, 0, -5], [0, 0, 2], [-4.7, 0, -5]] : [[4.9, 0, -0.6], [0.3, 0, 0.6], [-4.2, 0, 0]];
  const build = (i: number, h: number, w: number, d: number, make: (g: THREE.Group) => { wins: THREE.ShaderMaterial[]; sign: THREE.Mesh }) => {
    const group = new THREE.Group();
    group.position.set(...SPOT[i]);
    const { wins, sign } = make(group);
    const stop = STOPS[i];
    // Rooftop billboard with the real screen
    const bw = i === 1 ? 3.9 : 3.7;
    const bh = bw / 1.6;
    box(group, bw + 0.16, bh + 0.16, 0.14, 0, h + 0.5 + bh / 2, 0.1, dark);
    [-bw * 0.34, bw * 0.34].forEach((x) => box(group, 0.1, 0.6, 0.1, x, h + 0.25, 0.05, dark));
    const board = picture(stop.board);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), board);
    face.position.set(0, h + 0.5 + bh / 2, 0.18);
    group.add(face);
    // A phone the size of a door, standing on the pavement
    const ph = 2.15;
    const pw = ph / 2.16;
    const px = w / 2 - (i === 1 ? 0.1 : 0.15);
    box(group, pw + 0.1, ph + 0.1, 0.1, px, ph / 2 + 0.12, d / 2 + 0.75, dark);
    const phone = picture(stop.phone);
    const pf = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), phone);
    pf.position.set(px, ph / 2 + 0.12, d / 2 + 0.806);
    group.add(pf);
    // Light spilling on the street
    const glow = new THREE.MeshBasicMaterial({ map: glowTex, color: stop.accent, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const spill = new THREE.Mesh(new THREE.PlaneGeometry(w * 2.2, 4.6), glow);
    spill.rotation.x = -Math.PI / 2;
    spill.position.set(0, 0.02, d / 2 + 1);
    group.add(spill);
    // Signal wire: in along the street, up the wall, into the billboard
    const wx = -w / 2 - 0.12;
    const path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(wx - (small ? 0.3 : 2.4), 0.05, d / 2 + (small ? 9 : 15)), new THREE.Vector3(wx - (small ? 0.15 : 0.8), 0.05, d / 2 + 6), new THREE.Vector3(wx, 0.05, d / 2 + 0.5),
      new THREE.Vector3(wx, 0.5, d / 2 + 0.08), new THREE.Vector3(wx, h * 0.6, d / 2 + 0.08), new THREE.Vector3(wx, h + 0.2, d / 2 - 0.05), new THREE.Vector3(-bw / 2, h + 0.7, 0.16),
    ], false, 'catmullrom', 0.2);
    const wire = new THREE.ShaderMaterial({ vertexShader: WIRE_VERT, fragmentShader: WIRE_FRAG, uniforms: { uTime: { value: 0 }, uOn: { value: 0 }, uOff: { value: i * 0.33 }, uColor: { value: new THREE.Color(stop.accent).convertLinearToSRGB() } } });
    group.add(new THREE.Mesh(new THREE.TubeGeometry(path, 90, 0.03, 5), wire));
    const hit = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, h + bh + 0.7, d), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = (h + bh + 0.7) / 2;
    group.add(hit);
    scene.add(group);
    list.push({ group, at: group.position, h, front: d / 2, lit: 0, wins, wire, board, phone, sign: sign.material as THREE.MeshBasicMaterial, glow, hit });
  };
  const signMesh = (text: string, color: string, vertical: boolean, size: number) => {
    const m = new THREE.Mesh(
      vertical ? new THREE.PlaneGeometry(size, size * text.length) : new THREE.PlaneGeometry(size, size * (150 / 1024)),
      new THREE.MeshBasicMaterial({ map: signTexture(text, color, vertical), transparent: true, toneMapped: false, fog: false }),
    );
    return m;
  };

  // Office: a cobalt tower with a full glass front
  build(0, 5.4, 3.3, 2.8, (g) => {
    const wall = mat(0x1b3fc4, 0.5);
    box(g, 3.3, 5.4, 2.8, 0, 2.7, 0, wall);
    box(g, 3.5, 0.12, 3, 0, 5.44, 0, dark);
    const warm = '#fff1c4';
    const wins = [windows(g, 6, 6, 0.44, 0.52, 0.52, 0.64, 1.88, 1.411, warm), windows(g, 5, 6, 0.42, 0.52, 0.52, 0.64, 1.88, 1.661, warm, -Math.PI / 2), windows(g, 5, 6, 0.42, 0.52, 0.52, 0.64, 1.88, 1.661, warm, Math.PI / 2)];
    wins.push(windows(g, 3, 1, 0.66, 0.8, 0.74, 1, 0.46, 1.412, '#ffe9a0'));
    const sign = signMesh('SALES', '#FFDD57', false, 2.1);
    sign.position.set(-0.2, 1.24, 1.43);
    g.add(sign);
    return { wins, sign };
  });
  // Restaurant: low and wide, striped awning, tall dining windows
  build(1, 2.5, 4.2, 2.8, (g) => {
    box(g, 4.2, 2.5, 2.8, 0, 1.25, 0, mat(0xa3201f, 0.7));
    box(g, 4.4, 0.12, 3, 0, 2.54, 0, dark);
    const warm = '#ffb36b';
    const wins = [windows(g, 4, 1, 0.78, 1.2, 0.92, 1, 0.74, 1.412, warm), windows(g, 3, 1, 0.7, 1.1, 0.86, 1, 0.8, 2.111, warm, -Math.PI / 2), windows(g, 3, 1, 0.7, 1.1, 0.86, 1, 0.8, 2.111, warm, Math.PI / 2)];
    const white = mat(0xfff1e6, 0.9);
    const red = mat(0xc93a34, 0.9);
    for (let k = 0; k < 12; k++) {
      const s = box(g, 0.35, 0.05, 0.85, -1.925 + k * 0.35, 1.58, 1.74, k % 2 ? white : red);
      s.rotation.x = 0.5;
    }
    const sign = signMesh('RESTAURANT', '#FFC9A8', false, 3.4);
    sign.position.set(0, 2.12, 1.43);
    g.add(sign);
    return { wins, sign };
  });
  // Hotel: wine tower, a door you can walk through
  build(2, 4.9, 3.5, 2.8, (g) => {
    box(g, 3.5, 4.9, 2.8, 0, 2.45, 0, mat(0x6a1f3a, 0.7));
    box(g, 3.7, 0.14, 3, 0, 4.95, 0, mat(0xc98d8b, 0.7));
    box(g, 3.6, 0.08, 2.9, 0, 1.62, 0, mat(0xc98d8b, 0.7));
    const warm = '#ffd9a0';
    const wins = [windows(g, 5, 4, 0.36, 0.5, 0.62, 0.76, 2.1, 1.412, warm), windows(g, 4, 4, 0.36, 0.5, 0.64, 0.76, 2.1, 1.761, warm, -Math.PI / 2), windows(g, 4, 4, 0.36, 0.5, 0.64, 0.76, 2.1, 1.761, warm, Math.PI / 2)];
    wins.push(windows(g, 4, 1, 0.5, 0.86, 0.78, 1, 0.72, 1.413, warm, 0, (c) => c === 1 || c === 2));
    const gold = mat(0xf0dcb4, 0.4);
    const doorShape = new THREE.Shape();
    doorShape.moveTo(-0.42, 0).lineTo(-0.42, 0.9).absarc(0, 0.9, 0.42, Math.PI, 0, true).lineTo(0.42, 0);
    const door = new THREE.Mesh(new THREE.ShapeGeometry(doorShape, 24), new THREE.MeshBasicMaterial({ color: DOOR, toneMapped: false, fog: false }));
    door.position.z = 1.42;
    g.add(door);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.035, 8, 32, Math.PI), gold);
    rim.position.set(0, 0.9, 1.43);
    g.add(rim);
    [-0.46, 0.46].forEach((x) => box(g, 0.07, 0.9, 0.07, x, 0.45, 1.43, gold));
    const sign = signMesh('HOTEL', '#F0DCB4', true, 0.5);
    sign.position.set(-1.98, 3.4, 1.46);
    box(g, 0.56, 2.66, 0.1, -1.98, 3.4, 1.38, dark);
    g.add(sign);
    return { wins, sign };
  });

  // The rest of the city: dark blocks with a few lights on
  {
    const n = small ? 26 : 54;
    const blocks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat(0x1d1c44, 0.9), n);
    const lights: [number, number, number][] = [];
    for (let i = 0; i < n; i++) {
      const row = i % 3;
      const z = -7 - row * 4.5 - Math.random() * 2;
      const x = (Math.random() - 0.5) * (small ? 34 : 64);
      const w = 1.8 + Math.random() * 2;
      const h = 2.5 + Math.random() * (4 + row * 2.6);
      dummy.position.set(x, h / 2, z);
      dummy.scale.set(w, h, 2);
      dummy.updateMatrix();
      blocks.setMatrixAt(i, dummy.matrix);
      for (let k = 0; k < 9; k++) if (Math.random() < 0.55) lights.push([x + (Math.round(Math.random() * 4) / 4 - 0.5) * w * 0.7, 0.8 + Math.round(Math.random() * 8) * (h - 1.4) / 8, z + 1.02]);
    }
    scene.add(blocks);
    const far = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.22), new THREE.MeshBasicMaterial({ color: 0xffd9a0 }), lights.length);
    dummy.scale.set(1, 1, 1);
    lights.forEach(([x, y, z], i) => {
      dummy.position.set(x, y, z);
      dummy.updateMatrix();
      far.setMatrixAt(i, dummy.matrix);
    });
    scene.add(far);
  }
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 90), mat(0x17163a, 0.95));
  ground.rotation.x = -Math.PI / 2;
  ground.position.z = 8;
  scene.add(ground);
  // Road markings and traffic
  const marks = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.9, 0.07), new THREE.MeshBasicMaterial({ color: 0x54548a }), 36);
  for (let i = 0; i < 36; i++) {
    dummy.position.set((i - 18) * 1.9, 0.015, 7.4);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    marks.setMatrixAt(i, dummy.matrix);
  }
  dummy.rotation.set(0, 0, 0);
  scene.add(marks);
  const n = small ? 6 : 14;
  cars = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), n);
  cars.frustumCulled = false;
  carData = Array.from({ length: n }, (_, i) => {
    const right = i % 2 === 0;
    cars.setColorAt(i, new THREE.Color(right ? '#fff2d0' : '#ff4b4b'));
    return [(right ? 1 : -1) * (2.2 + Math.random() * 2.4), right ? 6.6 : 8.2, Math.random() * 60];
  });
  scene.add(cars);

  const enter = () => (over = true);
  const leave = () => (over = false);
  const click = (ev: MouseEvent) => {
    if (p > START + 0.05) return;
    const r = mount.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1), stage.camera);
    const first = ray.intersectObjects(list.map((x) => x.hit), false)[0];
    if (first) opts.onOpen(list.findIndex((x) => x.hit === first.object));
  };
  mount.addEventListener('pointerenter', enter);
  mount.addEventListener('pointerleave', leave);
  mount.addEventListener('click', click);

  const { w, h } = stage.size();
  plan(w / h);
  ready = true;

  return {
    setProgress(x: number) {
      progress = x;
    },
    ask(i: number) {
      asked = i;
    },
    destroy() {
      dead = true;
      mount.removeEventListener('pointerenter', enter);
      mount.removeEventListener('pointerleave', leave);
      mount.removeEventListener('click', click);
      stage.destroy();
    },
  };
}
