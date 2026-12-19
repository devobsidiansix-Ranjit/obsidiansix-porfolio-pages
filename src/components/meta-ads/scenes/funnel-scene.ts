import * as THREE from 'three';
import { createStage, rng } from './stage';

// Funnel: thousands of particles spiral down a cone. Some drop out at every level (they fly off
// and fade), most narrow toward conversion, and an orange stream loops back up the outside:
// retargeting. setStage(0..3, continuous) lights up one band and glides the camera to it.

const vert = /* glsl */ `
attribute vec4 aSeed;
attribute float aKind;
uniform float uTime;
uniform float uStage;
uniform float uSize;
uniform float uPixel;
varying vec3 vColor;
varying float vAlpha;

float radiusAt(float t, float r) { return mix(2.9, 0.22, pow(t, 0.8)) * (0.72 + r * 0.56); }

void main() {
  float t = fract(uTime * (0.035 + aSeed.x * 0.03) + aSeed.y);
  float ang = aSeed.w * 6.2832 + t * 7.0 + uTime * 0.22;
  float y = mix(3.2, -3.2, t);
  float rad = radiusAt(t, aSeed.z);
  float alpha = 1.0;
  if (aKind > 1.5) {
    // drop-off: leaves the funnel at its own level and fades out
    float td = 0.12 + aSeed.z * 0.7;
    float d = max(t - td, 0.0) * 3.0;
    y = mix(3.2, -3.2, min(t, td)) - d * 0.8;
    rad = radiusAt(min(t, td), 0.5) + d * 3.5;
    alpha = 1.0 - clamp(d, 0.0, 1.0);
  } else if (aKind > 0.5) {
    // retargeting loop: from the bottom, back up the outside
    y = mix(-3.3, 0.9, t);
    rad = 3.2 + sin(t * 3.1416) * 0.9 + aSeed.z * 0.4;
    ang = aSeed.w * 6.2832 - t * 3.0 - uTime * 0.15;
    alpha = sin(t * 3.1416);
  }
  vec3 p = vec3(cos(ang) * rad, y, sin(ang) * rad);

  // which stage band is lit
  float h0 = exp(-pow((y - 2.2) / 1.1, 2.0));
  float h1 = exp(-pow((y - 0.1) / 1.1, 2.0));
  float h2 = exp(-pow((y + 2.1) / 1.0, 2.0));
  float h3 = aKind > 0.5 && aKind < 1.5 ? 1.0 : 0.0;
  if (aKind > 0.5 && aKind < 1.5) { h0 = 0.0; h1 = 0.0; h2 = 0.0; }
  float h = max(0.0, 1.0 - abs(uStage - 0.0)) * h0
          + max(0.0, 1.0 - abs(uStage - 1.0)) * h1
          + max(0.0, 1.0 - abs(uStage - 2.0)) * h2
          + max(0.0, 1.0 - abs(uStage - 3.0)) * h3;

  vec3 top = vec3(0.906, 0.961, 0.992);
  vec3 mid = vec3(0.45, 0.62, 1.0);
  vec3 bot = vec3(0.992, 0.482, 0.157);
  float k = clamp((3.2 - y) / 6.4, 0.0, 1.0);
  vColor = k < 0.5 ? mix(top, mid, k * 2.0) : mix(mid, bot, k * 2.0 - 1.0);
  if (aKind > 0.5 && aKind < 1.5) vColor = vec3(1.0, 0.7, 0.5);
  vAlpha = alpha * (0.42 + h * 0.58);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * uPixel * (0.8 + h * 0.8) * (10.0 / -mv.z);
}
`;

const frag = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = (1.0 - smoothstep(0.05, 0.5, d)) * vAlpha;
  gl_FragColor = vec4(vColor * a, a);
}
`;

export function createFunnelScene(mount: HTMLElement) {
  let stageV = 0;
  let s = 0;
  const group = new THREE.Group();
  const rings: THREE.LineBasicMaterial[] = [];

  const st = createStage(mount, {
    fov: 40,
    antialias: false,
    tick(t, dt) {
      s += (stageV - s) * (1 - Math.exp(-dt * 4));
      mat.uniforms.uTime.value = t;
      mat.uniforms.uStage.value = s;
      const fy = s <= 2 ? 2 - 2 * s : -2 + (s - 2) * 1.2;
      const cam = st!.camera;
      const z = st!.small ? 15 : 11.5;
      cam.position.set(st!.mouse.x * 0.8, fy * 0.5 + 4.2 + st!.mouse.y * 0.4, z + (s > 2 ? (s - 2) * 1.5 : 0));
      cam.lookAt(0, fy * 0.75 - 0.2, 0);
      group.rotation.y += dt * 0.12;
      group.rotation.z = Math.sin(t * 0.2) * 0.04;
      rings.forEach((r, i) => {
        const w = Math.max(0, 1 - Math.abs(s - i));
        r.opacity = 0.12 + w * 0.55;
      });
    },
  });
  if (!st) return null;
  const { scene, small, renderer } = st;
  scene.add(group);
  group.scale.setScalar(small ? 1.05 : 1.3);

  const N = small ? 4000 : 10000;
  const seeds = new Float32Array(N * 4);
  const kinds = new Float32Array(N);
  const r = rng(3);
  for (let i = 0; i < N; i++) {
    seeds.set([r(), r(), r(), r()], i * 4);
    const x = r();
    kinds[i] = x < 0.16 ? 1 : x < 0.36 ? 2 : 0;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
  geo.setAttribute('aKind', new THREE.BufferAttribute(kinds, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 10);
  const mat = new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    uniforms: {
      uTime: { value: 0 },
      uStage: { value: 0 },
      uSize: { value: small ? 4.2 : 4.8 },
      uPixel: { value: renderer.getPixelRatio() },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  group.add(new THREE.Points(geo, mat));

  // Rings marking each level of the funnel
  [[2.2, 0], [0.1, 1], [-2.1, 2]].forEach(([y]) => {
    const t = (3.2 - y) / 6.4;
    const rad = 2.9 + (0.22 - 2.9) * Math.pow(t, 0.8);
    const pts = Array.from({ length: 97 }, (_, i) => {
      const a = (i / 96) * Math.PI * 2;
      return new THREE.Vector3(Math.cos(a) * rad * 1.05, y, Math.sin(a) * rad * 1.05);
    });
    const m = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, depthWrite: false });
    rings.push(m);
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), m));
  });
  // Retargeting ring: a loose orange loop outside
  {
    const pts = Array.from({ length: 129 }, (_, i) => {
      const a = (i / 128) * Math.PI * 2;
      return new THREE.Vector3(Math.cos(a) * 3.8, -1.2 + Math.sin(a * 2) * 0.15, Math.sin(a) * 3.8);
    });
    const m = new THREE.LineBasicMaterial({ color: 0xfd7b28, transparent: true, opacity: 0.2, depthWrite: false });
    rings.push(m);
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), m));
  }

  return {
    setStage(v: number) {
      stageV = v;
    },
    destroy: st.destroy,
  };
}
