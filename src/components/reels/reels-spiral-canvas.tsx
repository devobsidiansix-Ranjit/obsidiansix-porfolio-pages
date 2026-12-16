'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { ReelProject } from '@/lib/reels-projects';

type ReelsSpiralCanvasProps = {
  reels: ReelProject[];
  hidden?: boolean;
  onActiveChange?: (reel: ReelProject) => void;
  onSelectReel: (reel: ReelProject) => void;
  onHoverReel?: (reel: ReelProject | null) => void;
};

export function createReelPosterDataUrl(reel: ReelProject): string {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 560;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  drawPureArtFrame(ctx, canvas.width, canvas.height, reel, 0);
  return canvas.toDataURL('image/webp', 0.9);
}

function drawPureArtFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  reel: ReelProject,
  variant: number
) {
  const [bg, accent, ink] = reel.colors;

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, bg);
  grad.addColorStop(0.5, '#090b14');
  grad.addColorStop(1, bg);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const g1 = ctx.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, w * 0.44);
  g1.addColorStop(0, accent);
  g1.addColorStop(0.55, `${accent}55`);
  g1.addColorStop(1, 'transparent');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  if (variant % 4 === 0) {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 26;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(w * 0.52, h * 0.52, 130, Math.PI * 0.7, Math.PI * 1.9);
    ctx.stroke();

    const fig = ctx.createLinearGradient(0, h * 0.35, 0, h * 0.95);
    fig.addColorStop(0, ink);
    fig.addColorStop(0.5, '#3b82f6');
    fig.addColorStop(1, '#09090b');
    ctx.fillStyle = fig;
    ctx.globalAlpha = 0.95;
    ctx.beginPath();
    ctx.arc(w * 0.52, h * 0.42, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w * 0.46, h * 0.95);
    ctx.quadraticCurveTo(w * 0.52, h * 0.48, w * 0.58, h * 0.95);
    ctx.fill();
  } else if (variant % 4 === 1) {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.5, 165, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.5, 110, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(w * 0.34, h * 0.5, 38, 0, Math.PI * 2);
    ctx.arc(w * 0.66, h * 0.5, 38, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant % 4 === 2) {
    for (let r = 40; r < 280; r += 36) {
      ctx.strokeStyle = r % 72 === 0 ? accent : ink;
      ctx.lineWidth = 10;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.5, r * 1.4, r * 0.85, -0.25, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#0c24e8';
    ctx.fillRect(0, 0, w, h);
    const inner = ctx.createRadialGradient(w * 0.5, h * 0.5, 20, w * 0.5, h * 0.5, 220);
    inner.addColorStop(0, ink);
    inner.addColorStop(0.5, accent);
    inner.addColorStop(1, 'transparent');
    ctx.fillStyle = inner;
    ctx.fillRect(w * 0.2, h * 0.15, w * 0.6, h * 0.7);
  }
  ctx.restore();

  ctx.save();
  for (let i = 0; i < 18; i++) {
    const px = ((i * 193 + variant * 71) % (w - 80)) + 40;
    const py = ((i * 127 + variant * 43) % (h - 80)) + 40;
    ctx.fillStyle = i % 2 === 0 ? accent : ink;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.arc(px, py, 3 + (i % 4), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Exact vertexShader from pacome-code.txt (lines 54970-54996)
const PACOME_VERTEX_SHADER = `varying vec2 vUv;
varying vec3 vWorldPosition;
#define PI 3.14159265359

uniform float uScrollSpeed;

void main() {
  vec3 worldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
  vec3 newPosition = position;
  newPosition.z = sin(uv.x * PI) * 0.2;

  vec4 modelPosition = modelMatrix * vec4(newPosition, 1.0);
  vec4 viewPosition = viewMatrix * modelPosition;
  viewPosition.x += pow(worldPosition.y, 2.0) * 0.1;
  viewPosition.x += sin(uv.y * PI) * uScrollSpeed * 2.0;
  vec4 projectedPosition = projectionMatrix * viewPosition;
  gl_Position = projectedPosition;

  vUv = uv;
}`;

// Exact fragmentShader from pacome-code.txt (lines 54895-54968)
const PACOME_FRAGMENT_SHADER = `uniform sampler2D uTexture;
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

  vec2 uv = vec2(
    vUv.x * ratio.x + (1.0 - ratio.x) * 0.5,
    vUv.y * ratio.y + (1.0 - ratio.y) * 0.5
  );

  vec2 zoomedUv = (uv - 0.5) / uZoom + 0.5;

  vec4 color;

  if (gl_FrontFacing) {
    color = texture2D(uTexture, clamp(zoomedUv, 0.001, 0.999));
    color = mix(color, vec4(0.0, 0.0, 0.0, 1.0), uColorStrength);
  } else {
    float offset = 40.0 / 1024.0;
    vec4 c = vec4(0.0);

    c += texture2D(uTexture, clamp(uv + vec2(-offset, -offset), 0.001, 0.999)) * 1.0;
    c += texture2D(uTexture, clamp(uv + vec2( 0.0,    -offset), 0.001, 0.999)) * 2.0;
    c += texture2D(uTexture, clamp(uv + vec2( offset, -offset), 0.001, 0.999)) * 1.0;
    c += texture2D(uTexture, clamp(uv + vec2(-offset,  0.0), 0.001, 0.999))   * 2.0;
    c += texture2D(uTexture, clamp(uv, 0.001, 0.999))                         * 4.0;
    c += texture2D(uTexture, clamp(uv + vec2( offset,  0.0), 0.001, 0.999))   * 2.0;
    c += texture2D(uTexture, clamp(uv + vec2(-offset,  offset), 0.001, 0.999)) * 1.0;
    c += texture2D(uTexture, clamp(uv + vec2( 0.0,     offset), 0.001, 0.999)) * 2.0;
    c += texture2D(uTexture, clamp(uv + vec2( offset,  offset), 0.001, 0.999)) * 1.0;
    c /= 16.0;

    color = c;
  }

  float reveal = clamp(uRevealProgress, 0.0, 1.0);
  vec2 revealSize = vec2(reveal);
  float baseRadius = 0.05;
  float radius = baseRadius * reveal;
  float sdf = roundedRectSDF(vUv, revealSize, radius);

  float edge = 0.002;
  float alpha = 1.0 - smoothstep(0.0, edge, sdf);
  alpha *= smoothstep(0.1, 1.0, uRevealProgress);

  gl_FragColor = vec4(color.rgb, alpha);
}`;

export default function ReelsSpiralCanvas({
  reels,
  hidden = false,
  onActiveChange,
  onSelectReel,
  onHoverReel,
}: ReelsSpiralCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const hiddenRef = useRef<boolean>(hidden);
  const itemsRef = useRef<{ hiddenTarget: number }[]>([]);
  const onActiveRef = useRef(onActiveChange);
  const onSelectRef = useRef(onSelectReel);
  const onHoverRef = useRef(onHoverReel);

  useEffect(() => {
    hiddenRef.current = hidden;
    const list = itemsRef.current;
    list.forEach((it, idx) => {
      setTimeout(() => {
        it.hiddenTarget = hidden ? 1 : 0;
      }, (idx % 4) * (hidden ? 30 : 50));
    });
  }, [hidden]);

  useEffect(() => {
    onActiveRef.current = onActiveChange;
    onSelectRef.current = onSelectReel;
    onHoverRef.current = onHoverReel;
  }, [onActiveChange, onSelectReel, onHoverReel]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const width = host.clientWidth || window.innerWidth;
    const height = host.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0, width < 640 ? 7.2 : 5.4);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.domElement.className = 'block h-full w-full';
    host.appendChild(renderer.domElement);

    // Exact PlaneGeometry(1, 1, 8, 8) scaled to (1.7, 1.0, 1) from pacome-code.txt
    const planeGeo = new THREE.PlaneGeometry(1, 1, 8, 8);
    const doubledReels = [...reels, ...reels];
    const projectsCount = doubledReels.length;
    const centerIndex = Math.floor(projectsCount / 2);

    const verticalGap = 0.5;
    const angleGap = 0.85;
    const baseRadius = 2.0;
    const baseScaleX = 1.7;
    const baseScaleY = 1.0;

    type PlaneItem = {
      mesh: THREE.Mesh;
      mat: THREE.ShaderMaterial;
      reel: ReelProject;
      index: number;
      hoverProgress: number;
      hoverTarget: number;
      hiddenProgress: number;
      hiddenTarget: number;
    };

    const textures: THREE.Texture[] = [];
    const items: PlaneItem[] = [];
    const textureLoader = new THREE.TextureLoader();

    doubledReels.forEach((reel, index) => {
      const isPortrait = reel.orientation === 'portrait';
      const itemScaleX = isPortrait ? 0.78 : baseScaleX;
      const itemScaleY = isPortrait ? 1.38 : baseScaleY;

      const mat = new THREE.ShaderMaterial({
        vertexShader: PACOME_VERTEX_SHADER,
        fragmentShader: PACOME_FRAGMENT_SHADER,
        uniforms: {
          uTexture: { value: null },
          uColorStrength: { value: 0 },
          uZoom: { value: 1 },
          uPlaneSizes: { value: new THREE.Vector2(itemScaleX, itemScaleY) },
          uImageSizes: { value: new THREE.Vector2(isPortrait ? 540 : 960, isPortrait ? 960 : 560) },
          uRevealProgress: { value: 0 },
          uScrollSpeed: { value: 0 },
        },
        transparent: true,
        side: THREE.DoubleSide,
      });

      if (reel.posterSrc) {
        const tex = textureLoader.load(reel.posterSrc, (loaded) => {
          const img = loaded.image as HTMLImageElement | undefined;
          if (img && img.width && img.height) {
            mat.uniforms.uImageSizes.value.set(img.width, img.height);
          }
        });
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        mat.uniforms.uTexture.value = tex;
        textures.push(tex);
      } else {
        const c = document.createElement('canvas');
        c.width = 960;
        c.height = 560;
        const ctx = c.getContext('2d');
        if (ctx) drawPureArtFrame(ctx, 960, 560, reel, index);

        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        mat.uniforms.uTexture.value = tex;
        textures.push(tex);
      }

      const mesh = new THREE.Mesh(planeGeo, mat);
      mesh.scale.set(itemScaleX, itemScaleY, 1);
      mesh.userData = { index, reel };
      scene.add(mesh);

      const item: PlaneItem = {
        mesh,
        mat,
        reel,
        index,
        hoverProgress: 0,
        hoverTarget: 0,
        hiddenProgress: 1,
        hiddenTarget: 1,
      };
      items.push(item);

      // Staggered entrance reveal matching World.revealProjects (m % 4 * 50ms)
      if (!hiddenRef.current) {
        setTimeout(() => {
          item.hiddenTarget = 0;
        }, (index % 4) * 50);
      }
    });
    itemsRef.current = items;

    const meshes = items.map((i) => i.mesh);

    // Exact Controls physics from pacome-code.txt (lines 54660-54755)
    const controls = {
      easing: 0.1,
      wheelDeltaY: 0,
      targetWheelDeltaY: 0,
      minWheelSpeed: 0.002,
      wheelDirection: 1,
      scrollOffset: 0,
    };

    const mouse = new THREE.Vector2(0, 0);
    const raycaster = new THREE.Raycaster();
    const touch = { startX: 0, lastX: 0, velX: 0, dragging: false };
    let hoveredItem: PlaneItem | null = null;
    let lastActiveId = '';

    const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      controls.targetWheelDeltaY += e.deltaY * 15e-5;
      controls.targetWheelDeltaY = clamp(controls.targetWheelDeltaY, -2, 2);
      controls.wheelDirection = e.deltaY > 0 ? 1 : -1;
    };

    const onMouseMove = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    };

    const onClick = () => {
      if (hoveredItem && hoveredItem.hiddenProgress < 0.01) {
        onSelectRef.current(hoveredItem.reel);
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      touch.startX = t.clientX;
      touch.lastX = t.clientX;
      touch.velX = 0;
      touch.dragging = false;
    };

    const onTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      const dx = t.clientX - touch.startX;
      if (!touch.dragging && Math.abs(dx) > 8) touch.dragging = true;
      if (touch.dragging) {
        e.preventDefault();
        const delta = -(t.clientX - touch.lastX) * 0.5;
        controls.targetWheelDeltaY -= delta * 0.003;
        controls.targetWheelDeltaY = clamp(controls.targetWheelDeltaY, -2, 2);
        controls.wheelDirection = delta < 0 ? 1 : -1;
        touch.velX = delta;
      }
      touch.lastX = t.clientX;
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (touch.dragging) {
        controls.targetWheelDeltaY -= touch.velX * 0.002;
        controls.targetWheelDeltaY = clamp(controls.targetWheelDeltaY, -2, 2);
      } else if (e.changedTouches[0]) {
        const t = e.changedTouches[0];
        const rect = renderer.domElement.getBoundingClientRect();
        mouse.x = ((t.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -(((t.clientY - rect.top) / rect.height) * 2 - 1);
        raycaster.setFromCamera(mouse, camera);
        const hits = raycaster.intersectObjects(meshes, false);
        if (hits.length > 0) {
          const hitItem = items.find((it) => it.mesh === hits[0].object);
          if (hitItem && hitItem.hiddenProgress < 0.01) {
            e.preventDefault();
            onSelectRef.current(hitItem.reel);
          }
        }
      }
      touch.dragging = false;
      touch.velX = 0;
    };

    const onResize = () => {
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.position.z = w < 640 ? 7.2 : 5.4;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const dom = renderer.domElement;
    dom.addEventListener('wheel', onWheel, { passive: false });
    dom.addEventListener('click', onClick);
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    dom.addEventListener('touchstart', onTouchStart, { passive: true });
    dom.addEventListener('touchmove', onTouchMove, { passive: false });
    dom.addEventListener('touchend', onTouchEnd);
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let lastTime = performance.now();

    const animate = () => {
      const now = performance.now();
      const delta = Math.min(now - lastTime, 50);
      lastTime = now;

      // Exact Controls.update()
      controls.wheelDeltaY += (controls.targetWheelDeltaY - controls.wheelDeltaY) * controls.easing;
      controls.scrollOffset += controls.wheelDeltaY;
      if (Math.abs(controls.targetWheelDeltaY) < controls.minWheelSpeed) {
        controls.targetWheelDeltaY = controls.wheelDirection * controls.minWheelSpeed;
      }
      controls.targetWheelDeltaY *= 0.9;

      // Subtle camera parallax
      camera.position.x += (mouse.x * 0.25 - camera.position.x) * 0.06;
      camera.position.y += (mouse.y * 0.18 - camera.position.y) * 0.06;
      camera.lookAt(0, 0, 0);

      // Raycast front-facing hovered plane
      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(meshes, false);
      let nextHovered: PlaneItem | null = null;
      if (hits.length > 0) {
        const hit = hits[0];
        const candidate = items.find((it) => it.mesh === hit.object) ?? null;
        if (candidate && hit.face) {
          const worldNormal = hit.face.normal
            .clone()
            .transformDirection(candidate.mesh.matrixWorld);
          if (worldNormal.dot(raycaster.ray.direction) < 0 && candidate.hiddenProgress < 0.01) {
            nextHovered = candidate;
          }
        }
      }

      if (nextHovered !== hoveredItem) {
        if (hoveredItem) hoveredItem.hoverTarget = 0;
        hoveredItem = nextHovered;
        if (hoveredItem) {
          hoveredItem.hoverTarget = 1;
          dom.style.cursor = 'pointer';
          onHoverRef.current?.(hoveredItem.reel);
        } else {
          dom.style.cursor = 'default';
          onHoverRef.current?.(null);
        }
      }

      // Track closest front-facing reel
      let closestFront: PlaneItem | null = null;
      let bestDist = Infinity;

      // Update every ProjectPlane using exact pacome-code.txt math
      for (const item of items) {
        const hoverRate = item.hoverTarget > 0.5 ? 0.09 : 0.07;
        const hoverLerp = 1 - Math.pow(1 - hoverRate, delta * 0.2);
        item.hoverProgress += (item.hoverTarget - item.hoverProgress) * hoverLerp;

        const hideLerp = 1 - Math.pow(1 - 0.05, delta * 0.15);
        item.hiddenProgress += (item.hiddenTarget - item.hiddenProgress) * hideLerp;

        let n = item.index - controls.scrollOffset;
        n = ((n % projectsCount) + projectsCount) % projectsCount;

        const b = n - centerIndex;
        const hideDir = item.hiddenTarget > 0.5 ? 1.5 : -1.5;
        const y = b * verticalGap - 0.8 - item.hiddenProgress * hideDir;
        const r = baseRadius * (1 - item.hiddenProgress / 2);
        const angle = b * angleGap;

        item.mesh.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
        item.mesh.rotation.y = -angle + Math.PI / 2;

        const u = item.mat.uniforms;
        u.uColorStrength.value = 0.55 * item.hoverProgress;
        u.uZoom.value = 1 + 0.05 * item.hoverProgress;
        u.uRevealProgress.value = (1 - item.hoverProgress * 0.05) * (1 - item.hiddenProgress);
        u.uScrollSpeed.value = controls.wheelDeltaY;

        if (Math.abs(b) < bestDist) {
          bestDist = Math.abs(b);
          closestFront = item;
        }
      }

      if (closestFront && closestFront.reel.id !== lastActiveId) {
        lastActiveId = closestFront.reel.id;
        onActiveRef.current?.(closestFront.reel);
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('click', onClick);
      window.removeEventListener('mousemove', onMouseMove);
      dom.removeEventListener('touchstart', onTouchStart);
      dom.removeEventListener('touchmove', onTouchMove);
      dom.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('resize', onResize);
      planeGeo.dispose();
      textures.forEach((t) => t.dispose());
      items.forEach((it) => it.mat.dispose());
      renderer.dispose();
      if (dom.parentNode === host) host.removeChild(dom);
    };
  }, [reels]);

  return <div ref={hostRef} className="fixed inset-0 z-10" />;
}
