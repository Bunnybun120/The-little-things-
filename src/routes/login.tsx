import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { loginSearchSchema } from "@/lib/login-search";

export const Route = createFileRoute("/login")({
  validateSearch: loginSearchSchema,
  head: () => ({
    meta: [
      { title: "Sign in · The Little Things Between Us" },
      { name: "description", content: "Sign in so your answers are saved just for you." },
      { property: "og:title", content: "Sign in · The Little Things Between Us" },
      { property: "og:description", content: "Sign in so your answers are saved just for you." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Login,
});

function Login() {
  const { recovery = false } = Route.useSearch();
  const { userId, ready: authReady, error: authError } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "up" | "recover">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  useEffect(() => {
    if (!userId || recovery) return;
    // Every new or returning account lands in its own profile first.
    // The profile is private by default and the rest of the app is available
    // from the integrated tabs once this first step is complete.
    navigate({ to: "/keeps", search: { tab: "our-world", hub: "profile" } });
  }, [userId, recovery, navigate]);

  if (recovery && !authReady) {
    return <AuthFrame><p className="font-hand text-mauve">Checking the password-reset link…</p></AuthFrame>;
  }

  if (recovery && !userId && authError) {
    return (
      <AuthFrame><div className="text-center">
        <h1 className="my-2 text-3xl">We couldn't check this reset link.</h1>
        <p role="alert" className="text-sm text-destructive">{authError}</p>
        <Link to="/login" search={{ recovery: false }} className="mt-5 inline-block rounded-xl bg-primary px-5 py-2.5 font-bold text-primary-foreground">Return to sign in</Link>
      </div></AuthFrame>
    );
  }

  if (recovery && !userId) {
    return (
      <AuthFrame><div className="text-center">
        <h1 className="my-2 text-3xl">This reset link has expired.</h1>
        <p className="text-sm text-muted-foreground">Request a new link and use it soon after it arrives.</p>
        <Link to="/login" search={{ recovery: false }} className="mt-5 inline-block rounded-xl bg-primary px-5 py-2.5 font-bold text-primary-foreground">Request another link</Link>
      </div></AuthFrame>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (recovery) {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        toast.success("Your password has been updated.");
        await navigate({ to: "/" });
        return;
      }

      if (mode === "recover") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/login?recovery=true`,
        });
        if (error) throw error;
        setResetSent(true);
        return;
      }

      const result = mode === "in"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/login` } });
      if (result.error) throw result.error;
      if (mode === "up" && !result.data.session) setCheckEmail(true);
    } catch (cause) {
      console.error("[Auth] Authentication request failed.", cause);
      toast.error(cause instanceof Error ? cause.message : "The request couldn't be completed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthFrame>
      <div className="auth-eyebrow">A tiny key for your little file</div>
      <h1 className="auth-title">
        {recovery ? "Choose a new password" : mode === "in" ? "Welcome back ♡" : mode === "up" ? "Let's make you a key" : "Reset your password"}
      </h1>
      <p className="auth-intro">Your answers are saved to your own account, so you can return on any device. Only you and I can ever read them.</p>
      {authError && <p role="alert" className="mt-4 text-sm text-destructive">{authError}</p>}
      {checkEmail || resetSent ? (
        <p role="status" className="bubble-you">
          {checkEmail ? "Check your inbox for a confirmation link, then come right back. ♡" : "If an account exists for that address, a password reset link is on its way. ♡"}
        </p>
      ) : (
        <form onSubmit={submit} className="auth-form">
          {!recovery && <label className="auth-field">Email<input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="auth-input" /></label>}
          {(recovery || mode !== "recover") && <label className="auth-field">{recovery ? "New password" : "Password"}<input type="password" required minLength={6} autoComplete={recovery ? "new-password" : mode === "in" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} className="auth-input" /></label>}
          <button disabled={busy} className="auth-submit">
            {busy ? "One moment…" : recovery ? "Save new password" : mode === "recover" ? "Send reset link" : mode === "in" ? "Sign in" : "Create my account"}
          </button>
        </form>
      )}
      {!recovery && !checkEmail && !resetSent && mode === "in" && (
        <button type="button" className="auth-link" onClick={() => setMode("recover")}>Forgot your password?</button>
      )}
      {!recovery && !checkEmail && !resetSent && (
        <button type="button" className="auth-link" onClick={() => setMode(mode === "in" ? "up" : "in")}>
          {mode === "in" ? "New here? Create an account" : mode === "up" ? "Already have an account? Sign in" : "Back to sign in"}
        </button>
      )}
      {!recovery && (
        <details className="auth-details">
          <summary className="cursor-pointer font-hand text-sm">What's stored, and who can see it?</summary>
          <p className="mt-2">Your email, and the answers, follow-ups and skip choices you send. Each respondent can only see their own answers. The owner of this site can read everyone's answers in a private desk and can delete a respondent's record on request. Your profile stays private unless you choose public visibility. Private answers, personal keepsakes and connected-only details are never listed in the public directory.</p>
        </details>
      )}
    </AuthFrame>
  );
}

function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <section className="auth-layout">
      <div className="auth-story">
        <span className="auth-seal" aria-hidden="true">♡</span>
        <p className="auth-story-kicker">THE LITTLE THINGS BETWEEN US</p>
        <h2>A little room for the things you want to share.</h2>
        <p>Your place is yours. Sign in when you're ready, take your time, and come back whenever you like.</p>
        <span className="auth-story-signoff">— with care, always</span>
      </div>
      <div className="paper auth-card">{children}</div>
    </section>
  );
}
