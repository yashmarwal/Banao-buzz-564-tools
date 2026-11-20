/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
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
        sans: ['Plus Jakarta Sans', 'Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'Geist Mono', 'Menlo', 'Monaco', 'Courier New', 'monospace']
      },
      boxShadow: {
        enterprise: '0 1px 2px rgba(15, 23, 42, 0.04)',
        'enterprise-hover': '0 4px 12px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04)',
        'enterprise-lg': '0 10px 25px -5px rgba(15, 23, 42, 0.08), 0 8px 10px -6px rgba(15, 23, 42, 0.04)'
      },
      borderRadius: {
        DEFAULT: '6px',
        sm: '4px',
        md: '6px',
        lg: '8px',
        xl: '12px'
      }
    },
  },
  plugins: [],
};
