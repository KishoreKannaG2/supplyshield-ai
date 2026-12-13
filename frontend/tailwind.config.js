/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
        },
        sidebar: {
          bg: '#0f172a',
          border: '#1e293b',
          text: '#f1f5f9',
          textMuted: '#94a3b8',
        },
        dashboard: {
          bg: '#f8fafc',
          card: '#ffffff',
          border: '#e2e8f0',
        },
        risk: {
          critical: '#dc2626',
          high: '#ea580c',
          medium: '#f59e0b',
          low: '#16a34a',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
}