import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AssignmentCard } from "@/components/assignment-card";
import { BookCover } from "@/components/book-cover";
import { BookOpenIcon, QuickNoteIcon } from "@/components/brand/icons";
import { LogSessionDialog } from "@/components/log-session-dialog";
import { NoteCard } from "@/components/note-card";
import { QuickCapture } from "@/components/quick-capture";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorNote, PageLoader, ProgressRibbon } from "@/components/ui/misc";
import { WeekConsistency } from "@/components/week-consistency";
import { greeting, minutes, pageRange, percent, relativeDay } from "@/lib/format";
import { useHome } from "@/lib/queries";
import { beginSession } from "@/lib/start-session";
import { useAuth } from "@/providers/auth-provider";

export function HomePage() {
  const { user } = useAuth();
  const { data, isPending, isError, refetch } = useHome();
  const navigate = useNavigate();
  const [logOpen, setLogOpen] = useState(false);
  const [captureOpen, setCaptureOpen] = useState(false);

  if (isPending) return <PageLoader />;
  if (isError) return <ErrorNote onRetry={refetch}>Couldn't load today's reading.</ErrorNote>;

  const { primary, plan, lastSession, recentNotes, restart, week, otherReading } = data;
  const firstName = user.name.split(" ")[0];
  const start = () => navigate(beginSession(primary, plan, user.settings.defaultSessionMinutes));

  const subtitle = !primary
    ? null
    : plan?.finished
      ? "You've reached the last page."
      : `Pick up at page ${Math.min(primary.currentPage + 1, primary.totalPages)}.`;

  return (
    <div className="flex flex-col gap-s-6">
      <header>
        <h1 className="text-h1 md:text-display">
          {greeting()}, {firstName}.
        </h1>
        {subtitle && <p className="mt-s-1 text-body-lg text-ink-muted">{subtitle}</p>}
      </header>

      {restart && primary && (
        <div className="rounded-lg bg-ribbon-soft p-s-4 text-ink">
          <p className="font-semibold">Welcome back.</p>
          <p>Life happens. Today's reading is a lighter one — about 10 minutes — and the rest of the book is spread over the days ahead.</p>
        </div>
      )}

      {primary ? (
        <div className="grid gap-s-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]">
          <div className="flex flex-col gap-s-5">
            <AssignmentCard book={primary} plan={plan} onStart={start} onLog={() => setLogOpen(true)} />
            <LastTime session={lastSession} notes={recentNotes} today={data.today} />
          </div>
          <div className="flex flex-col gap-s-5">
            <section className="card flex flex-col gap-s-3" aria-labelledby="week-h">
              <h2 id="week-h" className="text-h3">
                This week
              </h2>
              <WeekConsistency
                days={week.days}
                summary={`${week.daysRead} of ${week.plannedDays} planned days · ${minutes(week.minutes)} read`}
              />
              <Link to="/progress" className="text-label text-spine-text hover:underline">
                See your progress
              </Link>
            </section>
            <button
              type="button"
              onClick={() => setCaptureOpen(true)}
              className="card flex items-center gap-s-3 border border-dashed border-line text-left shadow-none hover:bg-surface-sunken"
            >
              <span className="text-spine-text">
                <QuickNoteIcon size={24} />
              </span>
              <span>
                <span className="block text-label">Capture a thought</span>
                <span className="block text-caption text-ink-muted">A line, a word, a question. We'll file it.</span>
              </span>
            </button>
            {otherReading.length > 0 && <AlsoReading books={otherReading} />}
          </div>
        </div>
      ) : (
        <NoPrimary otherReading={otherReading} />
      )}

      {primary && (
        <div className="fixed inset-x-s-4 bottom-[calc(68px+env(safe-area-inset-bottom))] z-20 md:hidden">
          <Button variant="primary" className="w-full shadow-pop" onClick={() => setLogOpen(true)}>
            Log session
          </Button>
        </div>
      )}

      <LogSessionDialog open={logOpen} onOpenChange={setLogOpen} book={primary} />
      <QuickCapture open={captureOpen} onOpenChange={setCaptureOpen} bookId={primary?.id} page={primary?.currentPage || undefined} />
    </div>
  );
}

function LastTime({ session, notes, today }) {
  if (!session && !notes.length) return null;
  return (
    <section className="card flex flex-col gap-s-3" aria-labelledby="last-h">
      <h2 id="last-h" className="text-h3">
        Last time
      </h2>
      {session && (
        <p className="text-ink">
          <span className="tnum">
            {relativeDay(session.day, today)[0].toUpperCase() + relativeDay(session.day, today).slice(1)} ·{" "}
            {session.pagesRead > 0 ? `${pageRange(session.startPage + 1, session.endPage)} · ` : ""}
            {minutes(Math.round(session.durationSec / 60))}
          </span>
          {session.chapter ? ` · ${session.chapter}` : ""}
        </p>
      )}
      {session?.reflection && <blockquote className="border-l-2 border-highlight pl-s-3 text-quote italic">{session.reflection}</blockquote>}
      {notes.length > 0 && (
        <div className="flex flex-col gap-s-3">
          <p className="text-overline uppercase text-ink-muted">Your recent notes</p>
          {notes.map((n) => (
            <NoteCard key={n.id} note={n} showActions={false} compact className="bg-surface-sunken p-s-4 shadow-none md:p-s-4" />
          ))}
        </div>
      )}
      {!notes.length && !session?.reflection && (
        <p className="text-caption text-ink-muted">No notes from last time. After your next session, anything worth remembering?</p>
      )}
    </section>
  );
}

function AlsoReading({ books }) {
  return (
    <section className="card flex flex-col gap-s-3" aria-labelledby="also-h">
      <h2 id="also-h" className="text-h3">
        Also reading
      </h2>
      <ul className="flex flex-col gap-s-3">
        {books.map((b) => (
          <li key={b.id}>
            <Link to={`/books/${b.id}`} className="flex items-center gap-s-3 rounded-md hover:bg-surface-sunken">
              <BookCover book={b} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{b.title}</span>
                <span className="tnum block text-caption text-ink-muted">{percent(b.progress)} through</span>
                <ProgressRibbon value={b.progress} className="mt-s-1 h-1.5 [&>div:last-child]:hidden" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {books.length >= 3 && <p className="text-caption text-ink-muted">Fewer books at once usually means more of them finished.</p>}
    </section>
  );
}

function NoPrimary({ otherReading }) {
  if (otherReading.length) {
    return (
      <section className="flex flex-col gap-s-4">
        <p className="text-body-lg">Choose the book you want to focus on, and today's reading will appear here.</p>
        <ul className="grid gap-s-3 sm:grid-cols-2">
          {otherReading.map((b) => (
            <li key={b.id}>
              <Link to={`/books/${b.id}`} className="card flex items-center gap-s-3 hover:bg-surface-sunken">
                <BookCover book={b} size="sm" />
                <span className="font-semibold">{b.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    );
  }
  return (
    <EmptyState
      icon={<BookOpenIcon size={36} />}
      title="Your shelf is empty"
      action={
        <Button asChild variant="primary">
          <Link to="/books/new">Add a book</Link>
        </Button>
      }
    >
      Add a book you already own — and the one you keep meaning to start counts.
    </EmptyState>
  );
}
