/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        heading: ['Sora', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        primary: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          DEFAULT: '#2563EB',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
        },
        gold: {
          50: '#fffbea',
          100: '#fff3c4',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#fbbf24',
          DEFAULT: '#F5B700',
          600: '#d99a00',
          700: '#a16207',
        },
        ink: {
          DEFAULT: '#070b18',
          900: '#0a1022',
          800: '#0f1830',
          700: '#16213f',
          600: '#1f2c52',
        },
        accent: {
          DEFAULT: '#F97316',
          dark: '#ea580c',
        },
        surface: {
          DEFAULT: '#F4F6FB',
          card: '#FFFFFF',
          hover: '#F1F5F9',
        },
      },
      borderRadius: {
        '2xl': '16px',
        '3xl': '24px',
        '4xl': '32px',
      },
      boxShadow: {
        'card': '0 1px 2px rgba(15,23,42,0.04), 0 8px 24px -12px rgba(15,23,42,0.10)',
        'card-hover': '0 2px 4px rgba(15,23,42,0.04), 0 20px 40px -16px rgba(15,23,42,0.18)',
        'premium': '0 24px 60px -20px rgba(15, 23, 42, 0.35), 0 8px 20px -8px rgba(15, 23, 42, 0.12)',
        'glow-blue': '0 0 0 1px rgba(59,130,246,.35), 0 12px 40px -8px rgba(37, 99, 235, 0.45)',
        'glow-gold': '0 0 0 1px rgba(245,183,0,.35), 0 12px 40px -8px rgba(245, 183, 0, 0.45)',
        'glow-green': '0 0 0 1px rgba(16,185,129,.35), 0 12px 40px -8px rgba(16, 185, 129, 0.45)',
        'glow-red': '0 0 20px rgba(239, 68, 68, 0.15)',
        'glow-purple': '0 0 20px rgba(139, 92, 246, 0.15)',
        'stat': '0 4px 20px -4px rgba(37, 99, 235, 0.12)',
      },
      keyframes: {
        'fade-in-up': {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'pulse-bid': {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.02)' },
        },
        'bid-pop': {
          '0%': { transform: 'scale(.92)', opacity: '.4', filter: 'blur(2px)' },
          '60%': { transform: 'scale(1.04)', opacity: '1', filter: 'blur(0)' },
          '100%': { transform: 'scale(1)' },
        },
        'glow-pulse': {
          '0%, 100%': { boxShadow: '0 0 8px rgba(37, 99, 235, 0.1)' },
          '50%': { boxShadow: '0 0 24px rgba(37, 99, 235, 0.25)' },
        },
        'slide-in': {
          '0%': { opacity: '0', transform: 'translateX(-12px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'shimmer': {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'float': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        'drift': {
          '0%, 100%': { transform: 'translate(0,0) scale(1)' },
          '50%': { transform: 'translate(30px,-20px) scale(1.08)' },
        },
        'stamp': {
          '0%': { transform: 'scale(1.8) rotate(-12deg)', opacity: '0' },
          '100%': { transform: 'scale(1) rotate(-8deg)', opacity: '1' },
        },
      },
      animation: {
        'fade-in-up': 'fade-in-up 0.5s cubic-bezier(.2,.7,.2,1) both',
        'pulse-bid': 'pulse-bid 2s ease-in-out infinite',
        'bid-pop': 'bid-pop .55s cubic-bezier(.2,.7,.2,1)',
        'glow-pulse': 'glow-pulse 2s ease-in-out infinite',
        'slide-in': 'slide-in 0.3s ease-out',
        'scale-in': 'scale-in 0.25s ease-out',
        'shimmer': 'shimmer 2s linear infinite',
        'float': 'float 6s ease-in-out infinite',
        'drift': 'drift 14s ease-in-out infinite',
        'stamp': 'stamp .45s cubic-bezier(.2,.7,.2,1) both',
      },
    },
  },
  plugins: [],
}
