import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { BookCover } from "@/components/book-cover";
import { BookOpenIcon, BookmarkIcon, QuickNoteIcon } from "@/components/brand/icons";
import { LogSessionDialog } from "@/components/log-session-dialog";
import { NoteCard } from "@/components/note-card";
import { QuickCapture } from "@/components/quick-capture";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState, ErrorNote, PageLoader, ProgressRibbon, Spinner } from "@/components/ui/misc";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api, getApiErrorMessage } from "@/lib/api";
import { STATUS_LABEL, WEEKDAYS, authors, minutes, pageRange, percent, shortDate, weekdayShort } from "@/lib/format";
import { invalidateReading } from "@/lib/query-client";
import { useBook, useNotes, usePlan, useSessions } from "@/lib/queries";
import { beginSession } from "@/lib/start-session";
import { useAuth } from "@/providers/auth-provider";

const FAMILIARITY = { new: "New to me", some: "I know a little", familiar: "Fairly familiar", expert: "I know it well" };
const DIFFICULTY = { easy: "Easy going", moderate: "Some effort", hard: "Challenging" };

export function BookPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: book, isPending, isError, refetch } = useBook(id);
  const { data: plan } = usePlan(id, Boolean(book) && book?.status !== "completed");
  const [logOpen, setLogOpen] = useState(false);
  const [captureOpen, setCaptureOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  if (isPending) return <PageLoader />;
  if (isError) return <ErrorNote onRetry={refetch}>Couldn't load this book. It may have been deleted.</ErrorNote>;

  async function act(fn, message) {
    try {
      await fn();
      await invalidateReading();
      if (message) toast.success(message);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }
  const setStatus = (status, msg) => act(() => api.patch(`/books/${book.id}`, { status }), msg);
  const finished = book.status === "completed";

  return (
    <div className="flex flex-col gap-s-6">
      <header className="flex flex-col gap-s-5 sm:flex-row sm:items-start">
        <BookCover book={book} size="xl" bookmark={book.isPrimary} className="self-center sm:self-start" />
        <div className="flex min-w-0 flex-1 flex-col gap-s-3">
          <div className="flex flex-wrap gap-s-2">
            {book.isPrimary && <Badge tone="ribbon">Primary book</Badge>}
            <Badge tone={finished ? "spine" : "neutral"}>{STATUS_LABEL[book.status]}</Badge>
            {book.category && <Badge>{book.category}</Badge>}
          </div>
          <div>
            <h1 className="font-display text-[28px] font-light leading-9 tracking-tight md:text-h1">{book.title}</h1>
            {book.authors?.length > 0 && <p className="text-body-lg text-ink-muted">{authors(book.authors)}</p>}
          </div>
          <div className="max-w-md">
            <ProgressRibbon value={book.progress} />
            <p className="tnum mt-s-2 text-caption text-ink-muted">
              {finished
                ? `Finished${book.completedAt ? ` ${shortDate(book.completedAt, true)}` : ""}`
                : `${percent(book.progress)} through · p. ${book.currentPage} of ${book.totalPages}${book.currentChapter ? ` · ${book.currentChapter}` : ""}`}
            </p>
          </div>
          <div className="flex flex-wrap gap-s-2">
            {!finished && (
              <Button variant="primary" onClick={() => navigate(beginSession(book, plan, user.settings.defaultSessionMinutes))}>
                Start session
              </Button>
            )}
            {!finished && (
              <Button variant="secondary" onClick={() => setLogOpen(true)}>
                Log pages read
              </Button>
            )}
            <Button variant="secondary" onClick={() => setCaptureOpen(true)}>
              <QuickNoteIcon size={18} /> Make a note
            </Button>
            <Button asChild variant="secondary">
              <Link to={`/books/${book.id}/notebook`}>
                <BookOpenIcon size={18} /> Notebook
              </Link>
            </Button>
          </div>
          <div className="-ml-s-3 flex flex-wrap gap-s-1">
            {!book.isPrimary && !finished && (
              <Button variant="quiet" size="sm" onClick={() => act(() => api.post(`/books/${book.id}/primary`), "This is now your primary book.")}>
                <BookmarkIcon size={16} /> Make primary
              </Button>
            )}
            {book.status === "reading" && (
              <Button variant="quiet" size="sm" onClick={() => setStatus("paused", "Paused. It'll be here when you're ready.")}>
                Pause
              </Button>
            )}
            {(book.status === "paused" || book.status === "want_to_read") && (
              <Button variant="quiet" size="sm" onClick={() => setStatus("reading", "Back on your reading list.")}>
                {book.status === "paused" ? "Resume" : "Start reading"}
              </Button>
            )}
            {!finished && (
              <Button variant="quiet" size="sm" onClick={() => setStatus("completed", `You finished ${book.title}.`)}>
                Mark finished
              </Button>
            )}
            {finished && (
              <Button variant="quiet" size="sm" onClick={() => setStatus("reading", "Reopened.")}>
                Read again
              </Button>
            )}
            <Button asChild variant="quiet" size="sm">
              <Link to={`/books/${book.id}/edit`}>
                <Pencil size={16} aria-hidden="true" /> Edit
              </Link>
            </Button>
            <Button variant="quiet" size="sm" className="text-ink-muted" onClick={() => setDeleteOpen(true)}>
              <Trash2 size={16} aria-hidden="true" /> Delete
            </Button>
          </div>
        </div>
      </header>

      <Tabs defaultValue={finished ? "notes" : "plan"}>
        <TabsList aria-label="Book sections">
          {!finished && <TabsTrigger value="plan">Plan</TabsTrigger>}
          <TabsTrigger value="notes">Notes</TabsTrigger>
          <TabsTrigger value="sessions">Sessions</TabsTrigger>
          <TabsTrigger value="about">About</TabsTrigger>
        </TabsList>
        {!finished && (
          <TabsContent value="plan" className="pt-s-5">
            <PlanView plan={plan} book={book} />
          </TabsContent>
        )}
        <TabsContent value="notes" className="pt-s-5">
          <BookNotes book={book} onCapture={() => setCaptureOpen(true)} />
        </TabsContent>
        <TabsContent value="sessions" className="pt-s-5">
          <BookSessions book={book} />
        </TabsContent>
        <TabsContent value="about" className="pt-s-5">
          <About book={book} />
        </TabsContent>
      </Tabs>

      <LogSessionDialog open={logOpen} onOpenChange={setLogOpen} book={book} />
      <QuickCapture open={captureOpen} onOpenChange={setCaptureOpen} bookId={book.id} page={book.currentPage || undefined} />
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen} title={`Delete ${book.title}?`} description="This also deletes its reading sessions and notes. It can't be undone.">
        <p className="text-caption text-ink-muted">Want a copy first? Export your data from Settings.</p>
        <div className="flex justify-end gap-s-2">
          <Button variant="quiet" onClick={() => setDeleteOpen(false)}>
            Keep it
          </Button>
          <Button
            variant="danger"
            onClick={() =>
              act(async () => {
                await api.delete(`/books/${book.id}`);
                navigate("/books", { replace: true });
              }, "Book deleted.")
            }
          >
            Delete book
          </Button>
        </div>
      </Dialog>
    </div>
  );
}

function PlanView({ plan, book }) {
  if (!plan) return <Spinner />;
  if (plan.finished) return <p>You've reached the last page. Mark the book finished when you're ready.</p>;
  const items = [plan.today, ...plan.upcoming].filter(Boolean);
  const a = plan.assumptions;
  return (
    <div className="grid gap-s-5 lg:grid-cols-[minmax(0,1fr)_300px]">
      <section aria-labelledby="sched-h">
        <h2 id="sched-h" className="mb-s-3 text-h3">
          Upcoming sessions
        </h2>
        <ol className="flex flex-col divide-y divide-line rounded-lg bg-surface-raised shadow-card">
          {items.map((it, i) => (
            <li key={it.date + it.startPage} className="flex items-center gap-s-4 px-s-4 py-s-3">
              <div className="w-14 shrink-0 text-center">
                <div className="text-caption text-ink-muted">{weekdayShort(it.date)}</div>
                <div className="tnum font-semibold">{shortDate(it.date)}</div>
              </div>
              <div className="min-w-0 flex-1">
                <p className="tnum font-semibold">
                  {pageRange(it.startPage, it.endPage)} <span className="font-normal text-ink-muted">· about {it.minutes} min</span>
                </p>
                <p className="truncate text-caption text-ink-muted">{it.chapter ? it.focus : it.completion}</p>
              </div>
              {i === 0 && plan.today && <Badge tone="ribbon">{it.lighter ? "Easy restart" : "Today"}</Badge>}
            </li>
          ))}
        </ol>
        {plan.estimatedFinish && (
          <p className="mt-s-3 text-ink">
            About {minutes(plan.minutesPerDay)} a reading day gets you to the end by <strong>{shortDate(plan.estimatedFinish, true)}</strong>. You can change
            this any time.
          </p>
        )}
      </section>
      <aside className="card flex h-fit flex-col gap-s-3 bg-surface-sunken shadow-none" aria-labelledby="how-h">
        <h2 id="how-h" className="text-label">
          How this plan works
        </h2>
        <ul className="flex list-disc flex-col gap-s-2 pl-s-4 text-caption text-ink">
          <li>
            {a.basis === "target-date"
              ? `Spreads the remaining ${plan.remainingPages} pages over your reading days until ${shortDate(a.targetDate, true)}.`
              : a.basis === "pages-goal"
                ? `Follows your goal of ${book.dailyGoal.value} pages a day.`
                : `Follows your goal of ${book.dailyGoal.value} minutes a day.`}
          </li>
          <li>
            Pace: about {Math.round(a.pagesPerMinute * 60)} pages an hour ({a.paceSource === "default" ? "a starting guess" : a.paceSource === "book" ? "from your sessions with this book" : "from your recent sessions"}).
          </li>
          <li>Reading days: {a.readingDays.length === 7 ? "every day" : a.readingDays.map((d) => WEEKDAYS[d].slice(0, 3)).join(", ")}.</li>
          {a.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
          <li>Missed a day? The plan recalculates from your bookmark — no catch-up pile.</li>
        </ul>
        <Link to={`/books/${book.id}/edit`} className="text-label text-spine-text hover:underline">
          Change goal or chapters
        </Link>
      </aside>
    </div>
  );
}

function BookNotes({ book, onCapture }) {
  const { data: notes, isPending } = useNotes({ bookId: book.id });
  if (isPending) return <Spinner />;
  return (
    <div className="flex flex-col gap-s-4">
      <div className="flex flex-wrap gap-s-2">
        <Button variant="secondary" onClick={onCapture}>
          <QuickNoteIcon size={18} /> Make a note
        </Button>
        {notes.length > 0 && (
          <Button asChild variant="quiet">
            <Link to={`/books/${book.id}/notebook`}>Open notebook and download PDF</Link>
          </Button>
        )}
      </div>
      {notes.length === 0 ? (
        <EmptyState icon={<QuickNoteIcon size={32} />} title="No notes yet">
          While you read, type a topic ("LLM"), a sentence or a page number — we'll write the note. Or save your own words.
        </EmptyState>
      ) : (
        <div className="grid items-start gap-s-4 lg:grid-cols-2">
          {notes.map((n) => (
            <NoteCard key={n.id} note={n} compact />
          ))}
        </div>
      )}
    </div>
  );
}

function BookSessions({ book }) {
  const { data: sessions, isPending } = useSessions({ bookId: book.id, limit: 100 });
  if (isPending) return <Spinner />;
  if (!sessions.length) return <p className="text-ink-muted">No sessions yet. Your first one can be 10 minutes.</p>;

  async function remove(s) {
    if (!window.confirm("Delete this session? If it's your latest, your bookmark moves back to where it started.")) return;
    try {
      await api.delete(`/sessions/${s.id}`);
      await invalidateReading();
      toast.success("Session deleted.");
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  return (
    <ul className="flex flex-col divide-y divide-line rounded-lg bg-surface-raised shadow-card">
      {sessions.map((s) => (
        <li key={s.id} className="flex items-start gap-s-4 px-s-4 py-s-3">
          <div className="min-w-0 flex-1">
            <p className="tnum font-semibold">
              {shortDate(s.day, true)} · {minutes(Math.round(s.durationSec / 60))}
              {s.pagesRead > 0 && <span className="font-normal"> · {pageRange(s.startPage + 1, s.endPage)}</span>}
            </p>
            <p className="text-caption text-ink-muted">
              {[s.chapter, s.focus, s.source === "manual" ? "logged by hand" : null].filter(Boolean).join(" · ")}
            </p>
            {s.reflection && <p className="mt-s-1 text-quote italic">{s.reflection}</p>}
          </div>
          <Button variant="quiet" size="icon" className="text-ink-muted" aria-label="Delete session" onClick={() => remove(s)}>
            <Trash2 size={16} />
          </Button>
        </li>
      ))}
    </ul>
  );
}

function About({ book }) {
  const rows = [
    ["Why I'm reading it", book.reason],
    ["What I want to learn", book.outcomes],
    ["Familiarity", FAMILIARITY[book.familiarity]],
    ["Expected difficulty", DIFFICULTY[book.difficulty]],
    ["Similar books", book.similarBooks],
    ["Topics I care about", book.interests],
    ["What makes me stop", book.stopReasons],
  ].filter(([, v]) => v);
  const meta = [
    ["Pages", book.totalPages],
    ["ISBN", book.isbn],
    ["Language", book.language],
    ["Edition", book.edition],
    ["Format", book.format],
    ["Added", shortDate(book.createdAt, true)],
    ["Started", book.startedAt && shortDate(book.startedAt, true)],
  ].filter(([, v]) => v);

  return (
    <div className="grid gap-s-5 lg:grid-cols-2">
      <section className="card flex flex-col gap-s-3">
        <h2 className="text-h3">Your reasons</h2>
        {rows.length ? (
          <dl className="flex flex-col gap-s-3">
            {rows.map(([k, v]) => (
              <div key={k}>
                <dt className="text-caption text-ink-muted">{k}</dt>
                <dd className="whitespace-pre-wrap">{v}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-ink-muted">
            Why this book, and what do you hope to take from it?{" "}
            <Link to={`/books/${book.id}/edit`} className="text-spine-text underline">
              Add a line
            </Link>{" "}
            — future you will thank you.
          </p>
        )}
        {book.topics?.length > 0 && (
          <>
            <h3 className="mt-s-2 text-label">Topics</h3>
            <ul className="flex flex-wrap gap-s-1">
              {book.topics.map((t) => (
                <li key={t}>
                  <Badge tone="spine">{t}</Badge>
                </li>
              ))}
            </ul>
          </>
        )}
        {book.description && (
          <>
            <h3 className="mt-s-2 text-label">Description</h3>
            <p className="max-w-prose whitespace-pre-wrap text-ink">{book.description}</p>
          </>
        )}
        <dl className="mt-s-2 grid grid-cols-2 gap-s-2 text-caption">
          {meta.map(([k, v]) => (
            <div key={k}>
              <dt className="text-ink-muted">{k}</dt>
              <dd className="tnum capitalize">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="card flex flex-col gap-s-3">
        <div className="flex items-baseline justify-between gap-s-3">
          <h2 className="text-h3">Contents</h2>
          <span className="text-caption text-ink-muted">Context: {book.contextLevel}</span>
        </div>
        {book.chapters?.length ? (
          <ol className="flex flex-col divide-y divide-line">
            {book.chapters.map((c, i) => {
              const here = c.startPage && book.currentPage + 1 >= c.startPage && (!c.endPage || book.currentPage + 1 <= c.endPage);
              return (
                <li key={i} className="flex items-center justify-between gap-s-3 py-s-2">
                  <span className={here ? "font-semibold" : undefined}>
                    {here && <span className="ribbon-shape mr-s-2 inline-block h-3.5 w-2 bg-ribbon align-[-2px]" aria-label="You are here" />}
                    {c.title}
                  </span>
                  {c.startPage && <span className="tnum text-caption text-ink-muted">{c.endPage ? pageRange(c.startPage, c.endPage) : `p. ${c.startPage}`}</span>}
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="text-ink-muted">
            No table of contents yet.{" "}
            <Link to={`/books/${book.id}/edit`} className="text-spine-text underline">
              Add chapters
            </Link>{" "}
            so your plan can stop at natural breaks.
          </p>
        )}
      </section>
    </div>
  );
}
