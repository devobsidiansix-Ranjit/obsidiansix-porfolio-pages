import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createStage, damp, smooth } from './stage';

// Branding hero: a "6" cut from obsidian with real client work circling it.
//   landing   the ring of work turns around the 6; pieces can be hovered, dragged and opened
//   0.02–0.40 the 6 moves to the centre and turns once while the ring opens into a wheel
//   0.40–0.60 the camera flies into the counter of the 6, which already holds the dark next section
//   0.60–0.92 a tunnel of work streams past and leaves an empty dark frame for the caption
// The view through the counter is a stencil portal, so the cut from light to dark has no seam.

export type HeroPiece = { src: string; ratio: number; client: string; label: string };

const INK = 0x19183a;
const CAM = 12;
const TUNNEL = 28;
const FLY_IN = 0.4;
const FLY_THROUGH = 0.6;
const FLY_END = 0.92;

// The "6" of Unbounded Bold, redrawn as one outline and one hole (font units)
const OUTER: [number, number, number, number][] = [
  [54.6, 76.6, 62.2, 73.7], [69.7, 70.7, 74.4, 65.7], [79, 60.6, 80, 54.3], [70.4, 54.3, 60.8, 54.3],
  [59.4, 57.3, 55.8, 59.4], [52.2, 61.5, 45.4, 61.5], [38.1, 61.5, 33.3, 58.8], [28.4, 56, 26.1, 50.9], [23.9, 46, 24.2, 38.6],
  [29.5, 43.3, 36.3, 46.1], [43, 48.9, 51.5, 48.9], [60.9, 48.9, 67.6, 45.8], [74.3, 42.7, 78, 37.3], [81.6, 31.8, 81.6, 24.5],
  [81.6, 16.9, 77.4, 11], [73.1, 5.1, 65.1, 1.8], [57.1, -1.6, 45.5, -1.6], [31.7, -1.6, 22.6, 3.4], [13.4, 8.4, 8.8, 17.2],
  [4.3, 26, 4.3, 37.4], [4.3, 48.8, 8.8, 57.7], [13.4, 66.6, 22.5, 71.6], [31.5, 76.6, 44.9, 76.6],
];
const HOLE: [number, number, number, number][] = [
  [28.9, 19.2, 33.8, 16.4], [38.7, 13.6, 45.8, 13.6], [50.7, 13.6, 54.1, 15], [57.4, 16.3, 59.1, 18.7], [60.8, 21, 60.8, 23.8],
  [60.8, 26.8, 59.2, 29.1], [57.6, 31.3, 54.4, 32.5], [51.2, 33.7, 46.4, 33.7], [40, 33.7, 34.2, 30.9], [29.2, 28.5, 26.1, 25.3],
];
const ux = (x: number) => (x - 43) / 78;
const uy = (y: number) => (y - 37.5) / 78;
const HOLE_X = ux(44);
const HOLE_Y = uy(23.6);
function trace<T extends THREE.Path>(p: T, start: [number, number], curves: [number, number, number, number][]) {
  p.moveTo(ux(start[0]), uy(start[1]));
  curves.forEach(([a, b, c, d]) => p.quadraticCurveTo(ux(a), uy(b), ux(c), uy(d)));
  return p;
}

// Conchoidal facets, the way volcanic glass breaks: each cell leans its own way and ripples slightly
function facetNormals(size: number) {
  const n = 46;
  const pts = Array.from({ length: n }, () => [Math.random(), Math.random(), (Math.random() - 0.5) * 0.62, (Math.random() - 0.5) * 0.62]);
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let best = 9;
      let sum = 0;
      let nx = 0;
      let ny = 0;
      for (let i = 0; i < n; i++) {
        let dx = Math.abs(x / size - pts[i][0]);
        let dy = Math.abs(y / size - pts[i][1]);
        if (dx > 0.5) dx = 1 - dx;
        if (dy > 0.5) dy = 1 - dy;
        const d = dx * dx + dy * dy;
        if (d < best) best = d;
        // Sharp but blended borders: a hard switch between cells shows as a staircase in close-up
        const w = Math.exp(-d * 1100) + 1e-20;
        sum += w;
        nx += pts[i][2] * w;
        ny += pts[i][3] * w;
      }
      const ripple = Math.sin(Math.sqrt(best) * 90) * 0.04;
      nx = nx / sum + ripple;
      ny = ny / sum + ripple;
      const l = 1 / Math.hypot(nx, ny, 1);
      const o = (y * size + x) * 4;
      data[o] = (nx * l * 0.5 + 0.5) * 255;
      data[o + 1] = (ny * l * 0.5 + 0.5) * 255;
      data[o + 2] = (l * 0.5 + 0.5) * 255;
      data[o + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(data, size, size);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

// Studio lighting for dark glass: a black room with a few bright panels in the brand colours
function studio(renderer: THREE.WebGLRenderer) {
  const s = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.MeshBasicMaterial({ color: 0x0b0c20, side: THREE.BackSide }));
  s.add(room);
  const panel = (c: string, power: number, w: number, h: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  panel('#ffffff', 9, 9, 3, -4, 9, 5);
  panel('#4fb2ea', 7, 2.5, 12, -11, 0, 3);
  panel('#0070b8', 8, 3, 10, 10, -1, 6);
  panel('#fcd9c0', 6, 10, 2.5, 3, -9, 6);
  panel('#ffffff', 5, 1.2, 9, 6, 3, 10);
  panel('#e7f5fd', 4, 8, 4, 0, 4, -11);
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(s, 0.02).texture;
  pm.dispose();
  s.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    (m.material as THREE.Material | undefined)?.dispose();
  });
  return tex;
}

const CARD_VERT = /* glsl */ `
  uniform float uBend;
  varying vec2 vUv;
  varying float vDist;
  void main() {
    vUv = uv;
    vec3 p = position;
    float c = uv.x - 0.5;
    p.z -= c * c * uBend;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;
const CARD_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec2 uSize, uHit;
  uniform float uGlow, uDim, uReady, uFog;
  varying vec2 vUv;
  varying float vDist;
  void main() {
    vec2 q = abs((vUv - 0.5) * uSize) - uSize * 0.5 + 0.06;
    if (length(max(q, 0.0)) > 0.06) discard;
    vec3 ink = vec3(0.098, 0.094, 0.227);
    vec3 col = mix(vec3(0.906, 0.961, 0.992), texture2D(uMap, vUv).rgb, uReady);
    col += uGlow * 0.26 * (1.0 - smoothstep(0.0, 0.75, length((vUv - uHit) * uSize)));
    col = mix(col, vec3(0.99, 0.92, 0.88), uDim * 0.55);
    col = mix(col, ink, uFog * smoothstep(7.0, 22.0, vDist));
    gl_FragColor = vec4(col, 1.0);
  }
`;
const STAR_VERT = /* glsl */ `
  uniform float uPr, uTime;
  attribute float aSeed;
  varying float vA;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = min(uPr * (5.0 + aSeed * 16.0) / -mv.z, 9.0 * uPr);
    vA = (1.0 - smoothstep(12.0, 26.0, -mv.z)) * (0.45 + 0.55 * sin(uTime * (0.6 + aSeed) + aSeed * 40.0));
  }
`;
const STAR_FRAG = /* glsl */ `
  varying float vA;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    gl_FragColor = vec4(vec3(0.31, 0.7, 0.92) * (1.0 - smoothstep(0.1, 0.5, r)) * max(vA, 0.0), 0.0);
  }
`;

type Card = { mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; w: number; h: number; base: number; focus: number };

export function createSixScene(
  mount: HTMLElement,
  opts: {
    reduced: boolean;
    ring: HeroPiece[];
    tunnel: string[];
    label: HTMLElement | null; // caption that follows the focused piece
    onFocus: (i: number) => void;
    onOpen: (i: number) => void;
    onFrame?: (p: number) => void;
  },
) {
  const fine = window.matchMedia('(pointer: fine)').matches;
  const small = window.innerWidth < 768;
  let progress = 0;
  let p = 0;
  let intro = opts.reduced ? 1 : 0;
  let ready = false;
  let inside = false;
  let frame = 0;
  let spin = 0.6;
  let vel = 0;
  let asked = -1; // piece requested by the client index
  let focused = -1;
  let over = false;
  let hitX = 0.5;
  let hitY = 0.5;
  const mouse = new THREE.Vector2();
  let drag: { x: number; moved: number } | null = null;

  const ring: Card[] = [];
  const tunnel: Card[] = [];
  const six = new THREE.Group();
  const halo = new THREE.Group();
  const deep = new THREE.Group();
  const ray = new THREE.Raycaster();
  const v = new THREE.Vector3();
  const dummy = new THREE.Object3D();
  let body: THREE.Mesh;
  let shards: THREE.InstancedMesh;
  let shardData: number[][] = [];
  let starMat: THREE.ShaderMaterial;
  let light: THREE.PointLight;
  let targets: THREE.Object3D[] = [];

  // Label inside the custom cursor; the event makes it update even when the pointer is still
  const point = (s: string) => {
    if (mount.dataset.cursor === s) return;
    mount.dataset.cursor = s;
    window.dispatchEvent(new Event('br-cursor'));
  };

  const stage = createStage(mount, {
    fov: 35,
    aces: true,
    stencil: true,
    maxDpr: 1.75,
    tick(t, dt) {
      if (!ready) return;
      const before = p;
      p = opts.reduced ? 0 : damp(p, progress, 6, dt);
      const { w, h } = stage!.size();
      const halfH = CAM * Math.tan(THREE.MathUtils.degToRad(17.5));
      const halfW = halfH * (w / h);
      const tall = w < h;
      const { camera, rawMouse } = stage!;
      // Lean toward the pointer, and stay centred until there is one (always, on touch screens)
      const here = fine && Math.abs(rawMouse.x) < 2;
      mouse.x = damp(mouse.x, here ? THREE.MathUtils.clamp(rawMouse.x, -1, 1) : 0, 4, dt);
      mouse.y = damp(mouse.y, here ? THREE.MathUtils.clamp(rawMouse.y, -1, 1) : 0, 4, dt);

      const m = smooth(0.02, 0.26, p); // ring opens into a wheel, 6 comes to the centre
      const inT = THREE.MathUtils.clamp((p - FLY_IN) / (FLY_THROUGH - FLY_IN), 0, 1);
      const thT = THREE.MathUtils.clamp((p - FLY_THROUGH) / (FLY_END - FLY_THROUGH), 0, 1);
      const aim = smooth(0.26, 0.5, p);

      // Camera: accelerates into the counter, keeps that speed on the far side, then eases to rest
      const k = ((2 * CAM) / (FLY_THROUGH - FLY_IN)) * ((FLY_END - FLY_THROUGH) / TUNNEL);
      const z = CAM * (1 - inT * inT) - TUNNEL * (k * thT + (3 - 2 * k) * thT * thT + (k - 2) * thT * thT * thT);
      const sway = 1 - smooth(0.4, 0.56, p) * 0.9;
      camera.position.set(mouse.x * 0.35 * sway, mouse.y * 0.22 * sway, z);
      camera.rotation.set(0, 0, Math.sin(thT * Math.PI) * 0.35);

      // The 6
      const size = THREE.MathUtils.lerp(tall ? Math.min(halfH * 0.68, halfW * 1.25) : Math.min(halfH * 1.02, halfW * 0.62), tall ? halfW * 1.15 : halfH * 1.02, m);
      const rise = smooth(0, 0.75, intro);
      const cx = THREE.MathUtils.lerp(tall ? 0 : halfW * 0.45, 0, m);
      const cy = THREE.MathUtils.lerp(tall ? halfH * 0.43 : halfH * 0.1, 0, m);
      six.position.set(cx - HOLE_X * size * aim, cy - HOLE_Y * size * aim + Math.sin(t * 0.8) * 0.06 * (1 - aim), 0);
      six.scale.setScalar(Math.max(0.001, size * (0.3 + 0.7 * rise)));
      const lean = 1 - aim;
      six.rotation.set(
        (-mouse.y * 0.3 + 0.08) * lean,
        (mouse.x * 0.45 - 0.38 + Math.sin(t * 0.45) * 0.16) * lean + Math.PI * 2 * smooth(0.04, 0.42, p) - (1 - rise) * 4.2,
        (Math.sin(t * 0.35) * 0.04 - 0.06) * lean,
      );
      light.position.set(rawMouse.x > 2 ? 3 : rawMouse.x * halfW, rawMouse.x > 2 ? 2 : rawMouse.y * halfH, 3.2);

      // Hand over to the far side once the dark counter fills the whole frame
      const nowInside = z < 0.14;
      if (nowInside !== inside) {
        inside = nowInside;
        if (inside) point('');
        six.visible = halo.visible = !inside;
        stage!.renderer.setClearColor(INK, inside ? 1 : 0);
        deep.traverse((o) => {
          const mat = (o as THREE.Mesh).material as THREE.Material | undefined;
          if (mat) mat.stencilFunc = inside ? THREE.AlwaysStencilFunc : THREE.EqualStencilFunc;
        });
      }
      // The tunnel only costs anything once the counter is big enough to look into
      deep.visible = p > (small ? 0.3 : 0.03);
      starMat.uniforms.uTime.value = t;

      if (!inside) {
        // Which piece is under the pointer
        const live = p < 0.34 && intro > 0.9;
        let hit = -1;
        let onBody = false;
        if (live && over && fine && !drag) {
          ray.setFromCamera(rawMouse, camera);
          const first = ray.intersectObjects(targets, false)[0];
          onBody = first?.object === body;
          if (first && !onBody) {
            hit = ring.findIndex((c) => c.mesh === first.object);
            hitX = first.uv!.x;
            hitY = first.uv!.y;
          }
        }
        const next = !live ? -1 : asked >= 0 ? asked : hit;
        if (next !== focused) {
          focused = next;
          opts.onFocus(next);
        }
        point(drag || onBody ? 'Drag' : next >= 0 && asked < 0 ? 'Open' : '');

        // Ring speed: idle turn, scroll, throw, or a swing that brings the requested piece forward
        vel = damp(vel, 0, 2.2, dt);
        if (asked >= 0) {
          const want = 1.15 - ring[asked].base;
          const diff = Math.atan2(Math.sin(want - spin), Math.cos(want - spin));
          spin += diff * (1 - Math.exp(-dt * 4));
        } else if (!opts.reduced) {
          spin += (focused >= 0 || drag ? 0 : 0.14 * dt) + vel * dt + (p - before) * 5;
        }
        const bend = THREE.MathUtils.clamp(Math.abs(vel) * 0.12 + Math.abs(p - before) * 12, 0, 0.5);

        const R = tall ? Math.min(halfW * 0.95, 1.75) : Math.min(halfW * 0.38, 3);
        const rx = halfW * (tall ? 0.8 : 0.76);
        const ry = halfH * (tall ? 0.76 : 0.68);
        const unit = tall ? THREE.MathUtils.lerp(0.58, 0.72, m) : THREE.MathUtils.lerp(1, 1.2, m) * Math.min(1, halfW / 6);
        const open = 1 + inT * 0.5;
        ring.forEach((c, i) => {
          const a = c.base + spin;
          const ca = Math.cos(a);
          const sa = Math.sin(a);
          const go = smooth(0.25 + i * 0.03, 0.6 + i * 0.03, intro);
          c.focus = damp(c.focus, focused === i ? 1 : 0, 9, dt);
          const f = c.focus;
          const o = c.mesh;
          const r = R * (0.2 + 0.8 * go);
          const bob = Math.sin(t * 0.9 + i * 1.7) * 0.07;
          o.position.set(
            THREE.MathUtils.lerp(cx + ca * r, ca * rx * open, m),
            THREE.MathUtils.lerp(cy - sa * r * 0.44 + ca * r * 0.2 + bob, sa * ry * open, m),
            THREE.MathUtils.lerp(sa * r, Math.sin(a * 3) * 0.4, m) + f * 0.7,
          );
          const tx = (hitX - 0.5) * 0.5 * f;
          const ty = (hitY - 0.5) * 0.4 * f;
          o.rotation.set(-ty, ca * 0.6 * (1 - m) * (1 - f) + tx + (1 - go) * 3, (ca * 0.1 - 0.02) * (1 - m) * (1 - f) + ca * sa * 0.16 * m);
          o.scale.setScalar(Math.max(0.001, unit * go * (1 + f * 0.38)));
          const u = c.mesh.material.uniforms;
          u.uBend.value = bend * c.w;
          u.uGlow.value = asked >= 0 ? 0 : f;
          u.uHit.value.set(hitX, hitY);
          u.uDim.value = damp(u.uDim.value, focused >= 0 && focused !== i ? 1 : 0, 7, dt);
        });

        // Caption under the focused piece
        if (opts.label) {
          const c = focused >= 0 ? ring[focused] : null;
          opts.label.style.opacity = c ? '1' : '0';
          if (c) {
            c.mesh.updateMatrixWorld();
            v.set(0, -c.h / 2 - 0.1, 0).applyMatrix4(c.mesh.matrixWorld).project(camera);
            const half = opts.label.offsetWidth / 2 + 12;
            const x = THREE.MathUtils.clamp(((v.x + 1) / 2) * w, half, w - half);
            const y = Math.min(((1 - v.y) / 2) * h, h - 56);
            opts.label.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translateX(-50%)`;
          }
        }

        // Splinters: fly in as the 6 lands, then drift around it and shy away from the pointer
        const mx = rawMouse.x * halfW;
        const my = rawMouse.y * halfH;
        shardData.forEach(([a0, rad, hy, sp, s, far], i) => {
          if (small && (i + frame) % 2) return; // phones move half of them each frame
          const a = a0 + t * sp * 0.25 + p * 3;
          const spread = (1 - rise) * far + 1 + m * 0.9 + inT * 2;
          let x = cx + Math.cos(a) * rad * R * spread;
          let y = cy + hy * R * spread + Math.sin(t * sp + a0) * 0.1;
          const dx = x - mx;
          const dy = y - my;
          const d = Math.hypot(dx, dy) + 0.001;
          const push = fine ? Math.max(0, 1 - d / 1.4) * 0.7 : 0;
          x += (dx / d) * push;
          y += (dy / d) * push;
          dummy.position.set(x, y, Math.sin(a) * rad * R * 0.8);
          dummy.rotation.set(t * sp + a0 + push * 2, t * sp * 1.3 + hy * 9, a0);
          dummy.scale.set(s * 0.6, s * 1.7, s * 0.5).multiplyScalar(unit);
          dummy.updateMatrix();
          shards.setMatrixAt(i, dummy.matrix);
        });
        frame++;
        shards.instanceMatrix.needsUpdate = true;
      }

      // Tunnel pieces roll slowly as the camera passes them
      if (deep.visible) {
        const narrow = tall ? 0.62 : 1;
        tunnel.forEach((c, i) => {
          const a = i * 2.4 + 0.5 + thT * 0.8;
          const r = 1.55 + (i % 3) * 0.28;
          const cz = -3 - i * ((TUNNEL - 4) / tunnel.length);
          c.mesh.visible = z - cz > 0 && z - cz < 23; // passed, or still lost in the dark
          if (!c.mesh.visible) return;
          c.mesh.position.set(Math.cos(a) * r * 1.25 * narrow, Math.sin(a) * r * (tall ? 1.1 : 0.85), cz);
          c.mesh.rotation.set(Math.sin(a) * 0.3, -Math.cos(a) * 0.5, Math.sin(i * 1.9) * 0.18);
          c.mesh.scale.setScalar(tall ? 0.8 : 1);
        });
      }
      opts.onFrame?.(p);
    },
  });
  if (!stage) return null;
  const { scene, renderer } = stage;
  stage.camera.near = 0.05;
  stage.camera.updateProjectionMatrix();

  // ---------- The 6 ----------
  const env = studio(renderer);
  scene.environment = env;
  const shape = trace(new THREE.Shape(), [44.9, 76.6], OUTER);
  const hole = trace(new THREE.Path(), [26.1, 25.3], HOLE);
  shape.holes.push(hole);
  const raw = new THREE.ExtrudeGeometry(shape, {
    depth: 0.2, curveSegments: small ? 6 : 10, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.042, bevelOffset: -0.042, bevelSegments: small ? 3 : 5,
  });
  raw.translate(0, 0, -0.1);
  const geo = toCreasedNormals(raw, 0.6);
  raw.dispose();
  const facets = facetNormals(small ? 192 : 320);
  const look = { color: 0x12122e, roughness: 0.13, metalness: 0.35, envMapIntensity: 1.7, normalMap: facets, normalScale: new THREE.Vector2(0.75, 0.75) };
  const glass = small
    ? new THREE.MeshStandardMaterial(look)
    : new THREE.MeshPhysicalMaterial({ ...look, clearcoat: 1, clearcoatRoughness: 0.04, iridescence: 0.55, iridescenceIOR: 1.6 });
  body = new THREE.Mesh(geo, glass);
  body.renderOrder = 4;
  const holeGeo = new THREE.ShapeGeometry(trace(new THREE.Shape(), [26.1, 25.3], HOLE), 8);
  // Portal: paint the counter dark and mark it in the stencil; later reset its depth so nothing behind shows
  const flat = (extra: THREE.ShaderMaterialParameters) => new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'void main() { gl_FragColor = vec4(0.098, 0.0941, 0.2275, 1.0); }',
    ...extra,
  });
  const gate = new THREE.Mesh(holeGeo, flat({ depthWrite: false, stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp }));
  gate.renderOrder = 1;
  const seal = new THREE.Mesh(holeGeo, flat({ colorWrite: false, depthFunc: THREE.AlwaysDepth }));
  seal.renderOrder = 3;
  // Grown a touch so the bevel of the counter never shows light behind it
  [gate, seal].forEach((g) => {
    g.scale.setScalar(1.06);
    g.position.set(HOLE_X * -0.06, HOLE_Y * -0.06, 0);
  });
  six.add(gate, seal, body);
  scene.add(six, halo, deep);

  light = new THREE.PointLight(0x4fb2ea, 40, 12);
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(-3, 5, 6);
  scene.add(light, sun);

  // ---------- Pieces of work ----------
  const loader = new THREE.TextureLoader();
  const card = (src: string, ratio: number | null, area: number, order: number, fog: number): Card => {
    const fit = (r: number) => ({ w: Math.sqrt(area * r), h: Math.sqrt(area / r) });
    const s = fit(ratio ?? 1);
    const mat = new THREE.ShaderMaterial({
      vertexShader: CARD_VERT, fragmentShader: CARD_FRAG, side: THREE.DoubleSide,
      uniforms: {
        uMap: { value: null }, uSize: { value: new THREE.Vector2(s.w, s.h) }, uHit: { value: new THREE.Vector2(0.5, 0.5) },
        uGlow: { value: 0 }, uDim: { value: 0 }, uReady: { value: 0 }, uBend: { value: 0 }, uFog: { value: fog },
      },
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h, 14, 1), mat);
    mesh.renderOrder = order;
    const c: Card = { mesh, ...s, base: 0, focus: 0 };
    loader.load(`/branding/${src}-s.webp`, (tex) => {
      if (dead) return tex.dispose();
      tex.anisotropy = 4;
      renderer.initTexture(tex); // upload now, so no frame stalls when the piece first appears
      if (!ratio) {
        const n = fit(tex.image.width / tex.image.height);
        mesh.geometry.dispose();
        mesh.geometry = new THREE.PlaneGeometry(n.w, n.h, 14, 1);
        mat.uniforms.uSize.value.set(n.w, n.h);
      }
      mat.uniforms.uMap.value = tex;
      mat.uniforms.uReady.value = 1;
    });
    return c;
  };
  let dead = false;
  opts.ring.forEach((d, i) => {
    const c = card(d.src, d.ratio, 1.12, 4, 0);
    c.base = (i / opts.ring.length) * Math.PI * 2;
    halo.add(c.mesh);
    ring.push(c);
  });
  targets = [...ring.map((c) => c.mesh), body];

  const keep = { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc } as const;
  if (!opts.reduced) {
    opts.tunnel.slice(0, small ? 10 : opts.tunnel.length).forEach((src) => {
      const c = card(src, null, 1.7, 2, 1);
      c.mesh.material.setValues(keep);
      deep.add(c.mesh);
      tunnel.push(c);
    });
  }
  const starCount = small ? 260 : 700;
  const sp = new Float32Array(starCount * 3);
  const ss = new Float32Array(starCount);
  for (let i = 0; i < starCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 0.5 + Math.random() * 4.5;
    sp.set([Math.cos(a) * r, Math.sin(a) * r * 0.8, -1 - Math.random() * (TUNNEL + 18)], i * 3);
    ss[i] = Math.random();
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  starGeo.setAttribute('aSeed', new THREE.BufferAttribute(ss, 1));
  starMat = new THREE.ShaderMaterial({
    vertexShader: STAR_VERT, fragmentShader: STAR_FRAG, blending: THREE.AdditiveBlending, depthWrite: false,
    uniforms: { uPr: { value: renderer.getPixelRatio() }, uTime: { value: 0 } }, ...keep,
  });
  const stars = new THREE.Points(starGeo, starMat);
  stars.renderOrder = 2;
  stars.frustumCulled = false;
  deep.add(stars);

  // ---------- Splinters ----------
  const count = small ? 26 : 64;
  shards = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.1, 0),
    new THREE.MeshStandardMaterial({ color: 0x14143a, roughness: 0.15, metalness: 0.4, flatShading: true, envMapIntensity: 1.4 }),
    count,
  );
  shards.frustumCulled = false;
  shards.renderOrder = 4;
  shardData = Array.from({ length: count }, () => [
    Math.random() * Math.PI * 2, 0.55 + Math.random() * 0.75, (Math.random() - 0.5) * 1.35, 0.25 + Math.random() * 0.6, 0.25 + Math.random() ** 2 * 1.1, 2 + Math.random() * 4,
  ]);
  halo.add(shards);

  // ---------- Pointer: hover, throw, open ----------
  const enter = () => (over = true);
  const leave = () => (over = false);
  const down = (e: PointerEvent) => {
    if (p < 0.34) drag = { x: e.clientX, moved: 0 };
  };
  const move = (e: PointerEvent) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    drag.x = e.clientX;
    drag.moved += Math.abs(dx);
    if (drag.moved < 6) return;
    spin -= dx * 0.005;
    vel = THREE.MathUtils.clamp(-dx * 0.16, -5, 5);
  };
  const up = () => {
    if (drag) dragged = drag.moved > 6;
    drag = null;
  };
  let dragged = false;
  const click = (e: MouseEvent) => {
    if (dragged || p > 0.34 || intro < 0.9) return;
    const r = mount.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), stage.camera);
    const first = ray.intersectObjects(targets, false)[0];
    const i = first ? ring.findIndex((c) => c.mesh === first.object) : -1;
    if (i >= 0) opts.onOpen(i);
  };
  mount.addEventListener('pointerenter', enter);
  mount.addEventListener('pointerleave', leave);
  mount.addEventListener('pointerdown', down);
  mount.addEventListener('click', click);
  window.addEventListener('pointermove', move, { passive: true });
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);

  ready = true;
  renderer.compile(scene, stage.camera);

  return {
    setIntro(x: number) {
      intro = x;
    },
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
      mount.removeEventListener('pointerdown', down);
      mount.removeEventListener('click', click);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      env.dispose();
      stage.destroy();
    },
  };
}
