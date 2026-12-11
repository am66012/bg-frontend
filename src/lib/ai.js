import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "@/lib/api";
import { invalidateReading } from "@/lib/query-client";
import { useHealth } from "@/lib/queries";

/** True when the API has a Gemini key. */
export function useAiEnabled() {
  const { data } = useHealth();
  return Boolean(data?.features?.ai);
}

const AUTO_KEY = "bg-auto-organize";

/** Whether quick capture asks the AI to organize each new note (on by default). */
export function getAutoOrganize() {
  try {
    return localStorage.getItem(AUTO_KEY) !== "0";
  } catch {
    return true;
  }
}

export function setAutoOrganize(on) {
  try {
    localStorage.setItem(AUTO_KEY, on ? "1" : "0");
  } catch {
    /* ignore */
  }
}

// Notes the AI is working on right now, so their cards can say so.
let pending = new Set();
const listeners = new Set();
const setPending = (id, on) => {
  pending = new Set(pending);
  if (on) pending.add(id);
  else pending.delete(id);
  listeners.forEach((l) => l());
};
export function useOrganizing(noteId) {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => pending.has(noteId)
  );
}

/** Asks the AI for an organized version of a note. It arrives as a suggestion to review. */
export async function organizeNote(noteId, { quiet = false } = {}) {
  setPending(noteId, true);
  try {
    const { data } = await api.post(`/notes/${noteId}/organize`, null, { timeout: 130000 });
    await invalidateReading();
    if (!quiet) toast.success("AI suggestion ready. Review it below your note.");
    return data.note;
  } catch (err) {
    toast.error(getApiErrorMessage(err, "The AI couldn't organize that note."));
    return null;
  } finally {
    setPending(noteId, false);
  }
}

/** (Re)writes an AI study note in the background; the card shows "Writing…" until it's ready. */
export async function regenerateNote(noteId) {
  try {
    await api.post(`/notes/${noteId}/generate`);
    await invalidateReading();
  } catch (err) {
    toast.error(getApiErrorMessage(err));
  }
}

export async function reviewNote(noteId, body, message) {
  try {
    const { data } = await api.post(`/notes/${noteId}/organized`, body);
    await invalidateReading();
    if (message) toast.success(message);
    return data.note;
  } catch (err) {
    toast.error(getApiErrorMessage(err));
    return null;
  }
}
