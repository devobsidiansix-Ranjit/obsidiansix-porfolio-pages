'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import type { ArtworkItem, ClientCluster } from '@/lib/graphic-design-projects';

type InfiniteArtboardCanvasProps = {
  clusters: ClientCluster[];
  cameraStateRef: React.MutableRefObject<{
    targetX: number;
    targetY: number;
    currentX: number;
    currentY: number;
  }>;
  onSelectCluster: (cluster: ClientCluster, artwork?: ArtworkItem) => void;
  onNearestClusterChange: (cluster: ClientCluster) => void;
  onCoordsChange: (x: number, y: number) => void;
};

const WORLD_W = 24;
const WORLD_H = 16.5;

function wrapCoord(val: number, span: number): number {
  return ((((val + span / 2) % span) + span) % span) - span / 2;
}

export function createArtworkDataUrl(cluster: ClientCluster, artwork: ArtworkItem): string {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 680;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  drawArtworkToCanvas(ctx, canvas.width, canvas.height, cluster, artwork);
  return canvas.toDataURL('image/webp', 0.9);
}

function drawArtworkToCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cluster: ClientCluster,
  artwork: ArtworkItem
) {
  const [bg, accent, ink] = cluster.palette;

  // Base background
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle architectural grid
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.globalAlpha = 0.08;
  ctx.lineWidth = 1;
  for (let gx = 60; gx < w; gx += 60) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  for (let gy = 60; gy < h; gy += 60) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }
  ctx.restore();

  // Artwork-specific graphic design composition
  if (artwork.kind === 'identity') {
    // Logo construction grid + geometric mark
    ctx.save();
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2 - 15, 145, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2 - 15, 92, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = ink;
    ctx.globalAlpha = 0.25;
    ctx.strokeRect(w / 2 - 145, h / 2 - 160, 290, 290);

    // Monogram initials
    const initials = cluster.client
      .split(' ')
      .map((s) => s[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
    ctx.globalAlpha = 0.96;
    ctx.fillStyle = ink;
    ctx.font = '600 108px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(initials, w / 2, h / 2 - 12);
    ctx.restore();
  } else if (artwork.kind === 'packaging') {
    // Packaging box dieline / label specimen
    ctx.save();
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.16;
    ctx.fillRect(140, 110, w - 280, h - 220);

    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(140, 110, w - 280, h - 220);
    ctx.strokeRect(175, 145, w - 350, h - 290);

    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.94;
    ctx.textAlign = 'center';
    ctx.font = '500 54px "Space Grotesk", sans-serif';
    ctx.fillText(cluster.client.toUpperCase(), w / 2, h / 2 - 10);

    ctx.fillStyle = accent;
    ctx.font = '400 20px "Space Mono", monospace';
    ctx.fillText(`${cluster.industry.toUpperCase()} · ${cluster.year}`, w / 2, h / 2 + 44);
    ctx.restore();
  } else if (artwork.kind === 'campaign') {
    // Swiss poster color-block composition
    ctx.save();
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.9;
    ctx.fillRect(72, 84, w * 0.44, h - 168);

    ctx.fillStyle = bg;
    ctx.font = '700 84px "Space Grotesk", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(cluster.index, 108, 195);

    ctx.fillStyle = ink;
    ctx.font = '500 46px "Space Grotesk", sans-serif';
    const words = cluster.client.toUpperCase().split(' ');
    words.forEach((word, idx) => {
      ctx.fillText(word, w * 0.56, 220 + idx * 58);
    });

    ctx.fillStyle = accent;
    ctx.font = '400 18px "Space Mono", monospace';
    ctx.fillText(cluster.discipline.toUpperCase(), w * 0.56, h - 110);
    ctx.restore();
  } else {
    // Typography specimen Aa Bb Cc + Swatches
    ctx.save();
    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.92;
    ctx.textAlign = 'left';
    ctx.font = '300 150px "Space Grotesk", sans-serif';
    ctx.fillText('Aa Bb', 84, 250);

    ctx.fillStyle = accent;
    ctx.font = '400 22px "Space Mono", monospace';
    ctx.fillText(`${cluster.typefaces[0]}  /  ${cluster.typefaces[1]}`, 88, 325);

    // Color swatch strip
    cluster.swatches.forEach((sw, i) => {
      ctx.fillStyle = sw.hex;
      ctx.fillRect(88 + i * 240, 390, 210, 120);
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.strokeRect(88 + i * 240, 390, 210, 120);
      ctx.fillStyle = ink;
      ctx.font = '400 16px "Space Mono", monospace';
      ctx.fillText(sw.hex, 88 + i * 240, 540);
    });
    ctx.restore();
  }

  // Registration header & footer metadata on every plate
  ctx.save();
  ctx.fillStyle = ink;
  ctx.globalAlpha = 0.72;
  ctx.font = '400 17px "Space Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`${cluster.index} / ${cluster.client.toUpperCase()}`, 44, 48);
  ctx.textAlign = 'right';
  ctx.fillText(artwork.label, w - 44, 48);

  // Subtle corner crosshairs
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1.5;
  const marks = [
    [24, 24],
    [w - 24, 24],
    [24, h - 24],
    [w - 24, h - 24],
  ];
  for (const [mx, my] of marks) {
    ctx.beginPath();
    ctx.moveTo(mx - 8, my);
    ctx.lineTo(mx + 8, my);
    ctx.moveTo(mx, my - 8);
    ctx.lineTo(mx, my + 8);
    ctx.stroke();
  }
  ctx.restore();
}

const ARTWORK_VERTEX_SHADER = `
  varying vec2 vUv;
  uniform vec2 uDragVel;
  uniform float uHover;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Tactile liquid-drag bend along velocity vector
    float edgeFactor = (uv.x - 0.5) * (uv.y - 0.5);
    pos.z -= (abs(uDragVel.x) + abs(uDragVel.y)) * 0.65 * (uv.x * uv.x + uv.y * uv.y);
    pos.x += uDragVel.x * (uv.y - 0.5) * 0.35;
    pos.y += uDragVel.y * (uv.x - 0.5) * 0.35;
    pos.z += uHover * 0.28 + edgeFactor * 0.04;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const ARTWORK_FRAGMENT_SHADER = `
  varying vec2 vUv;
  uniform sampler2D uTexture;
  uniform vec2 uDragVel;
  uniform float uHover;
  uniform float uDim;

  void main() {
    float speed = length(uDragVel);
    vec2 shift = uDragVel * 0.035 + vec2(uHover * 0.0025, 0.0);

    float r = texture2D(uTexture, clamp(vUv + shift, 0.002, 0.998)).r;
    float g = texture2D(uTexture, vUv).g;
    float b = texture2D(uTexture, clamp(vUv - shift, 0.002, 0.998)).b;
    vec3 color = vec3(r, g, b);

    // Subtle registration border highlight on hover
    float borderX = step(vUv.x, 0.008) + step(0.992, vUv.x);
    float borderY = step(vUv.y, 0.01) + step(0.99, vUv.y);
    float border = clamp(borderX + borderY, 0.0, 1.0);
    color = mix(color, vec3(0.14, 0.9, 0.8), border * (0.14 + uHover * 0.72));

    color *= mix(0.84, 1.04, uHover) * (1.0 - min(0.15, speed * 0.25)) * uDim;
    gl_FragColor = vec4(color, 1.0);
  }
`;

export default function InfiniteArtboardCanvas({
  clusters,
  cameraStateRef,
  onSelectCluster,
  onNearestClusterChange,
  onCoordsChange,
}: InfiniteArtboardCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onSelectRef = useRef(onSelectCluster);
  const onNearestRef = useRef(onNearestClusterChange);
  const onCoordsRef = useRef(onCoordsChange);

  useEffect(() => {
    onSelectRef.current = onSelectCluster;
    onNearestRef.current = onNearestClusterChange;
    onCoordsRef.current = onCoordsChange;
  }, [onSelectCluster, onNearestClusterChange, onCoordsChange]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 50);
    camera.position.set(0, 0, width < 640 ? 9.5 : 7.6);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.domElement.className = 'block h-full w-full';
    container.appendChild(renderer.domElement);

    // Subtle background dot grid in 3D space
    const dotCount = 320;
    const dotPos = new Float32Array(dotCount * 3);
    for (let i = 0; i < dotCount; i++) {
      dotPos[i * 3] = (Math.random() - 0.5) * WORLD_W;
      dotPos[i * 3 + 1] = (Math.random() - 0.5) * WORLD_H;
      dotPos[i * 3 + 2] = -0.8;
    }
    const dotGeo = new THREE.BufferGeometry();
    dotGeo.setAttribute('position', new THREE.BufferAttribute(dotPos, 3));
    const dotMat = new THREE.PointsMaterial({
      color: 0x3a4a48,
      size: 0.045,
      transparent: true,
      opacity: 0.45,
    });
    const gridDots = new THREE.Points(dotGeo, dotMat);
    scene.add(gridDots);

    // Build all artwork meshes across the 8 client clusters
    type MeshEntry = {
      mesh: THREE.Mesh;
      mat: THREE.ShaderMaterial;
      cluster: ClientCluster;
      artwork: ArtworkItem;
      baseX: number;
      baseY: number;
    };

    const entries: MeshEntry[] = [];
    const textures: THREE.CanvasTexture[] = [];
    const geometries: THREE.BufferGeometry[] = [];

    clusters.forEach((cluster) => {
      cluster.artworks.forEach((artwork) => {
        const canvas = document.createElement('canvas');
        canvas.width = 960;
        canvas.height = 680;
        const ctx = canvas.getContext('2d');
        if (ctx) drawArtworkToCanvas(ctx, 960, 680, cluster, artwork);

        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        textures.push(tex);

        const geo = new THREE.PlaneGeometry(artwork.width, artwork.height, 18, 14);
        geometries.push(geo);

        const mat = new THREE.ShaderMaterial({
          vertexShader: ARTWORK_VERTEX_SHADER,
          fragmentShader: ARTWORK_FRAGMENT_SHADER,
          uniforms: {
            uTexture: { value: tex },
            uDragVel: { value: new THREE.Vector2(0, 0) },
            uHover: { value: 0 },
            uDim: { value: 1 },
          },
        });

        const mesh = new THREE.Mesh(geo, mat);
        const baseX = cluster.clusterX + artwork.offsetX;
        const baseY = cluster.clusterY + artwork.offsetY;
        mesh.position.set(baseX, baseY, 0);
        mesh.userData = { cluster, artwork };
        scene.add(mesh);

        entries.push({ mesh, mat, cluster, artwork, baseX, baseY });
      });
    });

    const meshes = entries.map((e) => e.mesh);
    const pointer = new THREE.Vector2(0, 0);
    const raycaster = new THREE.Raycaster();
    const drag = { active: false, startX: 0, startY: 0, moved: false, vx: 0, vy: 0 };
    let hoveredMesh: THREE.Mesh | null = null;
    let lastNearestId = '';

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      gsap.killTweensOf(cameraStateRef.current);
      cameraStateRef.current.targetX += e.deltaX * 0.008;
      cameraStateRef.current.targetY -= e.deltaY * 0.008;
    };

    const onPointerDown = (e: PointerEvent) => {
      drag.active = true;
      drag.startX = e.clientX;
      drag.startY = e.clientY;
      drag.moved = false;
      drag.vx = 0;
      drag.vy = 0;
      gsap.killTweensOf(cameraStateRef.current);
      renderer.domElement.style.cursor = 'grabbing';
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);

      if (drag.active) {
        const dx = e.clientX - drag.startX;
        const dy = e.clientY - drag.startY;
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) drag.moved = true;

        const panScale = width < 640 ? 0.015 : 0.011;
        cameraStateRef.current.targetX -= dx * panScale;
        cameraStateRef.current.targetY += dy * panScale;
        drag.vx = -dx * panScale;
        drag.vy = dy * panScale;

        drag.startX = e.clientX;
        drag.startY = e.clientY;
      }
    };

    const onPointerUp = () => {
      if (!drag.active) return;
      drag.active = false;
      renderer.domElement.style.cursor = hoveredMesh ? 'pointer' : 'grab';

      if (drag.moved) {
        // Inertia flick
        if (!reducedMotion) {
          gsap.to(cameraStateRef.current, {
            targetX: cameraStateRef.current.targetX + drag.vx * 10,
            targetY: cameraStateRef.current.targetY + drag.vy * 10,
            duration: 0.75,
            ease: 'power3.out',
          });
        }
        return;
      }

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(meshes, false);
      if (hits.length > 0) {
        const hit = hits[0].object as THREE.Mesh;
        const { cluster, artwork } = hit.userData as { cluster: ClientCluster; artwork: ArtworkItem };
        // Smoothly center the clicked cluster and open its Specimen Drawer
        const dx = wrapCoord(cluster.clusterX - cameraStateRef.current.currentX, WORLD_W);
        const dy = wrapCoord(cluster.clusterY - cameraStateRef.current.currentY, WORLD_H);
        gsap.to(cameraStateRef.current, {
          targetX: cameraStateRef.current.currentX + dx,
          targetY: cameraStateRef.current.currentY + dy,
          duration: 0.85,
          ease: 'power3.out',
        });
        onSelectRef.current(cluster, artwork);
      }
    };

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.position.z = w < 640 ? 9.5 : 7.6;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const dom = renderer.domElement;
    dom.style.cursor = 'grab';
    dom.addEventListener('wheel', onWheel, { passive: false });
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let frame = 0;

    const animate = () => {
      const camState = cameraStateRef.current;
      const prevX = camState.currentX;
      const prevY = camState.currentY;

      const lerpFactor = reducedMotion ? 0.35 : 0.095;
      camState.currentX += (camState.targetX - camState.currentX) * lerpFactor;
      camState.currentY += (camState.targetY - camState.currentY) * lerpFactor;

      const velX = camState.currentX - prevX;
      const velY = camState.currentY - prevY;

      // Wrap dot grid subtly around camera
      gridDots.position.x = -wrapCoord(camState.currentX, 2);
      gridDots.position.y = -wrapCoord(camState.currentY, 2);

      // Raycast hover
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(meshes, false);
      hoveredMesh = hits.length > 0 ? (hits[0].object as THREE.Mesh) : null;
      if (!drag.active) {
        dom.style.cursor = hoveredMesh ? 'pointer' : 'grab';
      }

      // Position every artwork relative to camera with infinite 2D wrapping
      entries.forEach((entry) => {
        const wx = wrapCoord(entry.baseX - camState.currentX, WORLD_W);
        const wy = wrapCoord(entry.baseY - camState.currentY, WORLD_H);
        entry.mesh.position.set(wx, wy, 0);

        const isHover = hoveredMesh === entry.mesh ? 1 : 0;
        entry.mat.uniforms.uHover.value += (isHover - entry.mat.uniforms.uHover.value) * 0.14;
        if (!reducedMotion) {
          entry.mat.uniforms.uDragVel.value.set(velX, velY);
        } else {
          entry.mat.uniforms.uDragVel.value.set(0, 0);
        }
      });

      // Find nearest cluster to center for HUD highlight
      let nearest = clusters[0];
      let bestDist = Infinity;
      for (const c of clusters) {
        const dx = wrapCoord(c.clusterX - camState.currentX, WORLD_W);
        const dy = wrapCoord(c.clusterY - camState.currentY, WORLD_H);
        const d = dx * dx + dy * dy;
        if (d < bestDist) {
          bestDist = d;
          nearest = c;
        }
      }
      if (nearest && nearest.id !== lastNearestId) {
        lastNearestId = nearest.id;
        onNearestRef.current(nearest);
      }

      if (frame % 4 === 0) {
        onCoordsRef.current(Math.round(camState.currentX * 10), Math.round(camState.currentY * 10));
      }
      frame += 1;

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);

      dotGeo.dispose();
      dotMat.dispose();
      geometries.forEach((g) => g.dispose());
      textures.forEach((t) => t.dispose());
      entries.forEach((e) => e.mat.dispose());
      renderer.dispose();
      if (dom.parentNode === container) container.removeChild(dom);
    };
  }, [clusters, cameraStateRef]);

  return <div ref={containerRef} className="fixed inset-0 z-10" />;
}
