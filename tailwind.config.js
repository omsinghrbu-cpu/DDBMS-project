/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        lab: {
          bg: '#070b14',
          panel: '#0c1322',
          panel2: '#0f1828',
          border: '#1e2a44',
          border2: '#28395c',
          muted: '#6b7a99',
          text: '#aebbd6',
          text2: '#8294b5',
          lime: '#a3e635',
          lime2: '#bef264',
          lime3: '#84cc16',
          cyan: '#22d3ee',
          cyan2: '#67e8f9',
        },
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
        sans: ['"Inter"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(163,230,53,0.35), 0 0 18px rgba(163,230,53,0.18)',
        glowCyan: '0 0 0 1px rgba(34,211,238,0.35), 0 0 18px rgba(34,211,238,0.18)',
      },
      keyframes: {
        fadeIn: { from: { opacity: '0', transform: 'translateY(4px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        pulseGlow: { '0%,100%': { boxShadow: '0 0 0 0 rgba(163,230,53,0.0)' }, '50%': { boxShadow: '0 0 14px 2px rgba(163,230,53,0.25)' } },
        rowIn: { from: { opacity: '0', transform: 'translateX(-8px)' }, to: { opacity: '1', transform: 'translateX(0)' } },
      },
      animation: {
        fadeIn: 'fadeIn .25s ease-out',
        pulseGlow: 'pulseGlow 2.4s ease-in-out infinite',
        rowIn: 'rowIn .3s ease-out',
      },
    },
  },
  plugins: [],
};
