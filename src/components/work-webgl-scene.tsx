'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { getProject, types } from '@theatre/core';
import type { Project } from '@/lib/projects';

type WorkWebGLSceneProps = {
  projects: Project[];
  scrollStateRef: React.MutableRefObject<{ target: number; current: number; velocity: number }>;
  onActiveChange: (index: number) => void;
  onSelectProject: (project: Project) => void;
  onHoverCardChange?: (hovering: boolean) => void;
};

let cachedTheatreProject: ReturnType<typeof getProject> | null = null;
function getWorkTheatreProject() {
  if (!cachedTheatreProject) {
    cachedTheatreProject = getProject('ActiveTheoryWork');
  }
  return cachedTheatreProject;
}

function createProjectTexture(project: Project, seedIndex: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  grad.addColorStop(0, project.bgColors[0]);
  grad.addColorStop(0.55, project.bgColors[1]);
  grad.addColorStop(1, project.bgColors[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const washCoords = [
    [0.24, 0.3, 240, project.strokeColors[0], 0.36],
    [0.74, 0.28, 220, project.strokeColors[2], 0.3],
    [0.52, 0.72, 270, project.strokeColors[1], 0.34],
    [0.18, 0.78, 180, project.strokeColors[2], 0.24],
  ] as const;

  for (const [cx, cy, r, color, alpha] of washCoords) {
    const rg = ctx.createRadialGradient(
      cx * canvas.width,
      cy * canvas.height,
      10,
      cx * canvas.width,
      cy * canvas.height,
      r
    );
    rg.addColorStop(0, color);
    rg.addColorStop(1, 'transparent');
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  }

  // Expressive painterly strokes or atmospheric landscape
  ctx.save();
  if (project.id === 'secret-sky') {
    ctx.fillStyle = 'rgba(28, 46, 40, 0.45)';
    ctx.beginPath();
    ctx.moveTo(0, 420);
    ctx.quadraticCurveTo(260, 320, 560, 390);
    ctx.quadraticCurveTo(820, 440, 1024, 340);
    ctx.lineTo(1024, 640);
    ctx.lineTo(0, 640);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(25, 38, 34, 0.55)';
    ctx.beginPath();
    ctx.ellipse(260, 130, 80, 26, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(18, 28, 25, 0.65)';
    for (let i = 0; i < 42; i++) {
      const px = 220 + ((i * 193) % 720);
      const py = 260 + ((i * 89) % 280);
      ctx.fillRect(px, py, 3, 9);
    }
  } else {
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.45;
    ctx.strokeStyle = project.strokeColors[0];
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.moveTo(410 + (seedIndex % 3) * 20, 35);
    ctx.bezierCurveTo(445, 210, 560, 120, 595, 265);
    ctx.stroke();

    ctx.strokeStyle = project.strokeColors[1];
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(460, 540, 130, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(625, 550, 95, Math.PI * 1.0, Math.PI * 2.0);
    ctx.stroke();

    ctx.strokeStyle = project.strokeColors[2];
    ctx.lineWidth = 4;
    ctx.globalAlpha = 0.26;
    ctx.beginPath();
    ctx.arc(512, 320, 195, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.085;
  for (let i = 0; i < 2200; i++) {
    const x = (i * 73 + seedIndex * 197) % 1024;
    const y = (i * 139 + seedIndex * 83) % 640;
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#000000';
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.restore();

  const vig = ctx.createRadialGradient(512, 320, 120, 512, 320, 580);
  vig.addColorStop(0, 'rgba(0,0,0,0.04)');
  vig.addColorStop(1, 'rgba(0,0,0,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(244, 248, 246, 0.9)';
  ctx.font = '500 22px "Space Grotesk", sans-serif';
  ctx.fillText(project.client, canvas.width / 2, canvas.height / 2 - 58);

  const lines = project.title.split('\n');
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(200, 248, 242, 0.35)';
  ctx.shadowBlur = 24;
  ctx.font =
    lines.length > 1
      ? '400 66px "Space Grotesk", sans-serif'
      : '400 84px "Space Grotesk", sans-serif';

  const lineHeight = 76;
  const startY = canvas.height / 2 + 12 - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, idx) => {
    ctx.fillText(line, canvas.width / 2, startY + idx * lineHeight);
  });
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createRoundedCardBevelGeometry(w: number, h: number, r: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 4,
    curveSegments: 16,
  });
  geo.center();
  return geo;
}

const CARD_VERTEX_SHADER = `
  varying vec2 vUv;
  uniform float uBend;
  uniform float uHover;
  uniform float uScrollVel;
  uniform float uAngle;
  uniform float uTime;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float normX = (uv.x - 0.5) * 2.0;
    float normY = (uv.y - 0.5) * 2.0;

    // Cylindrical curve wrapping around the central spine
    pos.z -= (normX * normX) * uBend;

    // Dynamic card morph during scroll & orbital rotation
    float twist = uScrollVel * 1.45;
    pos.z += sin(normX * 2.2 + uAngle) * twist * 0.42;
    pos.y += normX * sin(uAngle * 0.8) * 0.14 + sin(normX * 3.0 + uTime * 1.4) * abs(uScrollVel) * 0.35;
    pos.x += normY * twist * 0.18;

    // Hover lift
    pos.z += uHover * 0.18;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const CARD_FRAGMENT_SHADER = `
  varying vec2 vUv;
  uniform sampler2D uTexture;
  uniform float uOpacity;
  uniform float uChromatic;
  uniform float uDim;
  uniform float uHover;
  uniform float uTime;
  uniform float uAngleSmear;

  float sdRoundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main() {
    vec2 centered = vUv - 0.5;
    vec2 aspectPos = vec2(centered.x * 1.6, centered.y);
    float dist = sdRoundedBox(aspectPos, vec2(0.8, 0.5), 0.075);

    if (dist > 0.002) discard;

    // Horizontal slit-scan RGB chromatic smear only on side cards & during fast scroll
    float centerBand = exp(-pow((vUv.y - 0.48) * 3.4, 2.0));
    float sideSmear = uAngleSmear * (0.008 + 0.036 * centerBand);
    float shift = uChromatic * 0.004 + uHover * 0.0015 + sideSmear;
    vec2 dir = vec2(1.0, centered.y * 0.06);

    float r = texture2D(uTexture, clamp(vUv + dir * shift, 0.002, 0.998)).r;
    float g = texture2D(uTexture, vUv).g;
    float b = texture2D(uTexture, clamp(vUv - dir * shift, 0.002, 0.998)).b;
    vec3 texColor = vec3(r, g, b);

    float grain = (hash(vUv * 400.0 + fract(uTime * 0.2)) - 0.5) * 0.065;
    texColor += grain;
    texColor *= uDim;

    // Subtle realistic glass specular sheen & thin bevel edge (not neon)
    float diagSheen = smoothstep(0.4, -0.4, centered.x + centered.y * 0.6) * 0.08;
    texColor += vec3(0.85, 0.92, 0.9) * diagSheen;

    float rim = smoothstep(-0.012, 0.0, dist);
    vec3 rimColor = mix(vec3(0.32, 0.42, 0.40), vec3(0.45, 0.72, 0.68), uHover);
    texColor = mix(texColor, rimColor, rim * (0.32 + uHover * 0.25));

    float edgeMask = 1.0 - smoothstep(-0.004, 0.002, dist);
    float alpha = edgeMask * 0.96 * uOpacity;

    gl_FragColor = vec4(texColor, alpha);
  }
`;

// Full-screen post-processing liquid cursor distortion shader
const LIQUID_POST_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const LIQUID_POST_FRAGMENT = `
  varying vec2 vUv;
  uniform sampler2D uSceneTex;
  uniform float uTime;
  uniform float uAspect;
  uniform float uLiquidStrength;
  uniform vec4 uWake[14];

  void main() {
    vec2 totalDisp = vec2(0.0);
    float energy = 0.0;

    for (int i = 0; i < 14; i++) {
      vec2 wakePos = uWake[i].xy;
      vec2 wakeVel = uWake[i].zw;
      float speed = length(wakeVel);
      if (speed < 0.0001) continue;

      vec2 diff = vUv - wakePos;
      diff.x *= uAspect;
      float d = length(diff);

      float ageFade = 1.0 - (float(i) / 14.0);
      float falloff = exp(-d * 9.5) * ageFade;

      // Fluid curl + ripple wave across the entire screen
      vec2 radial = normalize(diff + 0.0001);
      float wave = sin(d * 26.0 - uTime * 7.5 + float(i) * 0.4);
      vec2 swirl = vec2(-radial.y, radial.x) * wave * 0.35;

      totalDisp += (wakeVel * 1.85 + radial * wave * 0.012 + swirl * 0.01) * falloff * uLiquidStrength;
      energy += falloff * speed;
    }

    vec2 uvR = clamp(vUv + totalDisp * 1.25, 0.001, 0.999);
    vec2 uvG = clamp(vUv + totalDisp * 0.9, 0.001, 0.999);
    vec2 uvB = clamp(vUv + totalDisp * 0.55, 0.001, 0.999);

    float r = texture2D(uSceneTex, uvR).r;
    float g = texture2D(uSceneTex, uvG).g;
    float b = texture2D(uSceneTex, uvB).b;
    float a = texture2D(uSceneTex, uvG).a;

    vec3 col = vec3(r, g, b);

    // Subtle iridescent liquid sheen along the cursor wake
    vec3 sheen = mix(vec3(0.14, 0.9, 0.8), vec3(0.75, 0.38, 0.96), 0.5 + 0.5 * sin(uTime * 2.0));
    col += sheen * clamp(energy * 2.2, 0.0, 0.14);

    gl_FragColor = vec4(col, a);
  }
`;

export default function WorkWebGLScene({
  projects,
  scrollStateRef,
  onActiveChange,
  onSelectProject,
  onHoverCardChange,
}: WorkWebGLSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onActiveChangeRef = useRef(onActiveChange);
  const onSelectProjectRef = useRef(onSelectProject);
  const onHoverCardChangeRef = useRef(onHoverCardChange);

  useEffect(() => {
    onActiveChangeRef.current = onActiveChange;
    onSelectProjectRef.current = onSelectProject;
    onHoverCardChangeRef.current = onHoverCardChange;
  }, [onActiveChange, onSelectProject, onHoverCardChange]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const theatreProject = getWorkTheatreProject();
    const workSheet = theatreProject.sheet('WorkStage');

    const rigState = {
      fov: 42,
      camZ: width < 640 ? 11.2 : 8.2,
      tiltX: 0.02,
      radius: 4.75,
      pitch: 1.25,
      curveBend: 0.2,
      cardTilt: 1.35,
      liquidStrength: 1.35,
      chromaticBoost: 0.04,
    };

    const cameraObj = workSheet.object('CameraRig', {
      fov: types.number(42, { range: [30, 60] }),
      z: types.number(8.2, { range: [5.5, 14] }),
      tiltX: types.number(0.02, { range: [-0.2, 0.2] }),
    });
    const helixObj = workSheet.object('HelixRig', {
      radius: types.number(4.75, { range: [3, 6.5] }),
      pitch: types.number(1.25, { range: [0.5, 2.5] }),
      curveBend: types.number(0.2, { range: [0, 0.5] }),
      cardTilt: types.number(1.35, { range: [0.4, 1.8] }),
    });
    const liquidObj = workSheet.object('LiquidCursor', {
      rippleStrength: types.number(1.35, { range: [0, 3] }),
      chromaticBoost: types.number(0.04, { range: [0, 1] }),
    });

    const unsubCam = cameraObj.onValuesChange((v) => {
      rigState.fov = v.fov;
      if (window.innerWidth >= 640) rigState.camZ = v.z;
      rigState.tiltX = v.tiltX;
    });
    const unsubHelix = helixObj.onValuesChange((v) => {
      rigState.radius = v.radius;
      rigState.pitch = v.pitch;
      rigState.curveBend = v.curveBend;
      rigState.cardTilt = v.cardTilt;
    });
    const unsubLiquid = liquidObj.onValuesChange((v) => {
      rigState.liquidStrength = v.rippleStrength;
      rigState.chromaticBoost = v.chromaticBoost;
    });

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(rigState.fov, width / height, 0.1, 100);
    camera.position.set(0, 0, rigState.camZ);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    renderer.domElement.className = 'block h-full w-full';
    container.appendChild(renderer.domElement);

    // Offscreen render target for full-screen liquid cursor post-processing
    const renderTarget = new THREE.WebGLRenderTarget(width * dpr, height * dpr, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
    });

    const wakeArray = Array.from({ length: 14 }, () => new THREE.Vector4(0.5, 0.5, 0, 0));
    const postScene = new THREE.Scene();
    const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const postGeo = new THREE.PlaneGeometry(2, 2);
    const postMat = new THREE.ShaderMaterial({
      vertexShader: LIQUID_POST_VERTEX,
      fragmentShader: LIQUID_POST_FRAGMENT,
      uniforms: {
        uSceneTex: { value: renderTarget.texture },
        uTime: { value: 0 },
        uAspect: { value: width / height },
        uLiquidStrength: { value: rigState.liquidStrength },
        uWake: { value: wakeArray },
      },
      transparent: true,
    });
    postScene.add(new THREE.Mesh(postGeo, postMat));

    // 1. Curved Helical / Circular Morphing Project Cards (matched to reference website card proportions)
    const cardGroup = new THREE.Group();
    scene.add(cardGroup);

    const cardGeo = new THREE.PlaneGeometry(4.6, 2.86, 28, 18);
    const bevelGeo = createRoundedCardBevelGeometry(4.64, 2.9, 0.2);
    const bevelMat = new THREE.MeshBasicMaterial({
      color: 0x263230,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const cardTextures: THREE.CanvasTexture[] = [];
    const cardMaterials: THREE.ShaderMaterial[] = [];
    const cardMeshes: THREE.Mesh[] = [];

    projects.forEach((project, idx) => {
      const tex = createProjectTexture(project, idx);
      cardTextures.push(tex);

      const mat = new THREE.ShaderMaterial({
        vertexShader: CARD_VERTEX_SHADER,
        fragmentShader: CARD_FRAGMENT_SHADER,
        uniforms: {
          uTexture: { value: tex },
          uBend: { value: rigState.curveBend },
          uHover: { value: 0 },
          uOpacity: { value: 1 },
          uChromatic: { value: rigState.chromaticBoost },
          uDim: { value: 1 },
          uTime: { value: 0 },
          uScrollVel: { value: 0 },
          uAngle: { value: 0 },
          uAngleSmear: { value: 0 },
        },
        transparent: true,
        side: THREE.DoubleSide,
      });
      cardMaterials.push(mat);

      const mesh = new THREE.Mesh(cardGeo, mat);
      const bevelRim = new THREE.Mesh(bevelGeo, bevelMat);
      bevelRim.position.z = -0.055;
      mesh.add(bevelRim);

      mesh.userData = { index: idx, project };
      cardMeshes.push(mesh);
      cardGroup.add(mesh);
    });

    // Interaction state
    const pointer = new THREE.Vector2(0, 0);
    const smoothPointer = new THREE.Vector2(0, 0);
    const prevSmoothPointer = new THREE.Vector2(0, 0);
    const pointerVel = new THREE.Vector2(0, 0);
    const raycaster = new THREE.Raycaster();
    let hoveredIndex = -1;
    let lastHoveredState = false;
    let lastReportedIndex = -1;
    let snapTimer: ReturnType<typeof setTimeout> | null = null;

    const drag = { active: false, startX: 0, startY: 0, moved: false };

    const snapScroll = () => {
      if (snapTimer) clearTimeout(snapTimer);
      snapTimer = setTimeout(() => {
        gsap.to(scrollStateRef.current, {
          target: Math.round(scrollStateRef.current.target),
          duration: 0.78,
          ease: 'power3.out',
        });
      }, 240);
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      gsap.killTweensOf(scrollStateRef.current);
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      scrollStateRef.current.target += delta * 0.0028;
      snapScroll();
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);

      if (drag.active) {
        const dx = e.clientX - drag.startX;
        const dy = e.clientY - drag.startY;
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) drag.moved = true;
        scrollStateRef.current.target -= dx * 0.0042 + dy * 0.0022;
        drag.startX = e.clientX;
        drag.startY = e.clientY;
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      drag.active = true;
      drag.startX = e.clientX;
      drag.startY = e.clientY;
      drag.moved = false;
      gsap.killTweensOf(scrollStateRef.current);
    };

    const onPointerUp = () => {
      if (!drag.active) return;
      drag.active = false;
      if (drag.moved) {
        snapScroll();
        return;
      }

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(cardMeshes, false);
      if (hits.length > 0) {
        const hitMesh = hits[0].object as THREE.Mesh;
        const idx = hitMesh.userData.index as number;
        const proj = hitMesh.userData.project as Project;
        const count = projects.length;
        const currentWrapped = ((Math.round(scrollStateRef.current.current) % count) + count) % count;

        if (idx === currentWrapped) {
          onSelectProjectRef.current(proj);
        } else {
          let delta = idx - currentWrapped;
          if (delta > count / 2) delta -= count;
          if (delta < -count / 2) delta += count;
          gsap.to(scrollStateRef.current, {
            target: Math.round(scrollStateRef.current.current) + delta,
            duration: 0.85,
            ease: 'power3.out',
          });
        }
      }
    };

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      camera.aspect = w / h;
      rigState.camZ = w < 640 ? 11.2 : 8.2;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(nextDpr);
      renderer.setSize(w, h);
      renderTarget.setSize(w * nextDpr, h * nextDpr);
      postMat.uniforms.uAspect.value = w / h;
    };
    onResize();

    const dom = renderer.domElement;
    dom.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('resize', onResize);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      const elapsed = clock.getElapsedTime();
      const state = scrollStateRef.current;

      const prev = state.current;
      state.current += (state.target - state.current) * 0.085;
      state.velocity = state.current - prev;

      prevSmoothPointer.copy(smoothPointer);
      smoothPointer.lerp(pointer, 0.14);
      pointerVel.subVectors(smoothPointer, prevSmoothPointer);

      // Update full-screen liquid wake ring buffer
      for (let i = wakeArray.length - 1; i > 0; i--) {
        wakeArray[i].copy(wakeArray[i - 1]);
        wakeArray[i].z *= 0.92;
        wakeArray[i].w *= 0.92;
      }
      wakeArray[0].set(
        smoothPointer.x * 0.5 + 0.5,
        smoothPointer.y * 0.5 + 0.5,
        pointerVel.x * 0.5,
        pointerVel.y * 0.5
      );

      camera.fov = rigState.fov;
      camera.position.z = rigState.camZ;
      camera.position.x = smoothPointer.x * 0.42;
      camera.position.y = smoothPointer.y * 0.28 + rigState.tiltX;
      camera.lookAt(0, 0, -1.2);
      camera.updateProjectionMatrix();

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(cardMeshes, false);
      hoveredIndex = hits.length > 0 ? (hits[0].object.userData.index as number) : -1;
      const isHovering = hoveredIndex !== -1;
      if (isHovering !== lastHoveredState) {
        lastHoveredState = isHovering;
        onHoverCardChangeRef.current?.(isHovering);
      }

      const count = projects.length;
      if (count > 0) {
        const normalized = ((Math.round(state.current) % count) + count) % count;
        if (normalized !== lastReportedIndex) {
          lastReportedIndex = normalized;
          onActiveChangeRef.current(normalized);
        }

        const stepAngle = 1.12;
        const radius = rigState.radius;

        cardMeshes.forEach((mesh, index) => {
          let delta = (((index - state.current) % count) + count) % count;
          if (delta > count / 2) delta -= count;

          // Exact Active Theory side-foreshortening & stacked back cards:
          // delta=±1 sits clear left/right (±4.28, ∓1.25, -1.7) at ±64°
          // delta=±2 peeks behind delta=±1 without flipping edge-on
          const angle = delta * stepAngle;
          const x = Math.sin(angle) * radius;
          const z = (Math.cos(angle) - 1) * 3.1;
          const y = -delta * rigState.pitch;

          mesh.position.set(x, y, z);
          mesh.rotation.y = -Math.sin(angle * 0.72) * rigState.cardTilt;
          mesh.rotation.x = Math.sin(angle) * 0.025 + state.velocity * 0.05;
          mesh.rotation.z = state.velocity * 0.06;

          const mat = cardMaterials[index];
          const isHovered = hoveredIndex === index ? 1 : 0;
          mat.uniforms.uHover.value += (isHovered - mat.uniforms.uHover.value) * 0.12;
          mat.uniforms.uBend.value = rigState.curveBend;
          mat.uniforms.uTime.value = elapsed;
          mat.uniforms.uScrollVel.value = state.velocity;
          mat.uniforms.uAngle.value = angle;
          mat.uniforms.uAngleSmear.value = Math.max(0, Math.abs(delta) - 0.15) * 0.95;
          mat.uniforms.uChromatic.value =
            rigState.chromaticBoost + Math.min(1.2, Math.abs(state.velocity) * 10);

          const frontness = Math.max(0, 1 - Math.abs(delta) * 0.26);
          mat.uniforms.uDim.value = 0.55 + frontness * 0.45;
          mat.uniforms.uOpacity.value = Math.max(0.0, Math.min(1, 1.0 - Math.max(0, Math.abs(delta) - 2.0) * 0.6));

          const scale = 0.8 + frontness * 0.2 + mat.uniforms.uHover.value * 0.03;
          mesh.scale.setScalar(scale);
        });
      }

      // Pass 1: Render 3D scene to offscreen WebGLRenderTarget
      renderer.setRenderTarget(renderTarget);
      renderer.clear();
      renderer.render(scene, camera);

      // Pass 2: Composite through full-screen liquid cursor shader
      postMat.uniforms.uTime.value = elapsed;
      postMat.uniforms.uLiquidStrength.value = rigState.liquidStrength;
      renderer.setRenderTarget(null);
      renderer.render(postScene, postCamera);

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      if (snapTimer) clearTimeout(snapTimer);
      unsubCam();
      unsubHelix();
      unsubLiquid();
      dom.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);

      renderTarget.dispose();
      postGeo.dispose();
      postMat.dispose();
      cardGeo.dispose();
      bevelGeo.dispose();
      bevelMat.dispose();
      cardTextures.forEach((t) => t.dispose());
      cardMaterials.forEach((m) => m.dispose());
      renderer.dispose();
      if (dom.parentNode === container) container.removeChild(dom);
    };
  }, [projects, scrollStateRef]);

  return <div ref={containerRef} className="fixed inset-0 z-10" />;
}
