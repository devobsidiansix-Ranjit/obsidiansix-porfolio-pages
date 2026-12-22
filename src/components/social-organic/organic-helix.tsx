'use client';

import { useEffect, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { thumb, type OrganicPost } from './organic-data';

// Real posts arranged on a spiral. The page pins the section and writes scroll progress into
// `progress`; the camera descends the spiral while it turns, so a new post swings to the front
// every few hundred pixels. Hover lights a card, a click / tap likes it.

// p: 0..1 through the pinned scroll. enter: 1 = section below the viewport, 0 = pinned, -1 = scrolled past
export type HelixProgress = { p: number; enter: number };

const PER_TURN = 7;
const ANGLE_STEP = (Math.PI * 2) / PER_TURN;
const Y_STEP = 0.62;
const CARD_W = 1.5;
const CARD_H = 2;

const VERT = /* glsl */ `
uniform float uBend;
uniform float uHover;
varying vec2 vUv;
varying float vFacing;
varying float vDepth;
void main(){
  vUv=uv;
  vec3 p=position;
  // Bend the card around the spiral, more while scrolling fast
  float x=p.x/${(CARD_W / 2).toFixed(2)};
  p.z-=x*x*(0.12+uBend);
  p*=1.0+uHover*0.06;
  vec4 world=modelMatrix*vec4(p,1.0);
  vec3 n=normalize(mat3(modelMatrix)*vec3(0.0,0.0,1.0));
  vFacing=dot(n,normalize(cameraPosition-world.xyz));
  vec4 mv=viewMatrix*world;
  vDepth=-mv.z;
  gl_Position=projectionMatrix*mv;
}
`;

const FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform vec4 uCrop;
uniform float uReady;
uniform float uHover;
uniform float uFade;
uniform vec3 uTint;
uniform vec3 uBack;
varying vec2 vUv;
varying float vFacing;
varying float vDepth;
float roundedBox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.0))+min(max(q.x,q.y),0.0)-r;}
void main(){
  vec2 p=(vUv-0.5)*vec2(${CARD_W.toFixed(2)},${CARD_H.toFixed(2)});
  float d=roundedBox(p,vec2(${(CARD_W / 2).toFixed(2)},${(CARD_H / 2).toFixed(2)}),0.09);
  float mask=1.0-smoothstep(-0.004,0.004,d);
  if(mask<0.01) discard;
  vec3 col;
  if(gl_FrontFacing){
    vec3 img=texture2D(uMap,vUv*uCrop.xy+uCrop.zw).rgb;
    img=mix(uTint,img,uReady);
    float lit=smoothstep(-0.1,0.9,vFacing);
    col=img*mix(0.28,1.0,lit);
    col=mix(col,col*1.08+0.04,uHover);
  } else {
    col=uBack;
  }
  float fog=1.0-smoothstep(7.5,14.0,vDepth);
  gl_FragColor=vec4(col,mask*fog*uFade*(gl_FrontFacing?1.0:0.55));
  #include <colorspace_fragment>
}
`;

type Card = { mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; post: number; hover: number };

export default function OrganicHelix({
  posts,
  count = 21,
  progress,
  onActive,
  onLike,
}: {
  posts: OrganicPost[];
  count?: number;
  progress: MutableRefObject<HelixProgress>;
  onActive: (cardIndex: number) => void;
  onLike: (postIndex: number, x: number, y: number) => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const onActiveRef = useRef(onActive);
  const onLikeRef = useRef(onLike);
  onActiveRef.current = onActive;
  onLikeRef.current = onLike;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:pan-y';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 40);
    const group = new THREE.Group();
    scene.add(group);

    const geometry = new THREE.PlaneGeometry(CARD_W, CARD_H, 24, 1);
    const loader = new THREE.TextureLoader();
    const textures = posts.map((post) => {
      // 640px copy; uploaded to the GPU as soon as it loads so no upload happens mid-scroll.
      // uReady fades in per card once the image arrives (see tick)
      const tex = loader.load(thumb(post.src, 640), (t) => renderer.initTexture(t));
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      tex.generateMipmaps = true;
      return tex;
    });
    const tints = ['#0070B8', '#052D69', '#086DDD', '#FCEBE0'];

    let radius = 3.2;
    const cards: Card[] = Array.from({ length: count }, (_, i) => {
      const post = i % posts.length;
      const material = new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        uniforms: {
          uMap: { value: textures[post] },
          // Taller images (e.g. 9:16 screenshots) are cropped from the top to fill the 3:4 card
          uCrop: { value: (() => {
            const h = Math.min(1, (posts[post].aspect ?? CARD_W / CARD_H) / (CARD_W / CARD_H));
            return new THREE.Vector4(1, h, 0, 0); // keep the bottom: that is where the view count sits
          })() },
          uReady: { value: 0 },
          uHover: { value: 0 },
          uBend: { value: 0 },
          uFade: { value: 1 },
          uTint: { value: new THREE.Color(tints[i % tints.length]) },
          uBack: { value: new THREE.Color('#2A2960') },
        },
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.userData.index = i;
      group.add(mesh);
      return { mesh, post, hover: 0 };
    });

    const place = () => {
      cards.forEach((c, i) => {
        const a = i * ANGLE_STEP;
        c.mesh.position.set(Math.sin(a) * radius, -i * Y_STEP, Math.cos(a) * radius);
        c.mesh.rotation.y = a;
      });
    };

    let mobile = false;
    const resize = () => {
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      const aspect = w / h;
      mobile = aspect < 0.8;
      radius = mobile ? 2.3 : 3.2;
      place();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.5));
      renderer.setSize(w, h, false);
      camera.aspect = aspect;
      camera.fov = mobile ? 58 : 40;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    let visible = false;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(host);

    // Pointer + raycasting
    const pointer = { nx: 0, ny: 0, inside: false, downX: 0, downY: 0 };
    const look = { x: 0, y: 0 };
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let hovered = -1;
    const tmpN = new THREE.Vector3();
    const tmpQ = new THREE.Quaternion();

    const toNdc = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      pointer.nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };
    const pick = () => {
      ndc.set(pointer.nx, pointer.ny);
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(
        cards.map((c) => c.mesh),
        false
      );
      // Only cards that face the camera count
      const hit = hits.find((h) => {
        tmpN.set(0, 0, 1).applyQuaternion(h.object.getWorldQuaternion(tmpQ));
        return tmpN.dot(raycaster.ray.direction) < -0.2;
      });
      return hit ? (hit.object.userData.index as number) : -1;
    };
    const onMove = (e: PointerEvent) => {
      toNdc(e);
      pointer.inside = true;
    };
    const onLeave = () => {
      pointer.inside = false;
    };
    const onDown = (e: PointerEvent) => {
      pointer.downX = e.clientX;
      pointer.downY = e.clientY;
    };
    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - pointer.downX, e.clientY - pointer.downY) > 8) return;
      toNdc(e);
      const i = pick();
      if (i < 0) return;
      const rect = host.getBoundingClientRect();
      cards[i].hover = 1.6; // pop
      onLikeRef.current(cards[i].post, e.clientX - rect.left, e.clientY - rect.top);
    };
    host.addEventListener('pointermove', onMove);
    host.addEventListener('pointerleave', onLeave);
    host.addEventListener('pointerdown', onDown);
    host.addEventListener('pointerup', onUp);

    const smooth = { s: 0, enter: 1 };
    let lastActive = -1;
    let lastS = 0;
    let raf = 0;
    let frame = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!visible || document.hidden) return;
      frame++;

      // Position along the spiral (in cards), plus fly-in / fly-out while the section enters or leaves
      const target = progress.current.p * (count - 1);
      smooth.s += (target - smooth.s) * 0.09;
      const enter = progress.current.enter;
      smooth.enter += (enter - smooth.enter) * 0.15;
      const speed = Math.abs(smooth.s - lastS);
      lastS = smooth.s;

      look.x += ((pointer.inside ? pointer.nx : 0) - look.x) * 0.05;
      look.y += ((pointer.inside ? pointer.ny : 0) - look.y) * 0.05;

      const s = smooth.s;
      group.rotation.y = -s * ANGLE_STEP;
      const camDist = radius + (mobile ? 5.4 : 5.2);
      const eIn = Math.max(0, smooth.enter);
      const eOut = Math.max(0, -smooth.enter);
      camera.position.set(look.x * 0.6, -s * Y_STEP + 0.35 + eIn * 2.2 - eOut * 2.6 + look.y * 0.3, camDist + eIn * 3 + eOut * 1.5);
      camera.lookAt(0, -s * Y_STEP - 0.15 + eIn * 0.8 - eOut * 1.2, 0);

      if (pointer.inside && frame % 2 === 0) hovered = pick();
      if (!pointer.inside) hovered = -1;
      host.style.cursor = hovered >= 0 ? 'pointer' : '';

      const bend = Math.min(0.5, speed * 3);
      const fade = 1 - Math.min(1, Math.abs(smooth.enter) * 1.2);
      cards.forEach((c, i) => {
        const goal = i === hovered ? 1 : 0;
        c.hover += (goal - c.hover) * 0.12;
        const u = c.mesh.material.uniforms;
        u.uHover.value = Math.min(1, c.hover);
        u.uBend.value = bend;
        u.uFade.value = Math.max(0.15, fade);
        if (u.uReady.value < 1 && textures[c.post].image) u.uReady.value = Math.min(1, u.uReady.value + 0.06);
      });

      const active = Math.round(Math.min(count - 1, Math.max(0, s)));
      if (active !== lastActive) {
        lastActive = active;
        onActiveRef.current(active);
      }
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
      host.removeEventListener('pointerdown', onDown);
      host.removeEventListener('pointerup', onUp);
      cards.forEach((c) => c.mesh.material.dispose());
      textures.forEach((t) => t.dispose());
      geometry.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [posts, count, progress]);

  return <div ref={hostRef} className="absolute inset-0" data-cursor="Like" />;
}
