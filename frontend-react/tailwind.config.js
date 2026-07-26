/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: '#162b19',
        'forest-mid': '#1e3a22',
        'forest-card': '#243d28',
        'forest-light': '#2f5234',
        saffron: '#e8a020',
        'saffron-light': '#f5b942',
        'saffron-dim': '#b87c18',
        terracotta: '#c45c26',
        'terracotta-light': '#d97340',
        cream: '#f5ede0',
        'cream-muted': '#c4b89f',
        'cream-subtle': '#8a7d6a',
      },
      fontFamily: {
        display: ['Playfair Display', 'Georgia', 'serif'],
        body: ['DM Sans', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
