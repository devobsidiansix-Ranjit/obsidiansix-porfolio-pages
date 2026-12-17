import * as THREE from 'three';
import { createStage } from './stage';

// Services as a journey: the camera flies along a winding path through a field of light,
// past six service "stations". Each station is a large card standing to one side of the path,
// a big outlined number behind it and its tags floating around it.
//  - Scroll (or drag with the mouse) moves the camera along the path. It eases as it reaches
//    each card, swings round to face it, then carries on: one continuous move, no steps.
//  - Cards grow and come into focus as the camera gets close, and bend, split colour and
//    widen the field of view with speed.
//  - The pointer steers the camera's gaze, makes the card under it lift and ripple, and a
//    click flies to that card.

const NAVY = new THREE.Color('#052D69');
const SANS = '"Poppins", system-ui, sans-serif';

const cardVert = /* glsl */ `
uniform float uBend;
uniform float uHover;
uniform vec2 uHit;     // pointer position on the card, uv
uniform float uTime;
uniform vec2 uSize;
varying vec2 vUv;
varying float vDepth;
void main() {
  vUv = uv;
  vec3 p = position;
  float x = p.x / (uSize.x * 0.5);
  p.z -= x * x * uBend;
  // Ripple out from the pointer
  float d = distance(uv, uHit);
  p.z += sin(d * 26.0 - uTime * 7.0) * exp(-d * 5.0) * 0.06 * uHover + uHover * 0.18 * (1.0 - x * x);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

const cardFrag = /* glsl */ `
uniform sampler2D uMap;
uniform vec2 uSize;
uniform float uRadius;
uniform float uSplit;
uniform float uFocus;  // 0 far, 1 at its station
uniform float uHover;
uniform vec3 uFog;
uniform vec2 uFogRange;
varying vec2 vUv;
varying float vDepth;
float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main() {
  vec2 p = (vUv - 0.5) * uSize;
  float d = box(p, uSize * 0.5, uRadius);
  if (d > 0.0) discard;
  vec3 col;
  if (abs(uSplit) > 0.0005) {
    col = vec3(texture2D(uMap, vUv + vec2(uSplit, 0.0)).r, texture2D(uMap, vUv).g, texture2D(uMap, vUv - vec2(uSplit, 0.0)).b);
  } else {
    col = texture2D(uMap, vUv).rgb;
  }
  // Gloss that sweeps across as the camera arrives
  float band = vUv.x * 0.8 + vUv.y * 0.3 - mix(-0.3, 1.4, uFocus);
  col += smoothstep(0.18, 0.0, abs(band)) * 0.13 + smoothstep(0.025, 0.0, abs(band - 0.07)) * 0.08;
  // Orange rim when in focus or hovered
  float rim = smoothstep(-0.03, -0.012, d) * max(smoothstep(0.7, 1.0, uFocus), uHover);
  col = mix(col, vec3(0.992, 0.482, 0.157), rim);
  // Out of focus: desaturate and sink into the navy
  float g = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(g), col, 0.35 + uFocus * 0.65);
  col = mix(col, uFog, smoothstep(uFogRange.x, uFogRange.y, vDepth) * 0.9);
  gl_FragColor = vec4(col, 1.0);
}`;

function canvasTex(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const numberTex = (i: number) =>
  canvasTex(1024, 640, (ctx) => {
    ctx.font = `600 560px ${SANS}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.strokeText(`0${i + 1}`, 512, 340);
  });

const chipTex = (text: string, orange: boolean) =>
  canvasTex(512, 128, (ctx) => {
    ctx.font = `600 46px ${SANS}`;
    const w = Math.min(500, ctx.measureText(text).width + 80);
    ctx.beginPath();
    ctx.roundRect((512 - w) / 2, 14, w, 100, 50);
    ctx.fillStyle = orange ? '#FD7B28' : '#FFFFFF';
    ctx.fill();
    ctx.fillStyle = '#19183A';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 66);
  });

export function createServicesScene(
  mount: HTMLElement,
  opts: { textures: THREE.Texture[]; tags: readonly (readonly string[])[] },
) {
  const n = opts.textures.length;
  const SP = 11; // distance between stations
  const CW = 2.6;
  const CH = 3.22;
  let progress = 0;
  let enter = 0;
  let e = 0;
  let s = -1.6; // camera position along the path, in stations
  let vel = 0;
  let activeIndex = -1;
  let hovered = -1;
  const hit = new THREE.Vector2(0.5, 0.5);
  let onActive: (i: number) => void = () => {};
  let onPick: (i: number) => void = () => {};
  let onDrag: (px: number) => void = () => {};
  const small = window.innerWidth < 768;

  // Path: a gentle S-curve heading into the screen
  const px = (z: number) => Math.sin(z * 0.075) * 1.8;
  const py = (z: number) => Math.sin(z * 0.045 + 1) * 0.5;
  const side = (k: number) => (k % 2 ? 1 : -1);
  const stationZ = (k: number) => -k * SP;
  const cardPos = (k: number, out: THREE.Vector3) => {
    const z = stationZ(k) - 2;
    return out.set(px(z) + side(k) * (small ? 0.8 : 2.1), py(z) + 0.05, z);
  };
  const camAt = (x: number, out: THREE.Vector3) => {
    const z = 6.6 - x * SP + (small ? 1.4 : 0);
    return out.set(px(z), py(z) + 0.25, z);
  };

  // Glide: ease (never stop) as each station arrives
  const glide = (x: number) => x - (Math.sin(x * Math.PI * 2) / (Math.PI * 2)) * 0.6;

  type Station = {
    card: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
    num: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
    chips: { mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; seed: number }[];
    pos: THREE.Vector3;
    hover: number;
    focus: number;
  };
  const stations: Station[] = [];
  const tmp = new THREE.Vector3();
  const look = new THREE.Vector3();
  const ahead = new THREE.Vector3();
  const camPos = new THREE.Vector3();

  const stage = createStage(mount, {
    fov: 42,
    tick(t, dt) {
      const k = 1 - Math.exp(-dt * 3.2);
      e += (enter - e) * (1 - Math.exp(-dt * 3));
      const ee = e * e * (3 - 2 * e);
      // Pin progress → path position: a short run-up, the six stations, then on past the last
      const p = progress;
      let target: number;
      if (p < 0.06) target = -0.7 + (p / 0.06) * 0.7;
      else if (p < 0.9) target = glide(((p - 0.06) / 0.84) * (n - 1));
      else target = n - 1 + ((p - 0.9) / 0.1) * 0.35;
      target -= (1 - ee) * 0.9;
      const prev = s;
      s += (target - s) * k;
      const raw = (s - prev) / Math.max(dt, 1e-3);
      vel += (THREE.MathUtils.clamp(raw / 2.2, -1, 1) - vel) * 0.1;
      const speed = Math.abs(vel);

      // Camera: along the path, gaze swinging towards whichever cards are close
      const cam = stage!.camera;
      camAt(s, camPos);
      camAt(s + 0.6, ahead);
      ahead.y -= 0.1;
      look.copy(ahead).multiplyScalar(0.35);
      let wsum = 0.35;
      stations.forEach((st, i) => {
        const w = Math.exp(-((s - i) ** 2) / 0.22);
        look.addScaledVector(st.pos, w);
        wsum += w;
      });
      look.divideScalar(wsum);
      // Lean slightly towards the card's side while near it
      const near = Math.round(THREE.MathUtils.clamp(s, 0, n - 1));
      const lean = Math.exp(-((s - near) ** 2) / 0.3) * side(near) * (small ? 0.1 : 0.5);
      cam.position.set(camPos.x + lean + stage!.mouse.x * 0.35, camPos.y + stage!.mouse.y * 0.2, camPos.z);
      cam.lookAt(look.x + stage!.mouse.x * 0.9, look.y + stage!.mouse.y * 0.5, look.z);
      cam.rotateZ(-vel * 0.05 - lean * 0.02);
      cam.fov = (small ? 52 : 42) + speed * 14;
      cam.updateProjectionMatrix();

      const active = THREE.MathUtils.clamp(Math.round(s), 0, n - 1);
      if (active !== activeIndex) {
        activeIndex = active;
        onActive(active);
      }

      stations.forEach((st, i) => {
        const d = Math.abs(s - i);
        const f = Math.max(0, 1 - d / 1.1);
        st.focus += (f * f * (3 - 2 * f) - st.focus) * (1 - Math.exp(-dt * 5));
        st.hover += ((hovered === i ? 1 : 0) - st.hover) * (1 - Math.exp(-dt * 7));
        const u = st.card.material.uniforms;
        u.uFocus.value = st.focus;
        u.uHover.value = st.hover;
        u.uBend.value = 0.12 + speed * 0.5;
        u.uSplit.value = THREE.MathUtils.clamp(vel * 0.012, -0.014, 0.014);
        u.uTime.value = t;
        st.card.scale.setScalar((small ? 0.82 : 1) * (1 + st.focus ** 3 * 0.12 + st.hover * 0.03));
        // Tags orbit the card and only show near their station
        st.chips.forEach((c, j) => {
          // An ellipse round the card's edge, in the card's own plane
          const a = t * 0.3 + c.seed;
          const sc = small ? 0.82 : 1;
          tmp.set(Math.cos(a) * 2.25 * sc, Math.sin(a) * 2.15 * sc, 0.35 + Math.sin(a * 2 + j) * 0.15)
            .applyQuaternion(st.card.quaternion)
            .add(st.pos);
          c.mesh.position.copy(tmp);
          c.mesh.quaternion.copy(cam.quaternion);
          c.mesh.material.opacity = st.focus * 0.95;
          c.mesh.scale.setScalar(small ? 0.75 : 1);
        });
        st.num.material.opacity = st.focus * 0.6;
      });

      trail.material.opacity = 0.75 * ee;
      field.material.opacity = 0.55 * ee;
      field.material.size = 0.045 + speed * 0.05;
    },
  });
  if (!stage) return null;
  const { scene } = stage;
  scene.fog = new THREE.Fog(NAVY, 16, 46);

  const geo = new THREE.PlaneGeometry(CW, CH, 40, 48);
  const numGeo = new THREE.PlaneGeometry(6.4, 4);
  const chipGeo = new THREE.PlaneGeometry(1.4, 0.35);
  const disposables: { dispose: () => void }[] = [];
  for (let i = 0; i < n; i++) {
    const pos = cardPos(i, new THREE.Vector3());
    const card = new THREE.Mesh(
      geo,
      new THREE.ShaderMaterial({
        vertexShader: cardVert,
        fragmentShader: cardFrag,
        side: THREE.DoubleSide,
        uniforms: {
          uMap: { value: opts.textures[i] },
          uSize: { value: new THREE.Vector2(CW, CH) },
          uRadius: { value: 0.16 },
          uBend: { value: 0.1 },
          uHover: { value: 0 },
          uHit: { value: hit },
          uTime: { value: 0 },
          uSplit: { value: 0 },
          uFocus: { value: 0 },
          uFog: { value: NAVY },
          uFogRange: { value: new THREE.Vector2(14, 44) },
        },
      }),
    );
    card.position.copy(pos);
    // Face the spot the camera stops at for this card
    camAt(i, tmp);
    card.lookAt(tmp.x, pos.y, tmp.z);
    card.userData.index = i;
    scene.add(card);

    const nt = numberTex(i);
    disposables.push(nt);
    const num = new THREE.Mesh(numGeo, new THREE.MeshBasicMaterial({ map: nt, transparent: true, depthWrite: false, opacity: 0, toneMapped: false }));
    num.position.set(pos.x - side(i) * (small ? 0.2 : 2.6), pos.y + (small ? 2.4 : 1.1), pos.z - 4.5);
    num.quaternion.copy(card.quaternion);
    scene.add(num);

    const chips = (opts.tags[i] ?? []).map((tag, j) => {
      const tx = chipTex(tag, j === 0);
      disposables.push(tx);
      const mesh = new THREE.Mesh(chipGeo, new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, opacity: 0, toneMapped: false }));
      mesh.renderOrder = 2;
      scene.add(mesh);
      return { mesh, seed: (j / 3) * Math.PI * 2 + i };
    });
    stations.push({ card, num, chips, pos, hover: 0, focus: 0 });
  }

  // An orange trail along the floor of the path
  const pts: THREE.Vector3[] = [];
  for (let z = 14; z > stationZ(n - 1) - 30; z -= 1.5) pts.push(new THREE.Vector3(px(z), py(z) - 1.9, z));
  const curve = new THREE.CatmullRomCurve3(pts);
  const trail = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 400, 0.014, 6, false),
    new THREE.MeshBasicMaterial({ color: 0xfd7b28, transparent: true, opacity: 0, toneMapped: false }),
  );
  scene.add(trail);
  // A small marker on the trail under each station
  for (let i = 0; i < n; i++) {
    const z = stationZ(i) - 2;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.2, 40), trail.material);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(px(z), py(z) - 1.89, z);
    scene.add(ring);
  }

  // A field of light points along the whole corridor
  const COUNT = 3200;
  const arr = new Float32Array(COUNT * 3);
  const zMin = stationZ(n - 1) - 30;
  for (let i = 0; i < COUNT; i++) {
    const z = 14 + Math.random() * (zMin - 14);
    const a = Math.random() * Math.PI * 2;
    const r = 3.5 + Math.random() * 9;
    arr.set([px(z) + Math.cos(a) * r, py(z) + Math.sin(a) * r * 0.6, z], i * 3);
  }
  const fieldGeo = new THREE.BufferGeometry();
  fieldGeo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const field = new THREE.Points(fieldGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.045, transparent: true, opacity: 0, depthWrite: false }));
  scene.add(field);

  // Pointer: hover ripple, click to fly to a card, drag to travel
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let drag: { x: number; y: number; moved: number } | null = null;
  const onMove = (ev: PointerEvent) => {
    const r = mount.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, stage.camera);
    const h = ray.intersectObjects(stations.map((st) => st.card), false)[0];
    hovered = h && h.uv ? (h.object.userData.index as number) : -1;
    if (h?.uv) hit.copy(h.uv);
    if (drag) {
      const dx = ev.clientX - drag.x;
      const dy = ev.clientY - drag.y;
      drag.x = ev.clientX;
      drag.y = ev.clientY;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      // Drag left or up to travel forward
      onDrag(-(dx * 2.4 + dy * 1.6));
    }
    mount.style.cursor = drag ? 'grabbing' : hovered >= 0 ? 'pointer' : 'grab';
  };
  const onDown = (ev: PointerEvent) => {
    if (ev.pointerType !== 'mouse' || ev.button !== 0) return;
    drag = { x: ev.clientX, y: ev.clientY, moved: 0 };
    mount.setPointerCapture(ev.pointerId);
  };
  const onUp = (ev: PointerEvent) => {
    if (drag && drag.moved < 6 && hovered >= 0) onPick(hovered);
    drag = null;
    if (mount.hasPointerCapture(ev.pointerId)) mount.releasePointerCapture(ev.pointerId);
  };
  const onLeave = () => (hovered = -1);
  mount.addEventListener('pointermove', onMove);
  mount.addEventListener('pointerdown', onDown);
  mount.addEventListener('pointerup', onUp);
  mount.addEventListener('pointerleave', onLeave);
  mount.style.userSelect = 'none';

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
    onPick(cb: (i: number) => void) {
      onPick = cb;
    },
    onDrag(cb: (px: number) => void) {
      onDrag = cb;
    },
    destroy() {
      mount.removeEventListener('pointermove', onMove);
      mount.removeEventListener('pointerdown', onDown);
      mount.removeEventListener('pointerup', onUp);
      mount.removeEventListener('pointerleave', onLeave);
      opts.textures.forEach((t) => t.dispose());
      disposables.forEach((d) => d.dispose());
      stage.destroy();
    },
  };
}

// Scroll position (0..1 of the pin) at which the camera reaches card i
export const servicesCardProgress = (i: number, n: number) => 0.06 + (i / (n - 1)) * 0.84;
