import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);

// Letters of a display line, rising out of their own line. Long sentences move by word instead.
export const letters = (el: Element, splits: SplitText[]) => {
  const long = (el.textContent ?? '').length > 34 && !el.closest('.font-display');
  const sp = new SplitText(el, { type: long ? 'words' : 'words,chars' });
  splits.push(sp);
  return long ? sp.words : sp.chars;
};
export const HIDDEN = { yPercent: 125, rotation: 7, transformOrigin: '0% 100%' };
export const SHOWN = { yPercent: 0, rotation: 0 };

// Every piece of text on the page has one of three entrances:
//   .ai-split  headings: letter by letter out of a masked line
//   .ai-read   paragraphs: lit word by word as you scroll to them
//   .ai-lines  small text and lists: masked lines, one after another
// Text is taken apart just before it comes into view and put back as plain text once it has arrived.
// Thousands of leftover letter boxes would slow every frame on a phone.
export function revealText(root: HTMLElement) {
  const live = new Map<Element, { split: SplitText; play?: (order: number) => void; kill: () => void }>();
  const done = (el: Element) => {
    const x = live.get(el);
    if (!x) return;
    live.delete(el);
    show.unobserve(el);
    x.kill();
    x.split.revert();
  };
  const prepare = (el: Element) => {
    if (el.classList.contains('ai-read')) {
      const split = new SplitText(el, { type: 'words' });
      const tw = gsap.fromTo(split.words, { opacity: 0.14 }, {
        opacity: 1, duration: 0.4, stagger: 0.1, ease: 'none', onComplete: () => done(el),
        scrollTrigger: { trigger: el, start: 'top 94%', end: 'top 62%', scrub: 0.4 },
      });
      live.set(el, { split, kill: () => { tw.scrollTrigger?.kill(); tw.kill(); } });
      return;
    }
    const big = el.classList.contains('ai-split');
    const split = new SplitText(el, { type: big ? 'lines,words,chars' : 'lines', mask: 'lines' });
    const parts = big ? split.chars : split.lines;
    gsap.set(parts, big ? HIDDEN : { yPercent: 110 });
    live.set(el, {
      split,
      kill: () => gsap.killTweensOf(parts),
      play: (order) => gsap.to(parts, {
        ...SHOWN, ease: 'expo.out', onComplete: () => done(el),
        ...(big ? { duration: 1.1, stagger: { amount: Math.min(0.6, parts.length * 0.022) } } : { duration: 0.9, delay: order * 0.05, stagger: 0.045 }),
      }),
    });
    show.observe(el);
  };
  const near = new IntersectionObserver((list) => list.forEach((e) => {
    if (!e.isIntersecting) return;
    near.unobserve(e.target);
    prepare(e.target);
  }), { rootMargin: '0px 0px 30% 0px' });
  const show = new IntersectionObserver((list) => list.filter((e) => e.isIntersecting).forEach((e, i) => {
    show.unobserve(e.target);
    live.get(e.target)?.play?.(i);
  }), { rootMargin: '0px 0px -16px 0px' });
  root.querySelectorAll('.ai-split, .ai-read, .ai-lines').forEach((el) => near.observe(el));
  return () => {
    near.disconnect();
    [...live.keys()].forEach(done);
    show.disconnect();
  };
}

// Each section stays in place at its end and dims while the next one rides up over it.
// Only the pair that is changing over is set up this way; the rest of the page stays plain.
export function stackSections(main: HTMLElement) {
  const views = ([...main.children] as HTMLElement[]).slice(1); // the hero fades into the first chapter by itself
  const veils: HTMLElement[] = [];
  views.slice(0, -1).forEach((el, i) => {
    const next = views[i + 1];
    const veil = document.createElement('div');
    veil.className = 'ai-veil';
    veil.setAttribute('aria-hidden', 'true');
    el.append(veil);
    veils.push(veil);
    const pair = (on: boolean) => {
      if (on) el.style.top = `calc(100svh - ${el.offsetHeight}px)`;
      el.classList.toggle('ai-held', on);
      next.classList.toggle('ai-over', on);
      if (!on) el.style.top = '';
    };
    // Ends a little after the cover, when the rounded corners have left the screen
    ScrollTrigger.create({ trigger: next, start: 'top 150%', end: 'top -60px', onToggle: (s) => pair(s.isActive), onRefresh: (s) => pair(s.isActive) });
    ScrollTrigger.create({
      trigger: next, start: 'top bottom', end: 'top top',
      onUpdate: (s) => {
        veil.style.opacity = (s.progress * 0.72).toFixed(3);
      },
    });
  });
  return () => {
    veils.forEach((v) => v.remove());
    views.forEach((el) => {
      el.classList.remove('ai-held', 'ai-over');
      el.style.top = '';
    });
  };
}
