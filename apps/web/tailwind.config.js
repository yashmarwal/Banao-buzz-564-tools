/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  // hover: styles apply only on devices that can really hover (a tap on a phone is not a hover)
  future: { hoverOnlyWhenSupported: true },
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx}',
    '../../packages/*/src/**/*.{js,ts,jsx,tsx}'
  ],
  theme: {
    extend: {
      colors: {
        canvas: 'var(--canvas-bg)',
        surface: 'var(--panel-bg)',
        'surface-elevated': 'var(--panel-elevated)',
        'border-subtle': 'var(--border-subtle)',
        'border-strong': 'var(--border-strong)',
        'text-primary': 'var(--ink-primary)',
        'text-secondary': 'var(--ink-secondary)',
        'text-muted': 'var(--ink-muted)',
        accent: {
          DEFAULT: 'var(--brand-cobalt)',
          hover: 'var(--brand-cobalt-hover)',
          light: 'var(--brand-cobalt-light)'
        },
        pop: {
          coral: 'var(--pop-coral)',
          sun: 'var(--pop-sun)',
          mint: 'var(--pop-mint)',
          sky: 'var(--pop-sky)',
          lilac: 'var(--pop-lilac)',
          pink: 'var(--pop-pink)',
          ink: 'var(--pop-ink)'
        },
        navy: {
          DEFAULT: 'var(--brand-navy)',
          soft: 'var(--brand-navy-soft)'
        },
        semantic: {
          pdf: { bg: '#FEF2F2', border: '#FEE2E2', icon: '#DC2626' },
          image: { bg: '#F0F9FF', border: '#E0F2FE', icon: '#0284C7' },
          media: { bg: '#F5F3FF', border: '#EDE9FE', icon: '#7C3AED' },
          dev: { bg: '#F0FDFA', border: '#CCFBF1', icon: '#0F766E' },
          finance: { bg: '#FFFBEB', border: '#FEF3C7', icon: '#B45309' },
          ai: { bg: '#EFF6FF', border: '#DBEAFE', icon: '#1D4ED8' },
          cad: { bg: '#EEF2FF', border: '#E0E7FF', icon: '#4F46E5' },
          security: { bg: '#ECFDF5', border: '#D1FAE5', icon: '#059669' },
          misc: { bg: '#F3F4F6', border: '#E5E7EB', icon: '#4B5563' }
        }
      },
      fontFamily: {
        sans: ['var(--font-body)', 'Nunito', 'Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['var(--font-display)', 'Baloo 2', 'var(--font-body)', 'Nunito', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Geist Mono', 'Menlo', 'Monaco', 'Courier New', 'monospace']
      },
      boxShadow: {
        enterprise: '0 1px 2px rgba(10, 18, 32, 0.04)',
        'enterprise-hover': '0 8px 24px -12px rgba(10, 18, 32, 0.16), 0 2px 4px rgba(10, 18, 32, 0.04)',
        'enterprise-lg': '0 24px 60px -24px rgba(10, 18, 32, 0.28), 0 8px 20px -12px rgba(10, 18, 32, 0.12)',
        float: '0 30px 70px -30px rgba(10, 23, 41, 0.45), 0 10px 24px -16px rgba(10, 23, 41, 0.25)',
        toon: '4px 4px 0 var(--pop-ink)',
        'toon-sm': '3px 3px 0 var(--pop-ink)',
        'toon-lg': '7px 7px 0 var(--pop-ink)'
      },
      maxWidth: {
        page: '1240px'
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' }
        },
        shimmer: {
          '0%': { backgroundPosition: '200% 0' },
          '100%': { backgroundPosition: '-200% 0' }
        },
        aurora: {
          '0%, 100%': { transform: 'translate3d(0,0,0) scale(1)', opacity: '0.55' },
          '50%': { transform: 'translate3d(0,-12px,0) scale(1.06)', opacity: '0.8' }
        }
      },
      animation: {
        float: 'float 7s ease-in-out infinite',
        shimmer: 'shimmer 2.4s linear infinite',
        aurora: 'aurora 12s ease-in-out infinite'
      },
      borderRadius: {
        DEFAULT: '6px',
        sm: '4px',
        md: '6px',
        lg: '10px',
        xl: '14px',
        '2xl': '20px',
        '3xl': '26px'
      }
    },
  },
  plugins: [],
};
