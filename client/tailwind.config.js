/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // NeoJudge brand palette
        brand: {
          50:  '#f0effe',
          100: '#e3e1fd',
          200: '#cbc7fb',
          300: '#a89ef7',
          400: '#836df2',
          500: '#6347eb',
          600: '#4f2de0',
          700: '#4024cc',
          800: '#3720a6',
          900: '#2e1c85',
          950: '#1c0f55',
        },
        // Verdict colors
        verdict: {
          ac:  '#22c55e',
          wa:  '#ef4444',
          tle: '#f97316',
          mle: '#a855f7',
          re:  '#ec4899',
          ce:  '#6b7280',
          pending: '#3b82f6',
        },
        // Difficulty colors
        easy:   '#22c55e',
        medium: '#f59e0b',
        hard:   '#ef4444',
        expert: '#a855f7',
        // Dark surface palette
        surface: {
          900: '#0d0d12',
          800: '#13131b',
          750: '#161621',
          700: '#1c1c28',
          600: '#232333',
          500: '#2a2a3d',
          400: '#35354d',
          300: '#44445f',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-out',
        'slide-up': 'slideUp 0.25s ease-out',
        'pulse-slow': 'pulse 3s infinite',
        'spin-slow': 'spin 2s linear infinite',
      },
      keyframes: {
        fadeIn:  { from: { opacity: '0' }, to: { opacity: '1' } },
        slideUp: { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
      },
    },
  },
  plugins: [],
};
