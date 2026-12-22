// Copy for the Website Development page. Scores and timings are the targets we build to.

export const SHOWCASE = [
  { title: 'Brand sites', body: 'Story-led sites that make a first impression stick.', art: 'grid', tone: '#FCEBE0' },
  { title: 'E-commerce', body: 'Storefronts that turn browsing into buying.', art: 'cart', tone: '#E7F5FD' },
  { title: '3D & WebGL', body: 'Product viewers and scenes people remember.', art: 'orb', tone: '#19183A' },
  { title: 'Content platforms', body: 'Blogs, magazines and CMS-driven sites you edit yourself.', art: 'blocks', tone: '#E7F5FD' },
  { title: 'Web apps', body: 'Dashboards, portals and SaaS front-ends.', art: 'code', tone: '#E7F5FD' },
  { title: 'Landing pages', body: 'Fast, focused pages built to convert one campaign.', art: 'gauge', tone: '#FCEBE0' },
] as const;

export const STACK = ['Next.js', 'React', 'TypeScript', 'Three.js', 'GSAP', 'Tailwind', 'Node.js', 'Sanity', 'Shopify', 'WordPress', 'Webflow', 'Vercel'];

export const SERVICES = [
  {
    title: 'Web design',
    body: 'Wireframes, UI and interactive prototypes in Figma, signed off with you before a line of code is written.',
    tags: ['UX research', 'UI design', 'Prototypes'],
    art: 'grid',
  },
  {
    title: 'Front-end development',
    body: 'Next.js and React builds with clean, typed code your team can keep working on after launch.',
    tags: ['Next.js', 'React', 'TypeScript'],
    art: 'code',
  },
  {
    title: 'E-commerce',
    body: 'Shopify and headless storefronts with fast product pages, simple checkout and analytics that make sense.',
    tags: ['Shopify', 'Headless', 'Payments'],
    art: 'cart',
  },
  {
    title: 'CMS & content',
    body: 'Edit every page yourself. We set up Sanity, WordPress or Webflow with blocks shaped around your content.',
    tags: ['Sanity', 'WordPress', 'Webflow'],
    art: 'blocks',
  },
  {
    title: 'WebGL & 3D',
    body: 'Three.js scenes, shaders and product viewers that make a site feel like an experience, not a brochure.',
    tags: ['Three.js', 'Shaders', '3D models'],
    art: 'orb',
  },
  {
    title: 'Performance & SEO',
    body: 'Core Web Vitals, technical SEO and accessibility audits, so the site is found, loads fast and works for everyone.',
    tags: ['Core Web Vitals', 'SEO', 'WCAG'],
    art: 'gauge',
  },
] as const;

export const SCORES = ['Performance', 'Accessibility', 'Best practices', 'SEO'];

export const VITALS = [
  { k: 'LCP', v: '< 1.5s' },
  { k: 'INP', v: '< 100ms' },
  { k: 'CLS', v: '< 0.05' },
  { k: 'Weight', v: '< 1MB' },
];

export const DEVICES = [
  { name: 'Desktop', size: '1440 × 900' },
  { name: 'Tablet', size: '768 × 1024' },
  { name: 'Mobile', size: '390 × 844' },
];

export const PROCESS = [
  { title: 'Discover', weeks: 'Week 1', body: 'Goals, audience and competitors. We agree on what the site must do and how we will measure it.' },
  { title: 'Design', weeks: 'Weeks 2–3', body: 'Sitemap, wireframes and full UI for desktop and mobile, with motion notes for every key moment.' },
  { title: 'Develop', weeks: 'Weeks 3–6', body: 'Built in weekly sprints on a live preview link, so you can click through progress at any time.' },
  { title: 'Launch', weeks: 'Week 7', body: 'QA on real devices, speed and accessibility checks, redirects and analytics, then go live.' },
  { title: 'Grow', weeks: 'Ongoing', body: 'Monthly care: updates, new pages, A/B tests and reports on what visitors actually do.' },
];
