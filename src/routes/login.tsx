import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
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

const G = () => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" /><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" /><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" /><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" /></svg>
);

function Login() {
  const { next, recovery = false } = Route.useSearch();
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
    if (next === "romantic") navigate({ to: "/romantic", search: { ch: 0, q: 0 } });
    else if (next === "friendship") navigate({ to: "/friendship", search: { ch: 0, q: 0 } });
    else navigate({ to: "/" });
  }, [userId, recovery, next, navigate]);

  if (recovery && !authReady) {
    return <p className="font-hand text-mauve">Checking the password-reset link…</p>;
  }

  if (recovery && !userId && authError) {
    return (
      <div className="paper mx-auto max-w-md p-8 text-center">
        <h1 className="my-2 text-3xl">We couldn't check this reset link.</h1>
        <p role="alert" className="text-sm text-destructive">{authError}</p>
        <Link to="/login" search={{ recovery: false }} className="mt-5 inline-block rounded-xl bg-primary px-5 py-2.5 font-bold text-primary-foreground">Return to sign in</Link>
      </div>
    );
  }

  if (recovery && !userId) {
    return (
      <div className="paper mx-auto max-w-md p-8 text-center">
        <h1 className="my-2 text-3xl">This reset link has expired.</h1>
        <p className="text-sm text-muted-foreground">Request a new link and use it soon after it arrives.</p>
        <Link to="/login" search={{ recovery: false }} className="mt-5 inline-block rounded-xl bg-primary px-5 py-2.5 font-bold text-primary-foreground">Request another link</Link>
      </div>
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
        : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
      if (result.error) throw result.error;
      if (mode === "up" && !result.data.session) setCheckEmail(true);
    } catch (cause) {
      console.error("[Auth] Authentication request failed.", cause);
      toast.error(cause instanceof Error ? cause.message : "The request couldn't be completed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.origin } });
      if (error) throw error;
    } catch (cause) {
      console.error("[Auth] Google sign-in request failed.", cause);
      toast.error(cause instanceof Error ? cause.message : "Google sign-in didn't work. Please try again.");
      setBusy(false);
    }
  };

  return (
    <div className="paper mx-auto max-w-md p-8">
      <div className="eyebrow">A tiny key for your little file</div>
      <h1 className="my-2 text-4xl">
        {recovery ? "Choose a new password" : mode === "in" ? "Welcome back ♡" : mode === "up" ? "Let's make you a key" : "Reset your password"}
      </h1>
      <p className="text-sm text-muted-foreground">Your answers are saved to your own account, so you can return on any device. Only you and I can ever read them.</p>
      {authError && <p role="alert" className="mt-4 text-sm text-destructive">{authError}</p>}
      {!recovery && mode !== "recover" && <>
        <button disabled={busy} onClick={google} className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#747775] bg-[#FFFFFF] px-3 py-2.5 text-sm font-medium text-[#1F1F1F] disabled:opacity-50">
          <G /> Continue with Google
        </button>
        <div className="my-4 text-center font-hand text-mauve">— or with email —</div>
      </>}
      {checkEmail || resetSent ? (
        <p role="status" className="bubble-you">
          {checkEmail ? "Check your inbox for a confirmation link, then come right back. ♡" : "If an account exists for that address, a password reset link is on its way. ♡"}
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          {!recovery && <label className="block text-sm">Email<input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-xl border bg-card p-2.5" /></label>}
          {(recovery || mode !== "recover") && <label className="block text-sm">{recovery ? "New password" : "Password"}<input type="password" required minLength={6} autoComplete={recovery ? "new-password" : mode === "in" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full rounded-xl border bg-card p-2.5" /></label>}
          <button disabled={busy} className="w-full rounded-xl bg-primary py-2.5 font-bold text-primary-foreground disabled:opacity-50">
            {busy ? "One moment…" : recovery ? "Save new password" : mode === "recover" ? "Send reset link" : mode === "in" ? "Sign in" : "Create my account"}
          </button>
        </form>
      )}
      {!recovery && !checkEmail && !resetSent && mode === "in" && (
        <button type="button" className="mt-3 w-full text-sm text-muted-foreground underline" onClick={() => setMode("recover")}>Forgot your password?</button>
      )}
      {!recovery && !checkEmail && !resetSent && (
        <button type="button" className="mt-3 w-full text-sm text-muted-foreground underline" onClick={() => setMode(mode === "in" ? "up" : "in")}>
          {mode === "in" ? "New here? Create an account" : mode === "up" ? "Already have an account? Sign in" : "Back to sign in"}
        </button>
      )}
      {!recovery && (
        <details className="mt-5 text-xs text-muted-foreground">
          <summary className="cursor-pointer font-hand text-sm">What's stored, and who can see it?</summary>
          <p className="mt-2">Your email, and the answers, follow-ups and skip choices you send. Each respondent can only see their own answers. The owner of this site can read everyone's answers in a private desk and can delete a respondent's record on request. Nothing is shared publicly.</p>
        </details>
      )}
    </div>
  );
}
