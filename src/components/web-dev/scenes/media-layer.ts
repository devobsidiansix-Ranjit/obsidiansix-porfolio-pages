import * as THREE from 'three';
import gsap from 'gsap';
import { NOISE } from './glsl';

// Every <img data-gl> is mirrored into one fixed WebGL canvas as a shader plane that tracks
// the image's position each frame. The DOM image stays for layout and accessibility (hidden).
// Each plane: bends and RGB-splits with its own on-screen velocity (vertical scroll or the
// horizontal track alike), reveals with a liquid noise edge, zooms and ripples under the cursor.
// It is clipped to its rounded parent, cut where a later stacked card covers it, and darkened
// with that card's shade, so it behaves exactly like the DOM it replaces.

const vert = /* glsl */ `
uniform vec2 uVel;
uniform float uHover;
uniform float uReveal;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.0);
  float sx = sin(uv.x * 3.14159);
  float sy = sin(uv.y * 3.14159);
  w.y += sx * uVel.y * 0.9;
  w.x -= sy * uVel.x * 0.9;
  w.z += sx * sy * (length(uVel) * 1.4 + uHover * 26.0 - (1.0 - uReveal) * 140.0);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const frag = /* glsl */ `
precision highp float;
uniform sampler2D uTex;
uniform vec2 uVel;
uniform vec2 uSize;
uniform float uImgAspect;
uniform float uHover;
uniform float uReveal;
uniform float uTime;
uniform float uShade;
uniform float uRadius;
uniform float uCut;
uniform float uDpr;
uniform float uViewH;
uniform vec4 uClip;
uniform vec2 uMouse;
varying vec2 vUv;
${NOISE}

vec2 cover(vec2 uv) {
  float pa = uSize.x / uSize.y;
  vec2 s = pa > uImgAspect ? vec2(1.0, uImgAspect / pa) : vec2(pa / uImgAspect, 1.0);
  return (uv - 0.5) * s + 0.5;
}

void main() {
  vec2 css = vec2(gl_FragCoord.x / uDpr, uViewH - gl_FragCoord.y / uDpr);
  vec2 c = (uClip.xy + uClip.zw) * 0.5;
  vec2 hs = (uClip.zw - uClip.xy) * 0.5;
  float rad = min(uRadius, min(hs.x, hs.y));
  vec2 q = abs(css - c) - hs + rad;
  float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rad;
  if (sd > 0.5 || css.y > uCut) discard;
  float aa = 1.0 - smoothstep(-0.75, 0.5, sd);

  // Liquid reveal from the bottom edge
  float n = snoise(vec3(vUv * 2.5, uTime * 0.25)) * 0.12;
  float rv = uReveal * 1.4 - 0.2;
  float m = 1.0 - smoothstep(rv - 0.07, rv, vUv.y + n);
  if (m < 0.002) discard;

  vec2 uv = vUv;
  float z = 1.0 - (1.0 - uReveal) * 0.3 - uHover * 0.07;
  uv = (uv - uMouse) * z + uMouse;
  float d = distance(vUv, uMouse);
  uv += normalize(vUv - uMouse + 1e-4) * sin(d * 34.0 - uTime * 7.0) * 0.006 * uHover * smoothstep(0.45, 0.0, d);

  vec2 shift = vec2(uVel.x, -uVel.y) / uSize * 0.45;
  float r = texture2D(uTex, cover(uv + shift)).r;
  vec4 g = texture2D(uTex, cover(uv));
  float b = texture2D(uTex, cover(uv - shift)).b;
  vec3 col = vec3(r, g.g, b);
  col = mix(col, vec3(0.012, 0.102, 0.247), uShade);
  // A thin bright seam rides the reveal edge
  float seam = smoothstep(rv - 0.07, rv - 0.035, vUv.y + n) * m;
  col = mix(col, vec3(0.992, 0.482, 0.157), seam * (1.0 - uReveal) * 1.6);
  gl_FragColor = vec4(col, m * aa);
}`;

type Item = {
  img: HTMLImageElement;
  clip: HTMLElement;
  covers: HTMLElement[];
  shade: HTMLElement | null;
  mesh: THREE.Mesh;
  u: Record<string, THREE.IUniform>;
  prev: { x: number; y: number } | null;
  vel: THREE.Vector2;
  hover: number;
  io: IntersectionObserver;
};

export function createMediaLayer(host: HTMLElement) {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  const dpr = Math.min(window.devicePixelRatio, 2);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  host.appendChild(renderer.domElement);
  document.documentElement.classList.add('wd-gl');

  const scene = new THREE.Scene();
  const D = 1000;
  const camera = new THREE.PerspectiveCamera(45, 1, 10, 4000);
  camera.position.z = D;
  const geo = new THREE.PlaneGeometry(1, 1, 28, 28);
  let W = 0;
  let H = 0;
  const resize = () => {
    W = window.innerWidth;
    H = window.innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.fov = (2 * Math.atan(H / 2 / D) * 180) / Math.PI; // 1 world unit = 1 CSS px at z = 0
    camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener('resize', resize);

  const mouse = { x: -1e4, y: -1e4 };
  const onMove = (e: PointerEvent) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  };
  window.addEventListener('pointermove', onMove, { passive: true });

  const items = new Map<HTMLImageElement, Item>();

  const add = (img: HTMLImageElement) => {
    if (items.has(img) || !img.complete || !img.naturalWidth) return;
    const tex = new THREE.Texture(img);
    tex.colorSpace = THREE.NoColorSpace;
    tex.anisotropy = 8;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.needsUpdate = true;
    const u: Record<string, THREE.IUniform> = {
      uTex: { value: tex },
      uVel: { value: new THREE.Vector2() },
      uSize: { value: new THREE.Vector2(1, 1) },
      uImgAspect: { value: img.naturalWidth / img.naturalHeight },
      uHover: { value: 0 },
      uReveal: { value: 0 },
      uTime: { value: 0 },
      uShade: { value: 0 },
      uRadius: { value: 0 },
      uCut: { value: 1e6 },
      uDpr: { value: dpr },
      uViewH: { value: H },
      uClip: { value: new THREE.Vector4() },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    };
    const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: vert, fragmentShader: frag, transparent: true, depthTest: false, depthWrite: false });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    scene.add(mesh);
    const clip = img.parentElement as HTMLElement;
    const card = img.closest('.wd-card');
    const covers = card ? (Array.from(document.querySelectorAll('.wd-card')) as HTMLElement[]).filter((c) => c.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_PRECEDING) : [];
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        gsap.to(u.uReveal, { value: 1, duration: 1.8, ease: 'expo.out', delay: 0.05 });
        io.disconnect();
      }
    }, { rootMargin: '0px 0px -12% 0px' });
    io.observe(clip);
    items.set(img, {
      img, clip, covers, shade: card?.querySelector('.wd-card-shade') ?? null,
      mesh, u, prev: null, vel: new THREE.Vector2(), hover: 0, io,
    });
  };

  const scan = () => {
    document.querySelectorAll<HTMLImageElement>('img[data-gl]').forEach((img) => {
      if (img.complete && img.naturalWidth) add(img);
      else img.addEventListener('load', () => add(img), { once: true });
    });
  };

  const tick = (time: number, deltaMs: number) => {
    if (document.hidden) return;
    const k = Math.min(deltaMs / 16.67, 3) || 1;
    items.forEach((it) => {
      const r = it.img.getBoundingClientRect();
      const cr = it.clip.getBoundingClientRect();
      const visible = cr.width > 1 && cr.height > 1 && cr.bottom > -50 && cr.top < H + 50 && cr.right > -50 && cr.left < W + 50;
      it.mesh.visible = visible;
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      if (!visible) {
        it.prev = null;
        return;
      }
      if (it.prev) {
        const vx = gsap.utils.clamp(-70, 70, (cx - it.prev.x) / k);
        const vy = gsap.utils.clamp(-70, 70, (cy - it.prev.y) / k);
        it.vel.x += (vx - it.vel.x) * 0.18;
        it.vel.y += (vy - it.vel.y) * 0.18;
      }
      it.prev = { x: cx, y: cy };
      it.mesh.position.set(cx - W / 2, H / 2 - cy, 0);
      it.mesh.scale.set(r.width, r.height, 1);

      const inside = mouse.x > cr.left && mouse.x < cr.right && mouse.y > cr.top && mouse.y < cr.bottom;
      it.hover += ((inside ? 1 : 0) - it.hover) * 0.08 * k;
      const u = it.u;
      if (inside) u.uMouse.value.set((mouse.x - r.left) / r.width, 1 - (mouse.y - r.top) / r.height);
      else u.uMouse.value.lerp(new THREE.Vector2(0.5, 0.5), 0.05);
      u.uVel.value.copy(it.vel);
      u.uSize.value.set(r.width, r.height);
      u.uHover.value = it.hover;
      u.uTime.value = time;
      u.uViewH.value = H;
      u.uClip.value.set(cr.left, cr.top, cr.right, cr.bottom);
      u.uRadius.value = parseFloat(getComputedStyle(it.clip).borderTopLeftRadius) || 0;
      let cut = 1e6;
      for (const c of it.covers) cut = Math.min(cut, c.getBoundingClientRect().top);
      u.uCut.value = cut;
      u.uShade.value = it.shade ? Number(gsap.getProperty(it.shade, 'opacity')) || 0 : 0;
    });
    renderer.render(scene, camera);
  };
  gsap.ticker.add(tick);

  return {
    scan,
    destroy() {
      gsap.ticker.remove(tick);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.classList.remove('wd-gl');
      items.forEach((it) => {
        it.io.disconnect();
        (it.u.uTex.value as THREE.Texture).dispose();
        (it.mesh.material as THREE.Material).dispose();
      });
      geo.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
