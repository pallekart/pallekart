/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        leaf: {
          50: '#f0faf3',
          100: '#dcf5e4',
          200: '#b9e9cb',
          300: '#86d6a6',
          400: '#4fbb7f',
          500: '#2a9d5d',
          600: '#1e804a',
          700: '#19663c',
          800: '#155132',
          900: '#123f29',
          950: '#0b2a1b',
        },
        soil: '#9a6b3f',
        cream: '#f7f8f3',
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Noto Sans Telugu', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(16, 40, 24, 0.04), 0 16px 40px -24px rgba(16, 40, 24, 0.22)',
        lift: '0 2px 4px rgba(16, 40, 24, 0.05), 0 24px 48px -28px rgba(16, 40, 24, 0.32)',
        btn: '0 10px 22px -12px rgba(25, 102, 60, 0.65)',
        nav: '0 18px 40px -18px rgba(16, 40, 24, 0.35)',
      },
    },
  },
  plugins: [],
}
