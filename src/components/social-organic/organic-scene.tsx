'use client';

import { useEffect, useRef, type MutableRefObject, type RefObject } from 'react';
import * as THREE from 'three';

// Fixed WebGL layer behind the whole page: a morphing "organic" blob that travels between
// sections (driven by `state`, which the page tweens on scroll) plus a field of drifting particles
// tinted with the page's current text colour.

export type BlobState = {
  x: number; // -1..1 of the viewport width
  y: number; // -1..1 of the viewport height
  s: number; // size, relative to viewport height
  o: number; // opacity
  m: number; // 0 = warm (orange / peach), 1 = cool (blue / sky)
};

const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
`;

const BLOB_VERT = /* glsl */ `
uniform float uTime;
uniform float uAmp;
uniform vec2 uMouse;
varying vec3 vNormal;
varying vec3 vView;
varying float vNoise;
${NOISE}
float field(vec3 p){
  return snoise(p*1.25+vec3(uTime*0.22,uTime*0.17,-uTime*0.12))*0.62;
}
void main(){
  vec3 p=position;
  float n=field(p+vec3(uMouse*0.6,0.0));
  vec3 displaced=p+normal*n*uAmp;
  // Approximate the displaced normal from two neighbours
  vec3 t=normalize(cross(normal,vec3(0.0,1.0,0.0)+vec3(0.0001)));
  vec3 b=normalize(cross(normal,t));
  float e=0.02;
  vec3 pt=p+t*e; vec3 pb=p+b*e;
  vec3 dt=pt+normalize(pt)*field(pt+vec3(uMouse*0.6,0.0))*uAmp;
  vec3 db=pb+normalize(pb)*field(pb+vec3(uMouse*0.6,0.0))*uAmp;
  vec3 nrm=normalize(cross(dt-displaced,db-displaced));
  if(dot(nrm,normal)<0.0) nrm=-nrm;
  vNoise=n;
  vec4 mv=modelViewMatrix*vec4(displaced,1.0);
  vNormal=normalize(normalMatrix*nrm);
  vView=normalize(-mv.xyz);
  gl_Position=projectionMatrix*mv;
}
`;

const BLOB_FRAG = /* glsl */ `
uniform vec3 uA;
uniform vec3 uB;
uniform vec3 uRim;
uniform float uOpacity;
varying vec3 vNormal;
varying vec3 vView;
varying float vNoise;
void main(){
  vec3 n=normalize(vNormal);
  float fres=pow(1.0-max(dot(n,vView),0.0),2.2);
  vec3 light=normalize(vec3(-0.4,0.8,0.6));
  float diff=max(dot(n,light),0.0);
  float spec=pow(max(dot(reflect(-light,n),vView),0.0),28.0);
  vec3 col=mix(uA,uB,smoothstep(-0.45,0.55,vNoise+n.y*0.35));
  col*=0.72+diff*0.38;
  col=mix(col,uRim,fres*0.75);
  col+=spec*0.35;
  gl_FragColor=vec4(col,uOpacity);
  #include <colorspace_fragment>
}
`;

const DUST_VERT = /* glsl */ `
attribute float aSeed;
uniform float uTime;
uniform float uScroll;
uniform float uPixel;
uniform float uHeight;
varying float vAlpha;
void main(){
  vec3 p=position;
  float speed=0.08+fract(aSeed*13.7)*0.14;
  // Rise slowly, and move against the scroll for depth parallax; wrap vertically
  p.y=mod(p.y+uTime*speed+uScroll*(0.4+fract(aSeed*7.1)*0.8)+uHeight*0.5,uHeight)-uHeight*0.5;
  p.x+=sin(uTime*0.4+aSeed*20.0)*0.18;
  vec4 mv=modelViewMatrix*vec4(p,1.0);
  gl_PointSize=(1.6+fract(aSeed*3.3)*3.2)*uPixel*(6.0/-mv.z);
  vAlpha=0.25+fract(aSeed*5.9)*0.6;
  gl_Position=projectionMatrix*mv;
}
`;

const DUST_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying float vAlpha;
void main(){
  float d=length(gl_PointCoord-0.5);
  if(d>0.5) discard;
  float a=smoothstep(0.5,0.1,d)*vAlpha*uOpacity;
  gl_FragColor=vec4(uColor,a);
  #include <colorspace_fragment>
}
`;

// The globe keeps its original warm look, in a lighter orange than the old #FD7B28
const WARM = { a: '#FF9F5A', b: '#FCEBE0', rim: '#FFB98A' };
const COOL = { a: '#086DDD', b: '#E7F5FD', rim: '#8EC9FF' };

export default function OrganicScene({
  state,
  colorSource,
}: {
  state: MutableRefObject<BlobState>;
  colorSource: RefObject<HTMLElement | null>;
}) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'high-performance' });
    } catch {
      return; // No WebGL: the page still works without this layer
    }
    const mobile = window.matchMedia('(max-width: 767px)').matches;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    renderer.setClearColor(0x000000, 0);
    host.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = 'width:100%;height:100%;display:block';

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
    camera.position.z = 6;

    // Blob
    const blobGeo = new THREE.IcosahedronGeometry(1, mobile ? 12 : 20);
    const blobMat = new THREE.ShaderMaterial({
      vertexShader: BLOB_VERT,
      fragmentShader: BLOB_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uAmp: { value: 0.32 },
        uMouse: { value: new THREE.Vector2() },
        uA: { value: new THREE.Color(WARM.a) },
        uB: { value: new THREE.Color(WARM.b) },
        uRim: { value: new THREE.Color(WARM.rim) },
        uOpacity: { value: 1 },
      },
    });
    const blob = new THREE.Mesh(blobGeo, blobMat);
    scene.add(blob);

    // Dust
    const count = mobile ? 180 : 450;
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    const HEIGHT = 9;
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 14;
      positions[i * 3 + 1] = (Math.random() - 0.5) * HEIGHT;
      positions[i * 3 + 2] = -Math.random() * 6 + 1.5;
      seeds[i] = Math.random();
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    dustGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    const dustMat = new THREE.ShaderMaterial({
      vertexShader: DUST_VERT,
      fragmentShader: DUST_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uScroll: { value: 0 },
        uPixel: { value: 1 },
        uHeight: { value: HEIGHT },
        uColor: { value: new THREE.Color('#19183A') },
        uOpacity: { value: 0.55 },
      },
    });
    const dust = new THREE.Points(dustGeo, dustMat);
    scene.add(dust);

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      // Soft shapes: a low pixel ratio keeps this full-screen layer cheap
      const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 0.9 : 1.1);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      dustMat.uniforms.uPixel.value = dpr;
    };
    resize();
    window.addEventListener('resize', resize);

    const mouse = { x: 0, y: 0, lx: 0, ly: 0 };
    const onMove = (e: PointerEvent) => {
      mouse.x = e.clientX / window.innerWidth - 0.5;
      mouse.y = e.clientY / window.innerHeight - 0.5;
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    const warmA = new THREE.Color(WARM.a);
    const warmB = new THREE.Color(WARM.b);
    const warmR = new THREE.Color(WARM.rim);
    const coolA = new THREE.Color(COOL.a);
    const coolB = new THREE.Color(COOL.b);
    const coolR = new THREE.Color(COOL.rim);
    const fg = new THREE.Color();
    let lastFg = '';

    const smooth = { x: state.current.x, y: state.current.y, s: state.current.s, o: state.current.o, m: state.current.m };
    let lastScroll = window.scrollY;
    let vel = 0;
    let scrollAcc = 0;
    let raf = 0;
    let time = 0;
    let prev = performance.now();

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (document.hidden) return;
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      time += dt * (reduceMotion ? 0.25 : 1);

      // Scroll velocity: blob wobbles harder and dust streams faster while scrolling
      const sy = window.scrollY;
      const dy = sy - lastScroll;
      lastScroll = sy;
      vel += (Math.min(Math.abs(dy), 120) / 120 - vel) * 0.08;
      scrollAcc += dy / window.innerHeight;

      const t = state.current;
      const k = 1 - Math.pow(0.001, dt); // frame-rate independent easing
      smooth.x += (t.x - smooth.x) * k;
      smooth.y += (t.y - smooth.y) * k;
      smooth.s += (t.s - smooth.s) * k;
      smooth.o += (t.o - smooth.o) * k;
      smooth.m += (t.m - smooth.m) * k;
      mouse.lx += (mouse.x - mouse.lx) * k * 0.6;
      mouse.ly += (mouse.y - mouse.ly) * k * 0.6;

      const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
      const halfW = halfH * camera.aspect;
      const r = smooth.s * halfH * (camera.aspect < 0.8 ? 0.75 : 0.55);
      blob.position.set(smooth.x * halfW + mouse.lx * 0.35, smooth.y * halfH - mouse.ly * 0.35, 0);
      blob.scale.setScalar(Math.max(0.001, r));
      blob.rotation.y = time * 0.12 + mouse.lx * 0.6;
      blob.rotation.x = time * 0.07 + mouse.ly * 0.4;
      blob.visible = smooth.o > 0.01;

      const u = blobMat.uniforms;
      u.uTime.value = time;
      u.uAmp.value = 0.26 + vel * 0.35;
      (u.uMouse.value as THREE.Vector2).set(mouse.lx, mouse.ly);
      u.uOpacity.value = smooth.o;
      (u.uA.value as THREE.Color).copy(warmA).lerp(coolA, smooth.m);
      (u.uB.value as THREE.Color).copy(warmB).lerp(coolB, smooth.m);
      (u.uRim.value as THREE.Color).copy(warmR).lerp(coolR, smooth.m);

      // Dust takes the page's current text colour (the page scrubs it between section themes)
      const src = colorSource.current?.style.color;
      if (src && src !== lastFg) {
        lastFg = src;
        fg.setStyle(src);
      }
      dustMat.uniforms.uColor.value.copy(fg);
      dustMat.uniforms.uTime.value = time;
      dustMat.uniforms.uScroll.value = scrollAcc * 1.6;
      dust.position.x = -mouse.lx * 0.5;
      dust.position.y = mouse.ly * 0.3;

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      blobGeo.dispose();
      blobMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [state, colorSource]);

  return <div ref={hostRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-0" />;
}
