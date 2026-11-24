/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        panda: {
          bg: '#0F172A',
          card: '#18252D',
          border: '#2B3B46',
          green: '#58CC02',
          'green-dark': '#46A302',
          'green-light': '#89E219',
          blue: '#1CB0F6',
          'blue-dark': '#1899D6',
          orange: '#FF9600',
          'orange-dark': '#E08500',
          red: '#FF4B4B',
          'red-dark': '#EA2B2B',
          yellow: '#FFC800',
          'yellow-dark': '#E5A400',
          purple: '#CE82FF',
          'purple-dark': '#A55EEA',
          gray: {
            100: '#F7F7F7',
            200: '#E5E5E5',
            300: '#AFAFAF',
            400: '#777777',
            500: '#4B4B4B',
            600: '#37464F',
            700: '#202F36',
            800: '#141F23',
            900: '#0F172A',
          },
        },
      },
      fontFamily: {
        sans: ['"Nunito"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Fredoka"', '"Nunito"', 'sans-serif'],
      },
      boxShadow: {
        'duo': '0 4px 0 0 rgba(0, 0, 0, 0.3)',
        'duo-sm': '0 2px 0 0 rgba(0, 0, 0, 0.3)',
        'duo-green': '0 4px 0 0 #46A302',
        'duo-blue': '0 4px 0 0 #1899D6',
        'duo-orange': '0 4px 0 0 #E08500',
        'duo-red': '0 4px 0 0 #EA2B2B',
        'duo-card': '0 4px 0 0 #141F23',
      },
    },
  },
  plugins: [],
};

