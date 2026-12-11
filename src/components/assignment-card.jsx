import { BookCover } from "@/components/book-cover";
import { Button } from "@/components/ui/button";
import { ProgressRibbon } from "@/components/ui/misc";
import { authors, pageRange, percent, shortDate } from "@/lib/format";

/**
 * Today's reading — always the first card on Home. Next step first: where to pick up, how much,
 * about how long. Progress is shown as how far *through* the book you are.
 */
export function AssignmentCard({ book, plan, onStart, onLog, eyebrow = "Today's reading" }) {
  const item = plan?.today ?? null;
  const next = plan?.upcoming?.[0] ?? null;
  const pickUp = [`p. ${book.currentPage + 1 > book.totalPages ? book.totalPages : book.currentPage + 1}`, book.currentChapter].filter(Boolean).join(" · ");
  const shown = item ?? next;

  return (
    <article className="card flex flex-col gap-s-4" aria-label="Today's reading">
      <div className="flex items-center gap-s-4">
        <BookCover book={book} size="md" />
        <div className="min-w-0">
          <p className="overline">{plan?.todayDone ? "Done for today" : item?.lighter ? "An easy restart" : eyebrow}</p>
          <h2 className="mt-s-1 text-h3">{book.title}</h2>
          {book.authors?.length > 0 && <p className="text-caption text-ink-muted">{authors(book.authors)}</p>}
        </div>
      </div>

      {plan?.todayDone && next && (
        <p className="text-ink">
          Nice — today's reading is done. Next: {pageRange(next.startPage, next.endPage)} on {shortDate(next.date)}.
        </p>
      )}

      {shown && (
        <dl className="flex flex-wrap gap-x-s-5 gap-y-s-2">
          <Meta term="Pick up at" value={pickUp} />
          <Meta term={plan?.todayDone ? "Next" : "Aim for"} value={pageRange(shown.startPage, shown.endPage)} />
          <Meta term="About" value={`${shown.minutes} min`} />
        </dl>
      )}
      {shown?.chapter && <p className="-mt-s-2 text-caption text-ink-muted">{shown.focus}</p>}

      <div>
        <ProgressRibbon value={book.progress} />
        <p className="tnum mt-s-2 text-caption text-ink-muted">
          {percent(book.progress)} through
          {plan?.estimatedFinish ? ` · on pace to finish by ${shortDate(plan.estimatedFinish, true)}` : ""}
        </p>
      </div>

      <div className="flex flex-wrap gap-s-2">
        <Button variant="primary" onClick={onStart}>
          {plan?.todayDone ? "Read a bit more" : "Start session"}
        </Button>
        <Button variant="quiet" onClick={onLog}>
          Log pages read
        </Button>
      </div>
    </article>
  );
}

function Meta({ term, value }) {
  if (!value) return null;
  return (
    <div>
      <dt className="text-caption text-ink-muted">{term}</dt>
      <dd className="tnum font-semibold">{value}</dd>
    </div>
  );
}
