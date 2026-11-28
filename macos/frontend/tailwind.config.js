export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}'
  ],
  theme: {
    extend: {
      colors: {
        canvas: '#09090b',
        panel: '#141417',
        subtle: '#222226',
        line: '#2e2e34',
        ink: '#fafafa',
        muted: '#a1a1aa',
        faint: '#71717a',
        brand: '#f97316',
        'brand-dark': '#ea580c',
        'brand-soft': 'rgba(249, 115, 22, 0.16)',
        success: '#22c55e',
        warning: '#f59e0b',
        danger: '#ef4444',
        'danger-soft': 'rgba(239, 68, 68, 0.15)',
      },
      boxShadow: {
        panel: '0 24px 60px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(255, 255, 255, 0.06)',
        drawer: '0 28px 72px rgba(0, 0, 0, 0.85), 0 0 0 1px rgba(255, 255, 255, 0.1)',
        pill: '0 4px 16px rgba(249, 115, 22, 0.28)',
      },
    },
  },
  plugins: [],
};
