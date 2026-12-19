import * as THREE from 'three';
import { createStage, smooth } from './stage';
import { CARD_ASPECT, pillarTexture } from './pillar-card';
import { PILLARS } from '../pb-data';

// Content pillars: five curved cards on a ring that turns with the scroll. Each card hugs the
// cylinder in the vertex shader; scroll speed bends the cards like paper in the wind and splits
// their colour channels a touch, so fast scrolls feel physical and stillness feels calm.

const vert = /* glsl */ `
  uniform float uR, uVel, uTime;
  varying vec2 vUv;
  void main() {
    vec3 p = position;
    float a = p.x / uR;
    p.x = sin(a) * uR;
    p.z = (cos(a) - 1.0) * uR;
    float v = uVel;
    p.y += sin(uv.x * 3.14159) * v * 0.32;
    p.z += sin(uv.y * 3.14159 * 1.5 + uTime * 2.4 + uv.x * 2.0) * abs(v) * 0.22;
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const frag = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uVel, uDim, uAspect;
  uniform vec3 uBack, uTint;
  varying vec2 vUv;
  float rbox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }
  void main() {
    vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
    float d = rbox(p, vec2(uAspect * 0.5, 0.5), 0.045);
    if (d > 0.0) discard;
    vec3 col;
    if (gl_FrontFacing) {
      float s = clamp(uVel, -1.0, 1.0) * 0.012;
      col = vec3(
        texture2D(uMap, vUv + vec2(s, 0.0)).r,
        texture2D(uMap, vUv).g,
        texture2D(uMap, vUv - vec2(s, 0.0)).b
      );
    } else {
      float ring = smoothstep(0.012, 0.0, abs(d + 0.03));
      col = mix(uBack, vec3(0.992, 0.482, 0.157), ring * 0.9);
    }
    col = mix(col, uTint, uDim);
    gl_FragColor = vec4(col, 1.0);
  }
`;

// Raw sRGB values: the shader writes colours straight out, like the canvas textures it samples
const srgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return new THREE.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

export function createRingScene(mount: HTMLElement, opts: { reduced: boolean }) {
  let progress = 0;
  let enter = 0;
  let p = 0;
  let e = 0;
  let vel = 0;
  let onActive: ((i: number) => void) | null = null;
  let active = -1;
  const n = PILLARS.length;
  const ring = new THREE.Group();
  const cards: { mesh: THREE.Mesh; mat: THREE.ShaderMaterial; angle: number }[] = [];

  const stage = createStage(mount, {
    fov: 32,
    z: 10,
    tick(t, dt) {
      const prev = p;
      p += (progress - p) * (1 - Math.exp(-dt * 6));
      e += (enter - e) * (1 - Math.exp(-dt * 6));
      vel += ((p - prev) / Math.max(dt, 1e-3) - vel) * 0.15;
      const v = opts.reduced ? 0 : Math.max(-1, Math.min(1, vel * 3.2));
      const step = (Math.PI * 2) / n;
      const ease = 1 - e;
      ring.rotation.y = -p * (n - 1) * step + ease * 1.2;
      ring.position.y = -ease * 2.2;
      ring.rotation.x = 0.08 - stage!.mouse.y * 0.06 + ease * 0.3;
      ring.rotation.z = stage!.mouse.x * -0.03;
      cards.forEach((c) => {
        c.mat.uniforms.uTime.value = t;
        c.mat.uniforms.uVel.value = v;
        const face = Math.cos(c.angle + ring.rotation.y);
        c.mat.uniforms.uDim.value = (1 - face) * 0.28 + ease * 0.4;
      });
      const a = Math.round(p * (n - 1));
      if (a !== active) {
        active = a;
        onActive?.(a);
      }
    },
  });
  if (!stage) return null;
  const small = stage.small;
  const R = small ? 2.25 : 3.7;
  const ch = small ? 2.15 : 2.95;
  const cw = ch * CARD_ASPECT;
  stage.camera.position.set(0, small ? 0.35 : 0.5, small ? 11.5 : 12.5);
  stage.camera.lookAt(0, 0, 0);

  const geo = new THREE.PlaneGeometry(cw, ch, 32, 24);
  PILLARS.forEach((pl, i) => {
    const mat = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      side: THREE.DoubleSide,
      uniforms: {
        uMap: { value: pillarTexture(pl, i, n) },
        uR: { value: R },
        uVel: { value: 0 },
        uTime: { value: 0 },
        uDim: { value: 0 },
        uAspect: { value: CARD_ASPECT },
        uBack: { value: srgb('#0B3B85') },
        uTint: { value: srgb('#052D69') },
      },
    });
    const mesh = new THREE.Mesh(geo, mat);
    const angle = i * ((Math.PI * 2) / n);
    mesh.position.set(Math.sin(angle) * R, 0, Math.cos(angle) * R);
    mesh.rotation.y = angle;
    ring.add(mesh);
    cards.push({ mesh, mat, angle });
  });
  stage.scene.add(ring);

  return {
    setProgress(v: number) {
      progress = v;
    },
    setEnter(v: number) {
      enter = smooth(0, 1, v);
    },
    onActive(fn: (i: number) => void) {
      onActive = fn;
    },
    destroy: stage.destroy,
  };
}
