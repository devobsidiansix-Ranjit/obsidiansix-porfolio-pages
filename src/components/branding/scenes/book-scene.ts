import * as THREE from 'three';
import { clamp01, createStage, damp } from './stage';

// A magazine that opens and turns its pages with the scroll. Each sheet is a plane bent into an arc in the
// vertex shader: the angle changes evenly from spine to edge, so the free edge trails behind as it turns.

const VERT = /* glsl */ `
  uniform float uTurn; uniform float uZ; uniform float uH;
  varying vec2 vUv; varying float vA;
  void main() {
    float s = uv.x;
    float a = 3.14159265 * uTurn;
    float c = -0.9 * sin(a);
    float e = a + c * s;
    vec3 p;
    if (abs(c) < 0.001) p = vec3(cos(a) * s, 0.0, sin(a) * s);
    else p = vec3((sin(e) - sin(a)) / c, 0.0, (cos(a) - cos(e)) / c);
    p.y = (uv.y - 0.5) * uH;
    p.z += uZ;
    vUv = uv; vA = e;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }`;
const FRAG = /* glsl */ `
  uniform sampler2D uFront; uniform sampler2D uBack;
  varying vec2 vUv; varying float vA;
  void main() {
    vec3 col = gl_FrontFacing ? texture2D(uFront, vUv).rgb : texture2D(uBack, vec2(1.0 - vUv.x, vUv.y)).rgb;
    float lift = sin(vA);
    col *= 1.0 - 0.28 * lift * lift;
    col *= 1.0 - 0.22 * exp(-vUv.x * 18.0);
    gl_FragColor = vec4(col, 1.0);
  }`;

export function createBookScene(mount: HTMLElement, opts: { pages: string[]; ratio: number; reduced: boolean }) {
  const H = opts.ratio;
  const turns = Math.ceil(opts.pages.length / 2) - (opts.pages.length % 2); // the last odd page stays on the right
  let progress = 0;
  let p = 0;
  const book = new THREE.Group();
  const sheets: THREE.ShaderMaterial[] = [];
  const stage = createStage(mount, {
    fov: 28,
    tick(_, dt) {
      p = opts.reduced ? progress : damp(p, progress, 9, dt);
      const f = p * turns;
      sheets.forEach((m, i) => {
        const raw = clamp01((f - i - 0.12) / 0.76);
        const u = raw * raw * (3 - 2 * raw);
        m.uniforms.uTurn.value = i < turns ? u : 0;
        m.uniforms.uZ.value = THREE.MathUtils.lerp((sheets.length - i) * 0.003, i * 0.003, i < turns ? u : 0);
      });
      const opened = clamp01((f - 0.12) / 0.76);
      book.position.x = -0.5 * (1 - opened);
      book.rotation.x = -0.32 + stage!.mouse.y * 0.05;
      book.rotation.y = -0.22 * (1 - opened) + stage!.mouse.x * 0.08;
      const { w, h } = stage!.size();
      const t = Math.tan((14 * Math.PI) / 180);
      stage!.camera.position.z = Math.max((H * 0.58) / t, 1.12 / (t * (w / h)));
    },
  });
  if (!stage) return null;
  const loader = new THREE.TextureLoader();
  const blank = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  blank.needsUpdate = true;
  const geo = new THREE.PlaneGeometry(1, 1, 32, 1);
  for (let i = 0; i < opts.pages.length; i += 2) {
    const m = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide,
      uniforms: { uTurn: { value: 0 }, uZ: { value: 0 }, uH: { value: H }, uFront: { value: blank }, uBack: { value: blank } },
    });
    // Colours pass straight through: the textures stay in sRGB and so does the output
    const load = (key: 'uFront' | 'uBack', src?: string) => src && loader.load(src, (t) => {
      t.anisotropy = 8;
      m.uniforms[key].value = t;
    });
    load('uFront', opts.pages[i]);
    load('uBack', opts.pages[i + 1]);
    const mesh = new THREE.Mesh(geo, m);
    mesh.frustumCulled = false;
    sheets.push(m);
    book.add(mesh);
  }
  stage.scene.add(book);
  return { setProgress: (v: number) => void (progress = v), destroy: stage.destroy };
}
