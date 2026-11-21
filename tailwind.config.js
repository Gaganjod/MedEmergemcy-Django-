// tailwind.config.js
/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './src/**/*.{js,jsx,ts,tsx}',
    './app/**/*.{js,jsx,ts,tsx}',
    './pages/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: 'hsl(210, 70%, 55%)', // deep blue‑teal
        accent: 'hsl(34, 90%, 55%)',   // vibrant orange
        surface: 'hsl(210, 10%, 12%)', // dark background
        lightSurface: 'hsl(210, 10%, 95%)', // light mode surface
      },
      fontFamily: {
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
