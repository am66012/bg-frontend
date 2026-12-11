import { useEffect, useState, useSyncExternalStore } from "react";

/**
 * The running reading session, saved in this browser so it survives a reload or a closed tab.
 * Only one session runs at a time. Shape:
 * { bookId, bookTitle, startedAt, accumulatedMs, runningSince|null, targetMinutes, plannedMinutes, startPage, noteIds[] }
 */
const KEY = "bg-active-session";
const listeners = new Set();
let state = read();

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null");
  } catch {
    return null;
  }
}

function write(next) {
  state = next;
  try {
    if (next) localStorage.setItem(KEY, JSON.stringify(next));
    else localStorage.removeItem(KEY);
  } catch {
    /* private mode: the session just won't survive a reload */
  }
  listeners.forEach((l) => l());
}

// Another tab started/ended a session
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) {
      state = read();
      listeners.forEach((l) => l());
    }
  });
}

const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useActiveSession() {
  return useSyncExternalStore(subscribe, () => state, () => null);
}

export function elapsedMs(s, now = Date.now()) {
  if (!s) return 0;
  return s.accumulatedMs + (s.runningSince ? now - s.runningSince : 0);
}

/** Re-renders every second while the session runs and returns elapsed seconds. */
export function useElapsedSeconds(session) {
  const [now, setNow] = useState(Date.now());
  const running = Boolean(session?.runningSince);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [running]);
  return Math.floor(elapsedMs(session, now) / 1000);
}

export function startSession({ bookId, bookTitle, targetMinutes, plannedMinutes, startPage }) {
  const now = Date.now();
  write({
    bookId,
    bookTitle,
    startedAt: new Date(now).toISOString(),
    accumulatedMs: 0,
    runningSince: now,
    targetMinutes: targetMinutes ?? null,
    plannedMinutes: plannedMinutes ?? null,
    startPage,
    noteIds: [],
  });
}

export function pauseSession() {
  if (!state?.runningSince) return;
  write({ ...state, accumulatedMs: elapsedMs(state), runningSince: null });
}

export function resumeSession() {
  if (!state || state.runningSince) return;
  write({ ...state, runningSince: Date.now() });
}

export function setTarget(targetMinutes) {
  if (state) write({ ...state, targetMinutes });
}

export function addSessionNote(noteId) {
  if (state) write({ ...state, noteIds: [...state.noteIds, noteId] });
}

export function clearSession() {
  write(null);
}

export const getActiveSession = () => state;
