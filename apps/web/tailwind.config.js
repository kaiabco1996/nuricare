/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Nuri Care brand
        nuri: {
          50: '#eef4ff',
          100: '#d9e6ff',
          200: '#bcd3ff',
          300: '#8eb6ff',
          400: '#598eff',
          500: '#2f6bff', // primary bright blue
          600: '#1e56f0',
          700: '#1842c8',
          800: '#1a39a1',
          900: '#1b357f',
        },
        navy: {
          DEFAULT: '#12395f',
          deep: '#0d2942',
          soft: '#1d4e7a',
        },
        teal: {
          soft: '#8fd4e2',
          mid: '#57b7ce',
        },
        paper: {
          DEFAULT: '#f6f2ea',
          card: '#fbf9f5',
          line: '#e9e2d6',
        },
      },
      fontFamily: {
        display: ['Poppins', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(13,41,66,0.04), 0 8px 24px rgba(13,41,66,0.06)',
        pop: '0 12px 40px rgba(13,41,66,0.12)',
      },
      borderRadius: {
        xl: '0.875rem',
        '2xl': '1.25rem',
        '3xl': '1.75rem',
      },
      backgroundImage: {
        'nuri-gradient': 'linear-gradient(135deg, #2f6bff 0%, #57b7ce 100%)',
        'paper-glow': 'radial-gradient(1200px 600px at 100% 0%, rgba(87,183,206,0.20), transparent 60%)',
      },
    },
  },
  plugins: [],
};
