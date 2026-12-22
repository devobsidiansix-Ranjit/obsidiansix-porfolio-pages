import * as THREE from 'three';
import { createStage, smooth } from './stage';
import { PEAKS } from '../google-ads-data';

// Hero: a "keyword terrain". A long contour-lined landscape where every peak is a search,
// and its height is how much buying intent it carries. Scroll flies the camera from a high
// overview down into the valley, low between the peaks. Peaks grow as you descend, labels
// float above them, and a ring ripples out from whichever query the hero search bar is typing.

const MAX_PEAKS = 8;

const VERT = /* glsl */ `
uniform vec4 uPeaks[${MAX_PEAKS}];
uniform float uGrow;
uniform float uTime;
varying vec3 vPos;
float heightAt(vec2 p){
  float h = 0.0;
  for (int i = 0; i < ${MAX_PEAKS}; i++) {
    vec4 k = uPeaks[i];
    vec2 d = p - k.xy;
    h += k.z * uGrow * exp(-dot(d, d) / (k.w * k.w));
  }
  h += 0.35 * sin(p.x * 0.35 + p.y * 0.2) * cos(p.y * 0.27) + 0.16 * sin(p.x * 0.9 - p.y * 0.6 + uTime * 0.5);
  float e = max(abs(p.x) - 9.0, 0.0);
  h += e * e * 0.06;
  return h;
}
void main(){
  vec3 wp = vec3(position.x, heightAt(position.xz), position.z);
  vPos = wp;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}
`;

const FRAG = /* glsl */ `
uniform vec3 uBg;
uniform vec3 uLow;
uniform vec3 uMid;
uniform vec3 uHigh;
uniform vec3 uCam;
uniform vec2 uPulse;
uniform float uPulseT;
uniform float uAlpha;
varying vec3 vPos;
void main(){
  vec2 c = vPos.xz;
  vec2 g = abs(fract(c - 0.5) - 0.5) / fwidth(c);
  float grid = 1.0 - min(min(g.x, g.y), 1.0);
  float hc = vPos.y * 2.2;
  float gh = abs(fract(hc - 0.5) - 0.5) / fwidth(hc);
  float contour = 1.0 - min(gh, 1.0);
  float t = clamp(vPos.y / 6.0, 0.0, 1.0);
  vec3 line = mix(uLow, uMid, smoothstep(0.05, 0.45, t));
  line = mix(line, uHigh, smoothstep(0.45, 0.85, t));
  float d = length(vPos.xz - uPulse);
  float ring = exp(-pow((d - uPulseT * 12.0) * 1.4, 2.0)) * (1.0 - uPulseT);
  float s = clamp(grid * 0.45 + contour * smoothstep(0.08, 0.3, t) * 0.9 + ring, 0.0, 1.0);
  vec3 col = mix(uBg, line + uHigh * ring * 0.6, s);
  float dist = distance(vPos, uCam);
  float fog = 1.0 - smoothstep(22.0, 60.0, dist);
  gl_FragColor = vec4(col, max(0.88, s) * fog * uAlpha);
}
`;

// CPU copy of the peak part of the height function, for placing labels
const peakHeight = (x: number, z: number, grow: number) =>
  PEAKS.reduce((h, k) => h + k.h * grow * Math.exp(-((x - k.x) ** 2 + (z - k.z) ** 2) / (k.r * k.r)), 0) +
  0.35 * Math.sin(x * 0.35 + z * 0.2) * Math.cos(z * 0.27);

function labelTexture(text: string, tag: string, hot: boolean) {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d')!;
  const font = '500 34px "IBM Plex Mono", monospace';
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(text).width) + 120;
  c.width = w;
  c.height = 132;
  ctx.font = font;
  const r = 30;
  ctx.fillStyle = hot ? '#0070B8' : 'rgba(25,24,58,0.92)';
  ctx.strokeStyle = hot ? '#0070B8' : 'rgba(231,245,253,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(4, 40, w - 8, 84, r);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = hot ? '#19183A' : '#0070B8';
  ctx.beginPath();
  ctx.arc(44, 82, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hot ? '#19183A' : '#FFFFFF';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 70, 83);
  ctx.font = '600 22px "IBM Plex Mono", monospace';
  ctx.fillStyle = hot ? '#0070B8' : 'rgba(231,245,253,0.7)';
  ctx.fillText(tag, 12, 18);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { tex, aspect: w / c.height };
}

export function createTerrainScene(mount: HTMLElement, opts: { reduced?: boolean } = {}) {
  let progress = 0;
  let p = 0;
  let intro = opts.reduced ? 1 : 0;
  let active = 0;
  let fade = 1;
  let pulseT = 0;

  const uniforms = {
    uPeaks: { value: PEAKS.slice(0, MAX_PEAKS).map((k) => new THREE.Vector4(k.x, k.z, k.h, k.r)) },
    uGrow: { value: 0.3 },
    uTime: { value: 0 },
    uBg: { value: new THREE.Color('#19183A') },
    uLow: { value: new THREE.Color('#2B5BA8') },
    uMid: { value: new THREE.Color('#E7F5FD') },
    uHigh: { value: new THREE.Color('#0070B8') },
    uCam: { value: new THREE.Vector3() },
    uPulse: { value: new THREE.Vector2(PEAKS[0].x, PEAKS[0].z) },
    uPulseT: { value: 1 },
    uAlpha: { value: intro },
  };

  const labels: { sprite: THREE.Sprite; hotSprite: THREE.Sprite; stem: THREE.Line; peak: (typeof PEAKS)[number]; idx: number; aspect: number }[] = [];
  const look = new THREE.Vector3();

  const stage = createStage(mount, {
    fov: window.innerWidth < 768 ? 62 : 48,
    tick(t, dt) {
      p += (progress - p) * (1 - Math.exp(-dt * 5));
      const e = smooth(0, 1, p);
      const cam = stage!.camera;
      const small = stage!.small;
      const lift = (1 - intro) * 10;
      // High overview → low glide between the peaks
      cam.position.set(
        Math.sin(e * Math.PI) * 2.6 + stage!.mouse.x * 1.2,
        THREE.MathUtils.lerp(small ? 26 : 21, 3.6, e) + lift + stage!.mouse.y * 0.6,
        THREE.MathUtils.lerp(small ? 16 : 13, -20, e),
      );
      look.set(Math.sin(e * Math.PI) * 1.2, THREE.MathUtils.lerp(0, 2.6, e), THREE.MathUtils.lerp(-14, -50, e));
      cam.up.set(Math.sin(e * Math.PI) * -0.12, 1, 0).normalize();
      cam.lookAt(look);
      uniforms.uCam.value.copy(cam.position);

      const grow = 0.25 + 0.75 * smooth(0.05, 0.55, p);
      uniforms.uGrow.value = grow;
      if (!opts.reduced) uniforms.uTime.value = t;
      uniforms.uAlpha.value = intro * fade;

      // Search ripple from the active query's peak, repeating
      pulseT += dt / 2.4;
      if (pulseT > 1) pulseT = opts.reduced ? 1 : 0;
      uniforms.uPulseT.value = pulseT;

      const labelIn = smooth(0.12, 0.45, p) * intro * fade;
      labels.forEach((l) => {
        const y = peakHeight(l.peak.x, l.peak.z, grow) + 1.4;
        const isHot = l.idx === active;
        const distance = cam.position.distanceTo(l.sprite.position);
        const near = smooth(3, 9, distance) * (1 - smooth(40, 60, distance));
        const a = labelIn * near;
        const s = (small ? 0.75 : 0.62) * (isHot ? 1.12 : 1);
        [l.sprite, l.hotSprite].forEach((sp) => {
          sp.position.set(l.peak.x, y + 0.9, l.peak.z);
          sp.scale.set(l.aspect * s, s, 1);
        });
        (l.sprite.material as THREE.SpriteMaterial).opacity = isHot ? 0 : a * 0.85;
        (l.hotSprite.material as THREE.SpriteMaterial).opacity = isHot ? a : 0;
        const pos = l.stem.geometry.attributes.position as THREE.BufferAttribute;
        pos.setXYZ(0, l.peak.x, y - 1.4, l.peak.z);
        pos.setXYZ(1, l.peak.x, y + 0.55, l.peak.z);
        pos.needsUpdate = true;
        (l.stem.material as THREE.LineBasicMaterial).opacity = a * (isHot ? 1 : 0.5);
      });
    },
  });
  if (!stage) return null;
  const { scene, small } = stage;

  const geo = new THREE.PlaneGeometry(34, 84, small ? 90 : 170, small ? 220 : 420);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, -22);
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, transparent: true });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  scene.add(mesh);

  PEAKS.forEach((peak, idx) => {
    if (small && peak.tag !== 'HIGH INTENT') return;
    const a = labelTexture(peak.label, peak.tag, false);
    const b = labelTexture(peak.label, 'SEARCHING NOW', true);
    const mk = (tex: THREE.Texture) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, opacity: 0 }));
      sp.center.set(0.08, 0);
      sp.renderOrder = 5;
      scene.add(sp);
      return sp;
    };
    const stemGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    const stem = new THREE.Line(stemGeo, new THREE.LineBasicMaterial({ color: '#0070B8', transparent: true, opacity: 0, depthTest: false }));
    stem.frustumCulled = false;
    stem.renderOrder = 4;
    scene.add(stem);
    labels.push({ sprite: mk(a.tex), hotSprite: mk(b.tex), stem, peak, idx, aspect: a.aspect });
  });

  return {
    setProgress(v: number) {
      progress = v;
    },
    setIntro(v: number) {
      intro = v;
    },
    setFade(v: number) {
      fade = v;
    },
    setActive(i: number) {
      active = i;
      const k = PEAKS[i];
      if (k) uniforms.uPulse.value.set(k.x, k.z);
      pulseT = 0;
    },
    destroy: stage.destroy,
  };
}
