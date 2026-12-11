import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/** Progress through the book: spine fill with the coral ribbon marking "your place". */
export function ProgressRibbon({ value = 0, label = "Progress through the book", className }) {
  const pct = Math.max(0, Math.min(100, Math.round(value * 100)));
  return (
    <div
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={cn("relative mt-s-2 h-2 rounded-pill bg-surface-sunken", className)}
    >
      <div className="absolute inset-y-0 left-0 rounded-pill bg-spine" style={{ width: `${pct}%` }} />
      <div
        className="ribbon-shape absolute -top-2.5 -ml-1.5 h-[22px] w-3 bg-ribbon transition-[left] duration-[240ms] ease-out"
        style={{ left: `${pct}%` }}
      />
    </div>
  );
}

export function Spinner({ className, label = "Loading" }) {
  return <Loader2 className={cn("animate-spin text-ink-muted", className)} size={20} aria-label={label} />;
}

export function PageLoader() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <Spinner />
    </div>
  );
}

export function Skeleton({ className }) {
  return <div className={cn("animate-pulse rounded-md bg-surface-sunken", className)} />;
}

export function EmptyState({ icon, title, children, action }) {
  return (
    <div className="flex flex-col items-center gap-s-3 rounded-lg border border-dashed border-line px-s-5 py-s-7 text-center">
      {icon && <div className="text-spine-text">{icon}</div>}
      <h3 className="text-h3">{title}</h3>
      {children && <p className="max-w-md text-ink-muted">{children}</p>}
      {action}
    </div>
  );
}

export function PageHeader({ title, eyebrow, children, actions }) {
  return (
    <header className="mb-s-6 flex flex-wrap items-end justify-between gap-s-4">
      <div className="min-w-0">
        {eyebrow && <p className="overline mb-s-1">{eyebrow}</p>}
        <h1 className="text-h1 md:text-display">{title}</h1>
        {children && <p className="mt-s-1 text-ink-muted">{children}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-s-2">{actions}</div>}
    </header>
  );
}

export function ErrorNote({ children, onRetry }) {
  return (
    <div className="card flex flex-wrap items-center justify-between gap-s-3">
      <p className="text-ink">{children}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="text-label text-spine-text underline">
          Try again
        </button>
      )}
    </div>
  );
}
