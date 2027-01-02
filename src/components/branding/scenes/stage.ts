import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// A transparent WebGL stage laid over the page's CSS background.
// Renders only while its mount is on screen and the tab is visible; DPR is capped on phones.

export type Stage = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  mouse: THREE.Vector2; // smoothed, -1..1
  rawMouse: THREE.Vector2;
  small: boolean;
  size: () => { w: number; h: number };
  destroy: () => void;
};

export function createStage(
  mount: HTMLElement,
  opts: { fov?: number; env?: boolean; aces?: boolean; antialias?: boolean; stencil?: boolean; maxDpr?: number; tick: (t: number, dt: number) => void },
): Stage | null {
  const small = window.innerWidth < 768;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: opts.antialias ?? true, stencil: opts.stencil ?? false, alpha: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : opts.maxDpr ?? 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = opts.aces ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  let env: THREE.Texture | null = null;
  if (opts.env) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    pmrem.dispose();
  }

  const camera = new THREE.PerspectiveCamera(opts.fov ?? 35, 1, 0.1, 100);
  const mouse = new THREE.Vector2();
  const rawMouse = new THREE.Vector2(9, 9); // far away until the pointer moves
  const onMove = (e: PointerEvent) => {
    const r = mount.getBoundingClientRect();
    rawMouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  };
  window.addEventListener('pointermove', onMove, { passive: true });

  let w = 1;
  let h = 1;
  const resize = () => {
    w = mount.clientWidth || 1;
    h = mount.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(mount);

  let visible = false;
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
  }, { rootMargin: '15% 0px' });
  io.observe(mount);

  let raf = 0;
  let last = performance.now();
  const start = last;
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!visible || document.hidden) return;
    const tx = Math.max(-1.5, Math.min(1.5, rawMouse.x));
    const ty = Math.max(-1.5, Math.min(1.5, rawMouse.y));
    mouse.x += (tx - mouse.x) * (1 - Math.exp(-dt * 4));
    mouse.y += (ty - mouse.y) * (1 - Math.exp(-dt * 4));
    opts.tick((now - start) / 1000, dt);
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(loop);

  return {
    renderer,
    scene,
    camera,
    mouse,
    rawMouse,
    small,
    size: () => ({ w, h }),
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        mats.forEach((mat) => {
          Object.values(mat).forEach((v) => v instanceof THREE.Texture && v.dispose());
          const u = (mat as THREE.ShaderMaterial).uniforms;
          if (u) Object.values(u).forEach((x) => x.value instanceof THREE.Texture && x.value.dispose());
          mat.dispose();
        });
      });
      env?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
