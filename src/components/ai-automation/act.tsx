'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import gsap from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { HIDDEN, letters, SHOWN } from './motion';
import { useGsap } from './parts';

type Scene = { setProgress: (p: number) => void; destroy: () => void } | null;
export type Line = { at: [number, number]; node: ReactNode };

// A chapter opening: a 3D scene held on screen while the scroll plays it, with lines of text that
// rise and leave at their own moments (at: start and end, 0..1)
export default function Act({ id, bg, place, lines, create, children, height, shade = true }: {
  id: string; bg: string; place: 'top' | 'bottom'; lines: Line[]; height: string; shade?: boolean;
  create: (mount: HTMLElement, o: { reduced: boolean }) => Scene; children?: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const mount = useRef<HTMLDivElement>(null);
  const scene = useRef<Scene>(null);
  const at = useRef(0);

  useEffect(() => {
    let dead = false;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const make = () => {
      if (dead || scene.current) return;
      scene.current = create(mount.current!, { reduced });
      scene.current?.setProgress(at.current);
    };
    // Built shortly before it is reached, so the page itself starts light
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      document.fonts.ready.then(make);
    }, { rootMargin: '250% 0px' });
    io.observe(ref.current!);
    return () => {
      dead = true;
      io.disconnect();
      scene.current?.destroy();
      scene.current = null;
    };
  }, [create]);

  useGsap(ref, (q, el) => {
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.5, onUpdate: (s) => { at.current = s.progress; scene.current?.setProgress(s.progress); } },
    });
    tl.to({}, { duration: 1 }, 0);
    const splits: SplitText[] = [];
    q('.ai-line').forEach((line, i) => {
      const [a, b] = lines[i].at;
      const bits = line.querySelectorAll('.ai-bit');
      const parts = [...bits].flatMap((bit) => letters(bit, splits));
      if (a > 0) {
        tl.set(line, { autoAlpha: 1 }, a).fromTo(parts, HIDDEN, { ...SHOWN, duration: 0.05, stagger: { amount: 0.035 }, ease: 'power3.out' }, a);
      } else {
        gsap.from(parts, { ...HIDDEN, duration: 1.2, stagger: { amount: 0.45 }, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 45%' } });
      }
      if (b < 1) tl.to(bits, { yPercent: -115, duration: 0.04, stagger: 0.008, ease: 'power2.in' }, b - 0.05).set(line, { autoAlpha: 0 }, b + 0.01);
    });
    q('.ai-late').forEach((e) => tl.fromTo(e, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.05 }, +e.dataset.at!));
    return () => {
      tl.kill();
      splits.forEach((s) => s.revert());
    };
  });

  return (
    <section id={id} ref={ref} className="ai-act relative text-white" style={{ height, backgroundColor: bg }}>
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div ref={mount} className={`absolute inset-0 touch-pan-y ${place === 'top' ? '' : ''}`} aria-hidden />
        {shade && <div className={`pointer-events-none absolute inset-x-0 ${place === 'top' ? 'top-0 h-[46%]' : 'bottom-0 h-[62%]'}`} style={{ background: `linear-gradient(${place === 'top' ? 180 : 0}deg, ${bg} 38%, ${bg}00)` }} aria-hidden />}
        {lines.map((l, i) => (
          <div key={i} className={`ai-line pointer-events-none absolute inset-x-0 px-5 md:px-10 ${place === 'top' ? 'top-[12svh]' : 'bottom-[7svh]'} ${i ? 'invisible' : ''}`}>{l.node}</div>
        ))}
        {children}
      </div>
    </section>
  );
}

// One masked line of an Act
export const Bit = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <span className="block overflow-hidden pb-[0.14em]"><span className={`ai-bit block ${className}`}>{children}</span></span>
);
