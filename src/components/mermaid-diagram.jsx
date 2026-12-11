import { useEffect, useId, useState } from "react";
import { cn } from "@/lib/utils";

let mermaidPromise = null;
/** Mermaid is large: load it only when a note with a diagram is on screen. */
const loadMermaid = () => (mermaidPromise ??= import("mermaid").then((m) => m.default));

const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();

/** Brand-coloured diagram theme, read from the live tokens so it follows light / Night reading. */
function themeVariables() {
  return {
    background: css("surface-raised"),
    primaryColor: css("spine-soft"),
    primaryTextColor: css("ink"),
    primaryBorderColor: css("spine"),
    secondaryColor: css("highlight-soft"),
    tertiaryColor: css("surface-sunken"),
    lineColor: css("ink-muted"),
    textColor: css("ink"),
    mainBkg: css("spine-soft"),
    nodeBorder: css("spine"),
    clusterBkg: css("surface-sunken"),
    edgeLabelBackground: css("surface-raised"),
    actorBkg: css("spine-soft"),
    actorBorder: css("spine"),
    noteBkgColor: css("highlight-soft"),
    fontFamily: '"IBM Plex Sans", "Segoe UI", system-ui, sans-serif',
    fontSize: "14px",
  };
}

/** Watches <html data-theme> so diagrams redraw when the theme changes (including for printing). */
function useThemeAttr() {
  const read = () => `${document.documentElement.getAttribute("data-theme")}/${document.documentElement.getAttribute("data-palette")}`;
  const [theme, setTheme] = useState(read);
  useEffect(() => {
    const obs = new MutationObserver(() => setTheme(read()));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-palette"] });
    return () => obs.disconnect();
  }, []);
  return theme;
}

export function MermaidDiagram({ code, caption, className }) {
  const rid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const theme = useThemeAttr();
  const [svg, setSvg] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const mermaid = await loadMermaid();
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme: "base",
          themeVariables: themeVariables(),
          flowchart: { htmlLabels: false, curve: "basis", useMaxWidth: true },
          mindmap: { useMaxWidth: true },
        });
        const { svg: out } = await mermaid.render(`mmd${rid}${Date.now()}`, code);
        if (!cancelled) {
          setSvg(out);
          setFailed(false);
        }
      } catch {
        if (!cancelled) setFailed(true);
        // mermaid leaves an error element behind on failure
        document.querySelectorAll(`[id^="dmmd${rid}"]`).forEach((n) => n.remove());
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [code, theme, rid]);

  if (failed) return null; // a broken diagram is worse than none
  return (
    <figure className={cn("flex flex-col items-center gap-s-2 rounded-md border border-line bg-surface-raised p-s-3 print:break-inside-avoid", className)}>
      {svg ? (
        <div className="w-full max-w-xl [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-w-full" dangerouslySetInnerHTML={{ __html: svg }} />
      ) : (
        <div className="h-32 w-full animate-pulse rounded-sm bg-surface-sunken" aria-label="Drawing diagram" />
      )}
      {caption && <figcaption className="text-center text-caption text-ink-muted">{caption}</figcaption>}
    </figure>
  );
}
