import { useDeferredValue, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink, Search } from "lucide-react";
import { toast } from "sonner";
import { BookCover } from "@/components/book-cover";
import { BookOpenIcon } from "@/components/brand/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChoiceChips, Input } from "@/components/ui/field";
import { PageHeader, Skeleton, Spinner } from "@/components/ui/misc";
import { api, get, getApiErrorMessage } from "@/lib/api";
import { authors as joinAuthors } from "@/lib/format";
import { invalidateReading } from "@/lib/query-client";
import { useAuth } from "@/providers/auth-provider";

/**
 * Adding a book is a search: type a title, author or ISBN, pick the book, done. Pages, cover, ISBN,
 * description, contents and topics are filled in for you. Typing details by hand is the fallback.
 */
export function AddBookPage() {
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState(null);
  const query = useDebounced(q.trim(), 350);

  const search = useQuery({
    queryKey: ["book-search", query],
    queryFn: () => get("/book-search", { q: query }).then((d) => d.results),
    enabled: query.length >= 2,
    staleTime: 5 * 60_000,
    placeholderData: (prev) => prev,
  });

  if (picked) return <Preview result={picked} onBack={() => setPicked(null)} />;

  const results = search.data ?? [];
  return (
    <div className="mx-auto flex w-full min-w-0 max-w-2xl flex-col gap-s-5">
      <PageHeader title="Add a book">Search by title, author or ISBN. We'll fill in the rest.</PageHeader>

      <div className="relative">
        <Search size={20} className="pointer-events-none absolute left-s-3 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
        <Input
          autoFocus
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="e.g. Atomic Habits, Cal Newport, 9780735211292"
          aria-label="Search for a book"
          className="min-h-[52px] pl-11 text-body-lg"
        />
        {search.isFetching && <Spinner className="absolute right-s-3 top-1/2 -translate-y-1/2" label="Searching" />}
      </div>

      {query.length < 2 ? (
        <p className="text-ink-muted">Start typing — results appear as you go.</p>
      ) : search.isError ? (
        <p className="text-danger">{getApiErrorMessage(search.error, "Search isn't working right now. Try again.")}</p>
      ) : search.isPending ? (
        <div className="flex flex-col gap-s-2">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : results.length === 0 ? (
        <p className="text-ink">No books found for "{query}". Try fewer words, the author's name, or the ISBN on the back cover.</p>
      ) : (
        <ul className="flex flex-col gap-s-2" aria-label="Search results">
          {results.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => setPicked(r)}
                className="card flex w-full items-center gap-s-4 p-s-3 text-left transition-colors duration-150 hover:bg-surface-sunken md:p-s-3"
              >
                <BookCover book={{ title: r.title, cover: r.cover }} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 font-semibold">{r.title}</span>
                  <span className="block truncate text-caption text-ink-muted">{joinAuthors(r.authors) || "Unknown author"}</span>
                  <span className="tnum block text-caption text-ink-muted">
                    {[r.year, r.pageCount ? `${r.pageCount} pages` : null, r.editions > 1 ? `${r.editions} editions` : null].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <span className="shrink-0 text-label text-spine-text">Choose</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <p className="border-t border-line pt-s-4 text-caption text-ink-muted">
        Can't find it?{" "}
        <Link to="/books/new/manual" className="font-semibold text-spine-text underline">
          Add it by hand
        </Link>
      </p>
    </div>
  );
}

const STEPS = ["Getting the book's details…", "Finding its table of contents…", "Working out its topics…"];

/** Everything about the picked book, ready to add with one click. */
function Preview({ result, onBack }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState("reading");
  const [pages, setPages] = useState("");
  const [saving, setSaving] = useState(false);
  const [showToc, setShowToc] = useState(false);
  const [moreDesc, setMoreDesc] = useState(false);

  const details = useQuery({
    queryKey: ["book-details", result.id],
    queryFn: () => api.get("/book-search/details", { params: { id: result.id }, timeout: 150000 }).then((r) => r.data.book),
    staleTime: 30 * 60_000,
    retry: 1,
  });
  const book = details.data;

  useEffect(() => {
    if (!details.isPending) return;
    const id = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 3500);
    return () => clearInterval(id);
  }, [details.isPending]);

  useEffect(() => {
    if (book?.pageCount) setPages(String(book.pageCount));
  }, [book?.pageCount]);

  function payload() {
    const totalPages = Number(pages) || book.pageCount;
    const keepPages = book.pageNumbers && (!book.pageCount || totalPages === book.pageCount);
    return {
      title: book.title,
      authors: book.authors,
      totalPages,
      isbn: book.isbn,
      coverUrl: book.cover,
      language: book.language,
      format: book.format,
      category: book.category,
      description: book.description || book.aiDescription,
      topics: book.topics,
      // Page numbers belong to one edition: keep them only if your copy has the same page count.
      chapters: book.chapters.map((c) => (keepPages && c.startPage ? c : { title: c.title })),
      status,
      dailyGoal: { type: "minutes", value: user.settings.defaultSessionMinutes ?? 20 },
    };
  }

  async function add() {
    if (!(Number(pages) > 0)) return toast.error("Enter how many pages your copy has.");
    setSaving(true);
    try {
      const { data } = await api.post("/books", payload());
      await invalidateReading();
      toast.success(`${data.book.title} is on your shelf.`);
      navigate(`/books/${data.book.id}`, { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err));
      setSaving(false);
    }
  }

  function editFirst() {
    const p = payload();
    navigate("/books/new/manual", {
      state: {
        prefill: {
          title: p.title,
          authors: p.authors.join(", "),
          totalPages: p.totalPages ? String(p.totalPages) : "",
          isbn: p.isbn ?? "",
          coverUrl: p.coverUrl ?? "",
          language: p.language ?? "",
          format: p.format ?? "",
          category: p.category ?? "",
          description: p.description ?? "",
          topics: (p.topics ?? []).join(", "),
          toc: p.chapters.map((c) => (c.startPage ? `${c.title} | ${c.startPage}` : c.title)).join("\n"),
          status,
        },
      },
    });
  }

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-2xl flex-col gap-s-5">
      <button type="button" onClick={onBack} className="-ml-s-1 inline-flex w-fit items-center gap-s-1 text-label text-spine-text hover:underline">
        <ArrowLeft size={18} aria-hidden="true" /> Back to results
      </button>

      {details.isPending ? (
        <div className="card flex items-center gap-s-4" aria-busy="true">
          <BookCover book={{ title: result.title, cover: result.cover }} size="lg" />
          <div className="flex flex-col gap-s-2">
            <h1 className="text-h3">{result.title}</h1>
            <p className="text-caption text-ink-muted">{joinAuthors(result.authors)}</p>
            <p className="flex items-center gap-s-2 text-ink-muted" role="status">
              <Spinner /> {STEPS[step]}
            </p>
          </div>
        </div>
      ) : details.isError ? (
        <div className="card flex flex-col gap-s-3">
          <p className="text-ink">{getApiErrorMessage(details.error, "Couldn't get this book's details.")}</p>
          <div className="flex gap-s-2">
            <Button variant="secondary" onClick={() => details.refetch()}>
              Try again
            </Button>
            <Button asChild variant="quiet">
              <Link to="/books/new/manual">Add it by hand</Link>
            </Button>
          </div>
        </div>
      ) : (
        <>
          <article className="card flex flex-col gap-s-5">
            <div className="flex flex-col gap-s-4 sm:flex-row">
              <BookCover book={{ title: book.title, cover: book.cover }} size="xl" className="self-center sm:self-start" />
              <div className="flex min-w-0 flex-1 flex-col gap-s-2">
                <h1 className="font-display text-[28px] font-light leading-9 tracking-tight">{book.title}</h1>
                {book.authors.length > 0 && <p className="text-body-lg text-ink-muted">{joinAuthors(book.authors)}</p>}
                <p className="tnum text-caption text-ink-muted">
                  {[book.publisher, book.publishedDate, book.language, book.isbn ? `ISBN ${book.isbn}` : null].filter(Boolean).join(" · ")}
                </p>
                {(book.category || book.topics.length > 0) && (
                  <div className="flex flex-wrap items-center gap-s-1">
                    {book.category && <Badge>{book.category}</Badge>}
                    {book.topics.map((t) => (
                      <Badge key={t} tone="spine">
                        {t}
                      </Badge>
                    ))}
                    {book.ai && <Badge tone="ai">AI topics</Badge>}
                  </div>
                )}
                <label className="mt-s-2 flex flex-wrap items-center gap-s-2 text-label">
                  Pages in your copy
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={20000}
                    value={pages}
                    onChange={(e) => setPages(e.target.value)}
                    className="tnum w-28"
                    aria-describedby="pages-hint"
                  />
                </label>
                <p id="pages-hint" className="-mt-s-1 text-caption text-ink-muted">
                  {book.pageCount ? "From one edition — check the last page of your copy." : "We couldn't find the page count. Check the last page of your copy."}
                </p>
              </div>
            </div>

            {(book.description || book.aiDescription) && (
              <section>
                <h2 className="mb-s-1 flex items-center gap-s-2 text-label">
                  About this book {!book.description && <Badge tone="ai">AI summary</Badge>}
                </h2>
                <p className={moreDesc ? "whitespace-pre-wrap" : "line-clamp-4 whitespace-pre-wrap"}>{book.description || book.aiDescription}</p>
                <button type="button" onClick={() => setMoreDesc((m) => !m)} className="mt-s-1 text-caption font-semibold text-spine-text">
                  {moreDesc ? "Show less" : "Show more"}
                </button>
              </section>
            )}

            <section>
              <h2 className="mb-s-1 text-label">Contents</h2>
              {book.chapters.length ? (
                <>
                  <p className="text-caption text-ink-muted">
                    {book.chapters.length} entries{book.pageNumbers ? " with page numbers" : ""}, from {book.edition ?? "a published edition"} — your plan will follow
                    them.
                  </p>
                  <button type="button" onClick={() => setShowToc((s) => !s)} className="mt-s-1 text-caption font-semibold text-spine-text">
                    {showToc ? "Hide contents" : "Show contents"}
                  </button>
                  {showToc && (
                    <ol className="mt-s-2 max-h-72 overflow-y-auto rounded-sm bg-surface-sunken p-s-3 text-caption">
                      {book.chapters.map((c, i) => (
                        <li key={i} className="flex justify-between gap-s-3 py-0.5">
                          <span>{c.title}</span>
                          {c.startPage && <span className="tnum text-ink-muted">p. {c.startPage}</span>}
                        </li>
                      ))}
                    </ol>
                  )}
                </>
              ) : (
                <p className="text-caption text-ink-muted">No published table of contents found. You can add chapters later, from your copy.</p>
              )}
            </section>

            {book.sources.length > 0 && (
              <p className="text-caption text-ink-muted">
                Sources:{" "}
                {book.sources.map((s, i) => (
                  <span key={s.url}>
                    {i > 0 && " · "}
                    <a href={s.url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-0.5 text-spine-text underline">
                      {s.title}
                      <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  </span>
                ))}
              </p>
            )}
          </article>

          <section className="card flex flex-col gap-s-4">
            <div className="flex flex-col gap-s-2">
              <span className="text-label">When are you reading it?</span>
              <ChoiceChips
                label="Status"
                options={[
                  { value: "reading", label: "Reading it now" },
                  { value: "want_to_read", label: "Later" },
                ]}
                value={status}
                onChange={(v) => setStatus(v || "reading")}
              />
            </div>
            <div className="flex flex-wrap items-center gap-s-2">
              <Button variant="primary" onClick={add} disabled={saving}>
                <BookOpenIcon size={18} /> {saving ? "Adding…" : "Add to my books"}
              </Button>
              <Button variant="quiet" onClick={editFirst}>
                Change details first
              </Button>
            </div>
            <p className="text-caption text-ink-muted">
              Daily goal starts at {user.settings.defaultSessionMinutes ?? 20} minutes. You can change it, and add why you're reading it, on the book's page.
            </p>
          </section>
        </>
      )}
    </div>
  );
}

function useDebounced(value, ms) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return useDeferredValue(v);
}
