import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Download } from "lucide-react";
import { toast } from "sonner";
import { BookCover } from "@/components/book-cover";
import { QuickNoteIcon } from "@/components/brand/icons";
import { GeneratedNote } from "@/components/generated-note";
import { QuickCapture } from "@/components/quick-capture";
import { SimpleMarkdown } from "@/components/simple-markdown";
import { Badge, NOTE_TONE } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorNote, PageLoader } from "@/components/ui/misc";
import { authors as joinAuthors, NOTE_TYPE_LABEL, shortDate } from "@/lib/format";
import { useBook, useNotes } from "@/lib/queries";
import { useTheme } from "@/providers/theme-provider";

/**
 * The reader's notebook for one book: every note, grouped by chapter in reading order, with a
 * contents list. "Download PDF" prints it on paper colours (diagrams included) via Save as PDF.
 */
export function NotebookPage() {
  const { id } = useParams();
  const { data: book, isPending, isError, refetch } = useBook(id);
  const notesQ = useNotes({ bookId: id, limit: 500 });
  const { mode, setMode } = useTheme();
  const [captureOpen, setCaptureOpen] = useState(false);
  const [printing, setPrinting] = useState(false);

  const groups = useMemo(() => groupByChapter(book, notesQ.data ?? []), [book, notesQ.data]);
  const pending = (notesQ.data ?? []).filter((n) => n.generationStatus === "pending").length;
  const count = groups.reduce((s, g) => s + g.notes.length, 0);

  if (isPending || notesQ.isPending) return <PageLoader />;
  if (isError) return <ErrorNote onRetry={refetch}>Couldn't load this book.</ErrorNote>;

  async function downloadPdf() {
    setPrinting(true);
    const prevMode = mode;
    const prevTitle = document.title;
    // Paper colours for print, and a sensible default file name.
    if (prevMode !== "light") setMode("light");
    document.title = `${book.title} — my notes (Bindgram)`;
    await new Promise((r) => setTimeout(r, prevMode !== "light" ? 1500 : 300)); // let diagrams redraw
    const restore = () => {
      document.title = prevTitle;
      if (prevMode !== "light") setMode(prevMode);
      setPrinting(false);
      window.removeEventListener("afterprint", restore);
    };
    window.addEventListener("afterprint", restore);
    window.print();
    toast.message('In the print window, choose "Save as PDF" as the destination.', { duration: 4000 });
  }

  const dates = (notesQ.data ?? []).map((n) => n.createdAt).sort();

  return (
    <div className="notebook mx-auto flex w-full min-w-0 max-w-3xl flex-col gap-s-6">
      <div className="flex flex-wrap items-center justify-between gap-s-3 print:hidden">
        <Link to={`/books/${book.id}`} className="inline-flex items-center gap-s-1 text-label text-spine-text hover:underline">
          <ArrowLeft size={18} aria-hidden="true" /> {book.title}
        </Link>
        <div className="flex flex-wrap gap-s-2">
          <Button variant="secondary" onClick={() => setCaptureOpen(true)}>
            <QuickNoteIcon size={18} /> Make a note
          </Button>
          <Button variant="primary" onClick={downloadPdf} disabled={!count || printing}>
            <Download size={18} aria-hidden="true" /> {printing ? "Preparing…" : "Download PDF"}
          </Button>
        </div>
      </div>

      <header className="flex items-start gap-s-5 border-b border-line pb-s-5">
        <BookCover book={book} size="lg" />
        <div className="flex min-w-0 flex-col gap-s-2">
          <p className="overline">My notes</p>
          <h1 className="font-display text-[28px] font-light leading-9 tracking-tight md:text-h1">{book.title}</h1>
          {book.authors?.length > 0 && <p className="text-body-lg text-ink-muted">{joinAuthors(book.authors)}</p>}
          <p className="tnum text-caption text-ink-muted">
            {count} {count === 1 ? "note" : "notes"}
            {dates.length ? ` · ${shortDate(dates[0], true)} – ${shortDate(dates[dates.length - 1], true)}` : ""}
          </p>
          {book.reason && (
            <p className="mt-s-2 max-w-prose">
              <span className="font-semibold">Why I read it: </span>
              {book.reason}
            </p>
          )}
        </div>
      </header>

      {pending > 0 && (
        <p className="rounded-md bg-spine-soft p-s-3 text-caption text-spine-text print:hidden" role="status">
          {pending} {pending === 1 ? "note is" : "notes are"} still being written — {pending === 1 ? "it'll" : "they'll"} appear here shortly.
        </p>
      )}

      {count === 0 ? (
        <EmptyState
          icon={<QuickNoteIcon size={32} />}
          title="Your notebook is empty"
          action={
            <Button variant="primary" onClick={() => setCaptureOpen(true)}>
              Make a note
            </Button>
          }
        >
          Type a topic like "LLM", a sentence, or a page number while you read. Each one becomes a full note here.
        </EmptyState>
      ) : (
        <>
          <nav aria-label="Notebook contents" className="rounded-lg bg-surface-sunken p-s-5 print:break-after-page print:bg-transparent print:p-0">
            <h2 className="mb-s-3 text-h3">Contents</h2>
            <ol className="flex flex-col gap-s-3">
              {groups.map((g) => (
                <li key={g.key}>
                  {g.title && <p className="text-label">{g.title}</p>}
                  <ol className="mt-s-1 flex flex-col gap-0.5 pl-s-4">
                    {g.notes.map((n) => (
                      <li key={n.id} className="flex justify-between gap-s-3 text-caption">
                        <a href={`#note-${n.id}`} className="text-ink hover:underline">
                          {noteTitle(n)}
                        </a>
                        {n.page && <span className="tnum shrink-0 text-ink-muted">p. {n.page}</span>}
                      </li>
                    ))}
                  </ol>
                </li>
              ))}
            </ol>
          </nav>

          {groups.map((g) => (
            <section key={g.key} className="flex flex-col gap-s-6">
              {g.title && <h2 className="border-b border-line pb-s-2 text-h2 print:break-after-avoid">{g.title}</h2>}
              {g.notes.map((n) => (
                <article key={n.id} id={`note-${n.id}`} className="card scroll-mt-s-6 print:break-inside-auto print:shadow-none print:border print:border-line">
                  {n.generationStatus === "ready" ? <GeneratedNote note={n} printMode headingLevel="h3" /> : <OwnNote note={n} />}
                </article>
              ))}
            </section>
          ))}

          <footer className="border-t border-line pt-s-4 text-caption text-ink-muted">
            Notes marked “AI note” were written by AI from your prompts; the AI didn't have the book's text. Made with Bindgram.
          </footer>
        </>
      )}

      <QuickCapture open={captureOpen} onOpenChange={setCaptureOpen} bookId={book.id} page={book.currentPage || undefined} />
    </div>
  );
}

function OwnNote({ note }) {
  const organized = note.organized && note.organizedStatus === "accepted";
  return (
    <div className="flex flex-col gap-s-3">
      <div className="flex flex-wrap items-center gap-s-2">
        <Badge tone={NOTE_TONE[note.type] ?? "neutral"}>{NOTE_TYPE_LABEL[note.type]}</Badge>
        {note.page && <span className="tnum text-caption text-ink-muted">p. {note.page}</span>}
      </div>
      {organized && note.organizedTitle && <h3 className="font-display text-h3">{note.organizedTitle}</h3>}
      {organized ? (
        <>
          <SimpleMarkdown text={note.organized} />
          <p className="border-t border-line pt-s-2 text-caption text-ink-muted">
            <span className="font-semibold">My words: </span>
            {note.raw}
          </p>
        </>
      ) : (
        <p className={note.type === "quote" ? "text-quote italic" : "whitespace-pre-wrap text-body-lg"}>{note.raw}</p>
      )}
    </div>
  );
}

const noteTitle = (n) =>
  n.generated?.title ?? n.organizedTitle ?? (n.raw.length > 70 ? `${n.raw.slice(0, 70)}…` : n.raw);

/** Groups notes by chapter in the book's order (from the note's chapter or page); the rest go last. */
function groupByChapter(book, notes) {
  if (!book) return [];
  const usable = notes.filter((n) => n.generationStatus !== "pending" && n.generationStatus !== "failed");
  const paged = (book.chapters ?? []).filter((c) => c.startPage).sort((a, b) => a.startPage - b.startPage);
  const order = (book.chapters ?? []).map((c) => c.title);
  const chapterOf = (n) => {
    if (n.chapter && order.includes(n.chapter)) return n.chapter;
    if (n.page && paged.length) {
      let found = null;
      for (const c of paged) if (c.startPage <= n.page) found = c.title;
      if (found) return found;
    }
    return n.chapter || null;
  };
  const byKey = new Map();
  for (const n of usable) {
    const ch = chapterOf(n);
    const key = ch ?? "__other";
    if (!byKey.has(key)) byKey.set(key, { key, title: ch, notes: [] });
    byKey.get(key).notes.push(n);
  }
  const sortNotes = (a, b) => (a.page ?? Infinity) - (b.page ?? Infinity) || a.createdAt.localeCompare(b.createdAt);
  const groups = [...byKey.values()].map((g) => ({ ...g, notes: g.notes.sort(sortNotes) }));
  const rank = (g) => (g.key === "__other" ? Infinity : order.indexOf(g.title) === -1 ? order.length : order.indexOf(g.title));
  groups.sort((a, b) => rank(a) - rank(b));
  // A single "other" group needs no heading; with chapters it's "Other notes".
  if (groups.length > 1) for (const g of groups) if (g.key === "__other") g.title = "Other notes";
  return groups;
}
