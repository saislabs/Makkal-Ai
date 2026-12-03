import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "1.5rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        primary: {
          DEFAULT: "#07152D", // Brand Navy Blue
          light: "#102A56",
          dark: "#050505", // Brand Deep Black
          foreground: "#FFFFFF",
        },
        secondary: {
          DEFAULT: "#0066CC", // Accessible Brand Blue (5.56:1 vs White)
          light: "#1D80E8",
          dark: "#004D99",
          foreground: "#FFFFFF",
        },
        accent: {
          DEFAULT: "#FFB800", // Brand Premium Gold
          light: "#FACC15",
          dark: "#D97706",
          foreground: "#050505",
        },
        success: {
          DEFAULT: "#16A34A", // Green
          light: "#22C55E",
          dark: "#15803D",
          foreground: "#FFFFFF",
        },
        slate: {
          text: "#1E293B", // Dark Slate
          sub: "#64748B",
        },
        border: "hsl(var(--border, 214 32% 91%))",
        background: "hsl(var(--background, 0 0% 100%))",
        foreground: "hsl(var(--foreground, 222 47% 11%))",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "var(--font-noto-tamil)", "system-ui", "sans-serif"],
        tamil: ["var(--font-noto-tamil)", "var(--font-inter)", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
