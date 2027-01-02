'use client';

import { useRef } from 'react';
import { FLYER_ROWS, img, thumb, type OpenReader } from './work-data';
import { ACCENT, H2, LABEL, seg, SHEET, useSectionScroll } from './use-progress';

// Flyers and campaign creatives: three rows, each pulled the opposite way by the scroll
export default function FlyersSection({ open }: { open: OpenReader }) {
  const root = useRef<HTMLElement>(null);
  useSectionScroll(root, ({ scrolled, height, vh }) => {
    const t = seg(scrolled, -vh, height);
    root.current!.querySelectorAll<HTMLElement>('.br-frow').forEach((r, i) => {
      const room = Math.max(0, r.scrollWidth - window.innerWidth);
      r.style.transform = `translate3d(${(-room * (i % 2 ? 1 - t : t)).toFixed(1)}px,0,0)`;
    });
  });
  return (
    <section ref={root} data-bg="#19183A" className={`br-flyers ${SHEET} overflow-hidden bg-[#19183A] pb-[20vh] pt-[16vh] text-white`}>
      <div className="mb-[8vh] px-5 md:px-10">
        <p className={`${LABEL} text-[#4FB2EA]`}>(10) Flyers and creatives</p>
        <h2 className={`br-split ${H2} md:!text-[6vw]`}>The brand, <span className={`${ACCENT} text-[#4FB2EA]`}>out at work.</span></h2>
        <p className="br-rise mt-6 max-w-md text-white/70">Offers, launches and product pushes for five clients. Tap any one to see it in full.</p>
      </div>
      {FLYER_ROWS.map((row) => (
        <div key={row.title} className="mb-10 last:mb-0">
          <h3 className="mb-4 px-5 text-base font-semibold md:px-10 md:text-lg">{row.title}</h3>
          <div className="br-frow flex w-max gap-3 px-5 will-change-transform md:gap-5 md:px-10">
            {row.pieces.map((p, i) => (
              <button key={p.src} type="button" data-cursor="Open" aria-label={`${p.label} creative ${i + 1}`} onClick={() => open(row.title, row.pieces, i)} className="br-sheet h-[36svh] shrink-0 overflow-hidden rounded-lg bg-white/10 md:h-[48vh]">
                <img src={img(p.src)} srcSet={`${thumb(p.src)} 420w, ${img(p.src)} 975w`} sizes="38vh" alt="" loading="lazy" decoding="async" draggable={false} className="h-full w-auto min-w-[22svh]" />
              </button>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
