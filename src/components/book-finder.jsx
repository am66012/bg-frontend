import { useState } from "react";
import { ExternalLink, Search } from "lucide-react";
import { AiAssistIcon } from "@/components/brand/icons";
import { BookCover } from "@/components/book-cover";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/misc";
import { useAiEnabled } from "@/lib/ai";
import { api, getApiErrorMessage } from "@/lib/api";
import { authors as joinAuthors } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Looks the book up so the reader doesn't have to type everything:
 *  1. Facts from a catalogue (Google Books / Open Library): pages, ISBN, cover, authors.
 *  2. Book context: the table of contents from a real source, plus an AI-written description,
 *     category and topics based only on gathered sources. Labelled, reviewed, then applied.
 */
export function BookFinder({ title, author, isbn, onApply, hasToc }) {
  const aiEnabled = useAiEnabled();
  const [stage, setStage] = useState("idle"); // idle | searching | picking | context | done | error
  const [candidates, setCandidates] = useState([]);
  const [chosen, setChosen] = useState(null);
  const [context, setContext] = useState(null);
  const [contextError, setContextError] = useState("");
  const [error, setError] = useState("");
  const [pick, setPick] = useState({});

  async function find() {
    setStage("searching");
    setError("");
    setContext(null);
    setContextError("");
    try {
      const { data } = await api.post("/ai/book-lookup", { title, author: author || undefined, isbn: isbn || undefined });
      setCandidates(data.candidates);
      if (!data.candidates.length) {
        if (aiEnabled) return loadContext({ title, authors: author ? author.split(",").map((a) => a.trim()) : [], isbn });
        setStage("error");
        setError("No catalogue match. Check the title, or add the details by hand.");
        return;
      }
      choose(data.candidates[0]);
    } catch (err) {
      setStage("error");
      setError(getApiErrorMessage(err));
    }
  }

  function choose(c) {
    setChosen(c);
    setPick({ authors: true, pages: Boolean(c.pageCount), isbn: Boolean(c.isbn), cover: Boolean(c.cover), language: Boolean(c.language) });
    if (aiEnabled) loadContext(c);
    else setStage("done");
  }

  async function loadContext(c) {
    setStage("context");
    setContext(null);
    setContextError("");
    try {
      const { data } = await api.post(
        "/ai/book-context",
        {
          title: c.title,
          authors: c.authors ?? [],
          isbn: c.isbn || undefined,
          publisher: c.publisher || undefined,
          publishedDate: c.publishedDate || undefined,
          pageCount: c.pageCount || undefined,
          description: c.description || undefined,
        },
        { timeout: 150000 }
      );
      setContext(data.context);
      setPick((p) => ({
        ...p,
        description: Boolean(data.context.description),
        category: Boolean(data.context.category),
        topics: data.context.topics.length > 0,
        toc: data.context.chapters.length > 0 && !hasToc,
      }));
    } catch (err) {
      setContextError(getApiErrorMessage(err, "Couldn't get the book's context."));
    } finally {
      setStage("done");
    }
  }

  function apply() {
    const f = {};
    if (chosen) {
      if (pick.authors && chosen.authors?.length) f.authors = chosen.authors.join(", ");
      if (pick.pages && chosen.pageCount) f.totalPages = String(chosen.pageCount);
      if (pick.isbn && chosen.isbn) f.isbn = chosen.isbn;
      if (pick.cover && chosen.cover) f.coverUrl = chosen.cover;
      if (pick.language && chosen.language) f.language = chosen.language;
    }
    if (context) {
      if (pick.description && context.description) f.description = context.description;
      if (pick.category && context.category) f.category = context.category;
      if (pick.topics && context.topics.length) f.topics = context.topics.join(", ");
      if (pick.toc && context.chapters.length) f.toc = context.chapters.map((c) => (c.startPage ? `${c.title} | ${c.startPage}` : c.title)).join("\n");
    }
    onApply(f);
    setStage("idle");
  }

  const toggle = (k) => setPick((p) => ({ ...p, [k]: !p[k] }));
  const busy = stage === "searching" || stage === "context";

  if (stage === "idle" || stage === "error") {
    return (
      <div className="flex flex-col gap-s-2 rounded-md border border-dashed border-line p-s-3">
        <div className="flex flex-wrap items-center justify-between gap-s-3">
          <p className="text-caption text-ink-muted">
            Refresh pages, cover, description and contents from book catalogues{aiEnabled ? " and AI" : ""}.
          </p>
          <Button variant="secondary" size="sm" onClick={find} disabled={!title?.trim()}>
            {aiEnabled ? <AiAssistIcon size={16} /> : <Search size={16} aria-hidden="true" />}
            Refresh details
          </Button>
        </div>
        {error && <p className="text-caption text-danger">{error}</p>}
      </div>
    );
  }

  return (
    <section className="flex min-w-0 flex-col gap-s-4 rounded-md border border-line bg-surface-sunken p-s-4" aria-label="Book details found" aria-busy={busy}>
      {stage === "searching" && (
        <p className="flex items-center gap-s-2 text-ink-muted">
          <Spinner /> Looking up the book…
        </p>
      )}

      {candidates.length > 1 && (
        <div className="flex min-w-0 flex-col gap-s-2">
          <p className="text-label">Which one is yours?</p>
          <div className="flex gap-s-2 overflow-x-auto pb-s-1">
            {candidates.map((c, i) => (
              <button
                key={i}
                type="button"
                onClick={() => choose(c)}
                disabled={busy}
                aria-pressed={chosen === c}
                className={cn(
                  "flex w-56 shrink-0 items-center gap-s-2 rounded-md border p-s-2 text-left",
                  chosen === c ? "border-spine bg-spine-soft" : "border-line bg-surface-raised hover:bg-surface"
                )}
              >
                <BookCover book={{ title: c.title, cover: c.cover }} size="sm" />
                <span className="min-w-0 text-caption">
                  <span className="line-clamp-2 font-semibold">{c.title}</span>
                  <span className="block truncate text-ink-muted">{[c.publisher, c.publishedDate].filter(Boolean).join(", ")}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {chosen && (
        <div className="flex flex-col gap-s-2">
          <p className="text-label">
            From {chosen.source} <span className="font-normal text-ink-muted">— catalogue facts</span>
          </p>
          <div className="flex gap-s-3">
            {chosen.cover && <BookCover book={{ title: chosen.title, cover: chosen.cover }} size="md" />}
            <div className="flex flex-col gap-s-1">
              <Check on={pick.authors} onChange={() => toggle("authors")} disabled={!chosen.authors?.length}>
                Author: {joinAuthors(chosen.authors) || "—"}
              </Check>
              {chosen.pageCount && (
                <Check on={pick.pages} onChange={() => toggle("pages")}>
                  {chosen.pageCount} pages <span className="text-ink-muted">(editions vary — check yours)</span>
                </Check>
              )}
              {chosen.isbn && (
                <Check on={pick.isbn} onChange={() => toggle("isbn")}>
                  ISBN {chosen.isbn}
                </Check>
              )}
              {chosen.cover && (
                <Check on={pick.cover} onChange={() => toggle("cover")}>
                  Use this cover
                </Check>
              )}
              {chosen.language && (
                <Check on={pick.language} onChange={() => toggle("language")}>
                  Language: {chosen.language}
                </Check>
              )}
            </div>
          </div>
        </div>
      )}

      {stage === "context" && (
        <p className="flex items-center gap-s-2 text-ink-muted">
          <Spinner /> Gathering the book's contents and context… this can take 10–20 seconds.
        </p>
      )}
      {contextError && <p className="text-caption text-danger">{contextError}</p>}

      {context && (
        <div className="flex flex-col gap-s-3 border-t border-line pt-s-3">
          <div className="flex flex-wrap items-center gap-s-2">
            <Badge tone="ai">Book context</Badge>
            <span className="text-caption text-ink-muted">Written by AI from the sources below — not from your copy</span>
          </div>
          {context.description && (
            <Check on={pick.description} onChange={() => toggle("description")}>
              <span className="block font-semibold">Description</span>
              <span className="block">{context.description}</span>
            </Check>
          )}
          {context.category && (
            <Check on={pick.category} onChange={() => toggle("category")}>
              Category: {context.category}
            </Check>
          )}
          {context.topics.length > 0 && (
            <Check on={pick.topics} onChange={() => toggle("topics")}>
              Topics: {context.topics.join(" · ")}
            </Check>
          )}

          {context.chapters.length > 0 ? (
            <div className="flex flex-col gap-s-1">
              <Check on={pick.toc} onChange={() => toggle("toc")}>
                <span className="font-semibold">
                  Table of contents · {context.chapters.length} entries
                  {context.pageNumbers ? " with page numbers" : ""}
                </span>
                {hasToc && <span className="block text-caption text-ink-muted">Replaces the contents you've already typed.</span>}
              </Check>
              <ol className="ml-s-6 max-h-48 overflow-y-auto rounded-sm bg-surface-raised p-s-2 text-caption">
                {context.chapters.map((c, i) => (
                  <li key={i} className="flex justify-between gap-s-3 py-0.5">
                    <span>{c.title}</span>
                    {c.startPage && <span className="tnum text-ink-muted">p. {c.startPage}</span>}
                  </li>
                ))}
              </ol>
              <p className="ml-s-6 text-caption text-ink-muted">Taken from a published source, not written by the AI.</p>
            </div>
          ) : null}

          {context.notes.length > 0 && (
            <ul className="flex list-disc flex-col gap-s-1 pl-s-5 text-caption text-ink">
              {context.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          )}
          {context.sources.length > 0 && (
            <div className="text-caption">
              <span className="text-ink-muted">Sources: </span>
              {context.sources.map((s, i) => (
                <span key={s.url}>
                  {i > 0 && " · "}
                  <a href={s.url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-0.5 text-spine-text underline">
                    {s.title}
                    <ExternalLink size={12} aria-hidden="true" />
                  </a>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {stage === "done" && (
        <div className="flex flex-wrap justify-end gap-s-2">
          <Button variant="quiet" size="sm" onClick={() => setStage("idle")}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" onClick={apply} disabled={!Object.values(pick).some(Boolean)}>
            Use the ticked details
          </Button>
        </div>
      )}
    </section>
  );
}

function Check({ on, onChange, disabled, children }) {
  return (
    <label className={cn("flex items-start gap-s-2 text-body", disabled && "opacity-60")}>
      <input type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-[var(--spine)]" checked={Boolean(on)} onChange={onChange} disabled={disabled} />
      <span className="min-w-0">{children}</span>
    </label>
  );
}
