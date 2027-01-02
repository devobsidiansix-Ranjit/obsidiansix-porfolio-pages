'use client';

import { useState } from 'react';
import { FAQ } from './ai-data';
import { SERIF, TITLE, Words } from './parts';

export default function Questions() {
  const [tab, setTab] = useState(0);
  const [open, setOpen] = useState(0);
  return (
    <section id="questions" className="bg-white px-5 py-[16vh] text-[#19183A] md:px-10">
      <div className="grid gap-10 md:grid-cols-[1fr_1.35fr] md:gap-[6vw]">
        <div className="self-start md:sticky md:top-[18vh]">
          <h2 className={`ai-split ${TITLE} text-[9.4vw] md:text-[4.4vw]`}>Before you <span className={`${SERIF} text-[#0070B8]`}>decide.</span></h2>
          <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Choose a product">
            {FAQ.map((f, i) => (
              <button key={f.name} type="button" aria-pressed={i === tab} onClick={() => { setTab(i); setOpen(0); }} className={`rounded-full px-5 py-3 text-sm font-semibold ring-1 transition-colors ${i === tab ? 'bg-[#19183A] text-white ring-[#19183A]' : 'ring-[#19183A]/35 hover:bg-[#E7F5FD]'}`}>{f.name}</button>
            ))}
          </div>
        </div>
        <div key={tab} className="md:min-h-[34rem]">
          {FAQ[tab].list.map(([q, a], i) => (
            <div key={q} className="br-fade-up border-t border-[#19183A]/20 last:border-b" style={{ animationDelay: `${i * 60}ms` }}>
              <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full items-center justify-between gap-6 py-5 text-left text-lg font-semibold md:py-6 md:text-2xl">
                <span><Words delay={i * 60}>{q}</Words></span><span className={`ai-plus ${open === i ? 'is-open' : ''}`} aria-hidden />
              </button>
              <div className={`ai-fold ${open === i ? 'is-open' : ''}`}><div inert={open !== i}><p className="max-w-2xl pb-6 leading-relaxed text-[#19183A]/85 md:text-lg">{a}</p></div></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
