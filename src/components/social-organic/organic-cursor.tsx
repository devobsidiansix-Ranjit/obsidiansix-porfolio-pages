'use client';

import { useEffect, useRef, type RefObject } from 'react';

// Modern cursor (mouse only):
// - default: small white dot with difference blending (visible on every background), stretches with speed
// - links / buttons: grows into a lens that inverts what is under it, and leans towards magnetic buttons
// - [data-cursor="Label"]: morphs into an orange pill with the label and an icon
// Updates the DOM directly, so hovering never re-renders the page.

const ICONS: Record<string, string> = { drag: '↔', like: '♥', shuffle: '⟳', go: '↓' };

export default function OrganicCursor({ rootRef }: { rootRef: RefObject<HTMLElement | null> }) {
  const dotRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const iconRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const dot = dotRef.current;
    const pill = pillRef.current;
    const text = textRef.current;
    const icon = iconRef.current;
    if (!root || !dot || !pill || !text || !icon) return;

    // Phones / tablets: keep the native behaviour (some report a "fine" pointer, so check touch too)
    const isTouch = navigator.maxTouchPoints > 0 && window.matchMedia('(any-pointer: coarse)').matches;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches || isTouch) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const mouse = { x: -100, y: -100 };
    const dotPos = { x: -100, y: -100 };
    const pillPos = { x: -100, y: -100 };
    const anim = { dot: 1, pill: 0, opacity: 0, press: 1, stretch: 0, angle: 0 };
    let mode: 'default' | 'hover' | 'label' = 'default';
    let magnet: HTMLElement | null = null;
    let visible = false;
    let enabled = false;

    const enable = (on: boolean) => {
      if (enabled === on) return;
      enabled = on;
      root.classList.toggle('so-cursor-on', on);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') {
        visible = false;
        enable(false);
        return;
      }
      if (!visible) {
        // Appear where the mouse is, never fly in from the corner
        dotPos.x = pillPos.x = e.clientX;
        dotPos.y = pillPos.y = e.clientY;
      }
      visible = true;
      enable(true);
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };

    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const t = (e.target as HTMLElement).closest<HTMLElement>('[data-cursor], a, button, input, [role="button"]');
      const label = t?.dataset.cursor;
      magnet = t?.classList.contains('so-magnetic') ? t : null;
      if (label && label !== '•') {
        mode = 'label';
        const key = label.toLowerCase();
        text.textContent = label.replace('♥', '').trim();
        icon.textContent = label.includes('♥') ? '♥' : ICONS[key] ?? '↗';
      } else {
        mode = t ? 'hover' : 'default';
      }
    };

    const onDown = (e: PointerEvent) => {
      onMove(e);
      anim.press = 0.78;
    };
    const onUp = () => {
      anim.press = 1;
    };
    const onLeaveWindow = () => {
      visible = false;
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    document.documentElement.addEventListener('pointerleave', onLeaveWindow);
    root.addEventListener('pointerover', onOver);

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const k = (rate: number) => 1 - Math.pow(1 - rate, dt * 60); // frame-rate independent lerp

      // Lean towards the centre of magnetic buttons
      let tx = mouse.x;
      let ty = mouse.y;
      if (magnet && mode !== 'default') {
        const r = magnet.getBoundingClientRect();
        tx += (r.left + r.width / 2 - tx) * 0.25;
        ty += (r.top + r.height / 2 - ty) * 0.25;
      }

      const px = dotPos.x;
      const py = dotPos.y;
      dotPos.x += (tx - dotPos.x) * k(0.28);
      dotPos.y += (ty - dotPos.y) * k(0.28);
      pillPos.x += (tx - pillPos.x) * k(0.18);
      pillPos.y += (ty - pillPos.y) * k(0.18);

      // Squash & stretch along the direction of travel (dot only)
      const vx = dotPos.x - px;
      const vy = dotPos.y - py;
      const speed = Math.hypot(vx, vy);
      if (speed > 0.4) anim.angle = Math.atan2(vy, vx);
      anim.stretch += (Math.min(speed / 30, 0.55) * (mode === 'default' ? 1 : 0.2) - anim.stretch) * k(0.2);

      const dotGoal = mode === 'label' ? 0 : mode === 'hover' ? 4.6 : 1;
      anim.dot += (dotGoal - anim.dot) * k(0.16);
      anim.pill += ((mode === 'label' ? 1 : 0) - anim.pill) * k(0.2);
      anim.opacity += ((visible ? 1 : 0) - anim.opacity) * k(0.2);

      const s = anim.dot * anim.press;
      dot.style.opacity = String(anim.opacity);
      dot.style.transform =
        `translate3d(${dotPos.x}px, ${dotPos.y}px, 0) translate(-50%, -50%) rotate(${anim.angle}rad) ` +
        `scale(${s * (1 + anim.stretch)}, ${s * (1 - anim.stretch * 0.45)})`;
      pill.style.opacity = String(anim.opacity * Math.min(1, anim.pill * 1.4));
      pill.style.transform = `translate3d(${pillPos.x}px, ${pillPos.y}px, 0) translate(-50%, -50%) scale(${Math.max(0.001, anim.pill * anim.press)})`;
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.documentElement.removeEventListener('pointerleave', onLeaveWindow);
      root.removeEventListener('pointerover', onOver);
      root.classList.remove('so-cursor-on');
    };
  }, [rootRef]);

  return (
    <>
      {/* Separate fixed layers: the dot needs page-level difference blending, the pill must not invert */}
      <div
        ref={dotRef}
        aria-hidden="true"
        className="so-cursor pointer-events-none fixed left-0 top-0 z-[70] h-3 w-3 rounded-full bg-white opacity-0 mix-blend-difference will-change-transform"
      />
      <div
        ref={pillRef}
        aria-hidden="true"
        className="so-cursor pointer-events-none fixed left-0 top-0 z-[71] flex items-center gap-2 whitespace-nowrap rounded-full bg-brand-grad py-2.5 pl-4 pr-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-white opacity-0 shadow-[0_12px_30px_-10px_rgba(0, 112, 184,0.7)] will-change-transform"
      >
        <span ref={textRef} />
        <span ref={iconRef} className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-[11px] leading-none text-[#0070B8]" />
      </div>
    </>
  );
}
