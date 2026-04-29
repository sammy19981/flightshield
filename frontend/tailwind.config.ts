import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "1.5rem",
      screens: { "2xl": "1400px" },
    },
    extend: {
      colors: {
        // Brand + surface tokens. Deliberately simple so they compose well.
        aero: {
          50: "#eef6ff",
          100: "#d9eaff",
          200: "#b6d5ff",
          300: "#84b5ff",
          400: "#4d90ff",
          500: "#2368ff",
          600: "#164ce6",
          700: "#123ab4",
          800: "#122f87",
          900: "#111f52",
          950: "#0a1230",
        },
        signal: {
          high: "#f43f5e",
          medium: "#f59e0b",
          low: "#10b981",
        },
      },
      fontFamily: {
        sans: [
          "ui-sans-serif",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Inter",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(148, 163, 184, 0.08), 0 20px 48px -28px rgba(2, 6, 23, 0.6)",
        card: "0 1px 0 0 rgba(148, 163, 184, 0.08), 0 14px 32px -24px rgba(2, 6, 23, 0.45)",
      },
      backgroundImage: {
        "grid-fade":
          "radial-gradient(ellipse at top, rgba(35, 104, 255, 0.14), transparent 55%)",
        "aurora":
          "radial-gradient(1200px 400px at 10% -10%, rgba(35, 104, 255, 0.18), transparent 55%), radial-gradient(900px 380px at 110% 10%, rgba(99, 102, 241, 0.16), transparent 55%)",
      },
      keyframes: {
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        fadeIn: {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        shimmer: "shimmer 3s linear infinite",
        fadeIn: "fadeIn 0.4s ease-out",
      },
    },
  },
  plugins: [],
};

export default config;
