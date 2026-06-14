/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#0a0f1e', light: '#0d1526', dark: '#06091a' },
        cyan: { DEFAULT: '#00d4ff' },
        green: { neon: '#00ff94' },
      },
    },
  },
  plugins: [],
};
