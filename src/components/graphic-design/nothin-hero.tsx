'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import * as THREE from 'three';
import RevealText from '@/components/common/reveal-text';

type MaterialStyle = 'gold-balloon' | 'donut' | 'chrome' | 'purple-foil' | 'cloud';
const MATERIAL_STYLES: MaterialStyle[] = [
  'gold-balloon',
  'donut',
  'chrome',
  'purple-foil',
  'cloud',
];

const WORDMARK_FONT = '"Unbounded", "Arial Black", sans-serif';
const WORDMARK_SCALE_Y = 1.24;

// One layout for both the WebGL texture and the DOM intro wordmark, so the hand-off
// between them is invisible (same size, spacing and position).
function wordmarkLayout(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const refSize = 200;
  ctx.font = `900 ${refSize}px ${WORDMARK_FONT}`;
  const measured = ctx.measureText('GRAPHIC').width || refSize * 4.8;
  const isDesktop = typeof window !== 'undefined' ? window.innerWidth >= 1024 : w >= 1024;
  const maxWidth = isDesktop ? w * 0.78 : w * 0.9;
  const fontSize = Math.round((maxWidth / measured) * refSize);
  const lineOffsetY = fontSize * 0.52;
  const tabIndent = isDesktop ? w * 0.1 : 0;
  return {
    fontSize,
    lines: [
      { text: 'GRAPHIC', x: w / 2 - (isDesktop ? w * 0.04 : 0), y: h * 0.565 - lineOffsetY - 1.5 },
      { text: 'DESIGN', x: w / 2 + tabIndent, y: h * 0.565 + lineOffsetY + 1.5 },
    ],
  };
}

function drawNothinWordmark(ctx: CanvasRenderingContext2D, w: number, h: number, color: string | CanvasGradient) {
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  const { fontSize, lines } = wordmarkLayout(ctx, w, h);
  ctx.font = `900 ${fontSize}px ${WORDMARK_FONT}`;
  for (const l of lines) {
    ctx.save();
    ctx.translate(l.x, l.y);
    ctx.scale(1, WORDMARK_SCALE_Y);
    ctx.fillText(l.text, 0, 0);
    ctx.restore();
  }
}

type DomWordmark = { fontSize: number; lineHeight: number; lines: { text: string; x: number; y: number }[]; mid: number };

// Screen-space layout for the DOM wordmark, measured once the display font is loaded.
// `mid` is the offset from the text box's top to the canvas "middle" baseline.
function measureDomWordmark(w: number, h: number): DomWordmark | null {
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return null;
  const { fontSize, lines } = wordmarkLayout(ctx, w, h);
  ctx.font = `900 ${fontSize}px ${WORDMARK_FONT}`;
  ctx.textBaseline = 'alphabetic';
  const m = ctx.measureText('GRAPHIC');
  const asc = m.fontBoundingBoxAscent ?? fontSize * 0.9;
  const desc = m.fontBoundingBoxDescent ?? fontSize * 0.25;
  ctx.textBaseline = 'middle';
  const toMiddle = ctx.measureText('GRAPHIC').alphabeticBaseline ?? 0; // alphabetic baseline relative to the middle line
  // With line-height = asc + desc, the alphabetic baseline sits `asc` below the box top.
  const mid = asc + toMiddle;
  return { fontSize, lineHeight: asc + desc, lines, mid: Number.isFinite(mid) ? mid : (asc + desc) / 2 };
}

function createBaseTextTexture(w: number, h: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  // Official hero fade: pale blue -> peach
  const bg = ctx.createLinearGradient(0, 0, w, 0);
  bg.addColorStop(0, '#E7F5FD');
  bg.addColorStop(1, '#FCEBE0');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  // Letters use the same navy fade as the "Book a discovery call" button
  const ink = ctx.createLinearGradient(0, 0, w, 0);
  ink.addColorStop(0, '#19183A');
  ink.addColorStop(0.5, '#052D69');
  ink.addColorStop(1, '#16222A');
  drawNothinWordmark(ctx, w, h, ink);

  // No sRGB decode: the reveal shader writes colours straight out, so decoding here
  // would darken the gradient against the CSS one in the section below.
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

function createMaterialTextTexture(
  w: number,
  h: number,
  style: MaterialStyle
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = '#1B1B1B';
  ctx.fillRect(0, 0, w, h);

  const textCanvas = document.createElement('canvas');
  textCanvas.width = w;
  textCanvas.height = h;
  const tctx = textCanvas.getContext('2d');
  if (tctx) drawNothinWordmark(tctx, w, h, '#ffffff');

  const matCanvas = document.createElement('canvas');
  matCanvas.width = w;
  matCanvas.height = h;
  const mctx = matCanvas.getContext('2d');
  if (!mctx) return new THREE.CanvasTexture(canvas);

  let seed = 9001 + style.length * 137;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const scale = w / 1920;

  if (style === 'gold-balloon') {
    const g = mctx.createLinearGradient(0, h * 0.25, 0, h * 0.78);
    g.addColorStop(0, '#fff7dc');
    g.addColorStop(0.22, '#e2cba0');
    g.addColorStop(0.48, '#6e5b3b');
    g.addColorStop(0.68, '#f7e7c4');
    g.addColorStop(1, '#3b301e');
    mctx.fillStyle = g;
    mctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 200; i++) {
      const x = rand() * w;
      const y = h * 0.26 + rand() * h * 0.5;
      const len = (40 + rand() * 110) * scale;
      const ang = (rand() - 0.5) * 1.4;
      mctx.strokeStyle = i % 2 === 0 ? 'rgba(255,250,235,0.44)' : 'rgba(35,28,16,0.48)';
      mctx.lineWidth = (2 + rand() * 5) * scale;
      mctx.beginPath();
      mctx.moveTo(x, y);
      mctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      mctx.stroke();
    }
  } else if (style === 'donut') {
    const g = mctx.createLinearGradient(0, h * 0.28, 0, h * 0.76);
    g.addColorStop(0, '#ff9aa2');
    g.addColorStop(0.42, '#e8616c');
    g.addColorStop(0.85, '#b83c48');
    g.addColorStop(1, '#d6a16c');
    mctx.fillStyle = g;
    mctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 140; i++) {
      const cx = rand() * w;
      const cy = h * 0.28 + rand() * h * 0.46;
      const r = (18 + rand() * 34) * scale;
      const rg = mctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 1, cx, cy, r);
      rg.addColorStop(0, 'rgba(255, 225, 228, 0.55)');
      rg.addColorStop(1, 'rgba(232, 97, 108, 0)');
      mctx.fillStyle = rg;
      mctx.beginPath();
      mctx.arc(cx, cy, r, 0, Math.PI * 2);
      mctx.fill();
    }

    const sprinkleColors = ['#fff5d6', '#ffd166', '#ef476f', '#06d6a0', '#ffffff'];
    for (let i = 0; i < 650; i++) {
      const sx = rand() * w;
      const sy = h * 0.28 + rand() * h * 0.46;
      mctx.save();
      mctx.translate(sx, sy);
      mctx.rotate(rand() * Math.PI);
      mctx.fillStyle = sprinkleColors[i % sprinkleColors.length];
      mctx.fillRect(-5 * scale, -2 * scale, 10 * scale, 4 * scale);
      mctx.restore();
    }
  } else if (style === 'chrome') {
    const g = mctx.createLinearGradient(0, h * 0.26, 0, h * 0.76);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.24, '#9aa2ab');
    g.addColorStop(0.46, '#14171c');
    g.addColorStop(0.56, '#f4f7fa');
    g.addColorStop(0.78, '#4a525c');
    g.addColorStop(1, '#d8dee6');
    mctx.fillStyle = g;
    mctx.fillRect(0, 0, w, h);
  } else if (style === 'purple-foil') {
    const g = mctx.createLinearGradient(0, h * 0.25, w, h * 0.75);
    // Brand-blue foil: logo blues #0070B8 / #052D69
    g.addColorStop(0, '#5fb3e6');
    g.addColorStop(0.32, '#052d69');
    g.addColorStop(0.58, '#bfe3f8');
    g.addColorStop(0.82, '#19183a');
    g.addColorStop(1, '#0070b8');
    mctx.fillStyle = g;
    mctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 260; i++) {
      const x = rand() * w;
      const y = h * 0.26 + rand() * h * 0.5;
      const len = (35 + rand() * 100) * scale;
      const ang = (rand() - 0.5) * 1.8;
      mctx.strokeStyle = i % 2 === 0 ? 'rgba(231, 245, 253, 0.55)' : 'rgba(25, 24, 58, 0.6)';
      mctx.lineWidth = (2 + rand() * 5) * scale;
      mctx.beginPath();
      mctx.moveTo(x, y);
      mctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      mctx.stroke();
    }
  } else {
    mctx.fillStyle = '#dcd7ce';
    mctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 950; i++) {
      const cx = rand() * w;
      const cy = h * 0.28 + rand() * h * 0.46;
      const r = (18 + rand() * 34) * scale;
      const rg = mctx.createRadialGradient(cx - r * 0.22, cy - r * 0.26, 2, cx, cy, r);
      rg.addColorStop(0, 'rgba(255,255,255,0.98)');
      rg.addColorStop(0.6, 'rgba(230,225,216,0.85)');
      rg.addColorStop(1, 'rgba(130,124,114,0)');
      mctx.fillStyle = rg;
      mctx.beginPath();
      mctx.arc(cx, cy, r, 0, Math.PI * 2);
      mctx.fill();
    }
  }

  mctx.globalCompositeOperation = 'destination-in';
  mctx.drawImage(textCanvas, 0, 0);
  ctx.drawImage(matCanvas, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

// Exact shaders & settings from reference code (sA, j1, J1, Q1, eA, tA, nA, iA, rA)
const FLUID_SETTINGS = {
  simResolution: 256,
  dyeResolution: 512,
  velocityDissipation: 0.965,
  dyeDissipation: 0.986,
  pressureIterations: 20,
  curlStrength: 0,
  splatRadius: 0.00038,
  splatForce: 6500,
  revealSize: 4.5,
  edgeSoftness: 0.5,
  edgeWidth: 0.01,
};

const PASS_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ADVECT_FRAG = `precision highp float;
uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform vec2 uTexelSize;
uniform float uDt;
uniform float uDissipation;
varying vec2 vUv;

vec4 bilerp(sampler2D sam, vec2 uv, vec2 tsize) {
  vec2 st = uv / tsize - 0.5;
  vec2 iuv = floor(st);
  vec2 fuv = fract(st);
  vec4 a = texture2D(sam, (iuv + vec2(0.5, 0.5)) * tsize);
  vec4 b = texture2D(sam, (iuv + vec2(1.5, 0.5)) * tsize);
  vec4 c = texture2D(sam, (iuv + vec2(0.5, 1.5)) * tsize);
  vec4 d = texture2D(sam, (iuv + vec2(1.5, 1.5)) * tsize);
  return mix(mix(a, b, fuv.x), mix(c, d, fuv.x), fuv.y);
}

void main() {
  vec2 coord = vUv - uDt * texture2D(uVelocity, vUv).xy * uTexelSize;
  vec4 result = uDissipation * bilerp(uSource, coord, uTexelSize);
  gl_FragColor = result;
}`;

const SPLAT_FRAG = `precision highp float;
uniform sampler2D uTarget;
uniform float uAspectRatio;
uniform vec2 uPoint;
uniform vec3 uColor;
uniform float uRadius;
varying vec2 vUv;

void main() {
  vec2 p = vUv - uPoint;
  p.x *= uAspectRatio;
  vec3 splat = exp(-dot(p, p) / uRadius) * uColor;
  vec3 base = texture2D(uTarget, vUv).xyz;
  gl_FragColor = vec4(base + splat, 1.0);
}`;

const CURL_FRAG = `precision highp float;
uniform sampler2D uVelocity;
uniform vec2 uTexelSize;
varying vec2 vUv;

void main() {
  float L = texture2D(uVelocity, vUv - vec2(uTexelSize.x, 0.0)).y;
  float R = texture2D(uVelocity, vUv + vec2(uTexelSize.x, 0.0)).y;
  float T = texture2D(uVelocity, vUv + vec2(0.0, uTexelSize.y)).x;
  float B = texture2D(uVelocity, vUv - vec2(0.0, uTexelSize.y)).x;
  float vorticity = R - L - T + B;
  gl_FragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
}`;

const VORTICITY_FRAG = `precision highp float;
uniform sampler2D uVelocity;
uniform sampler2D uCurl;
uniform vec2 uTexelSize;
uniform float uCurlStrength;
uniform float uDt;
varying vec2 vUv;

void main() {
  float L = texture2D(uCurl, vUv - vec2(uTexelSize.x, 0.0)).x;
  float R = texture2D(uCurl, vUv + vec2(uTexelSize.x, 0.0)).x;
  float T = texture2D(uCurl, vUv + vec2(0.0, uTexelSize.y)).x;
  float B = texture2D(uCurl, vUv - vec2(0.0, uTexelSize.y)).x;
  float C = texture2D(uCurl, vUv).x;

  vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
  float len = length(force) + 0.0001;
  force = force / len * uCurlStrength * C;

  vec2 velocity = texture2D(uVelocity, vUv).xy;
  velocity += force * uDt;
  gl_FragColor = vec4(velocity, 0.0, 1.0);
}`;

const DIVERGENCE_FRAG = `precision highp float;
uniform sampler2D uVelocity;
uniform vec2 uTexelSize;
varying vec2 vUv;

void main() {
  float L = texture2D(uVelocity, vUv - vec2(uTexelSize.x, 0.0)).x;
  float R = texture2D(uVelocity, vUv + vec2(uTexelSize.x, 0.0)).x;
  float T = texture2D(uVelocity, vUv + vec2(0.0, uTexelSize.y)).y;
  float B = texture2D(uVelocity, vUv - vec2(0.0, uTexelSize.y)).y;
  float div = 0.5 * (R - L + T - B);
  gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
}`;

const PRESSURE_FRAG = `precision highp float;
uniform sampler2D uPressure;
uniform sampler2D uDivergence;
uniform vec2 uTexelSize;
varying vec2 vUv;

void main() {
  float L = texture2D(uPressure, vUv - vec2(uTexelSize.x, 0.0)).x;
  float R = texture2D(uPressure, vUv + vec2(uTexelSize.x, 0.0)).x;
  float T = texture2D(uPressure, vUv + vec2(0.0, uTexelSize.y)).x;
  float B = texture2D(uPressure, vUv - vec2(0.0, uTexelSize.y)).x;
  float C = texture2D(uDivergence, vUv).x;
  float pressure = (L + R + B + T - C) * 0.25;
  gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
}`;

const GRADIENT_SUB_FRAG = `precision highp float;
uniform sampler2D uPressure;
uniform sampler2D uVelocity;
uniform vec2 uTexelSize;
varying vec2 vUv;

void main() {
  float L = texture2D(uPressure, vUv - vec2(uTexelSize.x, 0.0)).x;
  float R = texture2D(uPressure, vUv + vec2(uTexelSize.x, 0.0)).x;
  float T = texture2D(uPressure, vUv + vec2(0.0, uTexelSize.y)).x;
  float B = texture2D(uPressure, vUv - vec2(0.0, uTexelSize.y)).x;
  vec2 velocity = texture2D(uVelocity, vUv).xy;
  velocity -= vec2(R - L, T - B) * 0.5;
  gl_FragColor = vec4(velocity, 0.0, 1.0);
}`;

// Exact rA composite shader (clean ink-reveal mask without water refraction)
const MASK_REVEAL_FRAG = `precision highp float;
uniform sampler2D uBaseTexture;
uniform sampler2D uRevealTextureA;
uniform sampler2D uRevealTextureB;
uniform float uRevealMix;
uniform sampler2D uDye;

uniform float uRevealSize;
uniform float uEdgeSoftness;
uniform float uEdgeWidth;
varying vec2 vUv;

void main() {
  float dye = texture2D(uDye, vUv).r;
  vec2 texUv = clamp(vUv, 0.001, 0.999);

  vec4 baseColor = texture2D(uBaseTexture, texUv);
  vec4 revA = texture2D(uRevealTextureA, texUv);
  vec4 revB = texture2D(uRevealTextureB, texUv);
  vec4 revealColor = mix(revA, revB, uRevealMix);

  float raw = dye * uRevealSize;
  float mask = smoothstep(uEdgeSoftness, uEdgeSoftness + uEdgeWidth, raw);
  mask = clamp(mask, 0.0, 1.0);

  gl_FragColor = mix(baseColor, revealColor, mask);
}`;

type DoubleFBO = {
  read: THREE.WebGLRenderTarget;
  write: THREE.WebGLRenderTarget;
  swap: () => void;
  dispose: () => void;
};

function createRT(w: number, h: number, filter: THREE.MagnificationTextureFilter): THREE.WebGLRenderTarget {
  return new THREE.WebGLRenderTarget(w, h, {
    minFilter: filter,
    magFilter: filter,
    format: THREE.RGBAFormat,
    type: THREE.HalfFloatType,
    depthBuffer: false,
    stencilBuffer: false,
  });
}

function createDoubleFBO(w: number, h: number, filter: THREE.MagnificationTextureFilter): DoubleFBO {
  let read = createRT(w, h, filter);
  let write = createRT(w, h, filter);
  return {
    get read() {
      return read;
    },
    get write() {
      return write;
    },
    swap() {
      const tmp = read;
      read = write;
      write = tmp;
    },
    dispose() {
      read.dispose();
      write.dispose();
    },
  };
}

type NothinHeroProps = {
  children?: React.ReactNode;
  fluidPaused?: boolean;
};

export default function NothinHero({
  children,
  fluidPaused = false,
}: NothinHeroProps = {}) {
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const heroSectionRef = useRef<HTMLElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [fluidReady, setFluidReady] = useState(false);
  const [domMark, setDomMark] = useState<DomWordmark | null>(null);
  const heroBoxRef = useRef<HTMLDivElement>(null);

  // Lay out the intro wordmark exactly like the WebGL texture, after the font has loaded
  useEffect(() => {
    let alive = true;
    const measure = () => {
      const el = heroBoxRef.current;
      const w = el?.clientWidth || window.innerWidth;
      const h = el?.clientHeight || window.innerHeight;
      const m = measureDomWordmark(w, h);
      if (alive && m) setDomMark(m);
    };
    const fontsReady = document.fonts
      ? Promise.race([document.fonts.load(`900 200px ${WORDMARK_FONT}`).then(() => document.fonts.ready), new Promise((r) => setTimeout(r, 2500))])
      : Promise.resolve();
    fontsReady.then(measure);
    let lastW = window.innerWidth;
    const onResize = () => {
      if (window.innerWidth === lastW) return;
      lastW = window.innerWidth;
      measure();
    };
    window.addEventListener('resize', onResize);
    return () => {
      alive = false;
      window.removeEventListener('resize', onResize);
    };
  }, []);
  const fluidPausedRef = useRef(fluidPaused);

  useEffect(() => {
    fluidPausedRef.current = fluidPaused;
  }, [fluidPaused]);

  // Hand off from staggered "GRAPHIC" reveal to WebGL fluid canvas on all devices
  const handleWordmarkComplete = useCallback(() => {
    setFluidReady(true);
  }, []);

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    let disposed = false;
    const isMobile =
      window.innerWidth < 1024 || window.matchMedia('(pointer: coarse)').matches;
    const width = host.clientWidth || window.innerWidth;
    const height = host.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: false,
      alpha: true,
      premultipliedAlpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.setClearColor(0, 0);
    renderer.autoClear = false;
    renderer.domElement.className = 'block h-full w-full';
    host.appendChild(renderer.domElement);

    const simResolution = isMobile ? 128 : FLUID_SETTINGS.simResolution;
    const dyeResolution = isMobile ? 256 : FLUID_SETTINGS.dyeResolution;
    const pressureIterations = isMobile ? 12 : FLUID_SETTINGS.pressureIterations;
    const activeSplatRadius = isMobile
      ? FLUID_SETTINGS.splatRadius * 0.38
      : FLUID_SETTINGS.splatRadius;
    const activeSplatForce = isMobile
      ? FLUID_SETTINGS.splatForce * 0.28
      : FLUID_SETTINGS.splatForce;
    const activeRevealSize = isMobile ? 2.6 : FLUID_SETTINGS.revealSize;
    const velocity = createDoubleFBO(simResolution, simResolution, THREE.LinearFilter);
    const pressure = createDoubleFBO(simResolution, simResolution, THREE.NearestFilter);
    const dye = createDoubleFBO(dyeResolution, dyeResolution, THREE.LinearFilter);
    const curlRT = createRT(simResolution, simResolution, THREE.NearestFilter);
    const divergenceRT = createRT(simResolution, simResolution, THREE.NearestFilter);

    const simTexelSize = new THREE.Vector2(1 / simResolution, 1 / simResolution);
    const dyeTexelSize = new THREE.Vector2(1 / dyeResolution, 1 / dyeResolution);

    const quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const quadScene = new THREE.Scene();
    const quadMesh = new THREE.Mesh(quadGeo);
    quadScene.add(quadMesh);

    const makePassMat = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) =>
      new THREE.ShaderMaterial({
        vertexShader: PASS_VERT,
        fragmentShader,
        uniforms,
        depthTest: false,
        depthWrite: false,
      });

    const curlMat = makePassMat(CURL_FRAG, {
      uVelocity: { value: null },
      uTexelSize: { value: simTexelSize },
    });
    const vorticityMat = makePassMat(VORTICITY_FRAG, {
      uVelocity: { value: null },
      uCurl: { value: null },
      uTexelSize: { value: simTexelSize },
      uCurlStrength: { value: FLUID_SETTINGS.curlStrength },
      uDt: { value: 0.016 },
    });
    const advectionMat = makePassMat(ADVECT_FRAG, {
      uVelocity: { value: null },
      uSource: { value: null },
      uTexelSize: { value: simTexelSize },
      uDt: { value: 1 },
      uDissipation: { value: FLUID_SETTINGS.velocityDissipation },
    });
    const splatMat = makePassMat(SPLAT_FRAG, {
      uTarget: { value: null },
      uAspectRatio: { value: width / height },
      uPoint: { value: new THREE.Vector2() },
      uColor: { value: new THREE.Vector3() },
      uRadius: { value: FLUID_SETTINGS.splatRadius },
    });
    const divergenceMat = makePassMat(DIVERGENCE_FRAG, {
      uVelocity: { value: null },
      uTexelSize: { value: simTexelSize },
    });
    const pressureMat = makePassMat(PRESSURE_FRAG, {
      uPressure: { value: null },
      uDivergence: { value: null },
      uTexelSize: { value: simTexelSize },
    });
    const gradientSubMat = makePassMat(GRADIENT_SUB_FRAG, {
      uPressure: { value: null },
      uVelocity: { value: null },
      uTexelSize: { value: simTexelSize },
    });

    const texW = 1920;
    const texH = Math.max(540, Math.round(1920 * (height / width)));
    let baseTex = createBaseTextTexture(texW, texH);
    let materialTextures = MATERIAL_STYLES.map((s) => createMaterialTextTexture(texW, texH, s));

    const maskMat = new THREE.ShaderMaterial({
      vertexShader: PASS_VERT,
      fragmentShader: MASK_REVEAL_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uBaseTexture: { value: baseTex },
        uRevealTextureA: { value: materialTextures[0] },
        uRevealTextureB: { value: materialTextures[1] },
        uRevealMix: { value: 0 },
        uDye: { value: null },
        uRevealSize: { value: activeRevealSize },
        uEdgeSoftness: { value: FLUID_SETTINGS.edgeSoftness },
        uEdgeWidth: { value: FLUID_SETTINGS.edgeWidth },
      },
    });

    document.fonts?.ready.then(() => {
      if (disposed) return;
      const nh = Math.max(540, Math.round(1920 * (window.innerHeight / window.innerWidth)));
      baseTex.dispose();
      materialTextures.forEach((t) => t.dispose());
      baseTex = createBaseTextTexture(1920, nh);
      materialTextures = MATERIAL_STYLES.map((s) => createMaterialTextTexture(1920, nh, s));
      maskMat.uniforms.uBaseTexture.value = baseTex;
    });

    const renderPass = (mat: THREE.Material, target: THREE.WebGLRenderTarget | null) => {
      quadMesh.material = mat;
      renderer.setRenderTarget(target);
      renderer.render(quadScene, quadCamera);
    };

    const mouse = { x: 0.5, y: 0.5 };
    const prevMouse = { x: 0.5, y: 0.5 };
    let mouseHasMoved = false;

    const onMouseMove = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = (e.clientX - rect.left) / rect.width;
      mouse.y = 1 - (e.clientY - rect.top) / rect.height;
      mouseHasMoved = true;
    };

    const onTouchStart = (e: TouchEvent) => {
      if (!e.touches.length) return;
      const t = e.touches[0];
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      mouse.x = (t.clientX - rect.left) / rect.width;
      mouse.y = 1 - (t.clientY - rect.top) / rect.height;
      prevMouse.x = mouse.x;
      prevMouse.y = mouse.y;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!e.touches.length) return;
      const t = e.touches[0];
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      mouse.x = (t.clientX - rect.left) / rect.width;
      mouse.y = 1 - (t.clientY - rect.top) / rect.height;
      mouseHasMoved = true;
    };

    let lastWidth = window.innerWidth;
    let resizeTimer = 0;

    const onResize = () => {
      // Ignore mobile address-bar height changes mid-scroll to prevent texture rebuild freeze
      if (isMobile && window.innerWidth === lastWidth) return;
      lastWidth = window.innerWidth;

      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (disposed) return;
        const w = host.clientWidth || window.innerWidth;
        const h = host.clientHeight || window.innerHeight;
        renderer.setSize(w, h, false);
        splatMat.uniforms.uAspectRatio.value = w / h;

        const nh = Math.max(540, Math.round(1920 * (h / w)));
        baseTex.dispose();
        materialTextures.forEach((t) => t.dispose());
        baseTex = createBaseTextTexture(1920, nh);
        materialTextures = MATERIAL_STYLES.map((s) => createMaterialTextTexture(1920, nh, s));
        maskMat.uniforms.uBaseTexture.value = baseTex;
      }, 150);
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('resize', onResize);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      const heroRect = heroSectionRef.current?.getBoundingClientRect();
      if (fluidPausedRef.current || (heroRect && heroRect.bottom <= 0)) {
        rafId = requestAnimationFrame(animate);
        return;
      }
      const elapsed = clock.getElapsedTime();
      const aspect = (host.clientWidth || window.innerWidth) / (host.clientHeight || window.innerHeight);

      if (mouseHasMoved) {
        let dx = mouse.x - prevMouse.x;
        let dy = mouse.y - prevMouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 0) {
          if (isMobile && dist > 0.04) {
            const scale = 0.04 / dist;
            dx *= scale;
            dy *= scale;
          }
          splatMat.uniforms.uTarget.value = velocity.read.texture;
          splatMat.uniforms.uAspectRatio.value = aspect;
          splatMat.uniforms.uPoint.value.set(mouse.x, mouse.y);
          splatMat.uniforms.uColor.value.set(dx * activeSplatForce, dy * activeSplatForce, 0);
          splatMat.uniforms.uRadius.value = activeSplatRadius;
          renderPass(splatMat, velocity.write);
          velocity.swap();

          splatMat.uniforms.uTarget.value = dye.read.texture;
          splatMat.uniforms.uColor.value.set(1, 1, 1);
          splatMat.uniforms.uRadius.value = activeSplatRadius;
          renderPass(splatMat, dye.write);
          dye.swap();
        }
        prevMouse.x = mouse.x;
        prevMouse.y = mouse.y;
      }

      // Curl & vorticity
      curlMat.uniforms.uVelocity.value = velocity.read.texture;
      renderPass(curlMat, curlRT);

      vorticityMat.uniforms.uVelocity.value = velocity.read.texture;
      vorticityMat.uniforms.uCurl.value = curlRT.texture;
      renderPass(vorticityMat, velocity.write);
      velocity.swap();

      // Advect velocity (uDt = 1 with explicit bilerp)
      advectionMat.uniforms.uVelocity.value = velocity.read.texture;
      advectionMat.uniforms.uSource.value = velocity.read.texture;
      advectionMat.uniforms.uTexelSize.value = simTexelSize;
      advectionMat.uniforms.uDissipation.value = FLUID_SETTINGS.velocityDissipation;
      renderPass(advectionMat, velocity.write);
      velocity.swap();

      // Advect dye (uDt = 1 with explicit bilerp)
      advectionMat.uniforms.uVelocity.value = velocity.read.texture;
      advectionMat.uniforms.uSource.value = dye.read.texture;
      advectionMat.uniforms.uTexelSize.value = dyeTexelSize;
      advectionMat.uniforms.uDissipation.value = FLUID_SETTINGS.dyeDissipation;
      renderPass(advectionMat, dye.write);
      dye.swap();

      // Divergence & 20-iteration pressure solve (clear pressure.read first, matching ref-code.txt)
      divergenceMat.uniforms.uVelocity.value = velocity.read.texture;
      renderPass(divergenceMat, divergenceRT);

      renderer.setRenderTarget(pressure.read);
      renderer.clear();
      renderer.setRenderTarget(null);

      pressureMat.uniforms.uDivergence.value = divergenceRT.texture;
      for (let i = 0; i < pressureIterations; i++) {
        pressureMat.uniforms.uPressure.value = pressure.read.texture;
        renderPass(pressureMat, pressure.write);
        pressure.swap();
      }

      gradientSubMat.uniforms.uPressure.value = pressure.read.texture;
      gradientSubMat.uniforms.uVelocity.value = velocity.read.texture;
      renderPass(gradientSubMat, velocity.write);
      velocity.swap();

      // Composite base + cycling reveal texture using exact smoothstep mask
      const cyclePos = (elapsed / 3.4) % MATERIAL_STYLES.length;
      const idxA = Math.floor(cyclePos) % MATERIAL_STYLES.length;
      const idxB = (idxA + 1) % MATERIAL_STYLES.length;
      const frac = cyclePos - Math.floor(cyclePos);

      maskMat.uniforms.uRevealTextureA.value = materialTextures[idxA];
      maskMat.uniforms.uRevealTextureB.value = materialTextures[idxB];
      maskMat.uniforms.uRevealMix.value = Math.max(0, Math.min(1, (frac - 0.72) / 0.28));
      maskMat.uniforms.uDye.value = dye.read.texture;

      renderer.setRenderTarget(null);
      renderer.clear();
      renderPass(maskMat, null);

      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(resizeTimer);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('resize', onResize);

      quadGeo.dispose();
      curlMat.dispose();
      vorticityMat.dispose();
      advectionMat.dispose();
      splatMat.dispose();
      divergenceMat.dispose();
      pressureMat.dispose();
      gradientSubMat.dispose();
      maskMat.dispose();
      baseTex.dispose();
      materialTextures.forEach((t) => t.dispose());
      velocity.dispose();
      pressure.dispose();
      dye.dispose();
      curlRT.dispose();
      divergenceRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
    };
  }, []);

  const copy = {
    line1: 'Not just visuals, a perspective.',
    line2: 'ObsidianSix — Graphic Design Studio.',
    cta: 'BOOK A DISCOVERY CALL',
    location: 'Mumbai · Bhopal — ObsidianSix',
  };

  return (
    <div className="relative w-full overflow-x-clip bg-transparent font-sans text-inherit select-none">
      <section
        ref={heroSectionRef}
        aria-label="ObsidianSix Graphic Design hero"
        className="relative flex h-[100svh] w-full touch-pan-y flex-col justify-between overflow-hidden bg-brand-hero"
      >
        {/* Hero-contained WebGL Fluid Canvas (scrolls natively with heroSectionRef, never sticks) */}
        <div
          ref={canvasHostRef}
          className={`pointer-events-none absolute inset-0 z-0 transition-opacity duration-500 ${
            fluidReady && !fluidPaused ? 'opacity-100' : 'opacity-0'
          }`}
        />
        {/* Staggered bottom-up stacked "GRAPHIC / DESIGN" wordmark (tab-indented on laptop, hands off to WebGL) */}
        <div
          aria-hidden="true"
          ref={heroBoxRef}
          className={`pointer-events-none absolute inset-0 z-10 transition-opacity duration-500 ${
            fluidReady ? 'opacity-0' : 'opacity-100'
          }`}
        >
          {domMark &&
            domMark.lines.map((l, i) => (
              <div
                key={l.text}
                className="absolute whitespace-nowrap"
                style={{
                  left: l.x,
                  top: l.y - domMark.mid,
                  fontSize: domMark.fontSize,
                  lineHeight: `${domMark.lineHeight}px`,
                  transform: `translateX(-50%) scaleY(${WORDMARK_SCALE_Y})`,
                  transformOrigin: `50% ${domMark.mid}px`,
                }}
              >
                <RevealText
                  mode="chars"
                  scrollTrigger={false}
                  duration={1.08}
                  stagger={0.075}
                  delay={i === 0 ? 0.12 : 0.34}
                  onComplete={i === 1 ? handleWordmarkComplete : undefined}
                  className="flex font-display font-black tracking-normal text-[#052D69]"
                >
                  {l.text}
                </RevealText>
              </div>
            ))}
        </div>

      <header className="pointer-events-none relative flex items-start justify-between px-6 pt-7 sm:px-10 sm:pt-8">
        <div className="pointer-events-auto max-w-md">
          <div className="relative z-20 mix-blend-difference text-[19px] font-medium leading-[1.18] tracking-[-0.02em] text-white sm:text-[22px]">
            <RevealText as="p" mode="words" scrollTrigger={false} duration={0.9} stagger={0.045} delay={0.15}>
              {copy.line1}
            </RevealText>
            <RevealText as="p" mode="words" scrollTrigger={false} duration={0.9} stagger={0.045} delay={0.3}>
              {copy.line2}
            </RevealText>
          </div>

          <RevealText mode="block" scrollTrigger={false} duration={0.9} delay={0.45} className="relative z-20 mt-5 inline-block">
            <a
              href="mailto:info@obsidiansix.com"
              className="inline-flex items-center gap-3 rounded-full bg-gradient-to-r from-[#19183A] via-[#052D69] to-[#16222A] px-6 py-3 font-mono text-[10px] font-semibold tracking-[0.08em] text-white transition-transform duration-200 hover:scale-[1.03]"
            >
              <span>{copy.cta}</span>
              <span aria-hidden="true">→</span>
            </a>
          </RevealText>
        </div>

        <div className="pointer-events-auto relative z-20 flex items-center gap-5 mix-blend-difference text-white">
          <Link
            href="/reels"
            className="font-mono text-[11px] font-bold tracking-[0.08em] text-white underline-offset-4 transition-opacity hover:underline hover:opacity-70"
          >
            REELS
          </Link>

          <Link
            href="/social-media"
            className="font-mono text-[11px] font-bold tracking-[0.08em] text-white underline-offset-4 transition-opacity hover:underline hover:opacity-70"
          >
            SOCIAL MEDIA
          </Link>

          <Link
            href="/website-development"
            className="font-mono text-[11px] font-bold tracking-[0.08em] text-white underline-offset-4 transition-opacity hover:underline hover:opacity-70"
          >
            WEBSITE
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            className="flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.08em] text-white transition-opacity hover:opacity-70"
          >
            <span>MENU</span>
            <span className="grid grid-cols-2 gap-0.5" aria-hidden="true">
              <span className="h-1 w-1 rounded-[1px] bg-white" />
              <span className="h-1 w-1 rounded-[1px] bg-white" />
              <span className="h-1 w-1 rounded-[1px] bg-white" />
              <span className="h-1 w-1 rounded-[1px] bg-white" />
            </span>
          </button>
        </div>
      </header>

      <footer className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between px-6 pb-6 sm:px-10 sm:pb-7">
        <RevealText
          as="p"
          mode="words"
          scrollTrigger={false}
          duration={0.85}
          stagger={0.04}
          delay={0.4}
          className="pointer-events-auto relative z-20 mix-blend-difference text-xs font-medium tracking-[-0.01em] text-white"
        >
          {copy.location}
        </RevealText>

        <div
          aria-hidden="true"
          className="relative z-20 hidden h-1.5 w-7 rounded-full bg-white/35 mix-blend-difference sm:block"
        />

        <div className="pointer-events-auto relative z-20 hidden items-center gap-2.5 mix-blend-difference font-mono text-[10px] font-semibold tracking-[0.06em] text-white sm:flex">
          <a
            href="https://www.linkedin.com"
            target="_blank"
            rel="noreferrer"
            className="hover:underline"
          >
            LINKEDIN
          </a>
          <span className="text-white/50">/</span>
          <a
            href="https://www.instagram.com"
            target="_blank"
            rel="noreferrer"
            className="hover:underline"
          >
            INSTAGRAM
          </a>
        </div>
      </footer>

      {menuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-30 flex items-center justify-center bg-black/90 p-6 text-white backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex flex-col items-center gap-6 text-center"
          >
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="font-mono text-xs tracking-[0.16em] text-white/60 hover:text-[#0070B8]"
            >
              CLOSE [ESC]
            </button>
            <nav className="flex flex-col gap-2 text-3xl font-bold tracking-tight sm:text-5xl">
              <a href="#work" onClick={() => setMenuOpen(false)} className="hover:opacity-70">
                WORK
              </a>
              <Link href="/reels" onClick={() => setMenuOpen(false)} className="hover:opacity-70">
                REELS
              </Link>
              <Link href="/social-media" onClick={() => setMenuOpen(false)} className="hover:opacity-70">
                SOCIAL MEDIA
              </Link>
              <Link href="/website-development" onClick={() => setMenuOpen(false)} className="hover:opacity-70">
                WEBSITE
              </Link>
              <Link href="/branding" onClick={() => setMenuOpen(false)} className="hover:opacity-70">
                BRANDING
              </Link>
              <Link href="/meta-ads" onClick={() => setMenuOpen(false)} className="hover:opacity-70">
                META ADS
              </Link>
              <Link href="/google-ads" onClick={() => setMenuOpen(false)} className="hover:opacity-70">
                GOOGLE ADS
              </Link>
              <Link href="/personal-branding" onClick={() => setMenuOpen(false)} className="hover:opacity-70">
                PERSONAL BRANDING
              </Link>
              <Link href="/ai-automation" onClick={() => setMenuOpen(false)} className="hover:opacity-70">
                AI AUTOMATION
              </Link>
              <a href="mailto:info@obsidiansix.com" onClick={() => setMenuOpen(false)} className="hover:opacity-70">
                CONTACT
              </a>
            </nav>
          </div>
        </div>
      )}
    </section>

      {children && <div className="relative">{children}</div>}
    </div>
  );
}
