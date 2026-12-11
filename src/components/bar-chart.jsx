import { useState } from "react";
import { cn } from "@/lib/utils";

function niceMax(v) {
  if (v <= 0) return 30;
  const steps = [10, 15, 20, 30, 45, 60, 90, 120, 180, 240, 300, 360, 480, 600, 900, 1200];
  return steps.find((s) => s >= v) ?? Math.ceil(v / 600) * 600;
}

/**
 * Single-series bar chart (minutes). Spine bars with 4px rounded tops on a baseline, 2px gaps,
 * a recessive grid, and a hover/focus tooltip per bar with a hit target wider than the mark.
 * One series → no legend. A table view sits underneath for screen readers and exact values.
 */
export function BarChart({ data, height = 180, format = (v) => `${v} min`, label, highlightLast = false, xLabelEvery = 1 }) {
  const [active, setActive] = useState(null);
  const max = niceMax(Math.max(...data.map((d) => d.value)));
  const ticks = [max, max / 2, 0];

  return (
    <figure className="flex flex-col gap-s-2">
      <div className="flex gap-s-2">
        <div className="tnum relative w-9 shrink-0 text-right text-caption text-ink-muted" style={{ height }} aria-hidden="true">
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: `${(1 - t / max) * 100}%` }}>
              {Math.round(t)}
            </span>
          ))}
        </div>
        <div className="relative flex-1">
          <div className="absolute inset-0" aria-hidden="true">
            {ticks.map((t) => (
              <div key={t} className={cn("absolute inset-x-0 border-t", t === 0 ? "border-border-strong" : "border-line")} style={{ top: `${(1 - t / max) * 100}%` }} />
            ))}
          </div>
          <div className="relative flex items-end" style={{ height }} role="img" aria-label={label} onMouseLeave={() => setActive(null)}>
            {data.map((d, i) => {
              const h = (d.value / max) * 100;
              const isLast = highlightLast && i === data.length - 1;
              return (
                <div
                  key={d.key ?? i}
                  className="group relative flex h-full flex-1 items-end justify-center px-[1px]"
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  tabIndex={0}
                  aria-label={`${d.tooltip ?? d.label}: ${format(d.value)}`}
                >
                  <div
                    className={cn(
                      "w-full max-w-[28px] rounded-t-[4px] transition-opacity duration-150",
                      isLast ? "bg-ribbon" : "bg-spine",
                      active !== null && active !== i && "opacity-60"
                    )}
                    style={{ height: d.value > 0 ? `max(${h}%, 3px)` : 0 }}
                  />
                  {active === i && (
                    <div className="pointer-events-none absolute bottom-full z-10 mb-s-1 whitespace-nowrap rounded-sm bg-surface-raised px-s-2 py-s-1 text-caption shadow-pop">
                      <span className="block text-ink-muted">{d.tooltip ?? d.label}</span>
                      <span className="tnum block font-semibold text-ink">{format(d.value)}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-s-1 flex" aria-hidden="true">
            {data.map((d, i) => (
              <span key={d.key ?? i} className="flex-1 truncate text-center text-caption text-ink-muted">
                {i % xLabelEvery === 0 || i === data.length - 1 ? d.label : ""}
              </span>
            ))}
          </div>
        </div>
      </div>
      <details className="text-caption text-ink-muted">
        <summary className="cursor-pointer">Show as table</summary>
        <table className="tnum mt-s-2 w-full max-w-sm text-left">
          <tbody>
            {data.map((d, i) => (
              <tr key={d.key ?? i} className="border-b border-line">
                <th className="py-1 font-normal">{d.tooltip ?? d.label}</th>
                <td className="py-1 text-right text-ink">{format(d.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
