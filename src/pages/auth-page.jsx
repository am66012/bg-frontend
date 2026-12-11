import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { PageLoader } from "@/components/ui/misc";
import { getApiErrorMessage } from "@/lib/api";
import { useAuthOptions } from "@/lib/queries";
import { useAuth } from "@/providers/auth-provider";

export function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const { user, isLoading, signIn, signUp } = useAuth();
  const { data: options } = useAuthOptions();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (isLoading) return <PageLoader />;
  if (user) return <Navigate to={location.state?.from ?? "/"} replace />;

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (isRegister) await signUp(form);
      else await signIn({ email: form.email, password: form.password });
      navigate(location.state?.from ?? "/", { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const registrationClosed = options && !options.registrationOpen;

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-s-4 py-s-7">
      <div className="w-full max-w-sm">
        <div className="mb-s-6 flex flex-col items-center gap-s-3 text-center">
          <Logo size={40} />
          <p className="text-quote italic text-ink-muted">One book at a time.</p>
        </div>
        <div className="card">
          <h1 className="mb-s-1 text-h3">{isRegister ? "Create your account" : "Welcome back"}</h1>
          <p className="mb-s-5 text-caption text-ink-muted">
            {isRegister ? "Your library, notes and reading time stay private to you." : "Pick up where you left off."}
          </p>
          {isRegister && registrationClosed ? (
            <p className="text-ink">Sign-ups are closed on this Bindgram. Sign in with your existing account.</p>
          ) : (
            <form onSubmit={submit} className="flex flex-col gap-s-4" noValidate>
              {isRegister && (
                <Field label="Name">{(p) => <Input {...p} autoComplete="name" required value={form.name} onChange={set("name")} />}</Field>
              )}
              <Field label="Email">
                {(p) => <Input {...p} type="email" autoComplete="email" required value={form.email} onChange={set("email")} />}
              </Field>
              <Field label="Password" hint={isRegister ? "At least 8 characters" : undefined}>
                {(p) => (
                  <Input
                    {...p}
                    type="password"
                    autoComplete={isRegister ? "new-password" : "current-password"}
                    required
                    minLength={isRegister ? 8 : 1}
                    value={form.password}
                    onChange={set("password")}
                  />
                )}
              </Field>
              {error && (
                <p role="alert" className="text-caption text-danger">
                  {error}
                </p>
              )}
              <Button type="submit" variant="primary" disabled={busy}>
                {busy ? "One moment…" : isRegister ? "Create account" : "Sign in"}
              </Button>
            </form>
          )}
        </div>
        {!registrationClosed && (
          <p className="mt-s-4 text-center text-caption text-ink-muted">
            {isRegister ? (
              <>
                Already have an account?{" "}
                <Link to="/login" className="font-semibold text-spine-text underline">
                  Sign in
                </Link>
              </>
            ) : (
              <>
                New here?{" "}
                <Link to="/register" className="font-semibold text-spine-text underline">
                  Create an account
                </Link>
              </>
            )}
          </p>
        )}
      </div>
    </div>
  );
}
