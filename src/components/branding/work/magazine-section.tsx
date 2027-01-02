'use client';

import { useEffect, useRef, useState } from 'react';
import { createBookScene } from '../scenes/book-scene';
import { BIRTHDAY, docPieces, img, MAGAZINE, thumb, TOUR, type OpenReader } from './work-data';
import { ACCENT, clamp01, H2, LABEL, out3, seg, SHEET, useSectionScroll } from './use-progress';

const btn = 'pointer-events-auto w-fit rounded-full bg-[#19183A] px-6 py-3 text-sm font-semibold text-white';
const PAGES = docPieces(MAGAZINE);

export default function MagazineSection({ open }: { open: OpenReader }) {
  const pin = useRef<HTMLDivElement>(null);
  const mount = useRef<HTMLDivElement>(null);
  const fold = useRef<HTMLDivElement>(null);
  const book = useRef<ReturnType<typeof createBookScene>>(null);
  const progress = useRef(0);
  const [flat, setFlat] = useState(false);

  // The book is only built when it is about to be seen
  useEffect(() => {
    const el = pin.current!;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || book.current) return;
      io.disconnect();
      const small = window.innerWidth < 768;
      book.current = createBookScene(mount.current!, {
        pages: PAGES.map((p) => (small ? thumb : img)(p.src)),
        ratio: 1500 / 1060,
        reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      });
      if (book.current) book.current.setProgress(progress.current);
      else setFlat(true);
    }, { rootMargin: '120% 0px' });
    io.observe(el);
    return () => {
      io.disconnect();
      book.current?.destroy();
      book.current = null;
    };
  }, []);

  useSectionScroll(pin, ({ scrolled, height, vh }) => {
    progress.current = clamp01(scrolled / (height - vh));
    book.current?.setProgress(progress.current);
  });

  // The trifold opens as it comes up the screen; the two brochures fan out
  useSectionScroll(fold, ({ scrolled, vh }) => {
    const t = clamp01((scrolled + vh * 0.95) / (vh * 0.75));
    const el = fold.current!;
    const a = out3(t);
    const [left, , right] = Array.from(el.querySelectorAll<HTMLElement>('.br-fold'));
    left.style.transform = `rotateY(${(1 - a) * 78}deg)`;
    right.style.transform = `rotateY(${-(1 - a) * 78}deg)`;
  });
  const fan = useRef<HTMLDivElement>(null);
  useSectionScroll(fan, ({ scrolled, vh }) => {
    fan.current!.querySelectorAll<HTMLElement>('.br-fan').forEach((g) => {
      const a = out3(seg(scrolled, -vh * 0.85, -vh * 0.2));
      Array.from(g.children as HTMLCollectionOf<HTMLElement>).forEach((o) => {
        const c = Number(o.dataset.c);
        o.style.transform = `translate(-50%, -50%) translate(${c * a * Number(g.dataset.x)}%, ${Math.abs(c) * a * Number(g.dataset.y)}%) rotate(${c * a * Number(g.dataset.r)}deg)`;
      });
    });
  });

  return (
    <section data-bg="#FCEBE0" className={`br-mags ${SHEET} bg-[#FCEBE0] text-[#19183A]`}>
      <div ref={pin} className="relative h-[420svh]">
        <div className="sticky top-0 h-[100svh] overflow-hidden">
          <div ref={mount} className="absolute inset-x-0 bottom-[20%] top-[24%] md:inset-y-0 md:bottom-0 md:left-[30%] md:top-[4%]" aria-hidden data-cursor="Turn">
            {flat && <img src={img(PAGES[0].src)} alt="" className="mx-auto h-full object-contain" />}
          </div>
          <div className="pointer-events-none relative z-10 flex h-full flex-col justify-between px-5 pb-7 pt-20 md:w-[32%] md:px-10 md:pb-10 md:pt-24 md:pr-0">
            <div>
              <p className={`${LABEL} text-[#052D69]`}>(09) Magazines and brochures</p>
              <h2 className={`br-split ${H2}`}>Made to be <span className={`${ACCENT} text-[#0070B8]`}>leafed through.</span></h2>
            </div>
            <div>
              <h3 className="text-xl font-bold md:text-2xl">{MAGAZINE.title}</h3>
              <p className="mb-5 mt-2 hidden max-w-sm leading-relaxed text-[#19183A]/75 md:block">AB Capital&apos;s yearly magazine: achievements, services, team and culture over nine pages. Keep scrolling to turn them.</p>
              <button type="button" onClick={() => open(`AB Capital, ${MAGAZINE.title}`, PAGES)} className={`${btn} mt-4 md:mt-0`}>Read the magazine</button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid items-center gap-8 px-5 pb-[14vh] pt-[6vh] md:grid-cols-[30%_1fr] md:gap-[3vw] md:px-10">
        <div>
          <h3 className="font-display text-[7vw] font-black uppercase leading-none tracking-[-0.03em] md:text-[2.6vw]">Rez My Tour</h3>
          <p className="mb-5 mt-3 max-w-sm leading-relaxed text-[#19183A]/75">A trifold for a Dubai tour company: cover, inclusions and attractions, one panel each.</p>
          <button type="button" onClick={() => open('Rez My Tour, trifold brochure', [{ src: 'rez/trifold', label: 'Trifold' }])} className={btn}>View the trifold</button>
        </div>
        <div ref={fold} className="[perspective:1800px]">
          <div className="mx-auto flex aspect-[2000/1414] w-full max-w-[125vh] [transform-style:preserve-3d]" role="img" aria-label="Rez My Tour trifold brochure">
            {[0, 1, 2].map((k) => (
              <div key={k} className="br-fold h-full w-1/3 bg-white [backface-visibility:visible]" style={{ backgroundImage: `url(${img('rez/trifold')})`, backgroundSize: '300% 100%', backgroundPosition: `${k * 50}% 0`, transformOrigin: k === 0 ? '100% 50%' : '0% 50%', zIndex: k === 1 ? 0 : 1 }} />
            ))}
          </div>
        </div>
      </div>

      <div ref={fan} className="grid gap-[10vh] px-5 pb-[22vh] md:grid-cols-2 md:gap-[3vw] md:px-10">
        {[BIRTHDAY, TOUR].map((d) => {
          const pieces = docPieces(d);
          return (
            <div key={d.id}>
              <button type="button" data-cursor="Read" aria-label={`Read ${d.title}`} onClick={() => open(`${d.client}, ${d.title}`, pieces)} className="br-fan relative mb-8 block h-[46svh] w-full md:h-[64vh]" data-x={d.wide ? 16 : 36} data-y={d.wide ? 5 : 3} data-r={d.wide ? 8 : 7}>
                {(d.wide ? [pieces[1], pieces[3], pieces[0]] : pieces.slice(0, 5)).map((p, k) => (
                  <span key={p.src} data-c={d.wide ? [-1, 1, 0][k] : k - 2} className={`absolute left-1/2 top-[48%] block overflow-hidden rounded-sm bg-white shadow-[0_14px_36px_rgba(25,24,58,0.22)] ${d.wide ? 'aspect-video w-[min(78%,70vh)]' : 'aspect-[1060/1500] h-[72%]'}`}>
                    <img src={img(p.src)} alt="" loading="lazy" decoding="async" draggable={false} className="h-full w-full object-cover" />
                  </span>
                ))}
              </button>
              <h3 className="font-display text-[7vw] font-black uppercase leading-none tracking-[-0.03em] md:text-[2.2vw]">{d.title}</h3>
              <p className="mb-5 mt-3 text-[#19183A]/75">{d.client}. {d.note}</p>
              <button type="button" onClick={() => open(`${d.client}, ${d.title}`, pieces)} className={btn}>Read all {d.pages} pages</button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
