import { forwardRef, useId } from "react";
import { cn } from "@/lib/utils";

const control =
  "w-full rounded-md border border-border-strong bg-surface-raised px-s-3 text-body-lg text-ink shadow-sm placeholder:text-ink-muted disabled:opacity-60 md:text-body";

export const Input = forwardRef(({ className, ...props }, ref) => (
  <input ref={ref} className={cn(control, "h-11 md:h-9", className)} {...props} />
));
Input.displayName = "Input";

export const Textarea = forwardRef(({ className, rows = 3, ...props }, ref) => (
  <textarea ref={ref} rows={rows} className={cn(control, "py-s-2 leading-6", className)} {...props} />
));
Textarea.displayName = "Textarea";

export const Select = forwardRef(({ className, children, ...props }, ref) => (
  <select ref={ref} className={cn(control, "h-11 pr-s-6 md:h-9", className)} {...props}>
    {children}
  </select>
));
Select.displayName = "Select";

/**
 * Label + control + hint/error. Pass the control as a render function to get the wiring:
 * <Field label="Title">{(p) => <Input {...p} />}</Field>
 */
export function Field({ label, hint, error, optional, className, children }) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errId = error ? `${id}-err` : undefined;
  return (
    <div className={cn("flex flex-col gap-s-1", className)}>
      {label && (
        <label htmlFor={id} className="text-label text-ink">
          {label}
          {optional && <span className="ml-s-1 font-normal text-ink-muted">(optional)</span>}
        </label>
      )}
      {children({ id, "aria-describedby": [hintId, errId].filter(Boolean).join(" ") || undefined, "aria-invalid": error ? true : undefined })}
      {hint && !error && (
        <p id={hintId} className="text-caption text-ink-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errId} className="text-caption text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** A row of toggle chips (single or multi choice). */
export function ChoiceChips({ options, value, onChange, multiple = false, label }) {
  const selected = (v) => (multiple ? value.includes(v) : value === v);
  const toggle = (v) => {
    if (!multiple) return onChange(value === v ? "" : v);
    onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  };
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-s-2">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={selected(o.value)}
          onClick={() => toggle(o.value)}
          className={cn(
            "h-10 rounded-pill border px-s-4 text-label font-medium transition-colors duration-150 md:h-8 md:px-s-3",
            selected(o.value) ? "border-spine bg-spine-soft text-spine-text" : "border-line bg-surface-raised text-ink hover:bg-surface-sunken"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
