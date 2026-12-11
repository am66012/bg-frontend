import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

/**
 * Colour themes (see themes.css in the design system). Bookcloth is the brand default; the others
 * swap colours only. Each has a day and a "Night reading" (dark) version.
 */
export const PALETTES = [
  { id: "bookcloth", name: "Bookcloth", description: "Bookcloth green and a coral ribbon on warm paper. The Bindgram default." },
  { id: "library", name: "Library", description: "Oxblood leather and a gold ribbon, like an old reading room." },
  { id: "ink", name: "Midnight ink", description: "Indigo ink and an ember ribbon. Crisp and focused." },
  { id: "sepia", name: "Old paper", description: "Warm sepia paper, walnut and a red ribbon. Easiest on the eyes for long sessions." },
  { id: "sage", name: "Garden", description: "Soft sage and a terracotta ribbon. Calm and quiet." },
  { id: "tide", name: "Tide", description: "Missoi teal with a saffron ribbon and mint highlights." },
];

const ThemeContext = createContext(null);
const MODE_KEY = "bg-theme";
const PALETTE_KEY = "bg-palette";

function save(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
}

export function ThemeProvider({ children }) {
  // index.html applies the saved values before first paint; start from what's on <html>.
  const [mode, setModeState] = useState(() => document.documentElement.getAttribute("data-theme") ?? "light");
  const [palette, setPaletteState] = useState(() => {
    const p = document.documentElement.getAttribute("data-palette");
    return PALETTES.some((x) => x.id === p) ? p : "bookcloth";
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", mode);
  }, [mode]);

  useEffect(() => {
    document.documentElement.setAttribute("data-palette", palette);
    // Browser UI colour (mobile address bar) follows the theme's paper colour.
    const surface = getComputedStyle(document.documentElement).getPropertyValue("--surface").trim();
    if (surface) document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", surface));
  }, [palette, mode]);

  const setMode = useCallback((m) => {
    save(MODE_KEY, m);
    setModeState(m);
  }, []);

  const setPalette = useCallback((p) => {
    if (!PALETTES.some((x) => x.id === p)) return;
    save(PALETTE_KEY, p);
    setPaletteState(p);
  }, []);

  const toggleMode = useCallback(() => setMode(mode === "dark" ? "light" : "dark"), [mode, setMode]);

  const value = useMemo(() => ({ mode, setMode, toggleMode, palette, setPalette }), [mode, setMode, toggleMode, palette, setPalette]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside ThemeProvider");
  return ctx;
}
