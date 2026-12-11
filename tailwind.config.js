/**
 * Tailwind reads the Bindgram brand tokens (src/styles/tokens.css) through CSS variables, so the
 * light and "Night reading" themes switch by changing [data-theme] on <html>. Never hard-code colours.
 */
const v = (name) => `var(--${name})`;

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["selector", '[data-theme="dark"]'],
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    screens: { sm: "640px", md: "768px", lg: "1024px", xl: "1280px" },
    extend: {
      colors: {
        surface: { DEFAULT: v("surface"), raised: v("surface-raised"), sunken: v("surface-sunken") },
        ink: { DEFAULT: v("ink"), muted: v("ink-muted") },
        line: v("line"),
        "border-strong": v("border-strong"),
        spine: { DEFAULT: v("spine"), soft: v("spine-soft"), text: v("spine-text") },
        "on-spine": v("on-spine"),
        ribbon: { DEFAULT: v("ribbon"), soft: v("ribbon-soft"), text: v("ribbon-text") },
        "on-ribbon": v("on-ribbon"),
        highlight: { DEFAULT: v("highlight"), soft: v("highlight-soft") },
        "on-highlight": v("on-highlight"),
        focus: v("focus-ring"),
        danger: v("danger"),
      },
      fontFamily: {
        display: ["Manrope", "IBM Plex Sans", "Segoe UI", "sans-serif"],
        sans: ["IBM Plex Sans", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
        mono: ["JetBrains Mono", "Courier New", "monospace"],
      },
      fontSize: {
        // Missoi HMS scale: big light page titles, semibold sections, 14px UI, 12px metadata (see tokens.css)
        display: ["48px", { lineHeight: "52px", fontWeight: "300", letterSpacing: "-0.04em" }],
        h1: ["36px", { lineHeight: "40px", fontWeight: "300", letterSpacing: "-0.03em" }],
        h2: ["24px", { lineHeight: "32px", fontWeight: "600", letterSpacing: "-0.01em" }],
        h3: ["18px", { lineHeight: "26px", fontWeight: "600" }],
        quote: ["16px", { lineHeight: "26px" }],
        "body-lg": ["16px", { lineHeight: "26px" }],
        body: ["14px", { lineHeight: "22px" }],
        label: ["14px", { lineHeight: "20px", fontWeight: "500" }],
        caption: ["12px", { lineHeight: "16px" }],
        overline: ["11px", { lineHeight: "16px", fontWeight: "600", letterSpacing: "0.08em" }],
        data: ["13px", { lineHeight: "20px", fontWeight: "500" }],
      },
      spacing: {
        "s-1": "4px",
        "s-2": "8px",
        "s-3": "12px",
        "s-4": "16px",
        "s-5": "24px",
        "s-6": "32px",
        "s-7": "48px",
        "s-8": "64px",
      },
      borderRadius: {
        sm: v("radius-sm"),
        md: v("radius-md"),
        lg: v("radius-lg"),
        xl: v("radius-xl"),
        pill: v("radius-pill"),
      },
      boxShadow: {
        card: v("shadow-card"),
        pop: v("shadow-pop"),
      },
      maxWidth: { prose: "68ch" },
      transitionTimingFunction: { calm: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
    },
  },
  plugins: [],
};
