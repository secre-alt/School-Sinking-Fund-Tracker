/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{vue,js}'],
  theme: {
    extend: {
      fontFamily: { sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'] },
      colors: {
        surface: 'var(--surface, #fff)',
        action: 'var(--action, #14213d)',
        line: 'var(--line, #cbd5e1)',
        ink: 'var(--ink, #172137)',
        muted: 'var(--muted, #475569)',
        paper: 'var(--paper, #f6f8fb)',
        rule: 'var(--rule, #e0e6ee)',
        navy: { DEFAULT: '#14213d', dark: '#0b1428' },
        paid: 'var(--paid, #047857)',
        danger: 'var(--danger, #b91c1c)'
      }
    }
  },
  plugins: []
}
