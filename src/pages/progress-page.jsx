import { Link } from "react-router-dom";
import { BarChart } from "@/components/bar-chart";
import { SproutIcon } from "@/components/brand/icons";
import { EmptyState, ErrorNote, PageHeader, PageLoader } from "@/components/ui/misc";
import { WeekConsistency } from "@/components/week-consistency";
import { minutes, shortDate, weekdayShort } from "@/lib/format";
import { useAnalytics } from "@/lib/queries";
import { cn } from "@/lib/utils";

/**
 * Is Bindgram helping? The headline is the change in weekly reading time. Consistency leads;
 * a streak is one signal among several. Only sessions you started or logged count.
 */
export function ProgressPage() {
  const { data, isPending, isError, refetch } = useAnalytics();
  if (isPending) return <PageLoader />;
  if (isError) return <ErrorNote onRetry={refetch}>Couldn't load your progress.</ErrorNote>;

  const { totals, streak, week, weekChange, weeks, daily, perBook, plannedVsActual } = data;
  if (!totals.sessions) {
    return (
      <div>
        <PageHeader title="Progress" />
        <EmptyState icon={<SproutIcon size={36} />} title="Your progress grows here">
          Start or log a reading session and you'll see your reading time, consistency and books here. Only real reading counts — never time in the app.
        </EmptyState>
      </div>
    );
  }

  const last30 = daily.slice(-30);
  const delta = weekChange.delta;

  return (
    <div className="flex flex-col gap-s-6">
      <PageHeader title="Progress">Only sessions you started or logged count.</PageHeader>

      <section className="card grid gap-s-5 md:grid-cols-[minmax(0,1fr)_auto]" aria-labelledby="wk-h">
        <div>
          <h2 id="wk-h" className="overline">
            This week
          </h2>
          <p className="tnum mt-s-1 font-display text-[44px] font-light leading-[52px] tracking-tight">{minutes(weekChange.thisWeek)}</p>
          <p className="text-ink">
            {weekChange.lastWeek === 0 && weekChange.thisWeek === 0
              ? "A fresh week. Ten minutes is a good start."
              : delta > 0
                ? `${minutes(delta)} more than last week.`
                : delta === 0
                  ? "Same as last week. Steady counts."
                  : `${minutes(-delta)} less than last week — the week isn't over.`}
          </p>
          <p className="mt-s-1 text-caption text-ink-muted">
            {week.daysRead} of {week.plannedDays} planned days · {week.sessions} {week.sessions === 1 ? "session" : "sessions"}
          </p>
        </div>
        <WeekConsistency days={week.days} />
      </section>

      <dl className="grid grid-cols-2 gap-s-3 md:grid-cols-4">
        <Stat term="Total reading time" value={minutes(totals.minutes)} />
        <Stat term="Sessions" value={totals.sessions} sub={`About ${totals.avgSessionMinutes} min each`} />
        <Stat
          term="Reading days in a row"
          value={streak.current}
          sub={`Longest: ${streak.longest}`}
          icon={<SproutIcon size={18} className="text-spine-text" />}
        />
        <Stat term="Books finished" value={totals.booksCompleted} sub={`${totals.booksStarted} started · ${totals.notes} notes`} />
      </dl>

      <section className="card flex flex-col gap-s-3" aria-labelledby="weekly-h">
        <div>
          <h2 id="weekly-h" className="text-h3">
            Weekly reading time
          </h2>
          <p className="text-caption text-ink-muted">Last 12 weeks · this week in coral</p>
        </div>
        <BarChart
          label="Minutes read per week over the last 12 weeks"
          highlightLast
          xLabelEvery={2}
          data={weeks.map((w) => ({ key: w.weekStart, label: shortDate(w.weekStart), tooltip: `Week of ${shortDate(w.weekStart)} · ${w.daysRead} days`, value: w.minutes }))}
        />
      </section>

      <section className="card flex flex-col gap-s-3" aria-labelledby="daily-h">
        <div>
          <h2 id="daily-h" className="text-h3">
            Daily reading time
          </h2>
          <p className="text-caption text-ink-muted">Last 30 days</p>
        </div>
        <BarChart
          label="Minutes read per day over the last 30 days"
          height={140}
          xLabelEvery={7}
          data={last30.map((d) => ({ key: d.date, label: shortDate(d.date), tooltip: `${weekdayShort(d.date)} ${shortDate(d.date)}`, value: d.minutes }))}
        />
      </section>

      <section className="card flex flex-col gap-s-3" aria-labelledby="cal-h">
        <h2 id="cal-h" className="text-h3">
          Reading calendar
        </h2>
        <Calendar days={daily} />
      </section>

      <div className="grid gap-s-5 lg:grid-cols-2">
        <section className="card flex flex-col gap-s-3" aria-labelledby="books-h">
          <h2 id="books-h" className="text-h3">
            Time per book
          </h2>
          <ul className="flex flex-col gap-s-3">
            {perBook.map((b) => {
              const max = perBook[0]?.minutes || 1;
              return (
                <li key={b.bookId}>
                  <div className="flex justify-between gap-s-3">
                    <Link to={`/books/${b.bookId}`} className="truncate hover:underline">
                      {b.title}
                    </Link>
                    <span className="tnum shrink-0 text-caption text-ink-muted">
                      {minutes(b.minutes)} · {b.pages} pp.
                    </span>
                  </div>
                  <div className="mt-s-1 h-1.5 rounded-pill bg-surface-sunken" aria-hidden="true">
                    <div className="h-1.5 rounded-pill bg-spine" style={{ width: `${(b.minutes / max) * 100}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
        {plannedVsActual && (
          <section className="card flex flex-col gap-s-3" aria-labelledby="pva-h">
            <h2 id="pva-h" className="text-h3">
              Planned and actual
            </h2>
            <p className="text-ink">
              Sessions started from your plan aimed for <strong className="tnum">{minutes(plannedVsActual.plannedMinutes)}</strong> in total; you read{" "}
              <strong className="tnum">{minutes(plannedVsActual.actualMinutes)}</strong>.
            </p>
            <p className="text-caption text-ink-muted">
              {plannedVsActual.actualMinutes >= plannedVsActual.plannedMinutes
                ? "Your plan may be on the light side. You can raise the daily goal any time."
                : "If sessions keep running short, a smaller daily goal may fit your days better."}
            </p>
          </section>
        )}
      </div>
    </div>
  );
}

function Stat({ term, value, sub, icon }) {
  return (
    <div className="card flex flex-col gap-s-1 p-s-4 md:p-s-4">
      <dt className="flex items-center gap-s-1 text-caption text-ink-muted">
        {icon}
        {term}
      </dt>
      <dd className="tnum font-display text-[28px] font-light leading-9 tracking-tight">{value}</dd>
      {sub && <dd className="tnum text-caption text-ink-muted">{sub}</dd>}
    </div>
  );
}

const LEVELS = [
  { max: 0, className: "bg-surface-sunken", label: "No reading" },
  { max: 14, className: "bg-spine-soft", label: "Under 15 min" },
  { max: 29, className: "bg-[color-mix(in_oklab,var(--spine)_55%,var(--spine-soft))]", label: "15–29 min" },
  { max: Infinity, className: "bg-spine", label: "30 min or more" },
];
const levelOf = (m) => LEVELS.find((l) => m <= l.max);

/** The last 13 weeks as a Monday-first grid; darker = more minutes (one hue, light → dark). */
function Calendar({ days }) {
  const recent = days.slice(-91);
  const first = new Date(`${recent[0].date}T00:00:00`);
  const pad = (first.getDay() + 6) % 7;
  const cells = [...Array(pad).fill(null), ...recent];
  const columns = Math.ceil(cells.length / 7);

  return (
    <div className="flex flex-col gap-s-3">
      <div className="overflow-x-auto">
        <div className="grid w-max grid-flow-col gap-[3px]" style={{ gridTemplateRows: "repeat(7, 14px)", gridTemplateColumns: `repeat(${columns}, 14px)` }}>
          {cells.map((d, i) =>
            d ? (
              <span
                key={d.date}
                className={cn("rounded-[3px]", levelOf(d.minutes).className)}
                title={`${shortDate(d.date)}: ${d.minutes ? minutes(d.minutes) : "no reading"}`}
                aria-label={`${shortDate(d.date)}: ${d.minutes ? minutes(d.minutes) : "no reading"}`}
                role="img"
              />
            ) : (
              <span key={`pad-${i}`} />
            )
          )}
        </div>
      </div>
      <ul className="flex flex-wrap gap-s-3 text-caption text-ink-muted" aria-label="Legend">
        {LEVELS.map((l) => (
          <li key={l.label} className="flex items-center gap-s-1">
            <span className={cn("inline-block h-3 w-3 rounded-[3px] border border-line", l.className)} aria-hidden="true" />
            {l.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
