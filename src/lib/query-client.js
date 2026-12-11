import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: true } },
});

/** After anything that changes reading data, refresh every screen that shows it. */
export function invalidateReading() {
  return Promise.all(
    ["home", "books", "book", "plan", "sessions", "notes", "analytics"].map((k) => queryClient.invalidateQueries({ queryKey: [k] }))
  );
}
