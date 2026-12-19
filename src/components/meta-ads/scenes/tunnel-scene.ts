import * as THREE from 'three';
import { createStage, smooth, rng } from './stage';
import { SPECS, creativeTexture, type Spec } from './ad-art';

// Hero: an endless tunnel of ad creatives streaming toward the camera. Scrolling floors the
// throttle (warp streaks stretch with speed), then one feed ad breaks out of the stream, brakes
// and locks dead centre at phone size: the "thumb-stop". The tunnel keeps drifting at the edges,
// so the pinned frame is never empty. setProgress(0..1) is the pinned scroll, setIntro(0..1) the load.

const FAR = -72;
const NEAR = 2;
export const LOCK_FRAC = 0.62; // locked card height as a fraction of the viewport height

const ASPECT: Record<Spec['kind'], number> = { feed: 1.25, carousel: 1, offer: 1.25, lead: 1.25, story: 16 / 9, reel: 16 / 9 };

export function createTunnelScene(mount: HTMLElement, opts: { onFrame?: (p: number, speed: number) => void } = {}) {
  let progress = 0;
  let p = 0;
  let intro = 0;
  let speed = 0;
  let travel = 0;

  type Card = { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; a: number; r: number; spin: number; seed: number };
  const cards: Card[] = [];
  const fov = 50;

  const stage = createStage(mount, {
    fov,
    antialias: true,
    tick(t, dt) {
      const pp = p;
      p += (progress - p) * (1 - Math.exp(-dt * 5));
      const lockK = smooth(0.5, 0.82, p);
      const rush = smooth(0.04, 0.42, p) * (1 - smooth(0.48, 0.72, p));
      const scrollVel = Math.min(Math.abs(p - pp) / Math.max(dt, 1e-3), 1.5);
      const target = 3.2 + rush * 46 + scrollVel * 14 + (1 - intro) * 40 - lockK * 1.6;
      speed += (target - speed) * (1 - Math.exp(-dt * 3));
      travel += speed * dt;

      const cam = stage!.camera;
      const m = stage!.mouse;
      const free = 1 - lockK;
      cam.position.set(m.x * 0.7 * free, m.y * 0.45 * free, 0);
      cam.lookAt(m.x * 0.2 * free, m.y * 0.15 * free, -20);
      cam.rotation.z += Math.sin(t * 0.3) * 0.02 * free + rush * Math.sin(t * 0.9) * 0.03;

      // Stream of cards: wrap from near to far; part the centre as the hero card arrives
      const push = 1 + lockK * 0.9;
      cards.forEach((c) => {
        let z = c.mesh.position.z + speed * dt;
        if (z > NEAR) {
          z -= NEAR - FAR;
          c.a = c.seed * 100 + travel * 0.01;
        }
        const ang = c.a + t * 0.05 * c.spin;
        c.mesh.position.set(Math.cos(ang) * c.r * push, Math.sin(ang) * c.r * push * 0.8, z);
        c.mesh.rotation.set(
          -Math.sin(ang) * 0.25 + Math.sin(t * 0.7 + c.seed * 9) * 0.08,
          Math.cos(ang) * 0.35,
          Math.sin(t * 0.4 * c.spin + c.seed * 6) * 0.15,
        );
        const near = 1 - smooth(-3.5, NEAR, z); // fade before it reaches the lens
        const far = smooth(FAR, FAR + 14, z);
        c.mat.opacity = near * far * intro * (1 - lockK * 0.45);
        c.mat.visible = c.mat.opacity > 0.01;
      });

      // Warp streaks: length grows with speed
      const pos = streakGeo.attributes.position.array as Float32Array;
      const len = 0.05 + speed * 0.075;
      for (let i = 0; i < streaks.length; i++) {
        const s = streaks[i];
        s.z += speed * dt * 1.4;
        if (s.z > NEAR) s.z -= NEAR - FAR;
        const x = s.x * push;
        const y = s.y * push;
        pos.set([x, y, s.z, x, y, s.z - len], i * 6);
      }
      streakGeo.attributes.position.needsUpdate = true;
      streakMat.opacity = Math.min(0.75, 0.08 + speed * 0.018) * intro;

      // Hero card: rides in from the far end, brakes and locks centre
      const k = smooth(0.46, 0.84, p);
      const e = 1 - Math.pow(1 - k, 3);
      const lockZ = -lockDist();
      hero.position.set(
        (1 - e) * 1.6 + m.x * 0.06 * lockK,
        (1 - e) * -0.6 + m.y * 0.04 * lockK,
        THREE.MathUtils.lerp(FAR + 10, lockZ, e),
      );
      hero.rotation.set(
        (1 - e) * 0.9 + Math.sin(t * 0.8) * 0.02 * lockK - m.y * 0.05 * lockK,
        (1 - e) * -2.2 + m.x * 0.08 * lockK,
        (1 - e) * 0.5,
      );
      heroMat.opacity = smooth(0.46, 0.56, p);
      heroMat.visible = heroMat.opacity > 0.01;
      opts.onFrame?.(p, speed);
    },
  });
  if (!stage) return null;
  const { scene, small } = stage;
  scene.fog = new THREE.Fog(0x19183a, 18, 66);

  const lockDist = () => 1.6 / (LOCK_FRAC * 2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)));

  // Shared textures, one per creative
  const texes = SPECS.map((s) => creativeTexture(s, 384, Math.round(384 * ASPECT[s.kind])));
  const geos = new Map<number, THREE.PlaneGeometry>();
  const geoFor = (asp: number) => {
    if (!geos.has(asp)) geos.set(asp, new THREE.PlaneGeometry(1, asp));
    return geos.get(asp)!;
  };
  const rand = rng(7);
  const N = small ? 20 : 42;
  for (let i = 0; i < N; i++) {
    const si = i % SPECS.length;
    const mat = new THREE.MeshBasicMaterial({ map: texes[si], transparent: true, depthWrite: false, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geoFor(ASPECT[SPECS[si].kind]), mat);
    const seed = rand();
    mesh.scale.setScalar(small ? 1.1 : 1.35);
    mesh.position.z = FAR + (i / N) * (NEAR - FAR - 4);
    scene.add(mesh);
    cards.push({ mesh, mat, a: seed * Math.PI * 2 + i * 2.4, r: (small ? 1.7 : 2.6) + rand() * (small ? 1.8 : 3.4), spin: rand() > 0.5 ? 1 : -1, seed });
  }

  // Streaks
  const SN = small ? 140 : 320;
  const streaks = Array.from({ length: SN }, () => {
    const a = rand() * Math.PI * 2;
    const r = 1.2 + rand() * 9;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.8, z: FAR + rand() * (NEAR - FAR) };
  });
  const streakGeo = new THREE.BufferGeometry();
  streakGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SN * 6), 3));
  const streakMat = new THREE.LineBasicMaterial({ color: 0xe7f5fd, transparent: true, opacity: 0, depthWrite: false });
  scene.add(new THREE.LineSegments(streakGeo, streakMat));

  // Hero card: a full-height feed post (9:16)
  const heroSpec: Spec = { ...SPECS[0], kind: 'feed', head: 'Made for mornings' };
  const heroTex = creativeTexture(heroSpec, 640, Math.round(640 * (16 / 9)));
  const heroMat = new THREE.MeshBasicMaterial({ map: heroTex, transparent: true, opacity: 0, fog: false });
  const hero = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.6), heroMat);
  hero.renderOrder = 10;
  scene.add(hero);

  return {
    setProgress(v: number) {
      progress = v;
    },
    setIntro(v: number) {
      intro = v;
    },
    destroy: stage.destroy,
  };
}
