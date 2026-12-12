/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#14120f',
        'ink-soft': '#232019',
        cream: '#f5efe3',
        paper: '#fbf7ee',
        ember: '#f2532b',
        saffron: '#f4b942',
        sage: '#b9c4a7',
        clay: '#d9cdb8',
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Manrope', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        lift: '0 24px 60px -28px rgba(20, 18, 15, 0.38)',
        card: '0 18px 40px -30px rgba(20, 18, 15, 0.45)',
      },
      borderRadius: {
        '4xl': '2rem',
      },
    },
  },
  plugins: [],
};
