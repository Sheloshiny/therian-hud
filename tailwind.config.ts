/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ["Fredoka One", "Baloo 2", "system-ui", "sans-serif"],
        ui: ["Inter", "DM Sans", "system-ui", "sans-serif"],
      },
      colors: {
        // Tokens semánticos del tema (ver index.css): cambian solos entre estándar y +18.
        ink: { DEFAULT: "rgb(var(--ink) / <alpha-value>)", soft: "rgb(var(--ink-soft) / <alpha-value>)", muted: "rgb(var(--ink-muted) / <alpha-value>)", faint: "rgb(var(--ink-faint) / <alpha-value>)" },
        edge: "rgb(var(--edge) / <alpha-value>)",
        brand: { DEFAULT: "rgb(var(--brand) / <alpha-value>)", strong: "rgb(var(--brand-strong) / <alpha-value>)", 2: "rgb(var(--brand-2) / <alpha-value>)", on: "rgb(var(--on-brand) / <alpha-value>)" },
        danger: "rgb(var(--danger) / <alpha-value>)",
        warn: "rgb(var(--warn) / <alpha-value>)",
        love: "rgb(var(--love) / <alpha-value>)",
        glass: { DEFAULT: "var(--glass)", field: "var(--glass-field)", hi: "var(--glass-hi)", pop: "var(--glass-pop)" },
        canvas: "var(--canvas)",
        cta: { a: "rgb(var(--cta-a) / <alpha-value>)", b: "rgb(var(--cta-b) / <alpha-value>)" },
        primary: "#EF4444",
        "primary-hover": "#DC2626",
        secondary: "#06B6D4",
        accent: "#FACC15",
        "accent-2": "#FB923C",
        "accent-3": "#A3E635",
        "accent-4": "#F472B6",
        "accent-5": "#C084FC",
        surface: "rgba(255,255,255,0.85)",
        "surface-elev": "rgba(255,255,255,0.92)",
        text: "#111827",
        "text-secondary": "#4B5563",
        "text-muted": "#9CA3AF",
        border: "#E5E7EB",
        error: "#EF4444",
        success: "#A3E635",
        warning: "#FB923C",
        focus: "#06B6D4",
      },
      borderRadius: {
        sm: "4px",
        md: "6px",
        lg: "8px",
        xl: "12px",
        full: "9999px",
      },
      animation: {
        "paw-pulse": "pawPulse 2s infinite ease-in-out",
        "card-breathe": "cardBreathe 4s infinite ease-in-out",
      },
      keyframes: {
        pawPulse: {
          "0%, 100%": { transform: "scale(1)", opacity: "1" },
          "50%": { transform: "scale(1.05)", opacity: "0.85" },
        },
        cardBreathe: {
          "0%, 100%": { transform: "scale(1)" },
          "50%": { transform: "scale(1.02)" },
        },
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
}
