import { useDeferredValue, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { QuickNoteIcon } from "@/components/brand/icons";
import { NoteCard } from "@/components/note-card";
import { QuickCapture } from "@/components/quick-capture";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { EmptyState, ErrorNote, PageHeader, Skeleton } from "@/components/ui/misc";
import { NOTE_TYPE_LABEL } from "@/lib/format";
import { useBooks, useNoteTags, useNotes } from "@/lib/queries";
import { cn } from "@/lib/utils";

/** Everything you've captured, across books. Find a concept without remembering which book it was in. */
export function NotesPage() {
  const [q, setQ] = useState("");
  const [bookId, setBookId] = useState("");
  const [type, setType] = useState("");
  const [tag, setTag] = useState("");
  const [pinned, setPinned] = useState(false);
  const [captureOpen, setCaptureOpen] = useState(false);
  const query = useDeferredValue(q.trim());

  const params = useMemo(() => {
    const p = {};
    if (query) p.q = query;
    if (bookId) p.bookId = bookId;
    if (type) p.type = type;
    if (tag) p.tag = tag;
    if (pinned) p.pinned = true;
    return p;
  }, [query, bookId, type, tag, pinned]);

  const { data: notes, isPending, isError, refetch } = useNotes(params);
  const { data: books = [] } = useBooks();
  const { data: tags = [] } = useNoteTags();
  const titles = useMemo(() => Object.fromEntries(books.map((b) => [b.id, b.title])), [books]);
  const filtered = Object.keys(params).length > 0;

  return (
    <div>
      <PageHeader
        title="Notes"
        actions={
          <Button variant="primary" onClick={() => setCaptureOpen(true)}>
            <QuickNoteIcon size={18} /> Quick note
          </Button>
        }
      >
        Your words, from every book.
      </PageHeader>

      <div className="mb-s-5 flex flex-col gap-s-3">
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute left-s-3 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
          <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your notes" aria-label="Search your notes" className="pl-10" />
        </div>
        <div className="grid grid-cols-2 gap-s-3 sm:flex sm:flex-wrap">
          <Select value={bookId} onChange={(e) => setBookId(e.target.value)} aria-label="Filter by book" className="sm:w-56">
            <option value="">All books</option>
            {books.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title}
              </option>
            ))}
          </Select>
          <Select value={type} onChange={(e) => setType(e.target.value)} aria-label="Filter by type" className="sm:w-40">
            <option value="">All types</option>
            {Object.entries(NOTE_TYPE_LABEL).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
          <button
            type="button"
            aria-pressed={pinned}
            onClick={() => setPinned((p) => !p)}
            className={cn(
              "min-h-[44px] rounded-pill border px-s-4 text-label",
              pinned ? "border-spine bg-spine-soft text-spine-text" : "border-border-strong text-ink hover:bg-surface-sunken"
            )}
          >
            Pinned
          </button>
        </div>
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-s-2" role="group" aria-label="Tags">
            {tags.slice(0, 20).map((t) => (
              <button
                key={t.tag}
                type="button"
                aria-pressed={tag === t.tag}
                onClick={() => setTag(tag === t.tag ? "" : t.tag)}
                className={cn("rounded-sm px-s-2 py-0.5 text-caption", tag === t.tag ? "bg-spine-soft font-semibold text-spine-text" : "text-spine-text hover:bg-surface-sunken")}
              >
                #{t.tag} <span className="tnum text-ink-muted">{t.count}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {isError ? (
        <ErrorNote onRetry={refetch}>Couldn't load your notes.</ErrorNote>
      ) : isPending ? (
        <div className="grid gap-s-4 md:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-36" />
          ))}
        </div>
      ) : notes.length === 0 ? (
        <EmptyState
          icon={<QuickNoteIcon size={32} />}
          title={filtered ? "No notes match" : "No notes yet"}
          action={
            !filtered && (
              <Button variant="primary" onClick={() => setCaptureOpen(true)}>
                Capture a thought
              </Button>
            )
          }
        >
          {filtered ? "Try fewer filters or a shorter search." : "Save a word, a sentence or a rough thought while you read. No formal notes needed."}
        </EmptyState>
      ) : (
        <>
          <p className="tnum mb-s-3 text-caption text-ink-muted">
            {notes.length} {notes.length === 1 ? "note" : "notes"}
          </p>
          <div className="grid items-start gap-s-4 md:grid-cols-2">
            {notes.map((n) => (
              <NoteCard key={n.id} note={n} bookTitle={titles[n.bookId]} compact />
            ))}
          </div>
        </>
      )}

      <QuickCapture open={captureOpen} onOpenChange={setCaptureOpen} bookId={bookId || undefined} />
    </div>
  );
}
