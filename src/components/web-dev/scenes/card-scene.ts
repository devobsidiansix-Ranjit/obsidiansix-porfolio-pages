import * as THREE from 'three';
import { createStage, smooth } from './stage';

// 3D cards driven by scroll. Three layouts, one engine:
//  drum  — a rolodex: cards sit on a cylinder around the horizontal axis and flip up and over
//  wheel — a dealer's fan: cards ride a big wheel, each one rises to the top centre in turn
//  depth — a deck in depth: cards wait one behind another and fly past the camera
// setEnter(0..1) deals the cards out of a stacked deck as the section arrives;
// setProgress(0..1) moves through the cards. Each card holds for a moment before the next
// moves in. Cards bend with scroll speed, catch a moving sheen, lift under the cursor and
// show the Obsidian Six back when they turn away.

export type Layout = 'drum' | 'wheel' | 'depth';

const vert = /* glsl */ `
uniform float uBend;
uniform float uHover;
uniform vec2 uSize;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec3 p = position;
  float x = p.x / (uSize.x * 0.5);
  float y = p.y / (uSize.y * 0.5);
  p.z -= x * x * uBend * 0.5 + y * y * uBend * 0.15;
  p.z += (1.0 - x * x) * (1.0 - y * y) * uHover * 0.12;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

const frag = /* glsl */ `
uniform sampler2D uMap;
uniform sampler2D uBack;
uniform vec2 uSize;
uniform float uRadius;
uniform float uOpacity;
uniform float uDim;
uniform vec3 uDimCol;
uniform float uSheen;
uniform float uActive;
uniform float uHover;
varying vec2 vUv;
float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main() {
  vec2 p = (vUv - 0.5) * uSize;
  float d = box(p, uSize * 0.5, uRadius);
  float mask = 1.0 - smoothstep(-0.006, 0.0, d);
  if (mask < 0.01) discard;
  vec3 col = gl_FrontFacing ? texture2D(uMap, vUv).rgb : texture2D(uBack, vec2(1.0 - vUv.x, vUv.y)).rgb;
  // Glossy sheen that sweeps across as the card turns
  float band = vUv.x * 0.7 + vUv.y * 0.3 - uSheen;
  col += smoothstep(0.16, 0.0, abs(band)) * 0.16 + smoothstep(0.03, 0.0, abs(band - 0.06)) * 0.1;
  // Orange rim on the active card
  float rim = smoothstep(-0.03, -0.012, d) * (uActive * 0.9 + uHover * 0.6);
  col = mix(col, vec3(0.992, 0.482, 0.157), rim);
  col = mix(col, uDimCol, uDim);
  gl_FragColor = vec4(col, mask * uOpacity);
}`;

type Card = {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  shadow: THREE.Mesh;
  hover: number;
  active: number;
};

function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.filter = 'blur(22px)';
  ctx.fillStyle = 'rgba(0,0,0,1)';
  ctx.beginPath();
  ctx.roundRect(48, 48, 160, 160, 24);
  ctx.fill();
  const t = new THREE.CanvasTexture(c);
  return t;
}

export function createCardScene(
  mount: HTMLElement,
  opts: { textures: THREE.Texture[]; back: THREE.Texture; size: [number, number]; layout: Layout; dim: string; shadows?: boolean },
) {
  const n = opts.textures.length;
  const [CW, CH] = opts.size;
  let progress = 0;
  let enter = 0;
  let s = 0;
  let e = 0;
  let vel = 0;
  let activeIndex = -1;
  let onActive: (i: number) => void = () => {};
  const root = new THREE.Group();
  const cards: Card[] = [];
  const pos = new THREE.Vector3();
  const rot = new THREE.Euler();
  const stackPos = new THREE.Vector3();
  const stackRot = new THREE.Euler();
  let hovered = -1;

  // Hold on each card, then glide to the next
  const held = (x: number) => {
    const f = Math.floor(x);
    return Math.min(n - 1, f + smooth(0.18, 0.82, x - f));
  };

  const place = (i: number, d: number, t: number, small: boolean) => {
    let opacity = 1;
    let dim = 0;
    let scale = 1;
    const ad = Math.abs(d);
    if (opts.layout === 'drum') {
      const a = d * 0.8;
      const R = small ? 3.2 : 3.7;
      pos.set(0, -Math.sin(a) * R + Math.sin(t * 0.9 + i) * 0.03, Math.cos(a) * R - R);
      rot.set(a, Math.sin(t * 0.6 + i) * 0.03, 0);
      opacity = 1 - smooth(1.2, 1.75, Math.abs(a));
      dim = smooth(0.1, 1.3, Math.abs(a)) * 0.55;
      scale = 1 + (1 - smooth(0, 0.6, ad)) * 0.04;
    } else if (opts.layout === 'wheel') {
      const a = d * (small ? 0.42 : 0.34);
      const R = small ? 8 : 11;
      pos.set(Math.sin(a) * R, (Math.cos(a) - 1) * R * 0.85 + Math.sin(t * 0.8 + i) * 0.04, -(1 - Math.cos(a)) * R * 0.5);
      rot.set(0, -a * 0.9, -a * 0.75);
      opacity = 1 - smooth(1.05, 1.45, Math.abs(a));
      dim = smooth(0.15, 1.2, Math.abs(a)) * 0.35;
      scale = 1 + (1 - smooth(0, 0.7, ad)) * 0.12;
    } else {
      const GAP = 4.4;
      const z = -d * GAP;
      const side = i % 2 ? 1 : -1;
      const past = smooth(0, 1, -d); // 0 while waiting, 1 once flown past
      pos.set(side * (small ? 0.2 : 0.55) * (1 - past * 0.3) + side * past * 3, Math.sin(t * 0.7 + i) * 0.05 - past * 0.4, z);
      rot.set(-past * 0.5, -side * 0.24 + side * past * 0.9, side * 0.03);
      opacity = (1 - smooth(1.4, 4.8, z)) * (1 - smooth(14, 20, -z));
      dim = smooth(1, 16, -z) * 0.6;
      scale = 1;
    }
    return { opacity, dim, scale };
  };

  const stage = createStage(mount, {
    fov: 35,
    tick(t, dt) {
      const small = stage!.small;
      const k = 1 - Math.exp(-dt * 5);
      const prev = s;
      s += (held(progress * (n - 1)) - s) * k;
      e += (enter - e) * (1 - Math.exp(-dt * 4));
      vel += ((s - prev) / Math.max(dt, 1e-3) - vel) * 0.15;
      const bend = THREE.MathUtils.clamp(Math.abs(vel) * 0.35, 0, 0.45);

      const cam = stage!.camera;
      if (opts.layout === 'wheel') {
        cam.position.set(0, small ? 0.2 : 0.4, small ? 11 : 10);
        cam.lookAt(0, small ? -0.6 : -0.7, 0);
      } else if (opts.layout === 'depth') {
        cam.position.set(0, 0.3, small ? 9 : 8.6);
        cam.lookAt(0, 0, 0);
      } else {
        cam.position.set(0, 0, small ? 11.5 : 9.4);
        cam.lookAt(0, 0, 0);
      }
      root.rotation.y = stage!.mouse.x * 0.12;
      root.rotation.x = -stage!.mouse.y * 0.07;

      const active = Math.round(s);
      if (active !== activeIndex) {
        activeIndex = active;
        onActive(active);
      }

      const ee = e * e * (3 - 2 * e);
      cards.forEach((c, i) => {
        const L = place(i, i - s, t, small);
        // Deal from a stacked deck: later cards leave the deck a beat later
        const di = smooth(i * 0.06, 0.5 + i * 0.06, ee);
        stackPos.set((i - n / 2) * 0.04, -3.2 - i * 0.02, -1 - i * 0.05);
        stackRot.set(-0.9, 0, (i - n / 2) * 0.08);
        c.mesh.position.lerpVectors(stackPos, pos, di);
        c.mesh.rotation.set(
          THREE.MathUtils.lerp(stackRot.x, rot.x, di),
          THREE.MathUtils.lerp(stackRot.y, rot.y, di) + (1 - di) * Math.PI * 0.9,
          THREE.MathUtils.lerp(stackRot.z, rot.z, di),
        );
        c.hover += ((hovered === i ? 1 : 0) - c.hover) * (1 - Math.exp(-dt * 8));
        c.active += ((active === i ? 1 : 0) - c.active) * (1 - Math.exp(-dt * 6));
        const sc = (small ? (opts.layout === 'drum' ? 0.82 : opts.layout === 'depth' ? 0.9 : 0.95) : 1) * L.scale * (1 + c.hover * 0.04);
        c.mesh.scale.setScalar(sc);
        const u = c.mesh.material.uniforms;
        u.uOpacity.value = L.opacity * smooth(0, 0.3, di);
        u.uDim.value = L.dim;
        u.uBend.value = bend;
        u.uHover.value = c.hover;
        u.uActive.value = c.active;
        u.uSheen.value = 0.5 + c.mesh.rotation.y * 0.9 + c.mesh.rotation.x * 0.6 + c.mesh.rotation.z * 0.5 - (s - i) * 0.4;
        c.shadow.visible = !!opts.shadows;
        (c.shadow.material as THREE.MeshBasicMaterial).opacity = 0.22 * L.opacity * di;
      });
    },
  });
  if (!stage) return null;
  const { scene } = stage;
  scene.add(root);
  root.position.y = 0;

  const geo = new THREE.PlaneGeometry(CW, CH, 32, 20);
  const dimCol = new THREE.Color(opts.dim);
  const shadowGeo = new THREE.PlaneGeometry(CW * 1.25, CH * 1.3);
  const shadowMap = shadowTexture();
  opts.textures.forEach((tx, i) => {
    const mat = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      transparent: true,
      side: THREE.DoubleSide,
      uniforms: {
        uMap: { value: tx },
        uBack: { value: opts.back },
        uSize: { value: new THREE.Vector2(CW, CH) },
        uRadius: { value: Math.min(CW, CH) * 0.06 },
        uOpacity: { value: 0 },
        uDim: { value: 0 },
        uDimCol: { value: new THREE.Vector3(dimCol.r, dimCol.g, dimCol.b) },
        uSheen: { value: 0 },
        uActive: { value: 0 },
        uHover: { value: 0 },
        uBend: { value: 0 },
      },
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.index = i;
    const shadow = new THREE.Mesh(shadowGeo, new THREE.MeshBasicMaterial({ map: shadowMap, color: 0x19183a, transparent: true, depthWrite: false, opacity: 0 }));
    shadow.position.set(0.12, -0.28, -0.35);
    mesh.add(shadow);
    root.add(mesh);
    cards.push({ mesh, shadow, hover: 0, active: 0 });
  });

  // Hover: raycast against front-facing cards
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const onMove = (ev: PointerEvent) => {
    const r = mount.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, stage.camera);
    const hit = ray.intersectObjects(cards.map((c) => c.mesh), false).find((h) => (h.object as THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>).material.uniforms.uOpacity.value > 0.5);
    hovered = hit ? (hit.object.userData.index as number) : -1;
    mount.style.cursor = hovered >= 0 ? 'pointer' : '';
  };
  const onLeave = () => (hovered = -1);
  mount.addEventListener('pointermove', onMove);
  mount.addEventListener('pointerleave', onLeave);

  return {
    setProgress(v: number) {
      progress = v;
    },
    setEnter(v: number) {
      enter = v;
    },
    onActive(cb: (i: number) => void) {
      onActive = cb;
    },
    destroy() {
      mount.removeEventListener('pointermove', onMove);
      mount.removeEventListener('pointerleave', onLeave);
      opts.back.dispose();
      opts.textures.forEach((t) => t.dispose());
      shadowMap.dispose();
      stage.destroy();
    },
  };
}
