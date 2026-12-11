import { getActiveSession, startSession } from "@/lib/session-timer";

/**
 * Starts the session timer for a book (from today's plan when there is one) and returns the path
 * to open. If a session is already running, it just goes back to it.
 */
export function beginSession(book, plan, defaultMinutes = 20) {
  const active = getActiveSession();
  if (active) return "/session";
  const item = plan?.today ?? null;
  const minutes = item?.minutes ?? defaultMinutes;
  startSession({
    bookId: book.id,
    bookTitle: book.title,
    targetMinutes: Math.min(Math.max(minutes, 5), 120),
    plannedMinutes: item?.minutes ?? null,
    startPage: book.currentPage,
  });
  return "/session";
}
