import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Pause, Play } from "lucide-react";
import { toast } from "sonner";
import { BookCover } from "@/components/book-cover";
import { QuickNoteIcon, SproutIcon } from "@/components/brand/icons";
import { QuickCapture } from "@/components/quick-capture";
import { Button } from "@/components/ui/button";
import { ChoiceChips, Field, Input, Textarea } from "@/components/ui/field";
import { EmptyState, PageLoader } from "@/components/ui/misc";
import { api, getApiErrorMessage } from "@/lib/api";
import { clock, pageRange } from "@/lib/format";
import { invalidateReading } from "@/lib/query-client";
import { useBook, useBooks } from "@/lib/queries";
import {
  addSessionNote,
  clearSession,
  elapsedMs,
  pauseSession,
  resumeSession,
  setTarget,
  startSession,
  useActiveSession,
  useElapsedSeconds,
} from "@/lib/session-timer";
import { cn } from "@/lib/utils";

const PRESETS = [10, 15, 20, 25];

export function SessionPage() {
  const session = useActiveSession();
  const [done, setDone] = useState(null);
  if (done) return <Logged result={done} />;
  if (!session) return <StartPicker />;
  return <Running session={session} onLogged={setDone} />;
}

/** No session running: choose a book and a length. */
function StartPicker() {
  const { data: books, isPending } = useBooks("reading");
  const [minutes, setMinutes] = useState(20);
  if (isPending) return <PageLoader />;
  if (!books.length) {
    return (
      <EmptyState
        title="Nothing in progress"
        action={
          <Button asChild variant="primary">
            <Link to="/books">Go to my books</Link>
          </Button>
        }
      >
        Mark a book as reading, then start a session from here.
      </EmptyState>
    );
  }
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-s-5">
      <h1 className="text-h2">Start a reading session</h1>
      <div className="flex flex-col gap-s-2">
        <span className="text-label">How long?</span>
        <ChoiceChips label="Session length" options={PRESETS.map((m) => ({ value: m, label: `${m} min` }))} value={minutes} onChange={(v) => setMinutes(v || 20)} />
      </div>
      <ul className="flex flex-col gap-s-3">
        {books.map((b) => (
          <li key={b.id}>
            <button
              type="button"
              onClick={() => startSession({ bookId: b.id, bookTitle: b.title, targetMinutes: minutes, startPage: b.currentPage })}
              className="card flex w-full items-center gap-s-4 text-left hover:bg-surface-sunken"
            >
              <BookCover book={b} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{b.title}</span>
                <span className="tnum block text-caption text-ink-muted">Pick up at p. {Math.min(b.currentPage + 1, b.totalPages)}</span>
              </span>
              <span className="text-label text-spine-text">Start</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The minimal reading screen. You read the book, not the app: nothing here needs attention. */
function Running({ session, onLogged }) {
  const { data: book } = useBook(session.bookId);
  const secs = useElapsedSeconds(session);
  const [finishing, setFinishing] = useState(false);
  const [captureOpen, setCaptureOpen] = useState(false);
  const running = Boolean(session.runningSince);
  const target = (session.targetMinutes ?? 0) * 60;
  const reached = target > 0 && secs >= target;

  useEffect(() => {
    document.title = `${clock(secs)} · Bindgram`;
    return () => {
      document.title = "Bindgram — one book at a time";
    };
  }, [secs]);

  if (finishing) return <FinishForm session={session} book={book} onBack={() => setFinishing(false)} onLogged={onLogged} />;

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-s-6 text-center">
      <div className="flex flex-col items-center gap-s-2">
        <p className="overline">{running ? "Reading" : "Paused"}</p>
        <h1 className="text-h3">{session.bookTitle}</h1>
        <p className="tnum text-ink-muted">Pick up at p. {session.startPage + 1}</p>
      </div>

      <div className="flex flex-col items-center gap-s-3">
        <p className="tnum font-display text-[64px] font-light leading-none tracking-tight md:text-[88px]" aria-live="off" role="timer" aria-label={`Elapsed ${clock(secs)}`}>
          {clock(secs)}
        </p>
        {target > 0 && (
          <div className="w-64 max-w-full">
            <div className="h-2 rounded-pill bg-surface-sunken" aria-hidden="true">
              <div className="h-2 rounded-pill bg-spine transition-[width] duration-1000 ease-linear" style={{ width: `${Math.min(100, (secs / target) * 100)}%` }} />
            </div>
            <p className="mt-s-2 text-caption text-ink-muted">
              {reached ? (
                <span className="inline-flex items-center gap-s-1 text-spine-text">
                  <SproutIcon size={16} /> That's your {session.targetMinutes} minutes. Keep going if you're in the flow.
                </span>
              ) : (
                `Aim: ${session.targetMinutes} min`
              )}
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap justify-center gap-s-2">
        <Button variant="secondary" onClick={running ? pauseSession : resumeSession}>
          {running ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
          {running ? "Pause" : "Resume"}
        </Button>
        <Button variant="secondary" onClick={() => setCaptureOpen(true)}>
          <QuickNoteIcon size={18} /> Quick note
        </Button>
        <Button
          variant="primary"
          onClick={() => {
            pauseSession();
            setFinishing(true);
          }}
        >
          Finish session
        </Button>
      </div>

      {session.noteIds.length > 0 && (
        <p className="text-caption text-ink-muted">
          {session.noteIds.length} {session.noteIds.length === 1 ? "note" : "notes"} saved this session
        </p>
      )}

      <div className="flex flex-col items-center gap-s-2">
        <span className="text-caption text-ink-muted">Change length</span>
        <div className="flex gap-s-1">
          {PRESETS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setTarget(m)}
              aria-pressed={session.targetMinutes === m}
              className={cn(
                "tnum min-h-[36px] rounded-pill px-s-3 text-caption",
                session.targetMinutes === m ? "bg-spine-soft font-semibold text-spine-text" : "text-ink-muted hover:bg-surface-sunken"
              )}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        className="text-caption text-ink-muted underline"
        onClick={() => {
          if (window.confirm("Discard this session? Nothing will be logged.")) clearSession();
        }}
      >
        Discard session
      </button>

      <QuickCapture
        open={captureOpen}
        onOpenChange={setCaptureOpen}
        bookId={session.bookId}
        page={book?.currentPage ? book.currentPage + 1 : undefined}
        onSaved={(note) => addSessionNote(note.id)}
      />
    </div>
  );
}

function FinishForm({ session, book, onBack, onLogged }) {
  const navigate = useNavigate();
  const [endPage, setEndPage] = useState("");
  const [chapter, setChapter] = useState(book?.currentChapter ?? "");
  const [focus, setFocus] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [reflection, setReflection] = useState("");
  const [saving, setSaving] = useState(false);
  const durationSec = Math.round(elapsedMs(session) / 1000);

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.post("/sessions", {
        bookId: session.bookId,
        startedAt: session.startedAt,
        durationSec,
        startPage: session.startPage,
        endPage: Number(endPage),
        chapter: chapter || undefined,
        focus: focus || undefined,
        difficulty: difficulty || undefined,
        reflection: reflection || undefined,
        source: "timer",
        plannedMinutes: session.plannedMinutes ?? undefined,
        noteIds: session.noteIds,
      });
      clearSession();
      await invalidateReading();
      onLogged({ ...data, notes: session.noteIds.length });
    } catch (err) {
      toast.error(getApiErrorMessage(err));
      if (err.response?.status === 404) {
        clearSession();
        navigate("/");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto flex max-w-xl flex-col gap-s-5">
      <div>
        <p className="overline">Session · {clock(durationSec)}</p>
        <h1 className="text-h2">Where did you stop?</h1>
      </div>
      <div className="grid grid-cols-2 gap-s-3">
        <Field label="Last page you finished" hint={`You started at p. ${session.startPage + 1}`}>
          {(p) => (
            <Input
              {...p}
              autoFocus
              type="number"
              inputMode="numeric"
              required
              min={session.startPage}
              max={book?.totalPages}
              value={endPage}
              onChange={(e) => setEndPage(e.target.value)}
              className="tnum text-body-lg"
            />
          )}
        </Field>
        <Field label="Chapter or section" optional>
          {(p) => <Input {...p} value={chapter} onChange={(e) => setChapter(e.target.value)} maxLength={200} />}
        </Field>
      </div>
      <div className="flex flex-col gap-s-2">
        <span className="text-label">
          How was your focus? <span className="font-normal text-ink-muted">(optional)</span>
        </span>
        <ChoiceChips
          label="Focus"
          options={[
            { value: "focused", label: "Focused" },
            { value: "distracted", label: "Distracted" },
            { value: "interrupted", label: "Interrupted" },
          ]}
          value={focus}
          onChange={setFocus}
        />
      </div>
      <div className="flex flex-col gap-s-2">
        <span className="text-label">
          How did it feel? <span className="font-normal text-ink-muted">(optional)</span>
        </span>
        <ChoiceChips
          label="Difficulty"
          options={[
            { value: "easy", label: "Too easy" },
            { value: "right", label: "About right" },
            { value: "hard", label: "Hard going" },
          ]}
          value={difficulty}
          onChange={setDifficulty}
        />
      </div>
      <Field label="One line to remember" optional>
        {(p) => <Textarea {...p} rows={2} maxLength={500} value={reflection} onChange={(e) => setReflection(e.target.value)} placeholder="What's one idea worth keeping?" />}
      </Field>
      <div className="flex flex-wrap justify-end gap-s-2">
        <Button
          variant="quiet"
          onClick={() => {
            resumeSession();
            onBack();
          }}
        >
          Keep reading
        </Button>
        <Button type="submit" variant="primary" disabled={saving || endPage === ""}>
          {saving ? "Saving…" : "Log session"}
        </Button>
      </div>
    </form>
  );
}

function Logged({ result }) {
  const { session: s, book, finished, notes } = result;
  const mins = Math.round(s.durationSec / 60);
  const [captureOpen, setCaptureOpen] = useState(false);
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-s-5 text-center">
      <span className="text-spine-text">
        <SproutIcon size={40} />
      </span>
      {finished ? (
        <>
          <h1 className="text-h2">You finished it.</h1>
          <p className="text-body-lg">That's not nothing, and plenty of people never do.</p>
          <Link to={`/books/${book.id}/notebook`} className="text-label text-spine-text underline">
            Your notebook for this book is ready — download it as a PDF
          </Link>
        </>
      ) : (
        <>
          <h1 className="text-h2">Logged.</h1>
          <p className="tnum text-body-lg">
            {s.pagesRead > 0 ? `${pageRange(s.startPage + 1, s.endPage)}, ` : ""}
            {mins} min{notes ? ` and ${notes} ${notes === 1 ? "idea" : "ideas"} saved` : ""}.
          </p>
          <p className="text-ink-muted">Anything worth remembering?</p>
        </>
      )}
      <div className="flex flex-wrap justify-center gap-s-2">
        <Button variant="secondary" onClick={() => setCaptureOpen(true)}>
          <QuickNoteIcon size={18} /> Add a note
        </Button>
        <Button asChild variant="primary">
          <Link to="/">Done</Link>
        </Button>
      </div>
      <Link to={`/books/${book.id}`} className="text-label text-spine-text hover:underline">
        See {book.title}
      </Link>
      <QuickCapture open={captureOpen} onOpenChange={setCaptureOpen} bookId={book.id} page={s.endPage || undefined} />
    </div>
  );
}
