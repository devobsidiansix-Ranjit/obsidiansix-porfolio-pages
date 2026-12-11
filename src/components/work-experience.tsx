'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { CATEGORIES, PROJECTS, type Project } from '@/lib/projects';
import WorkWebGLScene from '@/components/work-webgl-scene';

export default function WorkExperience() {
  const [filter, setFilter] = useState<string>('ALL WORK');
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [chatOpen, setChatOpen] = useState<boolean>(false);
  const [chatInput, setChatInput] = useState<string>('');
  const [chatMessages, setChatMessages] = useState<{ from: 'user' | 'bot'; text: string }[]>([
    { from: 'bot', text: 'Ask about our WebGL builds, spatial installations, or availability.' },
  ]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [hoveringCard, setHoveringCard] = useState<boolean>(false);

  const headerRef = useRef<HTMLElement>(null);
  const filterRef = useRef<HTMLElement>(null);
  const cursorRingRef = useRef<HTMLDivElement>(null);
  const cursorDotRef = useRef<HTMLDivElement>(null);

  const filteredProjects = useMemo(
    () => (filter === 'ALL WORK' ? PROJECTS : PROJECTS.filter((p) => p.category === filter)),
    [filter]
  );

  const count = filteredProjects.length;
  const scrollStateRef = useRef<{ target: number; current: number; velocity: number }>({
    target: 0,
    current: 0,
    velocity: 0,
  });

  // Liquid morphing cursor follower (velocity stretch + smooth lag)
  useEffect(() => {
    const ring = cursorRingRef.current;
    const dot = cursorDotRef.current;
    if (!ring || !dot) return;

    const pos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const target = { x: pos.x, y: pos.y };
    let rafId = 0;

    const onMove = (e: PointerEvent) => {
      target.x = e.clientX;
      target.y = e.clientY;
    };

    const tick = () => {
      const dx = target.x - pos.x;
      const dy = target.y - pos.y;
      pos.x += dx * 0.16;
      pos.y += dy * 0.16;

      const speed = Math.min(Math.hypot(dx, dy) * 0.015, 0.45);
      const angle = Math.atan2(dy, dx) * (180 / Math.PI);

      dot.style.transform = `translate3d(${target.x - 3}px, ${target.y - 3}px, 0)`;
      ring.style.transform = `translate3d(${pos.x - 18}px, ${pos.y - 18}px, 0) rotate(${angle.toFixed(
        1
      )}deg) scale(${(1 + speed).toFixed(3)}, ${(1 - speed * 0.45).toFixed(3)})`;

      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(rafId);
    };
  }, []);

  // GSAP initial UI entrance
  useEffect(() => {
    const ctx = gsap.context(() => {
      if (headerRef.current) {
        gsap.from(headerRef.current, {
          y: -18,
          opacity: 0,
          duration: 0.9,
          ease: 'power3.out',
        });
      }
      if (filterRef.current) {
        gsap.from(filterRef.current, {
          x: -20,
          opacity: 0,
          duration: 0.9,
          delay: 0.12,
          ease: 'power3.out',
        });
      }
    });
    return () => ctx.revert();
  }, []);

  // Reset ring when filter changes
  useEffect(() => {
    scrollStateRef.current.target = 0;
    scrollStateRef.current.current = 0;
    scrollStateRef.current.velocity = 0;
    setActiveIndex(0);
  }, [filter]);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (selectedProject) {
        if (e.key === 'Escape') setSelectedProject(null);
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        gsap.to(scrollStateRef.current, {
          target: Math.round(scrollStateRef.current.target) + 1,
          duration: 0.75,
          ease: 'power3.out',
        });
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        gsap.to(scrollStateRef.current, {
          target: Math.round(scrollStateRef.current.target) - 1,
          duration: 0.75,
          ease: 'power3.out',
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedProject]);

  const stepRing = (dir: number) => {
    gsap.to(scrollStateRef.current, {
      target: Math.round(scrollStateRef.current.target) + dir,
      duration: 0.8,
      ease: 'power3.out',
    });
  };

  const goToIndex = (index: number) => {
    if (count === 0) return;
    const currentWrapped = ((Math.round(scrollStateRef.current.current) % count) + count) % count;
    let delta = index - currentWrapped;
    if (delta > count / 2) delta -= count;
    if (delta < -count / 2) delta += count;
    gsap.to(scrollStateRef.current, {
      target: Math.round(scrollStateRef.current.current) + delta,
      duration: 0.85,
      ease: 'power3.out',
    });
  };

  const handleFilterClick = (category: string) => {
    setFilter((prev) => (prev === category ? 'ALL WORK' : category));
  };

  const sendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    setChatMessages((prev) => [
      ...prev,
      { from: 'user', text: trimmed },
      {
        from: 'bot',
        text: `Thanks! We'd love to explore "${trimmed}". Reach out at hello@activetheory.net for a direct briefing.`,
      },
    ]);
    setChatInput('');
  };

  const currentProject = filteredProjects[activeIndex] ?? PROJECTS[0];

  return (
      <main className="relative h-screen w-screen cursor-none overflow-hidden bg-black font-sans text-ink select-none">
      {/* Real Three.js WebGL Curved Spiral 3D Slider + Theatre.js */}
      <WorkWebGLScene
        projects={filteredProjects}
        scrollStateRef={scrollStateRef}
        onActiveChange={setActiveIndex}
        onSelectProject={setSelectedProject}
        onHoverCardChange={setHoveringCard}
      />

      {/* Liquid Morphing Cursor */}
      <div
        ref={cursorRingRef}
        aria-hidden="true"
        className={`pointer-events-none fixed left-0 top-0 z-50 hidden h-9 w-9 rounded-full border transition-[border-color,width,height,background-color] duration-200 sm:block ${
          hoveringCard
            ? 'border-tealGlow/90 bg-tealGlow/10 shadow-[0_0_20px_rgba(35,228,203,0.45)]'
            : 'border-teal-100/50 bg-transparent'
        }`}
      />
      <div
        ref={cursorDotRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-50 hidden h-1.5 w-1.5 rounded-full bg-tealGlow shadow-[0_0_10px_#23e4cb] sm:block"
      />

      {/* Subtle Film Grain */}
      <div
        aria-hidden="true"
        className="grain-overlay pointer-events-none fixed inset-0 z-20 opacity-[0.08] mix-blend-screen"
      />

      {/* Top-Right Navigation & Project Pager */}
      <header
        ref={headerRef}
        className="fixed right-5 top-6 z-30 flex flex-col items-end gap-4 sm:right-10 sm:top-8 sm:gap-5"
      >
        <nav
          aria-label="Main navigation"
          className="flex h-11 min-w-[215px] items-center justify-evenly rounded-full border border-teal-100/35 bg-black/45 px-5 font-mono text-[11px] tracking-[0.08em] shadow-[inset_0_0_16px_rgba(180,240,231,0.06),0_10px_30px_rgba(0,0,0,0.35)] backdrop-blur-md sm:h-12 sm:min-w-[248px]"
        >
          <a href="#work" className="text-white transition-opacity hover:opacity-100">
            WORK
          </a>
          <svg
            aria-hidden="true"
            viewBox="0 0 46 10"
            className="h-2.5 w-10 text-white/75"
            fill="none"
          >
            <path
              d="M1 5C8 1 15 9 23 5C31 1 38 9 45 5"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </svg>
          <a
            href="mailto:hello@activetheory.net"
            className="text-white/75 transition-opacity hover:text-white hover:opacity-100"
          >
            CONTACT
          </a>
        </nav>

        <div className="flex h-9 items-center gap-2 rounded-md border border-teal-100/20 bg-black/35 px-1 font-mono text-[10px] tracking-[0.06em] text-teal-50/75 backdrop-blur-sm sm:h-10 sm:gap-3">
          <button
            type="button"
            onClick={() => stepRing(-1)}
            aria-label="Previous project"
            className="grid h-7 w-8 place-items-center rounded border border-teal-100/20 text-xs text-teal-50/80 transition hover:border-tealGlow hover:bg-tealGlow/10 hover:text-tealGlow sm:h-8 sm:w-8"
          >
            &lt;&lt;
          </button>
          <span className="max-w-[165px] truncate px-1 uppercase">
            {currentProject.client} - {currentProject.title.replace('\n', ' ')}
          </span>
          <button
            type="button"
            onClick={() => stepRing(1)}
            aria-label="Next project"
            className="grid h-7 w-8 place-items-center rounded border border-teal-100/20 text-xs text-teal-50/80 transition hover:border-tealGlow hover:bg-tealGlow/10 hover:text-tealGlow sm:h-8 sm:w-8"
          >
            &gt;&gt;
          </button>
        </div>
      </header>

      {/* Left-Side Category Filter & Ask Me Anything */}
      <aside
        ref={filterRef}
        aria-label="Filter projects by discipline"
        className="fixed bottom-16 left-5 z-30 flex flex-col items-start font-mono sm:bottom-auto sm:left-10 sm:top-1/2 sm:-translate-y-1/4"
      >
        <p className="mb-3 text-[10px] tracking-[0.08em] text-zinc-200/90 sm:mb-4 sm:text-[11px]">
          WHAT ARE YOU LOOKING FOR?
        </p>

        <div className="flex flex-col items-start gap-1">
          {filter !== 'ALL WORK' && (
            <button
              type="button"
              onClick={() => setFilter('ALL WORK')}
              className="flex items-center gap-2 py-1 text-[11px] tracking-[-0.02em] text-tealGlow transition hover:translate-x-1"
            >
              <span>-&gt;</span>
              <span>ALL WORK</span>
            </button>
          )}
          {CATEGORIES.map((category) => {
            const isSelected = filter === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => handleFilterClick(category)}
                className={`flex items-center gap-2.5 py-1 text-[11px] tracking-[-0.01em] transition-all duration-200 sm:text-xs ${
                  isSelected
                    ? 'translate-x-1 text-white'
                    : 'text-mutedLavender/75 hover:translate-x-1 hover:text-purple-200'
                }`}
              >
                <span className={isSelected ? 'text-tealGlow' : 'text-mutedLavender/70'}>-&gt;</span>
                <span>{category}</span>
              </button>
            );
          })}
        </div>

        {/* Ask Me Anything pill */}
        <button
          type="button"
          onClick={() => setChatOpen((prev) => !prev)}
          aria-expanded={chatOpen}
          className="mt-5 flex items-center gap-2.5 rounded-full border border-purple-300/25 bg-purple-950/20 px-5 py-2.5 text-[11px] tracking-[0.06em] text-purple-200/80 backdrop-blur-md transition hover:border-tealGlow/50 hover:text-white"
        >
          <span>{chatOpen ? 'CLOSE ASSISTANT' : 'ASK ME ANYTHING...'}</span>
          <span className="h-2.5 w-1.5 animate-blink bg-tealGlow shadow-[0_0_10px_#23e4cb]" />
        </button>

        {chatOpen && (
          <div className="mt-3 w-72 rounded-xl border border-tealGlow/25 bg-[#051013]/90 p-3.5 shadow-2xl backdrop-blur-xl">
            <div className="mb-2.5 max-h-32 space-y-2 overflow-y-auto text-[11px] leading-relaxed">
              {chatMessages.map((msg, idx) => (
                <p
                  key={idx}
                  className={msg.from === 'user' ? 'text-right text-tealGlow' : 'text-zinc-200/85'}
                >
                  {msg.text}
                </p>
              ))}
            </div>
            <form onSubmit={sendChat} className="flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Type a question..."
                className="w-full rounded-md border border-white/15 bg-black/40 px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-tealGlow"
              />
              <button
                type="submit"
                className="rounded-md border border-tealGlow/40 bg-tealGlow/15 px-2.5 py-1 text-[10px] text-tealGlow hover:bg-tealGlow/25"
              >
                SEND
              </button>
            </form>
          </div>
        )}
      </aside>

      {/* Bottom Center Scroll Indicator */}
      <div className="pointer-events-none fixed bottom-6 left-1/2 z-30 flex -translate-x-1/2 flex-col items-center gap-2">
        <div className="h-2.5 w-6 rounded-full border border-white/40 bg-white/10 backdrop-blur-sm" />
      </div>

      {/* Bottom Right Index & Dots */}
      <div className="fixed bottom-6 right-5 z-30 flex items-center gap-4 sm:right-10">
        <div className="hidden items-center gap-2 sm:flex">
          {filteredProjects.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => goToIndex(idx)}
              aria-label={`Jump to ${item.client} ${item.title}`}
              className={`h-2 w-2 rounded-full transition-all ${
                idx === activeIndex
                  ? 'scale-125 bg-tealGlow shadow-[0_0_10px_#23e4cb]'
                  : 'bg-white/25 hover:bg-white/55'
              }`}
            />
          ))}
        </div>
        <div className="font-mono text-[11px] tracking-[0.12em] text-teal-50/75">
          {String(activeIndex + 1).padStart(2, '0')} <span className="text-white/30">/</span>{' '}
          {String(count).padStart(2, '0')}
        </div>
      </div>

      {/* Right-Edge Cylindrical Scroll Progress Track */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed right-2 top-1/2 z-30 hidden h-32 w-0.5 -translate-y-1/2 rounded-full bg-white/15 sm:block"
      >
        <div
          className="w-full rounded-full bg-tealGlow transition-all duration-300"
          style={{
            height: `${100 / Math.max(count, 1)}%`,
            transform: `translateY(${activeIndex * 100}%)`,
          }}
        />
      </div>

      {/* Project Detail Modal */}
      {selectedProject && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedProject(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-teal-200/30 bg-[#071317] p-7 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between font-mono text-[10px] tracking-[0.16em] text-tealGlow">
              <span>
                {selectedProject.client} · {selectedProject.year}
              </span>
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                className="rounded-full border border-white/20 px-3 py-1 text-white/80 hover:border-tealGlow hover:text-tealGlow"
              >
                ESC / CLOSE
              </button>
            </div>
            <h3 className="mb-3 text-3xl font-light uppercase tracking-wide text-white">
              {selectedProject.title.replace('\n', ' ')}
            </h3>
            <p className="mb-5 text-sm leading-relaxed text-zinc-300">{selectedProject.caption}</p>
            <div className="flex items-center justify-between border-t border-white/10 pt-4 font-mono text-[10px] tracking-[0.12em] text-zinc-400">
              <span>DISCIPLINE: {selectedProject.category}</span>
              <span className="text-tealGlow">{selectedProject.type}</span>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
