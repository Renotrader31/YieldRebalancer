/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx}',
    './components/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        terminal: {
          bg: '#0a0e17',
          card: '#111827',
          border: '#1e293b',
          muted: '#334155',
          text: '#e2e8f0',
          dim: '#64748b',
        },
        signal: {
          strong: '#22c55e',
          hold: '#eab308',
          trim: '#f97316',
          exit: '#ef4444',
        },
        accent: {
          blue: '#3b82f6',
          cyan: '#06b6d4',
          purple: '#8b5cf6',
        }
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', '"Fira Code"', 'monospace'],
        display: ['"Outfit"', 'system-ui', 'sans-serif'],
        body: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
