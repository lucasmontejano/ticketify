/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          violet: "#534AB7",
          indigo: "#3730a3",
        },
        violet: {
          50: "#EEEDFE",
          100: "#EEEDFE",
          200: "#CECBF6",
          300: "#AFA9EC",
          400: "#AFA9EC",
          500: "#7F77DD",
          600: "#534AB7",
          700: "#3C3489",
          800: "#26215C",
          900: "#26215C",
          950: "#0E0C1E",
        },
        purple: {
          50: "#EEEDFE",
          100: "#EEEDFE",
          200: "#CECBF6",
          300: "#AFA9EC",
          400: "#AFA9EC",
          500: "#7F77DD",
          600: "#534AB7",
          700: "#3C3489",
          800: "#26215C",
          900: "#26215C",
          950: "#0E0C1E",
        },
      },
    },
  },
  plugins: [],
};
