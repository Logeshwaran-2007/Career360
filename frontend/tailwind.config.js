/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: '#050505',
          secondary: '#0B0B0B',
          card: '#101010',
        },
        border: {
          DEFAULT: '#242424',
          subtle: '#1A1A1A',
        },
        neon: {
          red: '#FF1744',
          green: '#39FF88',
          blue: '#38BDF8',
          violet: '#8B5CF6',
          amber: '#F59E0B',
        },
        text: {
          primary: '#FFFFFF',
          secondary: '#A0A0A0',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Space Grotesk', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        'glow-green': '0 0 22px rgba(57, 255, 136, 0.14)',
        'glow-blue': '0 0 22px rgba(56, 189, 248, 0.14)',
        'glow-violet': '0 0 22px rgba(139, 92, 246, 0.16)',
        'glow-amber': '0 0 22px rgba(245, 158, 11, 0.14)',
        'glow-red': '0 0 22px rgba(255, 23, 68, 0.14)',
        glass: '0 8px 32px rgba(0, 0, 0, 0.5)',
      },
      keyframes: {
        'pulse-subtle': {
          '0%, 100%': { opacity: '0.75' },
          '50%': { opacity: '1' },
        },
        'fade-in-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'pulse-subtle': 'pulse-subtle 2.8s ease-in-out infinite',
        'fade-in-up': 'fade-in-up 0.28s ease-out forwards',
      },
    },
  },
  plugins: [],
};
