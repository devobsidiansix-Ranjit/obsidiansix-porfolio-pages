import * as THREE from 'three';
import { createStage, damp, smooth } from './stage';

// Hero "brand forge": thousands of particles drift in a noisy cloud, then assemble into the
// O6 monogram as you scroll, hold, and finally burst outward (clearing the centre for the caption)
// and pour down into the next section. The cursor pushes particles away. Everything moves on the GPU.
// setIntro(0..1) streams particles in on load, setProgress(0..1) is the pinned scroll,
// setDark(0..1) recolours them for the dark section that follows.

const VERT = /* glsl */ `
  uniform float uTime, uAssemble, uExplode, uIntro, uSize, uPr, uScale, uPush;
  uniform vec2 uMouse;
  attribute vec3 aTarget;
  attribute vec3 aChaos;
  attribute float aSeed;
  attribute float aTone;
  varying float vTone;
  varying float vAlpha;
  void main() {
    float s = aSeed;
    vec3 chaos = aChaos + vec3(
      sin(uTime * 0.31 + s * 31.0 + aChaos.y * 0.6),
      cos(uTime * 0.27 + s * 17.0 + aChaos.x * 0.5),
      sin(uTime * 0.23 + s * 11.0)) * 0.55;
    vec3 target = aTarget * vec3(uScale, uScale, 1.0);
    // Staggered gather: each particle has its own window inside the assemble ramp
    float a = smoothstep(s * 0.45, s * 0.45 + 0.55, uAssemble);
    vec3 pos = mix(chaos, target, a);
    // Assembled particles still breathe a little
    pos += vec3(sin(uTime * 1.7 + s * 50.0), cos(uTime * 1.3 + s * 40.0), 0.0) * 0.018 * a;
    // Burst: outward from the centre, toward the camera, then pouring downward
    float e = uExplode;
    vec2 dir = normalize(target.xy + (aChaos.xy * 0.25) + vec2(0.0001));
    pos.xy += dir * (e * e) * (5.0 + s * 9.0);
    pos.z += e * (s - 0.25) * 9.0;
    pos.y -= e * e * e * (3.0 + s * 6.0);
    // Cursor repulsion on the z = 0 plane
    vec2 d = pos.xy - uMouse;
    float dist = length(d);
    float f = (1.0 - smoothstep(0.0, 1.5, dist)) * uPush;
    pos.xy += normalize(d + vec2(0.0001)) * f * 0.85;
    pos.z += f * 0.6;
    // Intro: streams in from deep behind
    pos = mix(pos * vec3(2.2, 2.2, 1.0) + vec3(0.0, 0.0, -24.0 * (0.4 + s)), pos, uIntro);
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = uSize * uPr * (0.55 + s * 0.9) * (1.0 + f * 0.8) / -mv.z;
    gl_Position = projectionMatrix * mv;
    vTone = aTone;
    vAlpha = uIntro * (0.55 + 0.45 * a) * (1.0 - e * 0.35);
  }
`;

const FRAG = /* glsl */ `
  uniform float uDark;
  varying float vTone;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c);
    if (r > 0.5) discard;
    float edge = 1.0 - smoothstep(0.32, 0.5, r);
    vec3 ink = mix(vec3(0.098, 0.094, 0.227), vec3(0.965, 0.937, 0.886), uDark);
    vec3 blue = mix(vec3(0.02, 0.176, 0.412), vec3(0.906, 0.961, 0.992), uDark);
    vec3 orange = vec3(0.992, 0.482, 0.157);
    vec3 col = vTone < 0.6 ? ink : (vTone < 0.82 ? blue : orange);
    gl_FragColor = vec4(col, edge * vAlpha);
  }
`;

// Points sampled from text drawn on a 2D canvas; normalised to width 1, centred
function sampleText(text: string, count: number) {
  const c = document.createElement('canvas');
  c.width = 900;
  c.height = 420;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#000';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 340px "Unbounded", "Arial Black", sans-serif';
  ctx.fillText(text, c.width / 2, c.height / 2 + 10);
  const data = ctx.getImageData(0, 0, c.width, c.height).data;
  const pts: number[] = [];
  let minX = 1e9;
  let maxX = -1e9;
  for (let y = 0; y < c.height; y += 2) {
    for (let x = 0; x < c.width; x += 2) {
      if (data[(y * c.width + x) * 4 + 3] > 140) {
        pts.push(x, y);
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
      }
    }
  }
  const width = Math.max(1, maxX - minX);
  const cx = (minX + maxX) / 2;
  const out = new Float32Array(count * 3);
  const n = pts.length / 2;
  for (let i = 0; i < count; i++) {
    const k = n ? Math.floor(Math.random() * n) : 0;
    const px = n ? pts[k * 2] + Math.random() * 2 : 0;
    const py = n ? pts[k * 2 + 1] + Math.random() * 2 : 0;
    out[i * 3] = (px - cx) / width;
    out[i * 3 + 1] = -(py - c.height / 2) / width;
    out[i * 3 + 2] = (Math.random() - 0.5) * 0.35;
  }
  return out;
}

export function createForgeScene(mount: HTMLElement, opts: { reduced: boolean; onFrame?: (p: number) => void }) {
  let progress = 0;
  let p = 0;
  let intro = opts.reduced ? 1 : 0;
  let dark = 0;
  let push = 0;
  const fine = window.matchMedia('(pointer: fine)').matches;

  let mat: THREE.ShaderMaterial | null = null;
  let points: THREE.Points | null = null;
  const CAM_Z = 10;

  const stage = createStage(mount, {
    fov: 35,
    antialias: false,
    tick(t, dt) {
      if (!mat || !points) return;
      p = opts.reduced ? progress : damp(p, progress, 5, dt);
      const { w, h } = stage!.size();
      const halfH = CAM_Z * Math.tan(THREE.MathUtils.degToRad(17.5));
      const halfW = halfH * (w / h);
      const u = mat.uniforms;
      u.uTime.value = opts.reduced ? 0 : t;
      // Acts: 0–0.5 gather into the mark · hold · 0.66–1 burst outward
      u.uAssemble.value = opts.reduced ? 1 : smooth(0.02, 0.5, p);
      u.uExplode.value = opts.reduced ? 0 : smooth(0.64, 1, p);
      u.uIntro.value = intro;
      u.uDark.value = dark;
      u.uScale.value = Math.min(7.4, halfW * 2 * 0.8);
      const m = stage!.rawMouse;
      const target = fine && !opts.reduced && Math.abs(m.x) <= 1 && Math.abs(m.y) <= 1 ? 1 : 0;
      push = damp(push, target, 5, dt);
      u.uPush.value = push;
      u.uMouse.value.set(m.x * halfW, m.y * halfH);
      // The cloud sweeps round as it gathers, and leans toward the cursor
      const gather = smooth(0, 0.5, p);
      points.rotation.y = (1 - gather) * 0.7 + stage!.mouse.x * 0.18;
      points.rotation.x = -stage!.mouse.y * 0.1 + (1 - gather) * 0.15;
      points.position.y = stage!.small ? 0.35 : 0.15;
      stage!.camera.position.set(0, 0, CAM_Z);
      stage!.camera.lookAt(0, 0, 0);
      opts.onFrame?.(p);
    },
  });
  if (!stage) return null;

  const count = stage.small ? 5200 : 15000;
  const target = sampleText('O6', count);
  const chaos = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  const tone = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    // A wide flattened cloud that fills the frame
    const r = Math.pow(Math.random(), 0.6);
    const th = Math.random() * Math.PI * 2;
    chaos[i * 3] = Math.cos(th) * r * (stage.small ? 3.2 : 8.5);
    chaos[i * 3 + 1] = Math.sin(th) * r * (stage.small ? 5.5 : 4.2);
    chaos[i * 3 + 2] = (Math.random() - 0.5) * 6;
    seed[i] = Math.random();
    tone[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(target, 3)); // bounding volume only
  geo.setAttribute('aTarget', new THREE.BufferAttribute(target, 3));
  geo.setAttribute('aChaos', new THREE.BufferAttribute(chaos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  geo.setAttribute('aTone', new THREE.BufferAttribute(tone, 1));
  mat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uAssemble: { value: 0 },
      uExplode: { value: 0 },
      uIntro: { value: intro },
      uDark: { value: 0 },
      uSize: { value: stage.small ? 26 : 30 },
      uPr: { value: stage.renderer.getPixelRatio() },
      uScale: { value: 6 },
      uPush: { value: 0 },
      uMouse: { value: new THREE.Vector2(99, 99) },
    },
  });
  points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  stage.scene.add(points);

  return {
    setIntro(v: number) {
      intro = v;
    },
    setProgress(v: number) {
      progress = v;
    },
    setDark(v: number) {
      dark = v;
    },
    destroy: stage.destroy,
  };
}
