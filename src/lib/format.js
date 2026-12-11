/** Formatting in the brand voice: numerals, "p. 114", "20 min", sentence case. */

export const STATUS_LABEL = {
  want_to_read: "Want to read",
  reading: "Reading",
  paused: "Paused",
  completed: "Finished",
};

export const NOTE_TYPE_LABEL = {
  idea: "Idea",
  definition: "Definition",
  question: "Question",
  reflection: "Reflection",
  action: "Action",
  quote: "Quote",
};

export function minutes(n) {
  if (!n) return "0 min";
  if (n < 60) return `${n} min`;
  const h = Math.floor(n / 60);
  const m = n % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export function clock(totalSec) {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

export function pageRange(a, b) {
  return a === b ? `p. ${a}` : `pp. ${a}–${b}`;
}

export function authors(list) {
  return (list ?? []).join(", ");
}

const dateFmt = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" });
const dateFmtYear = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" });
const weekdayFmt = new Intl.DateTimeFormat(undefined, { weekday: "short" });

/** "YYYY-MM-DD" → Date at local midnight */
export const fromDay = (d) => new Date(`${d}T00:00:00`);

export function shortDate(d, withYear = false) {
  const date = typeof d === "string" && d.length === 10 ? fromDay(d) : new Date(d);
  return (withYear ? dateFmtYear : dateFmt).format(date);
}

export function weekdayShort(day) {
  return weekdayFmt.format(fromDay(day));
}

/** "today", "yesterday", "Mon", or "3 Dec" for a "YYYY-MM-DD" relative to today. */
export function relativeDay(day, today) {
  const diff = Math.round((fromDay(today) - fromDay(day)) / 86_400_000);
  if (diff === 0) return "today";
  if (diff === 1) return "yesterday";
  if (diff === -1) return "tomorrow";
  if (diff > 1 && diff < 7) return weekdayShort(day);
  if (diff < -1 && diff > -7) return weekdayShort(day);
  return shortDate(day);
}

export function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 5) return "Good night";
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

export function percent(p) {
  return `${Math.round((p ?? 0) * 100)}%`;
}

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Local "YYYY-MM-DDTHH:mm" for <input type="datetime-local">. */
export function toLocalInput(date = new Date()) {
  const d = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 16);
}
