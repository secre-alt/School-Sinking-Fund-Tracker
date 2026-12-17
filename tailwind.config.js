/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{vue,js}'],
  theme: {
    extend: {
      fontFamily: { sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'] },
      colors: {
        ink: '#172137',
        muted: '#475569',
        paper: '#f6f8fb',
        rule: '#e0e6ee',
        navy: { DEFAULT: '#14213d', dark: '#0b1428' },
        paid: '#047857',
        danger: '#b91c1c'
      }
    }
  },
  plugins: []
}
