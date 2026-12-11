import { lazy, Suspense } from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { queryClient } from "@/lib/query-client";
import { AuthProvider } from "@/providers/auth-provider";
import { ThemeProvider, useTheme } from "@/providers/theme-provider";
import { AppShell } from "@/components/layout/app-shell";
import { PageLoader } from "@/components/ui/misc";
import { AuthPage } from "@/pages/auth-page";
import { HomePage } from "@/pages/home-page";

const page = (load, name) => {
  const C = lazy(() => load().then((m) => ({ default: m[name] })));
  return (
    <Suspense fallback={<PageLoader />}>
      <C />
    </Suspense>
  );
};

const router = createBrowserRouter([
  { path: "/login", element: <AuthPage mode="login" /> },
  { path: "/register", element: <AuthPage mode="register" /> },
  {
    element: <AppShell />,
    children: [
      { path: "/", element: <HomePage /> },
      { path: "/books", element: page(() => import("@/pages/library-page"), "LibraryPage") },
      { path: "/books/new", element: page(() => import("@/pages/add-book-page"), "AddBookPage") },
      { path: "/books/new/manual", element: page(() => import("@/pages/book-form-page"), "NewBookPage") },
      { path: "/books/:id", element: page(() => import("@/pages/book-page"), "BookPage") },
      { path: "/books/:id/edit", element: page(() => import("@/pages/book-form-page"), "EditBookPage") },
      { path: "/books/:id/notebook", element: page(() => import("@/pages/notebook-page"), "NotebookPage") },
      { path: "/session", element: page(() => import("@/pages/session-page"), "SessionPage") },
      { path: "/notes", element: page(() => import("@/pages/notes-page"), "NotesPage") },
      { path: "/progress", element: page(() => import("@/pages/progress-page"), "ProgressPage") },
      { path: "/settings", element: page(() => import("@/pages/settings-page"), "SettingsPage") },
      { path: "*", element: page(() => import("@/pages/not-found"), "NotFound") },
    ],
  },
]);

function ThemedToaster() {
  const { mode } = useTheme();
  return <Toaster theme={mode} position="bottom-center" closeButton toastOptions={{ className: "font-sans" }} offset={88} />;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <RouterProvider router={router} />
          <ThemedToaster />
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
