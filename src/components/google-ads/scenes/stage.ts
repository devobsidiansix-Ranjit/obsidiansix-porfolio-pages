import * as THREE from 'three';

// Minimal transparent WebGL stage for the Google Ads page.
// Renders only while its mount is on screen and the tab is visible; DPR capped (lower on phones).

export type Stage = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  mouse: THREE.Vector2; // smoothed, -1..1
  small: boolean;
  destroy: () => void;
};

export function createStage(mount: HTMLElement, opts: { fov?: number; tick: (t: number, dt: number) => void }): Stage | null {
  const small = window.innerWidth < 768;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: !small, alpha: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.25 : 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(opts.fov ?? 45, 1, 0.1, 200);

  const mouse = new THREE.Vector2();
  const target = new THREE.Vector2();
  const onMove = (e: PointerEvent) => target.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  window.addEventListener('pointermove', onMove, { passive: true });

  const resize = () => {
    const w = mount.clientWidth || 1;
    const h = mount.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(mount);

  let visible = false;
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { rootMargin: '10% 0px' });
  io.observe(mount);

  let raf = 0;
  let last = performance.now();
  const start = last;
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!visible || document.hidden) return;
    mouse.lerp(target, 1 - Math.exp(-dt * 4));
    opts.tick((now - start) / 1000, dt);
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(loop);

  return {
    renderer,
    scene,
    camera,
    mouse,
    small,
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
          if ((mat as THREE.ShaderMaterial).uniforms) {
            Object.values((mat as THREE.ShaderMaterial).uniforms).forEach((u) => u.value instanceof THREE.Texture && u.value.dispose());
          }
          mat.dispose();
        });
      });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
