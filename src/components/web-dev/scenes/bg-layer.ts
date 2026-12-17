import * as THREE from 'three';
import gsap from 'gsap';
import { NOISE } from './glsl';

// Full-page WebGL background, fixed behind the content.
// Every [data-bg] section paints its colour; the edge between two sections is a liquid wave
// that drags and stretches with scroll speed. Each section can add a subtle live pattern
// ([data-pattern]): 1 dot grid that magnifies around the cursor, 2 flowing contour lines,
// 3 speed streaks, 4 blueprint grid. A soft light follows the cursor; fine grain on top.

const MAX = 12;

const frag = /* glsl */ `
precision highp float;
uniform vec2 uRes;
uniform float uDpr;
uniform float uTime;
uniform float uVel;
uniform float uCount;
uniform float uTops[${MAX}];
uniform vec3 uCols[${MAX}];
uniform float uPat[${MAX}];
uniform vec2 uMouse;
${NOISE}

float edge(float x, float i) {
  float nx = x / uRes.x * 2.0 - 1.0;
  float rest = snoise(vec3(x * 0.0018, i * 3.1, uTime * 0.12)) * 16.0 + sin(x * 0.005 + uTime * 0.8 + i) * 5.0;
  float drag = uVel * (1.0 - nx * nx);          // the middle lags behind, like fabric pulled at the sides
  float ripple = sin(nx * 9.0 - uTime * 4.0) * abs(uVel) * 0.12;
  return rest + drag + ripple;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x / uDpr, uRes.y - gl_FragCoord.y / uDpr);
  int idx = 0;
  float top = uTops[0];
  for (int i = 1; i < ${MAX}; i++) {
    if (float(i) >= uCount) break;
    float t = uTops[i] + edge(p.x, float(i));
    if (p.y >= t) { idx = i; top = uTops[i]; }
  }
  vec3 col = uCols[idx];
  float pat = uPat[idx];
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  bool light = lum > 0.5;
  vec3 ink = light ? vec3(0.098, 0.094, 0.227) : vec3(1.0);
  vec2 q = vec2(p.x, p.y - top);                // section-local: patterns travel with their section
  vec2 dm = p - uMouse;
  float md = length(dm);
  float a = 0.0;

  if (pat > 0.5 && pat < 1.5) {
    float bulge = exp(-md * md / (2.0 * 150.0 * 150.0));
    vec2 qq = q - dm * bulge * 0.4;
    vec2 g = mod(qq, 30.0) - 15.0;
    float r = 1.1 + bulge * 1.8;
    a = (1.0 - smoothstep(r, r + 1.0, length(g))) * (0.14 + bulge * 0.4);
  } else if (pat > 1.5 && pat < 2.5) {
    float n = snoise(vec3(q * 0.0014, uTime * 0.045));
    n += exp(-md / 220.0) * sin(md * 0.045 - uTime * 3.0) * 0.08;
    float v = n * 7.0;
    float l = abs(fract(v) - 0.5) / fwidth(v);
    a = (1.0 - min(l, 1.0)) * 0.085;
  } else if (pat > 2.5 && pat < 3.5) {
    float row = floor(q.y / 10.0);
    float h = hash12(vec2(row, 7.0));
    float speed = 80.0 + h * 260.0 + abs(uVel) * 25.0;
    float span = 700.0 + h * 900.0;
    float x = fract((p.x + uTime * speed + h * 5000.0) / span);
    float len = 0.06 + h * 0.18;
    float s = smoothstep(1.0 - len, 1.0, x);
    float thin = 1.0 - smoothstep(0.4, 1.2, abs(mod(q.y, 10.0) - 5.0));
    a = s * thin * step(0.7, h) * 0.3;
  } else if (pat > 3.5) {
    float bulge = exp(-md * md / (2.0 * 180.0 * 180.0));
    vec2 qq = q - dm * bulge * 0.3;
    vec2 g = abs(mod(qq, 64.0) - 32.0);
    float line = smoothstep(30.6, 31.6, max(g.x, g.y));
    a = line * (0.08 + bulge * 0.16);
  }

  // Slow, low-contrast tonal drift so flat colours feel alive
  float b = snoise(vec3(p * 0.0008, uTime * 0.035));
  col += (light ? -1.0 : 1.0) * b * 0.016;
  // Soft light that follows the cursor
  float glow = exp(-md * md / (2.0 * 280.0 * 280.0));
  col += (light ? vec3(0.99, 0.48, 0.16) * 0.035 : vec3(0.55, 0.7, 1.0) * 0.05) * glow;
  col = mix(col, ink, a);
  col += (hash12(gl_FragCoord.xy + fract(uTime * 7.0) * 100.0) - 0.5) * 0.022;
  gl_FragColor = vec4(col, 1.0);
}
`;

export function createBgLayer(host: HTMLElement, sections: HTMLElement[]) {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  const dpr = Math.min(window.devicePixelRatio, 1.5);
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  host.appendChild(renderer.domElement);

  // Colours go straight through (no colour-space conversion), so they match the CSS hex exactly
  const toVec = (hex: string) => {
    const v = parseInt(hex.slice(1), 16);
    return new THREE.Vector3(((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255);
  };
  const n = Math.min(MAX, sections.length);
  const cols = Array.from({ length: MAX }, (_, i) => (i < n ? toVec(sections[i].dataset.bg || '#ffffff') : new THREE.Vector3()));
  const pats = Array.from({ length: MAX }, (_, i) => (i < n ? Number(sections[i].dataset.pattern || 0) : 0));
  const tops = new Array(MAX).fill(1e6);

  const uniforms = {
    uRes: { value: new THREE.Vector2() },
    uDpr: { value: dpr },
    uTime: { value: 0 },
    uVel: { value: 0 },
    uCount: { value: n },
    uTops: { value: tops },
    uCols: { value: cols },
    uPat: { value: pats },
    uMouse: { value: new THREE.Vector2(-9999, -9999) },
  };
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: frag,
    depthTest: false,
    depthWrite: false,
  });
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));

  const resize = () => {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    uniforms.uRes.value.set(window.innerWidth, window.innerHeight);
  };
  resize();
  window.addEventListener('resize', resize);

  const target = new THREE.Vector2(-9999, -9999);
  const onMove = (e: PointerEvent) => target.set(e.clientX, e.clientY);
  window.addEventListener('pointermove', onMove, { passive: true });

  let lastY = window.scrollY;
  let vel = 0;
  const tick = (time: number, deltaMs: number) => {
    if (document.hidden) return;
    const dt = Math.min(deltaMs / 1000, 0.05) || 1 / 60;
    const y = window.scrollY;
    const raw = (y - lastY) / (dt * 60); // px per 60fps frame
    lastY = y;
    vel += (gsap.utils.clamp(-60, 60, raw) - vel) * 0.12;
    uniforms.uVel.value = gsap.utils.clamp(-110, 110, vel * 2.2);
    uniforms.uTime.value = time;
    const m = uniforms.uMouse.value;
    if (m.x < -9000) m.copy(target);
    else m.lerp(target, 1 - Math.exp(-dt * 6));
    for (let i = 0; i < n; i++) tops[i] = sections[i].getBoundingClientRect().top;
    renderer.render(scene, camera);
  };
  gsap.ticker.add(tick);

  return {
    destroy() {
      gsap.ticker.remove(tick);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      mat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
