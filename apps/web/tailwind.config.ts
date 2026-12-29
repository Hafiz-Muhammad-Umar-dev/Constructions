import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
    '../../packages/ui/src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: '#10231D',
          muted: '#586A64',
        },
        brand: {
          50: '#F0F7F4',
          100: '#DDEFE8',
          200: '#BCDDD2',
          300: '#8DC2B3',
          400: '#58A18F',
          500: '#2F7F6B',
          600: '#1E6556',
          700: '#175245',
          800: '#143F37',
          900: '#112E29',
          950: '#081A17',
        },
        sand: {
          50: '#FBFAF7',
          100: '#F5F2EB',
          200: '#EAE3D6',
          300: '#D9CEBB',
          400: '#B9AA90',
          500: '#9B8A6D',
          600: '#7D6D53',
          700: '#5F523F',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'Georgia', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(16, 35, 29, 0.04), 0 14px 36px -20px rgba(16, 35, 29, 0.14)',
        lift: '0 22px 46px -22px rgba(16, 35, 29, 0.28)',
      },
    },
  },
  plugins: [],
};

export default config;
