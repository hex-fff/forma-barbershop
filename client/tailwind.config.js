/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        main: 'rgb(var(--bg-main) / <alpha-value>)',
        surface: 'rgb(var(--bg-surface) / <alpha-value>)',
        muted: 'rgb(var(--bg-muted) / <alpha-value>)',
        subtle: 'rgb(var(--border-subtle) / <alpha-value>)',
        strong: 'rgb(var(--border-strong) / <alpha-value>)',
        primary: 'rgb(var(--text-primary) / <alpha-value>)',
        secondary: 'rgb(var(--text-secondary) / <alpha-value>)',
        'bg-main': 'rgb(var(--bg-main) / <alpha-value>)',
        'bg-surface': 'rgb(var(--bg-surface) / <alpha-value>)',
        'bg-muted': 'rgb(var(--bg-muted) / <alpha-value>)',
        'border-subtle': 'rgb(var(--border-subtle) / <alpha-value>)',
        'border-strong': 'rgb(var(--border-strong) / <alpha-value>)',
        'text-primary': 'rgb(var(--text-primary) / <alpha-value>)',
        'text-secondary': 'rgb(var(--text-secondary) / <alpha-value>)',
        'brand-warm': 'rgb(var(--brand-warm) / <alpha-value>)',
        accent: {
          DEFAULT: 'rgb(var(--accent) / <alpha-value>)',
          hover: 'rgb(var(--accent-hover) / <alpha-value>)',
        },
        status: {
          'success-bg': 'rgb(var(--status-success-bg) / <alpha-value>)',
          'success-text': 'rgb(var(--status-success-text) / <alpha-value>)',
          'warning-bg': 'rgb(var(--status-warning-bg) / <alpha-value>)',
          'warning-text': 'rgb(var(--status-warning-text) / <alpha-value>)',
          'danger-bg': 'rgb(var(--status-danger-bg) / <alpha-value>)',
          'danger-text': 'rgb(var(--status-danger-text) / <alpha-value>)',
          'info-bg': 'rgb(var(--status-info-bg) / <alpha-value>)',
          'info-text': 'rgb(var(--status-info-text) / <alpha-value>)',
        },
      },
      transitionTimingFunction: {
        'out-expo': 'var(--ease-out-expo)',
        'spring-soft': 'var(--ease-spring-soft)',
      },
      fontFamily: {
        sans: [
          'Manrope',
          '-apple-system',
          'BlinkMacSystemFont',
          'SF Pro Display',
          'Segoe UI',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};