import { Badge } from "@/components/ui/badge";
import { Markdown } from "@/components/markdown";
import { MermaidDiagram } from "@/components/mermaid-diagram";
import { cn } from "@/lib/utils";

/**
 * An AI-written study note: summary, explanation, diagram, key points, example, analogy, related
 * ideas and self-check questions. Always labelled as AI, always showing what the reader asked for.
 * `printMode` opens everything (no collapsed sections) for the notebook / PDF.
 */
export function GeneratedNote({ note, printMode = false, headingLevel = "h3", className }) {
  const g = note.generated;
  if (!g) return null;
  const H = headingLevel;
  const asked = [note.raw?.length > 120 ? `${note.raw.slice(0, 120)}…` : note.raw, note.page ? `p. ${note.page}` : null, note.chapter].filter(Boolean);

  return (
    <div className={cn("flex flex-col gap-s-4", className)}>
      <header className="flex flex-col gap-s-2">
        <div className="flex flex-wrap items-center gap-s-2">
          <Badge tone="ai">AI note</Badge>
          <span className="text-caption text-ink-muted">
            From your prompt: <span className="text-ink">“{asked[0]}”</span>
            {asked.slice(1).map((a) => ` · ${a}`)}
          </span>
        </div>
        <H className="font-display text-h3">{g.title}</H>
        {g.summary && <p className="text-body-lg text-ink">{g.summary}</p>}
        {g.basisNote && <p className="rounded-sm bg-surface-sunken px-s-3 py-s-2 text-caption text-ink-muted">{g.basisNote}</p>}
      </header>

      <Markdown className="text-body-lg">{g.explanation}</Markdown>

      {g.diagram && <MermaidDiagram code={g.diagram} caption={g.diagramCaption} />}

      {g.keyPoints?.length > 0 && (
        <section className="rounded-md bg-spine-soft p-s-4 print:break-inside-avoid">
          <h4 className="mb-s-2 text-label text-spine-text">Key points</h4>
          <ul className="flex list-disc flex-col gap-s-1 pl-s-5">
            {g.keyPoints.map((k) => (
              <li key={k}>{k}</li>
            ))}
          </ul>
        </section>
      )}

      {(g.example || g.analogy) && (
        <div className="grid gap-s-3 md:grid-cols-2 print:grid-cols-2">
          {g.example && (
            <section className="rounded-md border border-line p-s-4 print:break-inside-avoid">
              <h4 className="mb-s-1 text-label text-ink">Example</h4>
              <Markdown className="text-body">{g.example}</Markdown>
            </section>
          )}
          {g.analogy && (
            <section className="rounded-md bg-highlight-soft p-s-4 print:break-inside-avoid">
              <h4 className="mb-s-1 text-label text-ink">Think of it like this</h4>
              <p>{g.analogy}</p>
            </section>
          )}
        </div>
      )}

      {(g.related?.length > 0 || g.connections?.length > 0) && (
        <div className="flex flex-col gap-s-2 text-caption">
          {g.connections?.length > 0 && (
            <p>
              <span className="font-semibold text-ink">Connects to your notes: </span>
              {g.connections.join(" · ")}
            </p>
          )}
          {g.related?.length > 0 && (
            <div className="flex flex-wrap items-center gap-s-1">
              <span className="font-semibold text-ink">Explore next:</span>
              {g.related.map((r) => (
                <Badge key={r} tone="neutral">
                  {r}
                </Badge>
              ))}
            </div>
          )}
        </div>
      )}

      {g.questions?.length > 0 &&
        (printMode ? (
          <section className="print:break-inside-avoid">
            <h4 className="mb-s-1 text-label">Test yourself</h4>
            <ol className="flex list-decimal flex-col gap-s-1 pl-s-5">
              {g.questions.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ol>
          </section>
        ) : (
          <details className="rounded-md border border-dashed border-line p-s-3">
            <summary className="cursor-pointer text-label text-spine-text">Test yourself ({g.questions.length})</summary>
            <ol className="mt-s-2 flex list-decimal flex-col gap-s-1 pl-s-5">
              {g.questions.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ol>
          </details>
        ))}
    </div>
  );
}
