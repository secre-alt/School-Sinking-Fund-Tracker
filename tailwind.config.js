/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{vue,js}'],
  theme: {
    extend: {
      fontFamily: { sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'] },
      colors: {
        ink: '#0f172a',
        muted: '#475569',
        paper: '#f8fafc',
        rule: '#e4e7eb',
        navy: { DEFAULT: '#1e3a5f', dark: '#152a45' },
        paid: '#047857',
        danger: '#b91c1c'
      }
    }
  },
  plugins: []
}
