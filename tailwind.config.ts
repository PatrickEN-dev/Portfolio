import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ground: "rgb(var(--c-ground) / <alpha-value>)",
        band: "rgb(var(--c-band) / <alpha-value>)",
        accent: "rgb(var(--c-accent) / <alpha-value>)",
        sun: "rgb(var(--c-sun) / <alpha-value>)",
        ink: {
          DEFAULT: "rgb(var(--c-ink) / <alpha-value>)",
          muted: "rgb(var(--c-ink-muted) / <alpha-value>)",
        },
      },
      fontFamily: {
        sans: ["var(--font-text)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-text)", "ui-sans-serif", "sans-serif"],
      },
      transitionTimingFunction: {
        apple: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
      fontSize: {
        "display-xl": ["clamp(3.25rem, 9.4vw, 9rem)", { lineHeight: "0.9", letterSpacing: "-0.012em", fontWeight: "800" }],
        "display-lg": ["clamp(2.6rem, 6.2vw, 5.75rem)", { lineHeight: "0.94", letterSpacing: "-0.01em", fontWeight: "800" }],
        "display-md": ["clamp(1.9rem, 3.4vw, 3.1rem)", { lineHeight: "1", letterSpacing: "-0.006em", fontWeight: "800" }],
        "display-sm": ["clamp(1.5rem, 2.1vw, 1.95rem)", { lineHeight: "1.06", letterSpacing: "-0.003em", fontWeight: "700" }],
        "body-lg": ["clamp(1.06rem, 1.3vw, 1.25rem)", { lineHeight: "1.5" }],
      },
    },
  },
  plugins: [],
};

export default config;
