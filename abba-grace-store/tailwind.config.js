/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        royal: { 50:'rgb(var(--royal-50) / <alpha-value>)',100:'rgb(var(--royal-100) / <alpha-value>)',200:'rgb(var(--royal-200) / <alpha-value>)',300:'rgb(var(--royal-300) / <alpha-value>)',400:'rgb(var(--royal-400) / <alpha-value>)',500:'rgb(var(--royal-500) / <alpha-value>)',600:'rgb(var(--royal-600) / <alpha-value>)',700:'rgb(var(--royal-700) / <alpha-value>)',800:'rgb(var(--royal-800) / <alpha-value>)',900:'rgb(var(--royal-900) / <alpha-value>)' },
        gold: { 300:'#f0d58a',400:'#e2b94f',500:'#c99a2e',600:'#a87a1c' },
        ivory: '#fbf7ee'
      },
      fontFamily: { display: ['"Playfair Display"','Georgia','serif'], sans: ['Inter','system-ui','sans-serif'] }
    }
  },
  plugins: []
}
