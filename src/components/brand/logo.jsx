import { cn } from "@/lib/utils";

const RING = "M36 16a18 18 0 1 1 0 36a18 18 0 1 1 0-36zm0 10a8 8 0 1 0 0 16a8 8 0 1 0 0-16z";

const TONES = {
  brand: { body: "fill-spine", ribbon: "fill-ribbon", word: "text-ink" },
  ink: { body: "fill-current", ribbon: "fill-current", word: "text-current" },
  inverse: { body: "fill-on-spine", ribbon: "fill-highlight", word: "text-on-spine" },
};

/** The mark: a lowercase b whose stem is a bookmark ribbon with a notched tail. */
export function Mark({ size = 32, tone = "brand", className }) {
  const t = TONES[tone];
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false" className={className}>
      <path className={t.body} d="M10 8a4 4 0 0 1 4-4h8v42H10z" />
      <path className={t.body} fillRule="evenodd" d={RING} />
      <path className={t.ribbon} d="M10 46h12v14l-6-6-6 6z" />
    </svg>
  );
}

/** The lockup: mark + lowercase "bindgram" wordmark in Manrope 700. */
export function Logo({ variant = "lockup", tone = "brand", size = 32, className }) {
  const t = TONES[tone];
  return (
    <span
      role="img"
      aria-label="Bindgram"
      className={cn("inline-flex items-center leading-none", t.word, className)}
      style={{ gap: Math.round(size * 0.25) }}
    >
      <Mark size={size} tone={tone} />
      {variant !== "mark" && (
        <span
          aria-hidden="true"
          className="font-display font-bold"
          style={{ fontSize: Math.round(size * 0.78), letterSpacing: "-0.03em", transform: "translateY(-0.04em)" }}
        >
          bindgram
        </span>
      )}
    </span>
  );
}
