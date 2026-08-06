/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Earthy greens for "grow/irrigate", browns for soil, blues for water
        leaf: {
          50: '#f4faf0',
          100: '#e6f4de',
          500: '#4c8c3f',
          600: '#3d7433',
          700: '#2f5c28',
          800: '#25481f'
        },
        soil: {
          100: '#f3ead9',
          200: '#e8d9bd',
          700: '#6b4f2a',
          800: '#543d20'
        },
        water: {
          50: '#eff8ff',
          100: '#dbeefe',
          500: '#2b7fc3',
          600: '#1f6aa8',
          700: '#185587'
        }
      },
      fontFamily: {
        urdu: ['"Noto Nastaliq Urdu"', 'serif']
      }
    }
  },
  plugins: []
};
