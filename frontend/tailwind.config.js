/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ide: {
          bg: "#0b1326",
          surface: "#111b33",
          panel: "#162040",
          border: "#1e3a5f",
          accent: "#3b82f6",
          success: "#10b981",
          error: "#ef4444",
          warn: "#f59e0b",
          muted: "#64748b",
          text: "#e2e8f0",
          dim: "#94a3b8",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
      },
      borderRadius: {
        ide: "4px",
      },
      backdropBlur: {
        glass: "12px",
      },
    },
  },
  plugins: [],
};
