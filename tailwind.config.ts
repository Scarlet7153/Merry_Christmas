import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        christmas: {
          red: '#8B0000',
          crimson: '#A81818',
          emerald: '#064E3B',
          gold: '#D4AF37',
          'gold-light': '#F6E29D',
          snow: '#FFFDF7',
          midnight: '#071426',
          abyss: '#040C17',
        },
      },
      fontFamily: {
        display: ['"Cinzel"', '"Playfair Display"', 'Georgia', 'serif'],
        editorial: ['"Playfair Display"', 'Georgia', 'serif'],
        cormorant: ['"Cormorant Garamond"', '"Playfair Display"', 'Georgia', 'serif'],
        script: ['"Dancing Script"', '"Great Vibes"', 'cursive'],
        letter: ['"Be Vietnam Pro"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', '"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        gold: '0 0 36px rgba(212, 175, 55, 0.28)',
        'gold-strong': '0 0 56px rgba(212, 175, 55, 0.45)',
        glass: '0 24px 64px rgba(2, 8, 18, 0.65), inset 0 1px 0 rgba(255, 253, 247, 0.16)',
      },
    },
  },
  plugins: [],
};

export default config;
