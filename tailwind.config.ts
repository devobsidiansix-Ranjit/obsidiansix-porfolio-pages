import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Poppins"', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
        display: ['"Unbounded"', 'sans-serif'],
        poppins: ['"Poppins"', 'sans-serif'],
        serif: ['"Times New Roman"', 'Times', 'Georgia', 'serif'],
      },
      // Official Obsidian Six gradients
      backgroundImage: {
        'brand-grad': 'linear-gradient(135deg, #052D69 0%, #0070B8 100%)',
        'brand-dark': 'linear-gradient(135deg, #19183A 0%, #052D69 55%, #16222A 100%)',
        'brand-light': 'linear-gradient(135deg, #E7F5FD 0%, #FCEBE0 100%)',
        // Same fade, left to right, so stacked sections join without a seam
        'brand-hero': 'linear-gradient(90deg, #E7F5FD 0%, #FCEBE0 100%)',
      },
      colors: {
        tealGlow: '#23e4cb',
        ink: '#eef4f2',
        mutedLavender: '#aaa2c9',
      },
      keyframes: {
        blink: {
          '0%, 49%': { opacity: '1' },
          '50%, 100%': { opacity: '0.2' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
      },
      animation: {
        blink: 'blink 1s steps(2, end) infinite',
        floatSlow: 'floatSlow 5s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;
