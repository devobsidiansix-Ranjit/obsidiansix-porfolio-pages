import * as THREE from 'three';

// A transparent WebGL stage over a CSS background. Renders only while its mount is on screen and
// the tab is visible; DPR is capped (lower on phones). Shader materials only, so no lights/env.

export type Stage = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  mouse: THREE.Vector2; // smoothed, -1..1
  small: boolean;
  /** visible height / width of the plane z = 0 at the camera distance */
  view: () => { h: number; w: number };
  destroy: () => void;
};

export function createStage(
  mount: HTMLElement,
  opts: { fov?: number; z?: number; tick: (t: number, dt: number) => void; dprCap?: number },
): Stage | null {
  const small = window.innerWidth < 768;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: !small, alpha: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : opts.dprCap ?? 2));
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(opts.fov ?? 35, 1, 0.1, 100);
  camera.position.set(0, 0, opts.z ?? 10);

  const mouse = new THREE.Vector2();
  const target = new THREE.Vector2();
  const onMove = (e: PointerEvent) => {
    target.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  };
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
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
  }, { rootMargin: '10% 0px' });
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

  const view = () => {
    const h = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    return { h, w: h * camera.aspect };
  };

  return {
    renderer,
    scene,
    camera,
    mouse,
    small,
    view,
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
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
