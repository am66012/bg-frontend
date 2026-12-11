import { Check } from "lucide-react";
import { weekdayShort } from "@/lib/format";
import { cn } from "@/lib/utils";

const STATE_LABEL = { read: "read", rest: "rest day", missed: "no session", today: "today", upcoming: "upcoming", before: "before you started" };

const DOT = {
  read: "bg-spine text-on-spine",
  today: "border-[3px] border-ribbon bg-ribbon-soft",
  rest: "border-2 border-dashed border-border-strong",
  missed: "border-2 border-border-strong",
  upcoming: "bg-surface-sunken",
  before: "bg-surface-sunken opacity-60",
};

/**
 * The forgiving week: read days filled, today ringed in ribbon, rest days dashed (planned, not a
 * gap) and missed days a plain outline — never red. Every dot carries an accessible label.
 */
export function WeekConsistency({ days, summary, className }) {
  return (
    <section aria-label="This week" className={cn("flex flex-col gap-s-3", className)}>
      <ol className="flex flex-wrap gap-s-3">
        {days.map((d) => (
          <li key={d.date} className="flex flex-col items-center gap-s-1">
            <span
              className={cn("inline-flex h-8 w-8 items-center justify-center rounded-pill", DOT[d.state])}
              aria-label={`${weekdayShort(d.date)}: ${STATE_LABEL[d.state]}${d.minutes ? `, ${d.minutes} min` : ""}`}
              title={d.minutes ? `${d.minutes} min` : STATE_LABEL[d.state]}
            >
              {d.state === "read" && <Check size={14} strokeWidth={3} aria-hidden="true" />}
            </span>
            <span className="text-caption text-ink-muted" aria-hidden="true">
              {weekdayShort(d.date).slice(0, 1)}
            </span>
          </li>
        ))}
      </ol>
      {summary && <p className="text-label font-normal text-ink">{summary}</p>}
    </section>
  );
}
