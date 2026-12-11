# Active Theory Work Page Recreation

A Next.js recreation of the supplied Active Theory `/work` reference. The original screenshot is included in `reference/active-theory-work-page.webp`, with a component map in `reference/REFERENCE.md`.

## What is in the project

- `src/app/` — Next.js App Router entry point and page styling
- `src/components/work-experience.tsx` — floating project stage, particle field, project controls, filters and archive gallery
- `tailwind.config.ts` and `postcss.config.mjs` — Tailwind CSS configuration
- `reference/` — supplied screenshot and a map from reference elements to the implementation

The first screen follows the screenshot composition: dark full-screen scene, bright particle cloud, center IBM/Harmonic State panel, angled side panels, category links on the left, and Work/Contact navigation with project paging on the upper right. Project navigation, filters and pagination are interactive; the layout also adapts to mobile and reduced-motion preferences.

Tailwind CSS handles structural layout and responsive utilities; the custom CSS and canvas create the artwork and atmospheric effects. Artwork is recreated with CSS and canvas in this project. It does not contain Active Theory's proprietary source code or original artwork files.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.
