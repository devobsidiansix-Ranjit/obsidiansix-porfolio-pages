'use client';

import { useRef } from 'react';
import { docPieces, img, PROFILES, thumb, type Doc, type OpenReader } from './work-data';
import { ACCENT, H2, LABEL, seg, useSectionScroll } from './use-progress';

// Company profiles: every page of every PDF, laid out in a strip that the scroll pulls sideways
function Strip({ doc, flip, open }: { doc: Doc; flip: boolean; open: OpenReader }) {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const pieces = docPieces(doc);
  useSectionScroll(root, ({ scrolled, height, vh }) => {
    const t = seg(scrolled, -vh * 0.85, height - vh * 0.15);
    const room = Math.max(0, track.current!.scrollWidth - root.current!.clientWidth);
    track.current!.style.transform = `translate3d(${(-room * (flip ? 1 - t : t)).toFixed(1)}px,0,0)`;
  });
  const title = `${doc.client}, ${doc.title.toLowerCase()}`;
  return (
    <div className="mb-[11vh] last:mb-0">
      <div className="mb-6 flex flex-col gap-4 px-5 md:mb-8 md:flex-row md:items-end md:justify-between md:px-10">
        <div>
          <h3 className="font-display text-[7vw] font-black uppercase leading-none tracking-[-0.03em] md:text-[2.6vw]">{doc.client}</h3>
          <p className="mt-3 max-w-lg text-[#19183A]/75">{doc.note}</p>
        </div>
        <button type="button" onClick={() => open(title, pieces)} className="w-fit shrink-0 rounded-full bg-[#19183A] px-6 py-3 text-sm font-semibold text-white">Read all {doc.pages} pages</button>
      </div>
      <div ref={root} className="overflow-hidden py-6">
        <div ref={track} className="flex w-max gap-4 px-5 will-change-transform md:gap-6 md:px-10">
          {pieces.map((p, i) => (
            <button key={p.src} type="button" data-cursor="Read" aria-label={`${title}, page ${i + 1}`} onClick={() => open(title, pieces, i)} className={`br-sheet shrink-0 overflow-hidden rounded-sm bg-white ${doc.wide ? 'h-[30svh] aspect-[1500/1061] md:h-[44vh]' : 'h-[44svh] aspect-[1060/1500] md:h-[62vh]'}`}>
              <img src={img(p.src)} srcSet={`${thumb(p.src)} ${doc.wide ? 560 : 396}w, ${img(p.src)} ${doc.wide ? 1500 : 1060}w`} sizes={doc.wide ? '63vh' : '44vh'} alt="" loading="lazy" decoding="async" draggable={false} className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function ProfilesSection({ open }: { open: OpenReader }) {
  return (
    <section data-bg="#E7F5FD" className="br-profiles relative pb-[18vh] pt-[16vh] text-[#19183A]">
      <div className="mb-[9vh] px-5 md:px-10">
        <p className={`${LABEL} text-[#052D69]`}>(08) Company profiles</p>
        <h2 className={`br-split ${H2} md:!text-[6vw]`}>The PDF they open <span className={`${ACCENT} text-[#0070B8]`}>before the call.</span></h2>
      </div>
      {PROFILES.map((d, i) => <Strip key={d.id} doc={d} flip={i % 2 === 1} open={open} />)}
    </section>
  );
}
