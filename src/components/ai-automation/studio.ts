import * as THREE from 'three';

// Shared pieces for the chapter openings: metal, rounded screens, soft glows and quiet image loading
const mix = THREE.MathUtils.lerp;

// A rounded rectangle whose uv covers the given part of an image (x0, y0, x1, y1 from the top left)
export function card(w: number, h: number, r: number, [x0, y0, x1, y1] = [0, 0, 1, 1]) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y).lineTo(x + w - r, y).absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r).absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h).absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r).absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  const g = new THREE.ShapeGeometry(s, 10);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, mix(x0, x1, p.getX(i) / w + 0.5), 1 - mix(y1, y0, p.getY(i) / h + 0.5));
  return { face: g, shape: s };
}

// What the metal reflects, painted flat as a 360 degree view: a bright ceiling, a dark band at eye
// level, studio lights in front and a coloured wall behind. Ready at once, unlike a filtered environment.
export function room(walls: [number, string][], rim: [string, string, string], dark: string, key = '#FFEBDA') {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const g = c.getContext('2d')!;
  const v = g.createLinearGradient(0, 0, 0, 512);
  walls.forEach(([k, x]) => v.addColorStop(k, x));
  g.fillStyle = v;
  g.fillRect(0, 0, 1024, 512);
  const back = g.createRadialGradient(256, 250, 0, 256, 250, 120);
  rim.forEach((x, i) => back.addColorStop(i / 2, x));
  g.fillStyle = back;
  g.fillRect(0, 0, 512, 512);
  const light = (x: number, y: number, w: number, h: number, color: string, blur: number) => {
    g.shadowColor = g.fillStyle = color;
    g.shadowBlur = blur;
    g.beginPath();
    g.roundRect(x, y, w, h, 8);
    g.fill();
  };
  light(590, 110, 46, 128, '#FFFFFF', 14);
  light(905, 120, 22, 118, key, 12);
  light(672, 130, 24, 110, dark, 8);
  light(690, 46, 160, 24, '#FFFFFF', 12);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
}

export function halo(stops: [number, string][]) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([a, b]) => r.addColorStop(a, b));
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

// Screens are decoded off the main thread and sent to the GPU one at a time, so the scroll stays smooth
export function screenLoader(renderer: THREE.WebGLRenderer, folder: string, isDead: () => boolean) {
  const loader = new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none' });
  let queue = Promise.resolve();
  return (name: string) => {
    const t = new THREE.Texture();
    t.flipY = false;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    queue = queue.then(async () => {
      if (isDead()) return;
      t.image = await loader.loadAsync(`/ai/${folder}/${name}.webp`);
      if (isDead()) return;
      t.needsUpdate = true;
      renderer.initTexture(t);
      await new Promise((ok) => setTimeout(ok, 90));
    }).catch(() => {});
    return t;
  };
}

// A thin device body with its face at z = 0
export function slab(w: number, h: number, r: number, d: number, mat: THREE.Material) {
  const g = new THREE.ExtrudeGeometry(card(w, h, r).shape, { depth: d, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 10 });
  return new THREE.Mesh(g.translate(0, 0, -d - 0.02), mat);
}

export const screenFace = (map: THREE.Texture) => new THREE.MeshBasicMaterial({ map, toneMapped: false });
