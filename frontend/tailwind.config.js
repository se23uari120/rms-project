export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        primary: { 50: "#f8fafc", 100: "#f1f5f9", 500: "#0f172a", 600: "#000000", 700: "#000000", 900: "#000000" },
        accent: { 500: "#10b981" }
      },
      boxShadow: {
        'subtle': '0 4px 20px -2px rgba(0, 0, 0, 0.05)',
        'float': '0 10px 30px -5px rgba(0, 0, 0, 0.08)',
      }
    }
  },
  plugins: []
};
