# Visual reference

`active-theory-work-page.webp` is the screenshot supplied for the Active Theory work page recreation.

The implementation maps its visible elements as follows:

- Full viewport dark scene with a colorful particle cloud: `ParticleField` in `components/work-experience.tsx`
- Floating center, left and right artwork panels: `.hero-card` and `.back-panel-*` in `app/globals.css`
- Upper-right Work / Contact capsule and project pager: `.main-nav` and `.project-pager`
- Left-side category links, privacy copy, Hello prompt and slide dots: `.filter-panel`
- Responsive behavior and reduced-motion support: media queries in `app/globals.css`
