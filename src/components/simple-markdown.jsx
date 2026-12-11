import { cn } from "@/lib/utils";

/** Renders the small Markdown subset the AI returns: paragraphs, "- " bullets and **bold**. No HTML. */
export function SimpleMarkdown({ text, className }) {
  const blocks = [];
  let list = null;
  for (const raw of String(text ?? "").split("\n")) {
    const line = raw.trimEnd();
    const bullet = /^\s*[-*•]\s+(.*)$/.exec(line);
    if (bullet) {
      if (!list) blocks.push((list = { type: "ul", items: [] }));
      list.items.push(bullet[1]);
    } else if (line.trim()) {
      list = null;
      blocks.push({ type: "p", text: line.trim() });
    } else {
      list = null;
    }
  }
  return (
    <div className={cn("flex flex-col gap-s-2", className)}>
      {blocks.map((b, i) =>
        b.type === "ul" ? (
          <ul key={i} className="flex list-disc flex-col gap-s-1 pl-s-5">
            {b.items.map((it, j) => (
              <li key={j}>{inline(it)}</li>
            ))}
          </ul>
        ) : (
          <p key={i}>{inline(b.text)}</p>
        )
      )}
    </div>
  );
}

function inline(text) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : part
  );
}
