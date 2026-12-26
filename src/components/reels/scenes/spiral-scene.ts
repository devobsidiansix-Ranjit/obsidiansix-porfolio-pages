import * as THREE from 'three';
import { createStage } from '@/components/meta-ads/scenes/stage';
import type { LocalReel } from '../reels-data';

// The original Reels spiral: reels stand on a helix that winds up and around the camera, each
// plane bowed and leaning with the scroll speed, the back faces blurred. Each reel appears once:
// the pinned scroll walks the helix from the first reel to the last, the reel facing the camera
// plays its preview, and clicking a reel opens it with sound.

const VERT = /* glsl */ `
  varying vec2 vUv;
  #define PI 3.14159265359
  uniform float uScrollSpeed;
  void main() {
    vec3 worldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
    vec3 p = position;
    p.z = sin(uv.x * PI) * 0.2;
    vec4 viewPosition = viewMatrix * modelMatrix * vec4(p, 1.0);
    viewPosition.x += pow(worldPosition.y, 2.0) * 0.1;
    viewPosition.x += sin(uv.y * PI) * uScrollSpeed * 2.0;
    gl_Position = projectionMatrix * viewPosition;
    vUv = uv;
  }
`;

const FRAG = /* glsl */ `
  uniform sampler2D uTexture;
  uniform float uColorStrength;
  uniform float uZoom;
  uniform vec2 uPlaneSizes;
  uniform vec2 uImageSizes;
  uniform float uRevealProgress;
  varying vec2 vUv;

  float roundedRectSDF(vec2 uv, vec2 size, float radius) {
    vec2 d = abs(uv - 0.5) - size * 0.5 + radius;
    return length(max(d, 0.0)) - radius;
  }

  void main() {
    vec2 ratio = vec2(
      min((uPlaneSizes.x / uPlaneSizes.y) / (uImageSizes.x / uImageSizes.y), 1.0),
      min((uPlaneSizes.y / uPlaneSizes.x) / (uImageSizes.y / uImageSizes.x), 1.0)
    );
    vec2 uv = vec2(vUv.x * ratio.x + (1.0 - ratio.x) * 0.5, vUv.y * ratio.y + (1.0 - ratio.y) * 0.5);
    vec2 zoomedUv = (uv - 0.5) / uZoom + 0.5;

    vec4 color;
    if (gl_FrontFacing) {
      color = texture2D(uTexture, clamp(zoomedUv, 0.001, 0.999));
      color = mix(color, vec4(0.0, 0.0, 0.0, 1.0), uColorStrength);
    } else {
      float o = 40.0 / 1024.0;
      vec4 c = vec4(0.0);
      c += texture2D(uTexture, clamp(uv + vec2(-o, -o), 0.001, 0.999)) * 1.0;
      c += texture2D(uTexture, clamp(uv + vec2(0.0, -o), 0.001, 0.999)) * 2.0;
      c += texture2D(uTexture, clamp(uv + vec2(o, -o), 0.001, 0.999)) * 1.0;
      c += texture2D(uTexture, clamp(uv + vec2(-o, 0.0), 0.001, 0.999)) * 2.0;
      c += texture2D(uTexture, clamp(uv, 0.001, 0.999)) * 4.0;
      c += texture2D(uTexture, clamp(uv + vec2(o, 0.0), 0.001, 0.999)) * 2.0;
      c += texture2D(uTexture, clamp(uv + vec2(-o, o), 0.001, 0.999)) * 1.0;
      c += texture2D(uTexture, clamp(uv + vec2(0.0, o), 0.001, 0.999)) * 2.0;
      c += texture2D(uTexture, clamp(uv + vec2(o, o), 0.001, 0.999)) * 1.0;
      color = c / 16.0;
    }

    float reveal = clamp(uRevealProgress, 0.0, 1.0);
    float sdf = roundedRectSDF(vUv, vec2(reveal), 0.05 * reveal);
    float alpha = 1.0 - smoothstep(0.0, 0.002, sdf);
    alpha *= smoothstep(0.1, 1.0, uRevealProgress);
    gl_FragColor = vec4(color.rgb, alpha);
  }
`;

type Item = {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  video: HTMLVideoElement;
  playing: boolean;
  hover: number;
  hoverTarget: number;
  hidden: number;
  hiddenTarget: number;
};

export type SpiralScene = {
  /** 0..1 across the pinned scroll: first reel in front at 0, last at 1 */
  setProgress: (p: number) => void;
  /** Staggered entrance, as the original spiral revealed its planes */
  reveal: () => void;
  /** Planes drop away (true) or come back (false), staggered like the original view switch */
  setHidden: (hidden: boolean) => void;
  destroy: () => void;
};

export function createSpiralScene(
  mount: HTMLElement,
  reels: LocalReel[],
  opts: { onActive?: (i: number) => void; onHover?: (i: number | null) => void; onSelect?: (i: number) => void } = {},
): SpiralScene | null {
  const n = reels.length;
  const VERTICAL_GAP = 0.5;
  const ANGLE_GAP = 0.85;
  const RADIUS = 2;
  const W = 0.78;
  const H = 1.38;

  let target = 0;
  let offset = 0;
  let speed = 0;
  let lastActive = -1;
  let hovered: Item | null = null;
  const pointer = new THREE.Vector2(-9, -9);
  let pointerIn = false;
  const raycaster = new THREE.Raycaster();
  const items: Item[] = [];
  const timers: number[] = [];

  const stage = createStage(mount, {
    fov: 45,
    tick(_t, dt) {
      const frames = dt * 60;
      const prev = offset;
      offset += (target - offset) * (1 - Math.pow(0.9, frames));
      speed += ((offset - prev) * 0.35 - speed) * (1 - Math.pow(0.85, frames));

      const cam = stage!.camera;
      const m = stage!.mouse;
      cam.position.x += (m.x * 0.25 - cam.position.x) * 0.06 * frames;
      cam.position.y += (m.y * 0.18 - cam.position.y) * 0.06 * frames;
      cam.position.z = stage!.small ? 7.2 : 5.4;
      cam.lookAt(0, 0, 0);

      // Hover: the nearest plane under the pointer whose front faces the camera
      let next: Item | null = null;
      if (pointerIn) {
        raycaster.setFromCamera(pointer, cam);
        const hit = raycaster.intersectObjects(items.map((i) => i.mesh), false)[0];
        if (hit?.face) {
          const it = items.find((i) => i.mesh === hit.object) ?? null;
          const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
          if (it && normal.dot(raycaster.ray.direction) < 0 && it.hidden < 0.05) next = it;
        }
      }
      if (next !== hovered) {
        if (hovered) hovered.hoverTarget = 0;
        hovered = next;
        if (hovered) hovered.hoverTarget = 1;
        stage!.renderer.domElement.style.cursor = hovered ? 'pointer' : 'default';
        opts.onHover?.(hovered ? items.indexOf(hovered) : null);
      }

      items.forEach((it, i) => {
        it.hover += (it.hoverTarget - it.hover) * (1 - Math.pow(1 - (it.hoverTarget > 0.5 ? 0.09 : 0.07), frames));
        it.hidden += (it.hiddenTarget - it.hidden) * (1 - Math.pow(0.95, frames));

        const b = i - offset;
        const dir = it.hiddenTarget > 0.5 ? 1.5 : -1.5;
        const r = RADIUS * (1 - it.hidden / 2);
        const angle = b * ANGLE_GAP + Math.PI / 2;
        it.mesh.position.set(Math.cos(angle) * r, b * VERTICAL_GAP - it.hidden * dir, Math.sin(angle) * r);
        it.mesh.rotation.y = -angle + Math.PI / 2;

        const u = it.mesh.material.uniforms;
        u.uColorStrength.value = 0.55 * it.hover;
        u.uZoom.value = 1 + 0.05 * it.hover;
        u.uRevealProgress.value = (1 - it.hover * 0.05) * (1 - it.hidden);
        u.uScrollSpeed.value = speed;

        // Only the reels near the front play
        const near = Math.abs(b) < 1.6 && it.hidden < 0.5;
        if (near && !it.playing) {
          it.playing = true;
          it.video.play().catch(() => {});
        } else if (!near && it.playing) {
          it.playing = false;
          it.video.pause();
        }
      });

      const active = Math.min(n - 1, Math.max(0, Math.round(offset)));
      if (active !== lastActive) {
        lastActive = active;
        opts.onActive?.(active);
      }
    },
  });
  if (!stage) return null;

  const geo = new THREE.PlaneGeometry(1, 1, 8, 8);
  const loader = new THREE.TextureLoader();

  reels.forEach((reel) => {
    // The poster shows until the preview has its first frame, then the video takes over
    const poster = loader.load(reel.poster);
    poster.colorSpace = THREE.NoColorSpace;
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: {
        uTexture: { value: poster },
        uColorStrength: { value: 0 },
        uZoom: { value: 1 },
        uPlaneSizes: { value: new THREE.Vector2(W, H) },
        uImageSizes: { value: new THREE.Vector2(540, 960) },
        uRevealProgress: { value: 0 },
        uScrollSpeed: { value: 0 },
      },
      transparent: true,
      side: THREE.DoubleSide,
      toneMapped: false,
    });

    const video = document.createElement('video');
    video.src = reel.preview;
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.addEventListener('loadeddata', () => {
      const tex = new THREE.VideoTexture(video);
      tex.colorSpace = THREE.NoColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      mat.uniforms.uTexture.value = tex;
      mat.uniforms.uImageSizes.value.set(video.videoWidth || 540, video.videoHeight || 960);
      poster.dispose();
    }, { once: true });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.scale.set(W, H, 1);
    stage.scene.add(mesh);
    items.push({ mesh, video, playing: false, hover: 0, hoverTarget: 0, hidden: 1, hiddenTarget: 1 });
  });

  const dom = stage.renderer.domElement;
  const toNdc = (x: number, y: number) => {
    const r = dom.getBoundingClientRect();
    pointer.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
  };
  const onMove = (e: PointerEvent) => {
    pointerIn = true;
    toNdc(e.clientX, e.clientY);
  };
  const onLeave = () => {
    pointerIn = false;
  };
  const onClick = (e: MouseEvent) => {
    toNdc(e.clientX, e.clientY);
    raycaster.setFromCamera(pointer, stage.camera);
    const hit = raycaster.intersectObjects(items.map((i) => i.mesh), false)[0];
    const i = hit ? items.findIndex((it) => it.mesh === hit.object) : -1;
    if (i >= 0 && items[i].hidden < 0.05) opts.onSelect?.(i);
  };
  dom.addEventListener('pointermove', onMove, { passive: true });
  dom.addEventListener('pointerleave', onLeave);
  dom.addEventListener('click', onClick);

  return {
    setProgress(p) {
      target = Math.min(1, Math.max(0, p)) * (n - 1);
    },
    reveal() {
      items.forEach((it, i) => timers.push(window.setTimeout(() => (it.hiddenTarget = 0), (i % 4) * 50)));
    },
    setHidden(hidden) {
      items.forEach((it, i) => timers.push(window.setTimeout(() => (it.hiddenTarget = hidden ? 1 : 0), (i % 4) * (hidden ? 30 : 50))));
    },
    destroy() {
      timers.forEach(clearTimeout);
      dom.removeEventListener('pointermove', onMove);
      dom.removeEventListener('pointerleave', onLeave);
      dom.removeEventListener('click', onClick);
      items.forEach((it) => {
        it.video.pause();
        it.video.removeAttribute('src');
        it.video.load();
      });
      stage.destroy();
    },
  };
}
