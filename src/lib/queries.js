import { useQuery } from "@tanstack/react-query";
import { get } from "@/lib/api";

export const useHealth = () =>
  useQuery({ queryKey: ["health"], queryFn: () => get("/health"), staleTime: 5 * 60_000, retry: false });

export const useHome = () =>
  useQuery({ queryKey: ["home"], queryFn: () => get("/home"), refetchInterval: (q) => (anyPending(q.state.data?.recentNotes) ? 3000 : false) });

export const useBooks = (status) =>
  useQuery({ queryKey: ["books", status ?? "all"], queryFn: () => get("/books", status ? { status } : undefined).then((d) => d.books) });

export const useBook = (id) =>
  useQuery({ queryKey: ["book", id], queryFn: () => get(`/books/${id}`).then((d) => d.book), enabled: Boolean(id) });

export const usePlan = (id, enabled = true) =>
  useQuery({ queryKey: ["plan", id], queryFn: () => get(`/books/${id}/plan`).then((d) => d.plan), enabled: Boolean(id) && enabled });

export const useSessions = (params = {}) =>
  useQuery({ queryKey: ["sessions", params], queryFn: () => get("/sessions", params).then((d) => d.sessions) });

const anyPending = (notes) => Array.isArray(notes) && notes.some((n) => n.generationStatus === "pending");

/** Notes; while the AI is writing any of them, refresh every 3 seconds so they appear when ready. */
export const useNotes = (params = {}) =>
  useQuery({
    queryKey: ["notes", params],
    queryFn: () => get("/notes", params).then((d) => d.notes),
    placeholderData: (prev) => prev,
    refetchInterval: (q) => (anyPending(q.state.data) ? 3000 : false),
  });

export const useNoteTags = () => useQuery({ queryKey: ["notes", "tags"], queryFn: () => get("/notes/tags").then((d) => d.tags) });

export const useAnalytics = () => useQuery({ queryKey: ["analytics"], queryFn: () => get("/analytics") });

export const useAuthOptions = () =>
  useQuery({ queryKey: ["auth-options"], queryFn: () => get("/auth/options"), staleTime: Infinity, retry: 2 });
