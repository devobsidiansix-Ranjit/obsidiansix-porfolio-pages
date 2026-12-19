import * as THREE from 'three';
import { createStage, smooth } from './stage';

// Hero: a generative "portrait". A generic head-and-shoulders profile is drawn on a 2D canvas
// (not any real person), sampled into thousands of particles with a little volume, and left to
// breathe with noise. The cursor pushes particles aside. On scroll the head dissolves into a drift
// of dust, then gathers into a bright disc at the centre of the screen: the spotlight that the
// next layer (a DOM clip-path circle of the same radius) takes over.

// Profile facing right, in 0..1 canvas units (y down). A smooth closed curve is drawn through these.
const PROFILE: [number, number][] = [
  [0.04, 1.0], [0.1, 0.9], [0.22, 0.84], [0.33, 0.79], [0.37, 0.71],
  [0.32, 0.61], [0.285, 0.47], [0.3, 0.32], [0.38, 0.2], [0.5, 0.14],
  [0.61, 0.15], [0.68, 0.21], [0.71, 0.29], [0.72, 0.34], [0.705, 0.38],
  [0.725, 0.415], [0.8, 0.475], [0.79, 0.5], [0.735, 0.52], [0.758, 0.552],
  [0.728, 0.572], [0.75, 0.598], [0.722, 0.618], [0.742, 0.65], [0.7, 0.685],
  [0.64, 0.695], [0.615, 0.76], [0.68, 0.83], [0.82, 0.88], [0.94, 0.94], [0.98, 1.0],
];

const S = 512;

function drawProfile(ctx: CanvasRenderingContext2D) {
  const p = PROFILE.map(([x, y]) => [x * S, y * S] as [number, number]);
  ctx.beginPath();
  ctx.moveTo(p[0][0], S + 10);
  ctx.lineTo(p[0][0], p[0][1]);
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[Math.max(0, i - 1)];
    const p1 = p[i];
    const p2 = p[i + 1];
    const p3 = p[Math.min(p.length - 1, i + 2)];
    ctx.bezierCurveTo(
      p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6,
      p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6,
      p2[0], p2[1],
    );
  }
  ctx.lineTo(p[p.length - 1][0], S + 10);
  ctx.closePath();
  ctx.fill();
}

function sampleProfile(count: number) {
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.fillStyle = '#fff';
  drawProfile(ctx);
  const solid = ctx.getImageData(0, 0, S, S).data;
  // A blurred copy gives "how deep inside" each pixel is, used as volume
  ctx.clearRect(0, 0, S, S);
  ctx.filter = 'blur(22px)';
  drawProfile(ctx);
  ctx.filter = 'none';
  const soft = ctx.getImageData(0, 0, S, S).data;
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < S && y < S && solid[(y * S + x) * 4 + 3] > 128;

  const head = new Float32Array(count * 3);
  const edge = new Float32Array(count);
  let n = 0;
  let guard = 0;
  while (n < count && guard++ < count * 60) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    const xi = x | 0;
    const yi = y | 0;
    if (!inside(xi, yi)) continue;
    const isEdge = !inside(xi + 4, yi) || !inside(xi - 4, yi) || !inside(xi, yi + 4) || !inside(xi, yi - 4);
    // Keep only some interior points so the outline reads, interior stays airy
    if (!isEdge && Math.random() > 0.42) continue;
    const depth = soft[(yi * S + xi) * 4 + 3] / 255;
    head[n * 3] = x / S - 0.5;
    head[n * 3 + 1] = 0.5 - y / S;
    head[n * 3 + 2] = (Math.random() - 0.5) * 0.34 * depth;
    edge[n] = isEdge ? 1 : 0;
    n++;
  }
  return { head, edge, n };
}

const vert = /* glsl */ `
  attribute vec3 aHead;
  attribute vec3 aScatter;
  attribute vec2 aDisc;
  attribute vec4 aRand; // seed, seed2, size, warm
  attribute float aEdge;
  uniform float uTime, uIntro, uDissolve, uGather, uFade, uSize, uDiscR, uVel, uPixel, uScale;
  uniform vec2 uOffset;
  uniform vec3 uMouse;
  varying float vAlpha;
  varying float vWarm;

  vec3 drift(vec3 p, float t, float s) {
    return vec3(
      sin(p.y * 1.7 + t * 0.9 + s * 6.0) + sin(p.z * 2.3 + t * 0.4),
      sin(p.z * 1.9 + t * 0.7 + p.x * 1.3) + cos(p.x * 1.1 - t * 0.5 + s * 3.0),
      sin(p.x * 1.5 + t * 0.8 + s * 4.0)
    ) * 0.5;
  }

  void main() {
    vec3 head = vec3(aHead.xy * uScale + uOffset, aHead.z * uScale);
    float breath = sin(uTime * 1.1) * 0.5 + 0.5;
    head += drift(aHead * 7.0, uTime * 0.7, aRand.x) * 0.018 * uScale * (0.4 + (1.0 - aEdge));
    head.xy += (head.xy - uOffset) * breath * 0.012;

    float ik = smoothstep(aRand.x * 0.55, aRand.x * 0.55 + 0.45, uIntro);
    vec3 p = mix(aScatter, head, ik);

    vec3 dust = mix(head, aScatter, 0.38) + drift(aScatter, uTime * 0.5, aRand.y) * 0.7;
    float dk = smoothstep(aRand.x * 0.45, aRand.x * 0.45 + 0.55, uDissolve);
    p = mix(p, dust, dk);

    vec3 disc = vec3(aDisc * uDiscR, 0.0);
    float gk = smoothstep(aRand.y * 0.4, aRand.y * 0.4 + 0.6, uGather);
    p = mix(p, disc, gk);

    // Cursor pushes particles aside and toward the camera
    vec2 d = p.xy - uMouse.xy;
    float dist = length(d);
    float f = smoothstep(1.1 * uMouse.z, 0.0, dist) * (1.0 - gk);
    p.xy += normalize(d + 1e-4) * f * 0.42;
    p.z += f * 0.8;
    // Scroll speed shakes the dust vertically
    p.y += uVel * (aRand.x - 0.5) * 0.9 * (1.0 - gk);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float sz = uSize * (0.55 + aRand.z * 0.9) * (1.0 + aEdge * 0.35);
    sz *= mix(1.0, 1.7, gk);
    gl_PointSize = sz * uPixel * (10.0 / -mv.z);
    vAlpha = uFade * mix(0.55 + aEdge * 0.45, 0.95, gk) * (0.35 + 0.65 * ik);
    vWarm = aRand.w * (1.0 - gk);
  }
`;

const frag = /* glsl */ `
  varying float vAlpha;
  varying float vWarm;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c);
    if (r > 0.5) discard;
    float a = smoothstep(0.5, 0.15, r) * vAlpha;
    vec3 cream = vec3(0.965, 0.937, 0.886);
    vec3 orange = vec3(0.992, 0.482, 0.157);
    gl_FragColor = vec4(mix(cream, orange, vWarm), a);
  }
`;

export function createPortraitScene(mount: HTMLElement, opts: { reduced: boolean; discRatio: number }) {
  let progress = 0;
  let p = 0;
  let intro = 0;
  let vel = 0;
  const uniforms = {
    uTime: { value: 0 },
    uIntro: { value: 0 },
    uDissolve: { value: 0 },
    uGather: { value: 0 },
    uFade: { value: 1 },
    uSize: { value: 2.4 },
    uDiscR: { value: 1 },
    uVel: { value: 0 },
    uPixel: { value: 1 },
    uScale: { value: 4 },
    uOffset: { value: new THREE.Vector2() },
    uMouse: { value: new THREE.Vector3(99, 99, 1) },
  };
  const group = new THREE.Group();

  const stage = createStage(mount, {
    fov: 35,
    z: 10,
    dprCap: 1.75,
    tick(t, dt) {
      const prev = p;
      p += (progress - p) * (1 - Math.exp(-dt * 7));
      vel += ((p - prev) / Math.max(dt, 1e-3) - vel) * 0.12;
      const { h, w } = stage!.view();
      const small = w < h * 0.9;
      uniforms.uScale.value = small ? Math.min(h * 0.5, w * 0.92) : Math.min(h * 0.86, w * 0.62);
      uniforms.uOffset.value.set(small ? 0 : w * 0.2, small ? h * 0.16 : -h * 0.04);
      uniforms.uDiscR.value = (opts.discRatio * Math.min(window.innerWidth, window.innerHeight) / window.innerHeight) * h;
      uniforms.uPixel.value = stage!.renderer.getPixelRatio();
      uniforms.uTime.value = opts.reduced ? 2 : t;
      uniforms.uIntro.value = intro;
      uniforms.uDissolve.value = smooth(0.05, 0.25, p);
      uniforms.uGather.value = smooth(0.19, 0.35, p);
      uniforms.uFade.value = 1 - smooth(0.37, 0.42, p);
      uniforms.uVel.value = opts.reduced ? 0 : Math.max(-1, Math.min(1, vel * 2.2));
      const m = stage!.mouse;
      const live = 1 - smooth(0.02, 0.15, p);
      uniforms.uMouse.value.set(m.x * w * 0.5, m.y * h * 0.5, live);
      // The head turns gently toward the cursor; it flattens out as it becomes the disc
      const turn = 1 - uniforms.uGather.value;
      group.rotation.y = m.x * 0.35 * turn;
      group.rotation.x = -m.y * 0.12 * turn;
      group.visible = uniforms.uFade.value > 0.01;
    },
  });
  if (!stage) return null;

  const count = stage.small ? 7000 : 15000;
  const { head, edge, n } = sampleProfile(count);
  const scatter = new Float32Array(n * 3);
  const disc = new Float32Array(n * 2);
  const rand = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    scatter[i * 3] = (Math.random() - 0.5) * 16;
    scatter[i * 3 + 1] = (Math.random() - 0.5) * 9;
    scatter[i * 3 + 2] = (Math.random() - 0.5) * 6;
    const r = Math.sqrt(Math.random());
    const a = Math.random() * Math.PI * 2;
    disc[i * 2] = Math.cos(a) * r;
    disc[i * 2 + 1] = Math.sin(a) * r;
    rand[i * 4] = Math.random();
    rand[i * 4 + 1] = Math.random();
    rand[i * 4 + 2] = Math.random();
    rand[i * 4 + 3] = Math.random() < 0.07 ? 1 : 0;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(head.slice(0, n * 3), 3));
  geo.setAttribute('aHead', new THREE.BufferAttribute(head.slice(0, n * 3), 3));
  geo.setAttribute('aScatter', new THREE.BufferAttribute(scatter, 3));
  geo.setAttribute('aDisc', new THREE.BufferAttribute(disc, 2));
  geo.setAttribute('aRand', new THREE.BufferAttribute(rand, 4));
  geo.setAttribute('aEdge', new THREE.BufferAttribute(edge.slice(0, n), 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 50);
  const mat = new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
  uniforms.uSize.value = stage.small ? 2.6 : 2.3;
  group.add(new THREE.Points(geo, mat));
  stage.scene.add(group);

  return {
    setIntro(v: number) {
      intro = v;
    },
    setProgress(v: number) {
      progress = v;
    },
    destroy: stage.destroy,
  };
}
