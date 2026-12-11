import { useState } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation } from "react-router-dom";
import { BarChart3, Moon, Palette, Settings, Sun } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { BookOpenIcon, QuickNoteIcon, SessionTimerIcon } from "@/components/brand/icons";
import { Button } from "@/components/ui/button";
import { PageLoader } from "@/components/ui/misc";
import { QuickCapture } from "@/components/quick-capture";
import { useAuth } from "@/providers/auth-provider";
import { useTheme } from "@/providers/theme-provider";
import { clock } from "@/lib/format";
import { useActiveSession, useElapsedSeconds } from "@/lib/session-timer";
import { cn } from "@/lib/utils";

function HomeIcon(p) {
  return (
    <svg width={p.size ?? 20} height={p.size ?? 20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 10.5 12 4l8 6.5V20h-5v-6H9v6H4z" />
    </svg>
  );
}

const NAV = [
  { to: "/", label: "Today", icon: HomeIcon, end: true },
  { to: "/books", label: "My books", icon: BookOpenIcon },
  { to: "/notes", label: "Notes", icon: QuickNoteIcon },
  { to: "/progress", label: "Progress", icon: (p) => <BarChart3 size={p.size ?? 20} strokeWidth={1.75} aria-hidden="true" /> },
];

/** Signed-in layout: a quiet sidebar on desktop, a bottom bar on mobile. Minimal navigation. */
export function AppShell() {
  const { user, isLoading } = useAuth();
  const location = useLocation();
  const [capture, setCapture] = useState(false);

  if (isLoading) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[232px_minmax(0,1fr)] print:block">
      <aside className="sticky top-0 hidden h-dvh print:!hidden flex-col gap-s-6 border-r border-line px-s-4 py-s-5 md:flex">
        <Link to="/" className="px-s-2" aria-label="Bindgram home">
          <Logo size={28} />
        </Link>
        <nav aria-label="Main" className="flex flex-col gap-s-1">
          {NAV.map((n) => (
            <SideLink key={n.to} {...n} />
          ))}
        </nav>
        <Button variant="secondary" onClick={() => setCapture(true)} className="justify-start">
          <QuickNoteIcon size={18} /> Quick note
        </Button>
        <div className="mt-auto flex flex-col gap-s-1">
          <SideLink to="/settings" label="Settings" icon={(p) => <Settings size={p.size ?? 20} strokeWidth={1.75} aria-hidden="true" />} />
          <Link
            to="/settings#theme"
            className="flex min-h-[40px] items-center gap-s-3 rounded-md px-s-3 text-label text-ink-muted hover:bg-surface-sunken hover:text-ink"
          >
            <Palette size={20} strokeWidth={1.75} aria-hidden="true" />
            Theme
          </Link>
          <ThemeToggle />
        </div>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-surface px-s-4 py-s-2 md:hidden print:hidden">
          <Link to="/" aria-label="Bindgram home">
            <Logo size={24} />
          </Link>
          <div className="flex items-center">
            <Button variant="quiet" size="icon" onClick={() => setCapture(true)} aria-label="Quick note">
              <QuickNoteIcon size={22} />
            </Button>
            <Link to="/settings" aria-label="Settings" className="inline-flex h-11 w-11 items-center justify-center rounded-md text-ink-muted hover:bg-surface-sunken">
              <Settings size={20} strokeWidth={1.75} />
            </Link>
          </div>
        </header>

        <ActiveSessionBar />

        <main className="mx-auto w-full max-w-5xl flex-1 px-s-4 pb-[calc(96px+env(safe-area-inset-bottom))] pt-s-5 md:px-s-6 md:pb-s-7 md:pt-s-7 print:max-w-none print:p-0">
          <Outlet />
        </main>

        <nav
          aria-label="Main"
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-surface-raised pb-[env(safe-area-inset-bottom)] md:hidden print:hidden"
        >
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                cn("flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-caption", isActive ? "text-spine-text font-semibold" : "text-ink-muted")
              }
            >
              <n.icon size={22} />
              {n.label}
            </NavLink>
          ))}
        </nav>
      </div>

      <QuickCapture open={capture} onOpenChange={setCapture} />
    </div>
  );
}

function SideLink({ to, label, icon: Icon, end }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          "flex min-h-[44px] items-center gap-s-3 rounded-md px-s-3 text-label",
          isActive ? "bg-spine-soft text-spine-text" : "text-ink-muted hover:bg-surface-sunken hover:text-ink"
        )
      }
    >
      <Icon size={20} />
      {label}
    </NavLink>
  );
}

function ThemeToggle() {
  const { mode, toggleMode } = useTheme();
  return (
    <button type="button" onClick={toggleMode} className="flex min-h-[44px] items-center gap-s-3 rounded-md px-s-3 text-label text-ink-muted hover:bg-surface-sunken hover:text-ink">
      {mode === "dark" ? <Sun size={20} strokeWidth={1.75} aria-hidden="true" /> : <Moon size={20} strokeWidth={1.75} aria-hidden="true" />}
      {mode === "dark" ? "Day reading" : "Night reading"}
    </button>
  );
}

/** While a session runs, a slim bar on every other screen leads back to it. */
function ActiveSessionBar() {
  const session = useActiveSession();
  const secs = useElapsedSeconds(session);
  const { pathname } = useLocation();
  if (!session || pathname.startsWith("/session")) return null;
  return (
    <Link to="/session" className="flex items-center justify-between gap-s-3 print:hidden bg-spine px-s-4 py-s-2 text-on-spine md:px-s-6">
      <span className="flex min-w-0 items-center gap-s-2 text-label">
        <SessionTimerIcon size={18} />
        <span className="truncate">{session.runningSince ? "Reading" : "Paused"}: {session.bookTitle}</span>
      </span>
      <span className="tnum text-label">{clock(secs)}</span>
    </Link>
  );
}
