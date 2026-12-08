/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Manual de marca CEPA + negro azabache
        azabache: '#0A0A0A',
        background: '#0A0A0A',
        primary: '#314A3B',
        accent: '#CFCB35',
        surface: '#1C2B24',
        sage: '#728469',
        leaf: '#ADB12A',
        // Semántica
        success: '#8FB59A',
        danger: '#E07A6A',
        gray: {
          850: '#314A3B',
          900: '#0A0A0A',
        }
      },
      fontFamily: {
        sans: ['Roboto', 'system-ui', 'sans-serif'],
      },
      fontFeatureSettings: {
        'tnum': '"tnum"', // Tabular numbers para cifras
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-in',
        'slide-up': 'slideUp 0.4s ease-out',
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 5px rgba(207, 203, 53, 0.3)' },
          '50%': { boxShadow: '0 0 20px rgba(207, 203, 53, 0.6)' },
        },
      },
      gridTemplateColumns: {
        'dashboard': 'repeat(auto-fit, minmax(280px, 1fr))',
      }
    },
  },
  plugins: [],
}
