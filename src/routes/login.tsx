import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { loginSearchSchema } from "@/lib/login-search";
import { DEFAULT_ONBOARDING_CONTENT, onboardingContentQuery, type AccountFlowContent } from "@/lib/onboarding";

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
  const onboarding = useQuery(onboardingContentQuery);
  const accountFlow = onboarding.data?.accountFlow ?? DEFAULT_ONBOARDING_CONTENT.accountFlow;
  const { userId, ready: authReady, error: authError } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "up" | "recover">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [resendBusy, setResendBusy] = useState(false);

  useEffect(() => {
    if (!userId || recovery) return;
    // Every new or returning account lands in its own profile first.
    // The profile is private by default and the rest of the app is available
    // from the integrated tabs once this first step is complete.
    navigate({ to: "/keeps", search: { tab: "our-world", hub: "profile" } });
  }, [userId, recovery, navigate]);

  if (recovery && !authReady) {
    return <AuthFrame accountFlow={accountFlow}><p className="font-hand text-mauve">Checking the password-reset link…</p></AuthFrame>;
  }

  if (recovery && !userId && authError) {
    return (
      <AuthFrame accountFlow={accountFlow}><div className="text-center">
        <h1 className="my-2 text-3xl">We couldn't check this reset link.</h1>
        <p role="alert" className="text-sm text-destructive">{authError}</p>
        <Link to="/login" search={{ recovery: false }} className="mt-5 inline-block rounded-xl bg-primary px-5 py-2.5 font-bold text-primary-foreground">Return to sign in</Link>
      </div></AuthFrame>
    );
  }

  if (recovery && !userId) {
    return (
      <AuthFrame accountFlow={accountFlow}><div className="text-center">
        <h1 className="my-2 text-3xl">This reset link has expired.</h1>
        <p className="text-sm text-muted-foreground">Request a new link and use it soon after it arrives.</p>
        <Link to="/login" search={{ recovery: false }} className="mt-5 inline-block rounded-xl bg-primary px-5 py-2.5 font-bold text-primary-foreground">Request another link</Link>
      </div></AuthFrame>
    );
  }

  const resendConfirmation = async () => {
    if (!email.trim() || resendBusy) return;
    setResendBusy(true);
    try {
      const { error } = await supabase.auth.resend({ type: "signup", email: email.trim() });
      if (error) throw error;
      toast.success("A fresh confirmation link is on its way. ♡");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "We couldn't resend that email. Please try again.");
    } finally {
      setResendBusy(false);
    }
  };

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
    <AuthFrame accountFlow={accountFlow}>
      <div className="auth-eyebrow">A tiny key for your little file</div>
      <h1 className="auth-title">
        {recovery ? accountFlow.passwordResetTitle : mode === "in" ? accountFlow.signInTitle : mode === "up" ? accountFlow.signUpTitle : accountFlow.recoveryTitle}
      </h1>
      <p className="auth-intro">{accountFlow.intro}</p>
      {authError && <p role="alert" className="mt-4 text-sm text-destructive">{authError}</p>}
      {checkEmail || resetSent ? (
        <div className="space-y-4">
          <p role="status" className="bubble-you">
            {checkEmail ? accountFlow.confirmationMessage : accountFlow.resetSentMessage}
          </p>
          {checkEmail && <button type="button" disabled={resendBusy || !email.trim()} onClick={resendConfirmation} className="auth-link disabled:opacity-50">{resendBusy ? "Sending another link…" : "Resend confirmation email"}</button>}
          <button type="button" onClick={() => { setCheckEmail(false); setResetSent(false); setMode("in"); }} className="auth-link">Back to sign in</button>
        </div>
      ) : (
        <form onSubmit={submit} className="auth-form">
          {!recovery && <label className="auth-field">Email<input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="auth-input" /></label>}
          {(recovery || mode !== "recover") && <label className="auth-field">{recovery ? "New password" : "Password"}<input type="password" required minLength={recovery || mode === "up" ? 8 : undefined} autoComplete={recovery ? "new-password" : mode === "in" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} className="auth-input" />{(recovery || mode === "up") && <span className="text-xs text-muted-foreground">Use at least 8 characters for your new password.</span>}</label>}
          <button disabled={busy} className="auth-submit">
            {busy ? "One moment…" : recovery ? accountFlow.passwordResetButton : mode === "recover" ? accountFlow.recoveryButton : mode === "in" ? accountFlow.signInButton : accountFlow.signUpButton}
          </button>
        </form>
      )}
      {!recovery && !checkEmail && !resetSent && mode === "in" && (
        <button type="button" className="auth-link" onClick={() => setMode("recover")}>{accountFlow.forgotPassword}</button>
      )}
      {!recovery && !checkEmail && !resetSent && (
        <button type="button" className="auth-link" onClick={() => setMode(mode === "in" ? "up" : "in")}>
          {mode === "in" ? accountFlow.newAccount : mode === "up" ? accountFlow.existingAccount : accountFlow.backToSignIn}
        </button>
      )}
      {!recovery && (
        <details className="auth-details">
          <summary className="cursor-pointer font-hand text-sm">What's stored, and who can see it?</summary>
          <p className="mt-2">{accountFlow.privacyDisclosure}</p>
        </details>
      )}
    </AuthFrame>
  );
}

function AuthFrame({ children, accountFlow }: { children: ReactNode; accountFlow: AccountFlowContent }) {
  return (
    <section className="auth-layout">
      <div className="auth-story">
        <span className="auth-seal" aria-hidden="true">♡</span>
        <p className="auth-story-kicker">{accountFlow.eyebrow}</p>
        <h2>{accountFlow.storyHeading}</h2>
        <p>{accountFlow.storyBody}</p>
        <span className="auth-story-signoff">{accountFlow.signoff}</span>
      </div>
      <div className="paper auth-card">{children}</div>
    </section>
  );
}
