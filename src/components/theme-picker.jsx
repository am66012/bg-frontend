import { Check } from "lucide-react";
import { ChoiceChips } from "@/components/ui/field";
import { PALETTES, useTheme } from "@/providers/theme-provider";
import { cn } from "@/lib/utils";

/**
 * Pick a colour theme and day / Night reading. Each card is a live preview: it sets data-palette and
 * data-theme on itself, so the real theme tokens (themes.css) colour it — no duplicated hex values.
 */
export function ThemePicker() {
  const { mode, setMode, palette, setPalette } = useTheme();
  return (
    <div className="flex flex-col gap-s-4">
      <div className="flex flex-col gap-s-2">
        <span className="text-label">Light</span>
        <ChoiceChips
          label="Light"
          options={[
            { value: "light", label: "Day (paper)" },
            { value: "dark", label: "Night reading" },
          ]}
          value={mode}
          onChange={(v) => v && setMode(v)}
        />
      </div>
      <div className="flex flex-col gap-s-2">
        <span className="text-label">Colour theme</span>
        <div role="radiogroup" aria-label="Colour theme" className="grid gap-s-3 sm:grid-cols-2 lg:grid-cols-3">
          {PALETTES.map((p) => {
            const selected = palette === p.id;
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setPalette(p.id)}
                className={cn(
                  "group flex flex-col overflow-hidden rounded-xl border text-left transition-shadow duration-150",
                  selected ? "border-spine ring-2 ring-spine" : "border-line hover:shadow-card"
                )}
              >
                <Swatch id={p.id} mode={mode} />
                <span className="flex flex-col gap-0.5 bg-surface-raised p-s-3">
                  <span className="flex items-center justify-between gap-s-2 text-label">
                    {p.name}
                    {p.id === "bookcloth" && !selected && <span className="text-caption font-normal text-ink-muted">Default</span>}
                    {selected && (
                      <span className="inline-flex items-center gap-1 text-caption font-medium text-spine-text">
                        <Check size={14} aria-hidden="true" /> In use
                      </span>
                    )}
                  </span>
                  <span className="text-caption text-ink-muted">{p.description}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** A tiny reading screen in the given theme: paper, a title, a progress bar with the ribbon, a note and a button. */
function Swatch({ id, mode }) {
  return (
    <span data-palette={id} data-theme={mode} aria-hidden="true" className="flex flex-col gap-2 bg-surface p-s-3 text-ink">
      <span className="flex items-center gap-2">
        <span className="relative h-9 w-6 shrink-0 rounded-[3px] bg-spine">
          <span className="ribbon-shape absolute right-1 top-0 h-3.5 w-1.5 bg-ribbon" />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="font-display text-[15px] font-semibold leading-5">Aa Today's reading</span>
          <span className="text-[11px] leading-4 text-ink-muted">pp. 112–124 · 20 min</span>
        </span>
      </span>
      <span className="relative mt-1 h-1.5 rounded-pill bg-surface-sunken">
        <span className="absolute inset-y-0 left-0 w-2/5 rounded-pill bg-spine" />
        <span className="ribbon-shape absolute -top-1.5 left-[40%] -ml-1 h-3.5 w-2 bg-ribbon" />
      </span>
      <span className="flex flex-wrap items-center gap-1.5 [&>span]:whitespace-nowrap">
        <span className="rounded-[4px] bg-spine px-2 py-0.5 text-[11px] font-medium text-on-spine">Start session</span>
        <span className="rounded-pill bg-highlight-soft px-2 py-0.5 text-[11px] text-ink">Your note</span>
        <span className="rounded-pill bg-ribbon-soft px-2 py-0.5 text-[11px] text-ribbon-text">Question</span>
      </span>
    </span>
  );
}
