import { AiAssistIcon } from "@/components/brand/icons";
import { cn } from "@/lib/utils";

const TONES = {
  neutral: "border-line bg-surface-sunken text-ink",
  spine: "border-transparent bg-spine-soft text-spine-text",
  ribbon: "border-transparent bg-ribbon-soft text-ribbon-text",
  highlight: "border-transparent bg-highlight text-on-highlight",
  ai: "border-line bg-transparent font-normal text-ink-muted",
};

/** One or two words of status or note type. The `ai` tone always shows the spark and a label. */
export function Badge({ tone = "neutral", children, className }) {
  return (
    <span className={cn("inline-flex items-center gap-s-1 whitespace-nowrap rounded-pill border px-2.5 py-0.5 text-caption font-medium", TONES[tone], className)}>
      {tone === "ai" && <AiAssistIcon size={14} />}
      {children ?? (tone === "ai" ? "AI-organized" : null)}
    </span>
  );
}

export const NOTE_TONE = { idea: "spine", action: "spine", question: "ribbon", quote: "highlight", definition: "neutral", reflection: "neutral" };
