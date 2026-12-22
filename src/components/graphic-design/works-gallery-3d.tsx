'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import type { ArtworkItem, ClientCluster } from '@/lib/graphic-design-projects';
import { createArtworkDataUrl } from '@/components/infinite-artboard-canvas';

export type WorkGalleryItem = { cluster: ClientCluster; artwork: ArtworkItem };

type WorksGallery3DProps = {
  items: WorkGalleryItem[];
  paused?: boolean;
  onSelect: (item: WorkGalleryItem) => void;
  /** Shown top-left while pinned, e.g. the category name and its position */
  sectionLabel?: string;
  sectionTitle?: string;
};

// Depth spacing between posters (world units) and scroll distance per poster
const GAP = 4.6;
const CARD_H = 2.4;
const CARD_W = CARD_H * 0.75;
const SCROLL_PER_CARD_VH = 40;
// Dead zone at each end of the pinned track, capped to a fixed screen fraction so a long
// gallery never makes you scroll several screens before the first poster moves
const edgeMargin = (total: number) => Math.min(0.02, (0.1 * window.innerHeight) / total);

const CARD_VERT = /* glsl */ `
uniform float uVelocity;
uniform float uTime;
uniform float uHover;
uniform vec2 uMouse;
uniform float uReveal;
varying vec2 vUv;
varying float vRipple;

void main() {
  vUv = uv;
  vec3 pos = position;

  // Paper bend driven by scroll velocity
  float by = uv.y - 0.5;
  pos.z -= by * by * uVelocity * 2.4;
  pos.z += sin(uv.x * 3.14159) * uVelocity * 0.28;

  // Hover ripple radiating from the pointer
  float d = distance(uv, uMouse);
  float ripple = sin(d * 20.0 - uTime * 5.5) * exp(-d * 4.5) * 0.07 * uHover;
  pos.z += ripple;
  vRipple = ripple;

  // Page-curl lift while the poster is still materialising
  float curl = 1.0 - uReveal;
  float lift = pow(1.0 - uv.y, 2.0) * curl;
  pos.z += lift * 1.1;
  pos.y -= lift * 0.35;
  pos.x += (uv.x - 0.5) * lift * 0.25;

  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`;

const CARD_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uTex;
uniform float uVelocity;
uniform float uFocus;
uniform float uAlpha;
uniform float uReveal;
uniform float uHover;
uniform float uLoaded;
uniform vec3 uTint;
varying vec2 vUv;
varying float vRipple;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

void main() {
  vec2 uv = (vUv - 0.5) * (1.0 - 0.05 * uHover) + 0.5;
  uv += vRipple * 0.12;

  float shift = uVelocity * 0.035 + 0.0025 * uHover;
  vec3 col;
  col.r = texture2D(uTex, uv + vec2(0.0, shift)).r;
  col.g = texture2D(uTex, uv).g;
  col.b = texture2D(uTex, uv - vec2(0.0, shift)).b;
  col = mix(uTint * 0.3, col, uLoaded);

  // Out-of-focus posters drift towards a muted monochrome
  float gray = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(gray) * 0.7, col, 0.3 + 0.7 * max(uFocus, uHover));

  float vig = smoothstep(0.95, 0.35, distance(vUv, vec2(0.5)));
  col *= mix(0.8, 1.0, vig);

  // Organic noise dissolve with a glowing palette edge
  float n = noise(vUv * 7.0) * 0.6 + noise(vUv * 26.0) * 0.4;
  float th = uReveal * 1.25 - 0.12;
  float vis = 1.0 - smoothstep(th - 0.035, th, n);
  float edge = smoothstep(th - 0.13, th - 0.035, n) * vis;
  col += uTint * edge * 1.6;

  // Rounded corners (3:4 card)
  vec2 p = (vUv - 0.5) * vec2(0.75, 1.0);
  float r = 0.012;
  vec2 b = vec2(0.375, 0.5) - r;
  float sd = length(max(abs(p) - b, 0.0)) - r;
  float corner = 1.0 - smoothstep(0.0, 0.002, sd);

  gl_FragColor = vec4(col, uAlpha * vis * corner);
}
`;

type CardUniforms = {
  uTex: { value: THREE.Texture };
  uVelocity: { value: number };
  uTime: { value: number };
  uHover: { value: number };
  uMouse: { value: THREE.Vector2 };
  uReveal: { value: number };
  uFocus: { value: number };
  uAlpha: { value: number };
  uLoaded: { value: number };
  uTint: { value: THREE.Color };
};

type Card = {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  uniforms: CardUniforms;
  src: string;
  side: number;
  seed: number;
  hover: number;
  hasTex: boolean;
  previewSrc?: string;
  autoplay: boolean;
  video?: HTMLVideoElement;
  videoTex?: THREE.VideoTexture;
  posterTex?: THREE.Texture;
  playing: boolean;
};

type Stage = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  group: THREE.Group;
  geometry: THREE.PlaneGeometry;
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const damp = (dt: number, lambda: number) => 1 - Math.exp(-lambda * dt);

function getLayout(w: number, h: number) {
  const aspect = w / Math.max(1, h);
  const mobile = aspect < 0.85;
  return {
    mobile,
    spread: mobile ? 0.38 : aspect < 1.3 ? 0.85 : 1.35,
    camDist: mobile ? 6.4 : 5.2,
    yJitter: mobile ? 0.05 : 0.14,
  };
}

export default function WorksGallery3D({ items, paused = false, onSelect, sectionLabel, sectionTitle }: WorksGallery3DProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);

  const stageRef = useRef<Stage | null>(null);
  const cardsRef = useRef<Card[]>([]);
  const texCacheRef = useRef(new Map<string, THREE.Texture>());
  const loadedRef = useRef(new Set<string>());
  const texApiRef = useRef<{ load: (c: Card) => void; release: (c: Card) => void; play: (c: Card) => void; stop: (c: Card) => void } | null>(null);
  const itemsRef = useRef(items);
  const pausedRef = useRef(paused);
  const onSelectRef = useRef(onSelect);
  const hoveredRef = useRef<number | null>(null);

  const [active, setActive] = useState(0);
  const [hovering, setHovering] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  itemsRef.current = items;
  pausedRef.current = paused;
  onSelectRef.current = onSelect;

  const count = items.length;
  const safeActive = clamp(active, 0, Math.max(0, count - 1));
  const current = items[safeActive];

  // ---- Stage: renderer, camera, dust, render loop (mounted once) ----
  useEffect(() => {
    const host = hostRef.current;
    const track = trackRef.current;
    if (!host || !track) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    } catch {
      setWebglFailed(true);
      return;
    }
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x000000, 5, 30);
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 120);
    const group = new THREE.Group();
    scene.add(group);
    const geometry = new THREE.PlaneGeometry(CARD_W, CARD_H, 40, 40);

    // Floating dust for parallax depth
    const DUST = 900;
    const dustPos = new Float32Array(DUST * 3);
    for (let i = 0; i < DUST; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 16;
      dustPos[i * 3 + 1] = (Math.random() - 0.5) * 10;
      dustPos[i * 3 + 2] = 8 - Math.random() * 110;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.022,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const dust = new THREE.Points(dustGeo, dustMat);
    scene.add(dust);

    stageRef.current = { renderer, scene, camera, group, geometry };

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let layout = getLayout(host.clientWidth, host.clientHeight);

    const resize = () => {
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      layout = getLayout(w, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, layout.mobile ? 1.5 : 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = layout.mobile ? 52 : 45;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    let visible = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
      },
      { rootMargin: '25% 0px 25% 0px' }
    );
    io.observe(track);

    // Pointer state
    const pointer = { x: 0, y: 0, nx: 0, ny: 0, inside: false, downX: 0, downY: 0 };
    const mouseLerp = { x: 0, y: 0 };
    const cursor = { x: 0, y: 0, s: 0 };
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();

    const onMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.nx = (pointer.x / rect.width) * 2 - 1;
      pointer.ny = -(pointer.y / rect.height) * 2 + 1;
      pointer.inside = true;
    };
    const onLeave = () => {
      pointer.inside = false;
    };
    const onDown = (e: PointerEvent) => {
      pointer.downX = e.clientX;
      pointer.downY = e.clientY;
      onMove(e);
    };
    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - pointer.downX, e.clientY - pointer.downY) > 8) return;
      onMove(e);
      // Fresh hit-test so taps on touch screens work without a prior hover
      const cards = cardsRef.current;
      ndc.set(pointer.nx, pointer.ny);
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(
        cards.filter((c) => c.uniforms.uAlpha.value > 0.5 && c.uniforms.uReveal.value > 0.6).map((c) => c.mesh),
        false
      );
      if (!hits.length) return;
      const idx = cards.findIndex((c) => c.mesh === hits[0].object);
      const item = itemsRef.current[idx];
      if (item) onSelectRef.current(item);
    };

    const el = renderer.domElement;
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointerup', onUp);

    let raf = 0;
    let last = performance.now();
    let time = 0;
    let smooth = -1;
    let prevPos = 0;
    let vel = 0;
    let camX = 0;
    let activeIdx = 0;
    let hoverState = false;
    let enterS = 0;
    let exitS = 0;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!visible || pausedRef.current) return;
      time += dt;

      const cards = cardsRef.current;
      const n = cards.length;
      const span = Math.max(1, n - 1);

      // Scroll progress through the pinned track
      const rect = track.getBoundingClientRect();
      const total = Math.max(1, track.offsetHeight - window.innerHeight);
      const target = clamp(-rect.top / total, 0, 1);
      if (smooth < 0) smooth = target;
      smooth += (target - smooth) * damp(dt, 6.5);
      const mg = edgeMargin(total);
      const eased = clamp((smooth - mg) / (1 - 2 * mg), 0, 1);
      const pos = eased * span;

      // Entry / exit phases outside the pinned range, so the gallery flows in and out of
      // the surrounding content instead of starting and stopping at a hard edge
      const vh = window.innerHeight;
      // Finish the entrance once the gallery is ~40% up the screen, so it is ready by the time it pins
      const enterT = clamp((1 - rect.top / vh) / 0.6, 0, 1);
      const exitT = clamp((vh - rect.bottom) / vh, 0, 1);
      enterS += (enterT - enterS) * damp(dt, 10);
      exitS += (exitT - exitS) * damp(dt, 6.5);
      const enterE = enterS * enterS * (3 - 2 * enterS);
      const exitE = exitS * exitS * (3 - 2 * exitS);
      // Camera starts pulled back in the fog and ends flying past the last poster
      const camPos = pos - (1 - enterE) * 1.0 + exitE * 2.2;
      const hudAlpha = clamp((enterE - 0.7) / 0.3, 0, 1) * (1 - clamp(exitE * 2.2, 0, 1));
      if (overlayRef.current) overlayRef.current.style.opacity = String(hudAlpha);
      if (backdropRef.current) backdropRef.current.style.opacity = String(enterE * (1 - exitE));

      const rawVel = (pos - prevPos) / Math.max(dt, 1 / 240);
      prevPos = pos;
      const targetVel = reduceMotion ? 0 : clamp(rawVel * 0.16, -1, 1);
      vel += (targetVel - vel) * damp(dt, 5);

      if (progressBarRef.current) progressBarRef.current.style.transform = `scaleX(${smooth})`;
      if (hintRef.current) hintRef.current.style.opacity = String(1 - smoothstep(0.0, 0.06, smooth));

      const nextActive = clamp(Math.round(pos), 0, Math.max(0, n - 1));
      if (nextActive !== activeIdx) {
        activeIdx = nextActive;
        setActive(nextActive);
      }

      // Camera rig: travel through depth, drift towards the focused poster
      const fl = clamp(Math.floor(camPos), 0, Math.max(0, n - 1));
      const fr = clamp(camPos - fl, 0, 1);
      const xA = (fl % 2 === 0 ? -1 : 1) * layout.spread;
      const xB = ((fl + 1) % 2 === 0 ? -1 : 1) * layout.spread;
      const focusX = (xA + (xB - xA) * (fr * fr * (3 - 2 * fr))) * 0.55 * (1 - exitE);
      camX += (focusX - camX) * damp(dt, 3);
      const px = pointer.inside && !layout.mobile ? pointer.nx : 0;
      const py = pointer.inside && !layout.mobile ? pointer.ny : 0;
      mouseLerp.x += (px - mouseLerp.x) * damp(dt, 3);
      mouseLerp.y += (py - mouseLerp.y) * damp(dt, 3);

      const camZ = layout.camDist - camPos * GAP;
      camera.position.set(camX + mouseLerp.x * 0.3, mouseLerp.y * 0.18, camZ);
      camera.lookAt(camX * 0.7 - mouseLerp.x * 0.15, -mouseLerp.y * 0.05, camZ - 10);
      camera.rotation.z += vel * 0.03;

      dust.rotation.z = time * 0.01;

      // Hover hit-test
      let hovered: number | null = null;
      let hitUv: THREE.Vector2 | undefined;
      if (pointer.inside && n && hudAlpha > 0.5) {
        ndc.set(pointer.nx, pointer.ny);
        raycaster.setFromCamera(ndc, camera);
        const pickable = cards.filter((c) => c.uniforms.uAlpha.value > 0.5 && c.uniforms.uReveal.value > 0.6);
        const hits = raycaster.intersectObjects(pickable.map((c) => c.mesh), false);
        if (hits.length) {
          hovered = cards.findIndex((c) => c.mesh === hits[0].object);
          hitUv = hits[0].uv;
        }
      }
      hoveredRef.current = hovered;
      const isHover = hovered !== null;
      if (isHover !== hoverState) {
        hoverState = isHover;
        setHovering(isHover);
      }

      // Cursor follower
      if (cursorRef.current) {
        cursor.x += (pointer.x - cursor.x) * damp(dt, 14);
        cursor.y += (pointer.y - cursor.y) * damp(dt, 14);
        cursor.s += ((isHover ? 1 : 0) - cursor.s) * damp(dt, 10);
        cursorRef.current.style.transform = `translate3d(${cursor.x}px, ${cursor.y}px, 0) translate(-50%, -50%) scale(${cursor.s})`;
      }

      for (let i = 0; i < n; i++) {
        const c = cards[i];
        const u = c.uniforms;
        const t = camPos - i; // >0 passing the camera, <0 still ahead in depth
        const dist = layout.camDist - t * GAP;
        const passing = Math.max(t, 0);
        const focus = 1 - clamp(Math.abs(t), 0, 1);

        u.uAlpha.value = smoothstep(0.35, 1.9, dist) * (1 - smoothstep(GAP * 3.4, GAP * 4.8, dist));
        u.uReveal.value = reduceMotion ? 1 : 1 - smoothstep(GAP * 1.6, GAP * 3.2, dist);
        u.uFocus.value = focus;
        u.uVelocity.value = vel;
        u.uTime.value = time;
        // Stream textures: only cards near the camera hold GPU memory
        if (t > -9 && t < 3) {
          if (!c.hasTex) texApiRef.current?.load(c);
        } else if (c.hasTex && (t < -13 || t > 5)) {
          texApiRef.current?.release(c);
        }
        const loaded = loadedRef.current.has(c.src) ? 1 : 0;
        u.uLoaded.value += (loaded - u.uLoaded.value) * damp(dt, 4);

        if (c.previewSrc) {
          const wantPlay = c.hasTex && (hovered === i || (c.autoplay && focus > 0.5));
          if (wantPlay) texApiRef.current?.play(c);
          else texApiRef.current?.stop(c);
        }
        const hoverTarget = hovered === i ? 1 : 0;
        c.hover += (hoverTarget - c.hover) * damp(dt, 6);
        u.uHover.value = c.hover;
        if (hovered === i && hitUv) u.uMouse.value.lerp(hitUv, damp(dt, 10));

        const m = c.mesh;
        m.visible = u.uAlpha.value > 0.001;
        m.position.set(
          c.side * layout.spread * (1 + passing * 1.15),
          ((i % 3) - 1) * layout.yJitter + Math.sin(time * 0.6 + c.seed) * 0.05,
          -i * GAP
        );
        m.rotation.set(
          Math.sin(time * 0.4 + c.seed) * 0.02,
          -c.side * (0.14 + passing * 0.6),
          c.side * Math.sin(time * 0.35 + c.seed) * 0.015 - vel * 0.06 * c.side
        );
        m.scale.setScalar(1 + focus * 0.04 + c.hover * 0.035);
      }

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);

    const texCache = texCacheRef.current;
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointerup', onUp);
      cardsRef.current.forEach((c) => c.mesh.material.dispose());
      cardsRef.current = [];
      texCache.forEach((t) => t.dispose());
      texCache.clear();
      loadedRef.current.clear();
      geometry.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      if (el.parentNode === host) host.removeChild(el);
      stageRef.current = null;
    };
  }, []);

  // ---- Cards: rebuilt whenever the filtered list changes ----
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const { group, geometry, renderer } = stage;
    const loader = new THREE.TextureLoader();
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    const placeholder = new THREE.DataTexture(new Uint8Array([20, 20, 20, 255]), 1, 1);
    placeholder.needsUpdate = true;
    texApiRef.current = {
      load: (c) => {
        c.hasTex = true;
        const cached = texCacheRef.current.get(c.src);
        if (cached) {
          c.uniforms.uTex.value = cached;
          return;
        }
        const tex = loader.load(c.src, () => {
          loadedRef.current.add(c.src);
        });
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.anisotropy = maxAniso;
        texCacheRef.current.set(c.src, tex);
        c.uniforms.uTex.value = tex;
      },
      play: (c) => {
        if (!c.previewSrc || c.playing) return;
        if (!c.video) {
          const v = document.createElement('video');
          v.src = c.previewSrc;
          v.muted = true;
          v.loop = true;
          v.playsInline = true;
          v.crossOrigin = 'anonymous';
          c.video = v;
          const vt = new THREE.VideoTexture(v);
          vt.colorSpace = THREE.SRGBColorSpace;
          c.videoTex = vt;
        }
        c.playing = true;
        c.posterTex = c.uniforms.uTex.value;
        c.video.play().then(() => {
          if (c.playing && c.videoTex) c.uniforms.uTex.value = c.videoTex;
        }).catch(() => {
          c.playing = false;
        });
      },
      stop: (c) => {
        if (!c.playing) return;
        c.playing = false;
        c.video?.pause();
        if (c.posterTex) c.uniforms.uTex.value = c.posterTex;
      },
      release: (c) => {
        if (c.video) {
          c.video.pause();
          c.video.removeAttribute('src');
          c.video.load();
          c.videoTex?.dispose();
          c.video = undefined;
          c.videoTex = undefined;
          c.playing = false;
        }
        c.hasTex = false;
        c.uniforms.uTex.value = placeholder;
        const tex = texCacheRef.current.get(c.src);
        if (tex) {
          tex.dispose();
          texCacheRef.current.delete(c.src);
        }
        loadedRef.current.delete(c.src);
        c.uniforms.uLoaded.value = 0;
      },
    };

    const cards: Card[] = items.map(({ cluster, artwork }, i) => {
      const previewSrc = artwork.previewSrc;
      const src = artwork.imageSrc ?? createArtworkDataUrl(cluster, artwork);
      const uniforms: CardUniforms = {
        uTex: { value: placeholder },
        uVelocity: { value: 0 },
        uTime: { value: 0 },
        uHover: { value: 0 },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uReveal: { value: 0 },
        uFocus: { value: 0 },
        uAlpha: { value: 0 },
        uLoaded: { value: 0 },
        uTint: { value: new THREE.Color(cluster.palette[0]) },
      };
      const material = new THREE.ShaderMaterial({
        vertexShader: CARD_VERT,
        fragmentShader: CARD_FRAG,
        uniforms,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.z = -i * GAP;
      group.add(mesh);
      return { mesh, uniforms, src, side: i % 2 === 0 ? -1 : 1, seed: i * 1.7, hover: 0, hasTex: false, previewSrc, autoplay: artwork.mediaType === 'gif', playing: false };
    });
    cardsRef.current = cards;

    return () => {
      cards.forEach((c) => {
        group.remove(c.mesh);
        c.mesh.material.dispose();
      });
      texCacheRef.current.forEach((t) => t.dispose());
      texCacheRef.current.clear();
      loadedRef.current.clear();
      placeholder.dispose();
    };
  }, [items]);

  // Only re-measure when the track height really changes (not on mount): galleries are
  // mounted lazily while scrolling, and a refresh then makes other scrubbed triggers jump
  const prevCountRef = useRef(count);
  useEffect(() => {
    if (prevCountRef.current === count) return;
    prevCountRef.current = count;
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [count]);

  const scrollToIndex = (i: number) => {
    const track = trackRef.current;
    if (!track) return;
    const span = Math.max(1, count - 1);
    const total = track.offsetHeight - window.innerHeight;
    const top = track.getBoundingClientRect().top + window.scrollY;
    const mg = edgeMargin(Math.max(1, total));
    const y = top + (mg + (i / span) * (1 - 2 * mg)) * total;
    const lenis = (window as Window & { __lenis?: { scrollTo: (y: number, o?: object) => void } }).__lenis;
    if (lenis) lenis.scrollTo(y, { duration: 1.6 });
    else window.scrollTo({ top: y, behavior: 'smooth' });
  };

  if (webglFailed) {
    return (
      <div className="grid grid-cols-1 gap-10 px-5 sm:grid-cols-2 sm:px-10 lg:grid-cols-3">
        {items.map((item) => (
          <button key={item.artwork.id} type="button" onClick={() => onSelect(item)} className="text-left">
            {item.artwork.imageSrc && (
              <img src={item.artwork.imageSrc} alt={item.artwork.label} className="aspect-[3/4] w-full rounded-md object-cover" />
            )}
            <p className="mt-3 text-lg font-medium">{item.artwork.label}</p>
          </button>
        ))}
      </div>
    );
  }

  const indexLabel = String(safeActive + 1).padStart(2, '0');

  return (
    <div
      ref={trackRef}
      className="works-gallery relative"
      style={{ height: `calc(100svh + ${Math.max(1, count) * SCROLL_PER_CARD_VH}vh)` }}
    >
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden">
        <div
          ref={backdropRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            opacity: 0,
            WebkitMaskImage: 'radial-gradient(ellipse 75% 60% at 50% 50%, #000 35%, transparent 100%)',
            maskImage: 'radial-gradient(ellipse 75% 60% at 50% 50%, #000 35%, transparent 100%)',
          }}
        >
        {/* Ambient glow in the brand's logo blue */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[70vmax] w-[70vmax] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-grad opacity-[0.16] blur-[140px]"
        />

        {/* Ghost client title behind the scene */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
          {current && (
            <p
              key={current.cluster.id}
              className="works-ghost-title whitespace-nowrap font-display text-[17vw] font-black uppercase leading-none tracking-[-0.04em] text-transparent"
              style={{ WebkitTextStroke: '1px rgba(255,255,255,0.13)' }}
            >
              {current.cluster.client}
            </p>
          )}
        </div>
        </div>

        {/* WebGL scene (edges feathered so it melts into the sections around it) */}
        <div
          ref={hostRef}
          className={`absolute inset-0 z-10 ${hovering ? 'cursor-none' : ''}`}
          style={{
            WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, #000 22%, #000 78%, transparent 100%)',
            maskImage: 'linear-gradient(to bottom, transparent 0%, #000 22%, #000 78%, transparent 100%)',
          }}
        />

        {/* Cursor follower */}
        <div
          ref={cursorRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 z-30 hidden h-20 w-20 place-items-center rounded-full bg-brand-grad font-mono text-[10px] font-semibold tracking-[0.12em] text-white lg:grid"
          style={{ transform: 'scale(0)' }}
        >
          VIEW
        </div>

        <div ref={overlayRef} style={{ opacity: 0 }}>
        {/* HUD: top row */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between px-5 pt-20 sm:px-10 sm:pt-24">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">{sectionLabel ?? '(Selected works)'}</p>
            {sectionTitle && (
              <p className="mt-2 font-display text-2xl font-black uppercase leading-none tracking-[-0.02em] text-white sm:text-4xl">
                {sectionTitle}
              </p>
            )}
          </div>
          <div ref={hintRef} className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-white/55">
            <span className="works-scroll-dot inline-block h-1.5 w-1.5 rounded-full bg-white" />
            Scroll to explore
          </div>
        </div>

        {/* HUD: active work details */}
        {current && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-6 px-5 pb-10 sm:px-10 sm:pb-12">
            <div className="min-w-0 max-w-[34rem]" key={current.artwork.id}>
              <div className="flex items-baseline gap-2 font-display font-black leading-none tracking-tight">
                <span className="hud-line">
                  <span className="hud-line-inner text-5xl sm:text-7xl">{indexLabel}</span>
                </span>
                <span className="font-mono text-xs font-normal tracking-[0.1em] text-white/45">
                  / {String(count).padStart(2, '0')}
                </span>
              </div>
              <div className="mt-4 hud-line">
                <p className="hud-line-inner font-mono text-[10px] uppercase tracking-[0.16em] text-white/60" style={{ animationDelay: '60ms' }}>
                  {current.cluster.discipline} · {current.artwork.mediaType === 'video' ? 'Video' : current.artwork.mediaType === 'gif' ? 'GIF' : current.artwork.mediaType === 'pdf' ? 'PDF' : 'Image'} · {current.cluster.year}
                </p>
              </div>
              <div className="mt-2 hud-line">
                <h3 className="hud-line-inner text-2xl font-medium leading-[1.1] tracking-[-0.02em] text-white sm:text-4xl" style={{ animationDelay: '120ms' }}>
                  {current.artwork.label}
                </h3>
              </div>
              <div className="mt-5 hud-line">
                <button
                  type="button"
                  onClick={() => onSelect(current)}
                  className="hud-line-inner pointer-events-auto group inline-flex items-center gap-3 rounded-full border border-white/20 px-4 py-2 font-mono text-[10px] font-semibold tracking-[0.12em] text-white transition-colors hover:border-[#0070B8] hover:bg-brand-grad hover:text-white"
                  style={{ animationDelay: '180ms' }}
                >
                  VIEW CASE
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" strokeWidth={1.75} />
                </button>
              </div>
            </div>

            <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
              {current.cluster.palette.map((hex) => (
                <span key={hex} className="h-2.5 w-2.5 rounded-full ring-1 ring-white/20" style={{ backgroundColor: hex }} />
              ))}
            </div>
          </div>
        )}

        {/* Index rail */}
        <nav
          aria-label="Works index"
          className="absolute right-5 top-1/2 z-20 hidden -translate-y-1/2 flex-col items-end gap-2.5 sm:right-10 md:flex"
        >
          {items.map((item, i) => (
            <button
              key={item.artwork.id}
              type="button"
              onClick={() => scrollToIndex(i)}
              aria-label={`Go to ${item.artwork.label}`}
              aria-current={i === safeActive}
              className="group flex items-center gap-2.5 font-mono text-[10px] tracking-[0.1em]"
            >
              <span
                className={`transition-all duration-500 ${i === safeActive ? 'text-[#0070B8]' : 'text-white/30 group-hover:text-[#0070B8]'}`}
              >
                {String(i + 1).padStart(2, '0')}
              </span>
              <span
                className={`h-px transition-all duration-500 ease-out ${i === safeActive ? 'w-8 bg-brand-grad opacity-100' : 'w-3 bg-white opacity-30 group-hover:w-5 group-hover:bg-brand-grad group-hover:opacity-100'}`}
              />
            </button>
          ))}
        </nav>

        {/* Progress line */}
        <div className="absolute inset-x-0 bottom-0 z-20 h-px bg-white/10">
          <div ref={progressBarRef} className="h-full origin-left bg-white" style={{ transform: 'scaleX(0)' }} />
        </div>

        </div>

        {/* Keyboard / screen-reader access to every work */}
        <ul className="sr-only">
          {items.map((item) => (
            <li key={item.artwork.id}>
              <button type="button" onClick={() => onSelect(item)}>
                {item.cluster.client}: {item.artwork.label}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
