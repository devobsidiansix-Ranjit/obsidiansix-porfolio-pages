'use client';

import Link from 'next/link';
import { useRef, type ReactNode } from 'react';
import { img } from './work-data';
import { ACCENT, H2, LABEL, out3, seg, SHEET, useSectionScroll } from './use-progress';

// Profile setup for new brands. Each mock profile is filled with real client artwork and assembles as it
// scrolls in. No follower counts or ratings: those belong to the client's live page.

const GRID = ['flyers/euro-01', 'flyers/euro-02', 'flyers/euro-03', 'flyers/euro-04', 'flyers/euro-05', 'flyers/euro-06'];

function Setup({ name, points, children }: { name: string; points: string[]; children: ReactNode }) {
  return (
    <div className="br-setup flex flex-col">
      <div className="h-[27rem] overflow-hidden rounded-3xl bg-white shadow-[0_24px_60px_-24px_rgba(25,24,58,0.35)] ring-1 ring-[#19183A]/10">{children}</div>
      <h3 className="mt-7 text-2xl font-bold">{name}</h3>
      <ul className="mt-3 space-y-2 text-[#19183A]/75">
        {points.map((p) => <li key={p} className="flex gap-3"><span aria-hidden className="text-[#0070B8]">✓</span>{p}</li>)}
      </ul>
    </div>
  );
}

export default function SetupSection() {
  const root = useRef<HTMLDivElement>(null);
  useSectionScroll(root, () => {
    root.current!.querySelectorAll<HTMLElement>('.br-setup').forEach((card, c) => {
      const t = seg(card.getBoundingClientRect().top, window.innerHeight * 0.95, window.innerHeight * 0.3);
      card.querySelectorAll<HTMLElement>('[data-part]').forEach((o, k) => {
        const s = 0.05 + k * 0.1 + (window.innerWidth >= 1024 ? c * 0.08 : 0);
        const a = out3(seg(t, s, s + 0.4));
        o.style.opacity = String(a);
        o.style.transform = `translateY(${(1 - a) * 36}px) scale(${0.94 + 0.06 * a})`;
      });
    });
  });
  const pic = (src: string, cls: string) => <img src={src} alt="" loading="lazy" decoding="async" draggable={false} className={cls} />;
  return (
    <section data-bg="#FFFFFF" className={`br-setups ${SHEET} rounded-b-[2.5rem] bg-white px-5 pb-[14vh] pt-[16vh] text-[#19183A] md:px-10`}>
      <div className="mb-[8vh] grid gap-6 md:grid-cols-[1fr_30%] md:items-end">
        <div>
          <p className={`${LABEL} text-[#052D69]`}>(11) Profile setup</p>
          <h2 className={`br-split ${H2} md:!text-[6vw]`}>New brand? <span className={`${ACCENT} text-[#0070B8]`}>Found everywhere.</span></h2>
        </div>
        <p className="br-rise leading-relaxed text-[#19183A]/75">For startups and new businesses we create the accounts too, complete and searchable from day one. Layouts below are shown with client artwork.</p>
      </div>
      <div ref={root} className="grid gap-14 md:grid-cols-2 md:gap-8 lg:grid-cols-3">
        <Setup name="Google Business Profile" points={['Right category, service area and hours', 'Address, phone and website that match everywhere', 'Photos, services and a description people search for']}>
          <div data-part className="grid h-44 grid-cols-[2fr_1fr] gap-1">
            {pic('/websites/work/hotel-room-day.webp', 'h-full w-full object-cover')}
            <div className="grid min-h-0 grid-rows-2 gap-1">{pic('/websites/work/hotel-lobby.webp', 'h-full w-full min-h-0 object-cover')}{pic('/websites/work/hotel-room-night.webp', 'h-full w-full min-h-0 object-cover')}</div>
          </div>
          <div className="p-5">
            <p data-part className="text-xl font-bold">Hotel Bhopal Inn</p>
            <p data-part className="mt-1 text-sm text-[#19183A]/70">Hotel in Bhopal</p>
            <div data-part className="mt-4 flex gap-2 text-xs font-semibold text-[#0070B8]">{['Directions', 'Call', 'Website'].map((b) => <span key={b} className="rounded-full bg-[#E7F5FD] px-3.5 py-2">{b}</span>)}</div>
            <p data-part className="mt-4 border-t border-[#19183A]/10 pt-4 text-sm leading-relaxed">D2-214, Danish Nagar, Hoshangabad Road, Bhopal<br /><span className="text-[#0070B8]">hotelbhopalinn.com</span></p>
          </div>
        </Setup>
        <Setup name="Instagram and Facebook" points={['One handle and one logo on both', 'A bio that says what you do and where', 'First posts designed before launch']}>
          <div className="flex items-center gap-4 p-5">
            <span data-part className="flex h-[4.5rem] w-[4.5rem] shrink-0 items-center justify-center overflow-hidden rounded-full bg-white ring-2 ring-[#19183A]/10">{pic(img('euro/logo'), 'h-9 w-9 object-cover object-left')}</span>
            <div data-part><p className="font-bold leading-tight">Euro Future Educational Consulting</p><p className="mt-1 text-sm text-[#19183A]/70">Where ambition meets opportunity</p></div>
          </div>
          <div className="grid grid-cols-3 gap-1">{GRID.map((g) => <span key={g} data-part className="block aspect-[4/5] overflow-hidden">{pic(img(g), 'h-full w-full object-cover')}</span>)}</div>
        </Setup>
        <Setup name="LinkedIn company page" points={['Cover and logo in the exact sizes', 'About section, industry and specialities filled in', 'Linked to the website and the team']}>
          <div data-part className="h-28 overflow-hidden">{pic(img('wealthix/linkedin'), 'h-full w-full object-cover object-right')}</div>
          <div className="px-5">
            <span data-part className="-mt-9 flex h-20 w-20 items-center justify-center rounded-xl bg-white shadow-lg">{pic(img('wealthix/icon-light'), 'w-14')}</span>
            <p data-part className="mt-4 text-xl font-bold">Wealthix Advisors</p>
            <p data-part className="mt-1 text-sm text-[#19183A]/70">Where finance meets trusted advisory. Dubai, UAE</p>
            <div data-part className="mt-4 flex gap-2 text-xs font-semibold"><span className="rounded-full bg-[#0070B8] px-4 py-2 text-white">Follow</span><span className="rounded-full px-4 py-2 text-[#0070B8] ring-1 ring-[#0070B8]">Visit website</span></div>
            <p data-part className="mt-5 border-t border-[#19183A]/10 pt-4 text-sm leading-relaxed text-[#19183A]/75">Expert tax, VAT, accounting and compliance services tailored for businesses in the UAE.</p>
          </div>
        </Setup>
      </div>
      <Link href="/website-development" className="br-weblink mt-[9vh] flex flex-col gap-4 rounded-3xl bg-brand-grad p-7 text-white md:flex-row md:items-center md:justify-between md:p-10">
        <span><span className="block font-display text-[6.5vw] font-black uppercase leading-none tracking-[-0.03em] md:text-[2.6vw]">And the website they all link to.</span><span className="mt-3 block text-white/80">See the 23 client sites we have built.</span></span>
        <span className="w-fit shrink-0 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#19183A]">See our websites →</span>
      </Link>
    </section>
  );
}
