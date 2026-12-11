import { createContext, useCallback, useContext, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

const AuthContext = createContext(null);

async function fetchMe() {
  try {
    const { data } = await api.get("/auth/me");
    return data.user;
  } catch (err) {
    if (err.response?.status === 401) return null;
    throw err;
  }
}

export function AuthProvider({ children }) {
  const qc = useQueryClient();

  const meQuery = useQuery({
    queryKey: ["me"],
    queryFn: fetchMe,
    staleTime: Infinity,
    // Render's free tier can take a while to wake up: keep trying rather than showing sign-in.
    retry: (count, err) => !err.response && count < 6,
    retryDelay: 3000,
  });

  const setUser = useCallback((user) => qc.setQueryData(["me"], user), [qc]);

  const signIn = useCallback(
    async (credentials) => {
      const { data } = await api.post("/auth/login", credentials);
      setUser(data.user);
      return data.user;
    },
    [setUser]
  );

  const signUp = useCallback(
    async (fields) => {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const { data } = await api.post("/auth/register", { ...fields, timezone });
      setUser(data.user);
      return data.user;
    },
    [setUser]
  );

  const signOut = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      qc.clear();
      setUser(null);
    }
  }, [qc, setUser]);

  const value = useMemo(
    () => ({
      user: meQuery.data ?? null,
      isLoading: meQuery.isPending,
      isError: meQuery.isError,
      retry: meQuery.refetch,
      setUser,
      signIn,
      signUp,
      signOut,
    }),
    [meQuery.data, meQuery.isPending, meQuery.isError, meQuery.refetch, setUser, signIn, signUp, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
