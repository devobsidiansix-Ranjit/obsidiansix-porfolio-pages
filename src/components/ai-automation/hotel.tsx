'use client';

import { useRef, useState } from 'react';
import { clamp01, out3, seg, useSectionScroll } from '../branding/work/use-progress';
import { DAY, FLOORS, OWNER, ROOM_STATE, type Room } from './ai-data';
import HotelOpen from './hotel-open';
import Plans from './plans';
import Tour from './tour';
import { Demo, Pic, SERIF, TITLE, toStep, Words } from './parts';

const HOURS = [8, 11, 14, 20, 23];
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const blend = (a: string, b: string, t: number) => {
  const [x, y] = [rgb(a), rgb(b)];
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`;
};

// One day in the hotel. The clock runs between steps; photo and screen change with it.
function Day() {
  const ref = useRef<HTMLDivElement>(null);
  const cells = useRef<HTMLSpanElement>(null);
  const [step, setStep] = useState(0);
  useSectionScroll(ref, ({ scrolled, height, vh }) => {
    const el = ref.current!;
    const f = toStep(clamp01(scrolled / (height - vh)), DAY.length);
    const a = Math.min(DAY.length - 2, Math.floor(f));
    const u = f - a;
    el.style.backgroundColor = blend(DAY[a].bg, DAY[a + 1].bg, u);
    const mins = Math.round((HOURS[a] + (HOURS[a + 1] - HOURS[a]) * u) * 60);
    const h = Math.floor(mins / 60);
    const text = `${String(h % 12 || 12).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}${h < 12 ? 'am' : 'pm'}`;
    const spans = cells.current!.children;
    [...text.slice(0, 5), text.slice(5)].forEach((c, i) => {
      if (spans[i].textContent !== c) spans[i].textContent = c;
    });
    setStep(Math.round(f));
    el.querySelectorAll<HTMLElement>('.ai-day-photo').forEach((p, i) => {
      const t = i === 0 ? 1 : clamp01(f - i + 1);
      const up = (1 - t) * 100;
      p.style.transform = `translateY(${up.toFixed(2)}%)`;
      (p.firstElementChild as HTMLElement).style.transform = `translateY(${(-up - Math.max(0, f - i) * 3).toFixed(2)}%) scale(${(1.3 - 0.12 * t).toFixed(3)})`;
    });
    el.querySelectorAll<HTMLElement>('.ai-day-screen').forEach((s, i) => {
      const d = f - i;
      const inn = out3(clamp01(d * 1.6 + 1.6 - 0.6));
      const on = i === 0 ? 1 : inn;
      const off = clamp01(d * 2);
      s.style.opacity = on < 0.01 ? '0' : String(1 - off);
      s.style.transform = `translate3d(${((1 - on) * 60).toFixed(1)}%, ${(off * -18).toFixed(1)}%, 0) rotate(${((1 - on) * 6).toFixed(2)}deg)`;
    });
  });
  const d = DAY[step];
  return (
    <div ref={ref} className="relative h-[500vh]" style={{ backgroundColor: DAY[0].bg }}>
      <div className={`sticky top-0 flex h-[100svh] flex-col-reverse justify-end gap-6 overflow-hidden px-5 pb-6 pt-16 transition-colors duration-500 md:grid md:grid-cols-[42%_1fr] md:items-center md:gap-[4vw] md:px-10 md:py-20 ${d.dark ? 'text-white' : 'text-[#27091A]'}`}>
        <div>
          <p className={`${TITLE} flex items-baseline text-[15vw] md:text-[7.6vw]`} aria-hidden>
            <span ref={cells} className="flex items-baseline">
              {['0', '8', ':', '0', '0', 'am'].map((c, i) => <span key={i} className={i === 2 ? 'w-[0.36em] text-center' : i === 5 ? `${SERIF} ml-[0.12em] text-[0.6em] lowercase` : 'w-[0.86em] text-center'}>{c}</span>)}
            </span>
          </p>
          <div key={step} className="mt-3 min-h-[11.5rem] md:mt-8 md:min-h-[13rem]" aria-hidden>
            <h3 className="max-w-[18ch] text-2xl font-bold leading-tight md:text-[2.5vw]"><Words>{d.title}</Words></h3>
            <p className={`mt-3 max-w-md leading-relaxed md:text-lg ${d.dark ? 'text-white/85' : 'text-[#27091A]/85'}`}><Words soft delay={200}>{d.body}</Words></p>
          </div>
          <div className="mt-2 flex gap-1.5 md:mt-6" aria-hidden>
            {DAY.map((x, i) => <span key={x.time} className={`h-1 w-9 rounded-full bg-current transition-opacity duration-500 ${i <= step ? 'opacity-100' : 'opacity-25'}`} />)}
          </div>
        </div>
        <div className="relative h-[46svh] shrink-0 md:h-[76svh]" aria-hidden>
          <div className="absolute inset-y-0 right-0 w-[62%] overflow-hidden rounded-t-[999px] md:w-[56%]">
            {DAY.map((x) => (
              <div key={x.time} className="ai-day-photo absolute inset-0 overflow-hidden will-change-transform">
                <Pic name={x.photo} className="h-full w-full object-cover will-change-transform" />
              </div>
            ))}
          </div>
          {DAY.map((x) => (
            <div key={x.time} className={`ai-day-screen absolute bottom-[6%] left-0 ${x.phone ? 'left-[12%] h-[82%]' : 'w-[84%] md:w-[80%]'}`}>
              <Pic name={x.screen} className={`ai-shot ${x.phone ? 'h-full w-auto !rounded-[1.4rem]' : 'w-full'}`} />
            </div>
          ))}
        </div>
        <ol className="sr-only">{DAY.map((x) => <li key={x.time}>{x.time}: {x.title}. {x.body}</li>)}</ol>
      </div>
    </div>
  );
}

// Doors that swing open on hover or tap
function Rooms() {
  const [sel, setSel] = useState<{ room: Room; floor: number }>({ room: FLOORS[1].rooms[1], floor: 1 });
  const s = ROOM_STATE[sel.room.s];
  return (
    <div className="bg-[#27091A] px-5 py-[14vh] text-white md:px-10">
      <div className="grid gap-10 lg:grid-cols-[1fr_21rem] lg:gap-16">
        <div>
          <h3 className={`ai-split ${TITLE} text-[8.6vw] md:text-[4.4vw]`}>Tap a door, <span className={`${SERIF} text-[#F0DCB4]`}>know the room.</span></h3>
          <div className="mt-10 border-b-8 border-[#C98D8B]">
            {FLOORS.map((f, fi) => (
              <div key={f.name} className="border-t-2 border-[#C98D8B] bg-[#431427] px-2 pt-3 md:px-6 md:pt-5">
                <p className="ai-lines mb-3 text-sm text-white/80">{f.name}, {f.type}</p>
                <div className="flex justify-between gap-1.5 md:gap-4">
                  {f.rooms.map((r) => (
                    <button
                      key={r.n} type="button" data-cursor="Open" aria-pressed={sel.room.n === r.n} aria-label={`Room ${r.n}, ${ROOM_STATE[r.s].name}. ${r.note}`}
                      className="ai-room relative aspect-[3/5] min-w-0 flex-1 max-w-[3.6rem] md:max-w-[7.5rem]" data-open={sel.room.n === r.n || undefined}
                      onClick={() => setSel({ room: r, floor: fi })} onPointerEnter={(e) => e.pointerType === 'mouse' && setSel({ room: r, floor: fi })} onFocus={() => setSel({ room: r, floor: fi })}
                    >
                      <span className="ai-room-in absolute inset-0 overflow-hidden"><Pic name={f.photo} className="h-full w-full object-cover" /></span>
                      <span className="ai-leaf absolute inset-0 flex items-start justify-center pt-[22%] text-sm font-bold md:text-lg" style={{ background: ROOM_STATE[r.s].color }}>{r.n}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {Object.values(ROOM_STATE).map((x) => <li key={x.name} className="flex items-center gap-2"><span className="h-3.5 w-3.5" style={{ background: x.color }} />{x.name}</li>)}
          </ul>
        </div>
        <div className="sticky bottom-0 z-10 -mx-5 self-start border-t border-white/20 bg-[#27091A] px-5 pb-5 lg:bottom-auto lg:top-[16vh] lg:mx-0 lg:border-0 lg:p-0" aria-live="polite">
          <div className="relative hidden h-64 overflow-hidden lg:block">
            {FLOORS.map((f, i) => <Pic key={f.name} name={f.photo} className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${i === sel.floor ? 'opacity-100' : 'opacity-0'}`} />)}
          </div>
          <div key={sel.room.n} className="br-fade-up grid grid-cols-[auto_1fr] items-center gap-x-5 pt-4 lg:block lg:pt-5">
            <p className={`${TITLE} row-span-2 text-4xl text-[#F0DCB4] lg:text-6xl`}>{sel.room.n}</p>
            <p className="flex items-center gap-2 font-semibold lg:mt-3"><span className="h-3.5 w-3.5" style={{ background: s.color }} />{s.name}</p>
            <p className="text-white/85 lg:mt-1 lg:text-lg"><Words soft>{sel.room.note}</Words></p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Hotel() {
  const owner = useRef<HTMLDivElement>(null);
  useSectionScroll(owner, () => {
    owner.current!.querySelectorAll<HTMLElement>('.ai-alert').forEach((c) => {
      const t = out3(seg(c.getBoundingClientRect().top, window.innerHeight, window.innerHeight * 0.35));
      c.style.transform = `perspective(1200px) rotateX(${((1 - t) * 28).toFixed(2)}deg) scale(${(0.9 + 0.1 * t).toFixed(3)})`;
    });
  });
  return (
    <>
      <HotelOpen />
      <Day />
      <Rooms />
      <Tour />
      <div className="bg-[#FFF6EF] px-5 py-[14vh] text-[#27091A] md:px-10">
        <h3 className={`ai-split max-w-[16ch] ${TITLE} text-[8.6vw] md:text-[4.4vw]`}>The owner hears about it <span className={`${SERIF} text-[#8A2A44]`}>first.</span></h3>
        <div ref={owner} className="mt-12 grid gap-12 md:grid-cols-2 md:gap-8">
          {OWNER.map((o, i) => (
            <div key={o.src} className={i ? 'md:mt-[16vh]' : ''}>
              <div className="ai-alert origin-top"><Pic name={o.src} alt={`${o.title}, hotel software screen`} className="ai-shot w-full" /></div>
              <h4 className="ai-lines mt-6 text-2xl font-bold">{o.title}</h4>
              <p className="ai-read mt-2 max-w-lg leading-relaxed text-[#27091A]/85">{o.body}</p>
            </div>
          ))}
        </div>
        <div className="mt-[14vh]"><Demo id="hotel" accent="#F0DCB4" /></div>
      </div>
      <Plans />
    </>
  );
}
