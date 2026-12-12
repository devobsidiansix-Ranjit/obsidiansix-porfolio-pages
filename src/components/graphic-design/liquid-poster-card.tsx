'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { ArtworkItem, ClientCluster } from '@/lib/graphic-design-projects';
import { createArtworkDataUrl } from '@/components/infinite-artboard-canvas';

type LiquidPosterCardProps = {
  cluster: ClientCluster;
  artwork: ArtworkItem;
};

const FLUID_SETTINGS = {
  simResolution: 128,
  dyeResolution: 256,
  velocityDissipation: 0.925,
  dyeDissipation: 0.938,
  pressureIterations: 12,
  curlStrength: 1.5,
  splatRadius: 0.00048,
  splatForce: 1800,
  revealSize: 4.5,
  edgeSoftness: 0.48,
  edgeWidth: 0.015,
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

// Transparent-bleed animated water-cut shader: liquid spills & cuts outside the poster edges
const MASK_REVEAL_FRAG = `precision highp float;
uniform sampler2D uBaseTexture;
uniform sampler2D uDye;
uniform sampler2D uVelocity;
uniform vec2 uDyeTexelSize;
uniform vec4 uResolution;
uniform vec4 uPosterBounds;
uniform float uTime;
varying vec2 vUv;

void main() {
  vec2 posterUV = (vUv - uPosterBounds.xy) / uPosterBounds.zw;
  vec2 newUV = (posterUV - vec2(0.5)) * uResolution.zw + vec2(0.5);

  float dC = texture2D(uDye, vUv).r;
  float dL = texture2D(uDye, vUv - vec2(uDyeTexelSize.x * 2.0, 0.0)).r;
  float dR = texture2D(uDye, vUv + vec2(uDyeTexelSize.x * 2.0, 0.0)).r;
  float dT = texture2D(uDye, vUv + vec2(0.0, uDyeTexelSize.y * 2.0)).r;
  float dB = texture2D(uDye, vUv - vec2(0.0, uDyeTexelSize.y * 2.0)).r;

  vec2 grad = vec2(dR - dL, dT - dB);
  vec2 vel = texture2D(uVelocity, vUv).xy;

  // Cut-out liquid water mask + subtle meniscus edge
  float waterCut = clamp(smoothstep(0.10, 0.30, dC * 1.9), 0.0, 1.0);
  float edgeRing = smoothstep(0.06, 0.18, dC * 1.9) * (1.0 - smoothstep(0.24, 0.40, dC * 1.9));

  // Gentle travelling water waves + subtle outward fluid pull
  vec2 wave = vec2(
    sin(vUv.y * 28.0 + uTime * 4.4 + dC * 4.0),
    cos(vUv.x * 24.0 - uTime * 3.8 + dC * 4.0)
  ) * 0.0045;
  vec2 cutUV = newUV + (wave + grad * 0.045 - vel * 0.0012) * waterCut;

  if (cutUV.x < 0.0 || cutUV.x > 1.0 || cutUV.y < 0.0 || cutUV.y > 1.0) {
    gl_FragColor = vec4(0.0);
    return;
  }

  vec2 disp = (grad * 0.0012 + wave * 0.08) * waterCut;
  float r = texture2D(uBaseTexture, clamp(cutUV + disp, 0.001, 0.999)).r;
  float g = texture2D(uBaseTexture, clamp(cutUV, 0.001, 0.999)).g;
  float b = texture2D(uBaseTexture, clamp(cutUV - disp, 0.001, 0.999)).b;
  vec3 imgRgb = vec3(r, g, b);

  vec3 normal = normalize(vec3(-grad.x * 2.0 - wave.x * 10.0, -grad.y * 2.0 - wave.y * 10.0, 1.0));
  vec3 lightDir = normalize(vec3(0.4, 0.65, 1.0));
  float spec = pow(max(0.0, dot(normal, lightDir)), 18.0) * 0.10 * waterCut;
  float rimSheen = edgeRing * 0.08;

  gl_FragColor = vec4(imgRgb + vec3(spec + rimSheen), 1.0);
}`;

type DoubleFBO = {
  read: THREE.WebGLRenderTarget;
  write: THREE.WebGLRenderTarget;
  swap: () => void;
  dispose: () => void;
};

function createRT(
  w: number,
  h: number,
  filter: THREE.MagnificationTextureFilter
): THREE.WebGLRenderTarget {
  return new THREE.WebGLRenderTarget(w, h, {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    minFilter: filter,
    magFilter: filter,
    depthBuffer: false,
    stencilBuffer: false,
  });
}

function createDoubleFBO(
  w: number,
  h: number,
  filter: THREE.MagnificationTextureFilter
): DoubleFBO {
  let rt1 = createRT(w, h, filter);
  let rt2 = createRT(w, h, filter);
  return {
    get read() {
      return rt1;
    },
    get write() {
      return rt2;
    },
    swap() {
      const tmp = rt1;
      rt1 = rt2;
      rt2 = tmp;
    },
    dispose() {
      rt1.dispose();
      rt2.dispose();
    },
  };
}

export default function LiquidPosterCard({
  cluster,
  artwork,
}: LiquidPosterCardProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const glHostRef = useRef<HTMLDivElement>(null);

  const [fallbackSrc, setFallbackSrc] = useState('');
  const [glActive, setGlActive] = useState(false);
  const [glReady, setGlReady] = useState(false);
  const src = artwork.imageSrc ?? fallbackSrc;

  const mouseRef = useRef({
    active: false,
    hasMoved: false,
    x: 0.5,
    y: 0.5,
    prevX: 0.5,
    prevY: 0.5,
    lastMoveAt: 0,
  });

  useEffect(() => {
    if (artwork.imageSrc) return;
    setFallbackSrc(createArtworkDataUrl(cluster, artwork));
  }, [cluster, artwork]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const getNorm = (e: MouseEvent) => {
      const targetEl = glHostRef.current ?? stage;
      const rect = targetEl.getBoundingClientRect();
      return {
        nx: (e.clientX - rect.left) / Math.max(1, rect.width),
        ny: 1 - (e.clientY - rect.top) / Math.max(1, rect.height),
      };
    };

    const onEnter = (e: MouseEvent) => {
      const { nx, ny } = getNorm(e);
      const m = mouseRef.current;
      m.active = true;
      m.x = nx;
      m.y = ny;
      m.prevX = nx;
      m.prevY = ny;
      m.lastMoveAt = performance.now();
      setGlActive(true);
    };

    const onMove = (e: MouseEvent) => {
      const { nx, ny } = getNorm(e);
      const m = mouseRef.current;
      m.active = true;
      m.x = nx;
      m.y = ny;
      m.hasMoved = true;
      m.lastMoveAt = performance.now();
      setGlActive(true);
    };

    const onLeave = () => {
      mouseRef.current.active = false;
    };

    stage.addEventListener('mouseenter', onEnter);
    stage.addEventListener('mousemove', onMove);
    stage.addEventListener('mouseleave', onLeave);
    return () => {
      stage.removeEventListener('mouseenter', onEnter);
      stage.removeEventListener('mousemove', onMove);
      stage.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  useEffect(() => {
    if (!glActive || !src) return;
    const host = glHostRef.current;
    const imgEl = imgRef.current;
    const stage = stageRef.current;
    if (!host || !imgEl || !stage) return;

    let disposed = false;
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    const stageW = Math.max(1, stage.clientWidth);
    const stageH = Math.max(1, stage.clientHeight);
    const padX = Math.max(0, (width - stageW) * 0.5);
    const padY = Math.max(0, (height - stageH) * 0.5);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: false,
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    host.appendChild(renderer.domElement);

    const { simResolution, dyeResolution, pressureIterations } = FLUID_SETTINGS;
    const velocity = createDoubleFBO(simResolution, simResolution, THREE.LinearFilter);
    const dye = createDoubleFBO(dyeResolution, dyeResolution, THREE.LinearFilter);
    const pressure = createDoubleFBO(simResolution, simResolution, THREE.NearestFilter);
    const curlRT = createRT(simResolution, simResolution, THREE.NearestFilter);
    const divergenceRT = createRT(simResolution, simResolution, THREE.NearestFilter);

    const simTexelSize = new THREE.Vector2(1 / simResolution, 1 / simResolution);
    const dyeTexelSize = new THREE.Vector2(1 / dyeResolution, 1 / dyeResolution);

    const quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const quadScene = new THREE.Scene();
    const quadMesh = new THREE.Mesh(quadGeo);
    quadScene.add(quadMesh);

    const makePassMat = (
      fragmentShader: string,
      uniforms: Record<string, THREE.IUniform>
    ) =>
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

    const baseTex = new THREE.Texture(imgEl);
    baseTex.minFilter = THREE.LinearFilter;
    baseTex.magFilter = THREE.LinearFilter;
    if (imgEl.complete && imgEl.naturalWidth) {
      baseTex.needsUpdate = true;
    } else {
      imgEl.onload = () => {
        if (!disposed) baseTex.needsUpdate = true;
      };
    }

    const imgW = imgEl.naturalWidth || 900;
    const imgH = imgEl.naturalHeight || 1200;
    const imageAspect = imgH / imgW;
    const planeAspect = stageH / stageW;
    const a1 = planeAspect > imageAspect ? 1 : imageAspect / planeAspect;
    const a2 = planeAspect > imageAspect ? planeAspect / imageAspect : 1;

    const maskMat = new THREE.ShaderMaterial({
      vertexShader: PASS_VERT,
      fragmentShader: MASK_REVEAL_FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uBaseTexture: { value: baseTex },
        uDye: { value: null },
        uVelocity: { value: null },
        uDyeTexelSize: { value: dyeTexelSize },
        uResolution: { value: new THREE.Vector4(stageW, stageH, a1, a2) },
        uPosterBounds: {
          value: new THREE.Vector4(padX / width, padY / height, stageW / width, stageH / height),
        },
        uTime: { value: 0 },
      },
    });

    const renderPass = (
      mat: THREE.Material,
      target: THREE.WebGLRenderTarget | null
    ) => {
      quadMesh.material = mat;
      renderer.setRenderTarget(target);
      renderer.render(quadScene, quadCamera);
    };

    let rafId = 0;
    let firstFrameRendered = false;
    const startTime = performance.now();

    const animate = () => {
      if (disposed) return;
      const m = mouseRef.current;

      if (m.hasMoved) {
        const dx = m.x - m.prevX;
        const dy = m.y - m.prevY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 0) {
          splatMat.uniforms.uTarget.value = velocity.read.texture;
          splatMat.uniforms.uAspectRatio.value = width / height;
          splatMat.uniforms.uPoint.value.set(m.x, m.y);
          splatMat.uniforms.uColor.value.set(
            dx * FLUID_SETTINGS.splatForce,
            dy * FLUID_SETTINGS.splatForce,
            0
          );
          splatMat.uniforms.uRadius.value = FLUID_SETTINGS.splatRadius;
          renderPass(splatMat, velocity.write);
          velocity.swap();

          splatMat.uniforms.uTarget.value = dye.read.texture;
          splatMat.uniforms.uColor.value.set(1, 1, 1);
          splatMat.uniforms.uRadius.value = FLUID_SETTINGS.splatRadius;
          renderPass(splatMat, dye.write);
          dye.swap();
        }
        m.prevX = m.x;
        m.prevY = m.y;
        m.hasMoved = false;
      }

      curlMat.uniforms.uVelocity.value = velocity.read.texture;
      renderPass(curlMat, curlRT);

      vorticityMat.uniforms.uVelocity.value = velocity.read.texture;
      vorticityMat.uniforms.uCurl.value = curlRT.texture;
      renderPass(vorticityMat, velocity.write);
      velocity.swap();

      advectionMat.uniforms.uVelocity.value = velocity.read.texture;
      advectionMat.uniforms.uSource.value = velocity.read.texture;
      advectionMat.uniforms.uTexelSize.value = simTexelSize;
      advectionMat.uniforms.uDissipation.value = FLUID_SETTINGS.velocityDissipation;
      renderPass(advectionMat, velocity.write);
      velocity.swap();

      advectionMat.uniforms.uVelocity.value = velocity.read.texture;
      advectionMat.uniforms.uSource.value = dye.read.texture;
      advectionMat.uniforms.uTexelSize.value = dyeTexelSize;
      advectionMat.uniforms.uDissipation.value = FLUID_SETTINGS.dyeDissipation;
      renderPass(advectionMat, dye.write);
      dye.swap();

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

      maskMat.uniforms.uDye.value = dye.read.texture;
      maskMat.uniforms.uVelocity.value = velocity.read.texture;
      maskMat.uniforms.uTime.value = (performance.now() - startTime) * 0.001;
      renderPass(maskMat, null);

      if (!firstFrameRendered && imgEl.complete && imgEl.naturalWidth > 0) {
        firstFrameRendered = true;
        setGlReady(true);
      }

      if (!m.active && performance.now() - m.lastMoveAt > 1800) {
        setGlReady(false);
        requestAnimationFrame(() => {
          if (!disposed) setGlActive(false);
        });
        return;
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      setGlReady(false);
      cancelAnimationFrame(rafId);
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
      velocity.dispose();
      dye.dispose();
      pressure.dispose();
      curlRT.dispose();
      divergenceRT.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
    };
  }, [glActive, src]);

  return (
    <div
      ref={stageRef}
      className="img-work relative h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.015]"
    >
      {src ? (
        <img
          ref={imgRef}
          src={src}
          alt={`${cluster.client} — ${artwork.label}`}
          loading="eager"
          decoding="async"
          className={`h-full w-full rounded-md object-contain ${
            glActive && glReady ? 'opacity-0' : 'opacity-100'
          }`}
        />
      ) : (
        <div className="h-full w-full rounded-md bg-[#141414]" />
      )}

      <div
        ref={glHostRef}
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-14 z-10 ${
          glActive && glReady ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
