/**** @type {import('tailwindcss').Config} ****/
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}'
  ],
  theme: {
    extend: {
      colors: {
        // Legacy brand mapping kept for backward compatibility
        brand: {
          green: 'var(--c-primary)',
          blue: 'var(--c-accent)'
        },
        primary: {
          DEFAULT: 'var(--c-primary)',
          hover: 'var(--c-primary-hover)',
          active: 'var(--c-primary-active)',
          fg: 'var(--c-on-primary)'
        },
        accent: {
          DEFAULT: 'var(--c-accent)',
          fg: 'var(--c-on-accent)'
        },
        surface: {
          DEFAULT: 'var(--c-surface)',
          alt: 'var(--c-surface-alt)'
        },
        border: 'var(--c-border)',
        success: 'var(--c-success)',
        warn: 'var(--c-warn)',
        danger: 'var(--c-danger)'
      },
      boxShadow: {
        'elevate': '0 4px 16px -2px rgba(0,0,0,0.08), 0 2px 6px -2px rgba(0,0,0,0.06)'
      },
      borderRadius: {
        'xl': '1rem'
      },
      keyframes: {
        fadeIn: { '0%': { opacity: 0 }, '100%': { opacity: 1 } }
      },
      animation: {
        fadeIn: 'fadeIn .4s ease-out'
      }
    },
  },
  plugins: [],
}
