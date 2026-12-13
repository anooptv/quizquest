/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Semantic surfaces — driven by CSS variables so the light/dark
        // theme flips in one place (html.dark in index.html).
        bg: 'rgb(var(--c-bg) / <alpha-value>)',
        surface: 'rgb(var(--c-surface) / <alpha-value>)',
        raised: 'rgb(var(--c-raised) / <alpha-value>)',
        line: 'rgb(var(--c-line) / <alpha-value>)',
        fg: 'rgb(var(--c-fg) / <alpha-value>)',
        muted: 'rgb(var(--c-muted) / <alpha-value>)',
        subtle: 'rgb(var(--c-subtle) / <alpha-value>)',

        // Brand — QuizQuest violet
        brand: {
          50: '#f2efff',
          100: '#e6e0ff',
          200: '#cfc4ff',
          300: '#b3a0ff',
          400: '#9578ff',
          500: '#7c5cff',
          600: '#6a45f5',
          700: '#5a36d8',
          800: '#4a2eaf',
          900: '#3d2b8a',
          950: '#241a52',
        },

        // Accent — quest gold / XP
        gold: {
          50: '#fff8e6',
          100: '#ffefc2',
          200: '#ffdf85',
          300: '#ffca4d',
          400: '#ffb522',
          500: '#f99a08',
          600: '#d97a04',
          700: '#b35a08',
          800: '#92470e',
          900: '#783b0f',
          950: '#451e03',
        },

        // Success / correct answers
        mint: {
          50: '#e9fff6',
          100: '#ccfdea',
          200: '#9afbd7',
          300: '#5ef3bd',
          400: '#2ce59b',
          500: '#0dcd80',
          600: '#03a86a',
          700: '#078657',
          800: '#0b6a47',
          900: '#0b573c',
          950: '#013222',
        },

        // Danger
        danger: {
          400: '#ff7089',
          500: '#ff4f6d',
          600: '#ed3355',
        },
      },
      fontFamily: {
        display: ['Fredoka', 'ui-rounded', 'system-ui', 'sans-serif'],
        sans: [
          '"Plus Jakarta Sans"',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'sans-serif',
        ],
      },
      fontSize: {
        // Fluid display scale (min, preferred, max)
        'display-2xl': ['clamp(2.75rem, 6vw, 4.5rem)', { lineHeight: '1.02', letterSpacing: '-0.03em' }],
        'display-xl': ['clamp(2.25rem, 4.5vw, 3.5rem)', { lineHeight: '1.08', letterSpacing: '-0.025em' }],
        'display-lg': ['clamp(1.75rem, 3vw, 2.5rem)', { lineHeight: '1.15', letterSpacing: '-0.02em' }],
        'display-md': ['clamp(1.375rem, 2vw, 1.75rem)', { lineHeight: '1.25', letterSpacing: '-0.015em' }],
      },
      boxShadow: {
        card: '0 1px 2px rgb(4 4 20 / 0.4), 0 12px 32px -16px rgb(4 4 30 / 0.65)',
        'card-hover': '0 2px 4px rgb(4 4 20 / 0.35), 0 24px 48px -20px rgb(4 4 40 / 0.75)',
        'inner-hi': 'inset 0 1px 0 rgb(255 255 255 / 0.06)',
        'glow-brand': '0 8px 40px -8px rgb(124 92 255 / 0.55)',
        'glow-gold': '0 8px 40px -8px rgb(255 181 34 / 0.45)',
        'glow-mint': '0 8px 40px -8px rgb(44 229 155 / 0.4)',
        'ring-soft': '0 0 0 1px rgb(255 255 255 / 0.06), 0 0 0 4px rgb(124 92 255 / 0.14)',
      },
      backgroundImage: {
        'brand-gradient': 'linear-gradient(135deg, #7c5cff 0%, #5685ff 50%, #3bc9ff 100%)',
        'brand-gradient-soft': 'linear-gradient(135deg, rgb(124 92 255 / 0.18) 0%, rgb(59 201 255 / 0.12) 100%)',
        'gold-gradient': 'linear-gradient(135deg, #ffca4d 0%, #ffb522 55%, #f99a08 100%)',
        'aurora': 'radial-gradient(60% 80% at 20% 0%, rgb(124 92 255 / 0.28) 0%, transparent 60%), radial-gradient(50% 70% at 90% 20%, rgb(59 201 255 / 0.2) 0%, transparent 55%), radial-gradient(70% 60% at 50% 110%, rgb(44 229 155 / 0.12) 0%, transparent 60%)',
        'grid-fade': 'linear-gradient(rgb(255 255 255 / 0.045) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 0.045) 1px, transparent 1px)',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-14px)' },
        },
        'float-slow': {
          '0%, 100%': { transform: 'translateY(0) rotate(-2deg)' },
          '50%': { transform: 'translateY(-20px) rotate(2deg)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(24px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'pulse-ring': {
          '0%': { transform: 'scale(0.9)', opacity: '0.7' },
          '100%': { transform: 'scale(1.6)', opacity: '0' },
        },
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
        'float-slow': 'float-slow 9s ease-in-out infinite',
        shimmer: 'shimmer 3s linear infinite',
        'fade-up': 'fade-up 0.7s cubic-bezier(0.22, 1, 0.36, 1) both',
        'pulse-ring': 'pulse-ring 2s cubic-bezier(0.22, 1, 0.36, 1) infinite',
        marquee: 'marquee 32s linear infinite',
      },
      transitionTimingFunction: {
        'out-expo': 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
}
