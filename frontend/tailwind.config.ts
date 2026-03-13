import type { Config } from 'tailwindcss'
import animate from 'tailwindcss-animate'

const config: Config = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          bg: '#1A1A1A',
          sidebar: '#111111',
          card: '#242424',
          cyan: '#00e5ff',
          'cyan-dark': '#00bcd4',
          purple: '#7c3aed',
          'purple-light': '#a855f7',
          muted: '#9E9E9E',
          border: '#2E2E2E',
          input: '#2E2E2E',
          inactive: '#555555',
          'accent-orange': '#FF6B35',
          'accent-blue': '#4A90E2',
          'accent-green': '#4CAF50',
          'accent-purple': '#7B68EE',
          'accent-red': '#E84040',
          'accent-yellow': '#F5C518',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      backgroundImage: {
        'brand-gradient': 'linear-gradient(135deg, #7c3aed 0%, #00e5ff 100%)',
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
      },
    },
  },
  plugins: [animate],
}

export default config
