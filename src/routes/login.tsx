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
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [birthday, setBirthday] = useState("");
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

      if (mode === "up" && !/^[a-z0-9_]{3,24}$/.test(username.trim().toLowerCase())) {
        throw new Error("Choose a username with 3–24 letters, numbers, or underscores.");
      }

      const result = mode === "in"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({
            email,
            password,
            options: {
              emailRedirectTo: `${window.location.origin}/login`,
              data: {
                display_name: displayName.trim(),
                username: username.trim().toLowerCase(),
                ...(birthday ? { birthday } : {}),
              },
            },
          });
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
          {checkEmail && <p className="text-xs leading-5 text-[#9293a1]">After confirming your email, we'll carry your chosen name and username into your private profile setup. Your birthday stays private unless you change its visibility.</p>}
          {checkEmail && <button type="button" disabled={resendBusy || !email.trim()} onClick={resendConfirmation} className="auth-link disabled:opacity-50">{resendBusy ? "Sending another link…" : "Resend confirmation email"}</button>}
          <button type="button" onClick={() => { setCheckEmail(false); setResetSent(false); setMode("in"); }} className="auth-link">Back to sign in</button>
        </div>
      ) : (
        <form onSubmit={submit} className="auth-form">
          {!recovery && mode === "up" && <>
            <label className="auth-field">Display name <span className="normal-case font-normal tracking-normal text-[#9293a1]">(optional)</span><input type="text" autoComplete="nickname" maxLength={32} value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="auth-input" placeholder="How people will see you" /></label>
            <label className="auth-field">Username<input type="text" required autoComplete="username" minLength={3} maxLength={24} pattern="[a-zA-Z0-9_]+" value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())} className="auth-input" placeholder="yourname" /><span className="text-xs font-normal normal-case tracking-normal text-[#9293a1]">3–24 characters · letters, numbers, and underscores. You can finish setting up your profile after verification.</span></label>
            <label className="auth-field">Birthday <span className="normal-case font-normal tracking-normal text-[#9293a1]">(optional, private by default)</span><input type="date" autoComplete="bday" value={birthday} onChange={(e) => setBirthday(e.target.value)} className="auth-input" /></label>
          </>}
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
    <main className="relative min-h-[calc(100svh-4rem)] overflow-hidden bg-[#17181e] px-4 py-8 text-[#f2f1f5] sm:py-12">
      <div aria-hidden="true" className="pointer-events-none absolute -left-24 top-12 h-72 w-72 rounded-full bg-[#7d5b85]/20 blur-3xl"/>
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 right-0 h-80 w-80 rounded-full bg-[#5865f2]/15 blur-3xl"/>
      <section className="relative mx-auto grid w-full max-w-5xl overflow-hidden rounded-[1.6rem] border border-white/10 bg-[#22232b] shadow-[0_30px_90px_rgba(0,0,0,.35)] lg:grid-cols-[.95fr_1.05fr]">
        <aside className="relative flex min-h-[260px] flex-col justify-between overflow-hidden border-b border-white/10 bg-[radial-gradient(circle_at_15%_20%,rgba(190,139,177,.25),transparent_42%),linear-gradient(145deg,#302a3b,#272630_60%,#34303d)] p-6 sm:p-9 lg:min-h-[640px] lg:border-b-0 lg:border-r">
          <div aria-hidden="true" className="absolute -right-8 top-12 select-none text-[13rem] leading-none text-white/[.035]">♡</div>
          <div className="relative flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl border border-white/15 bg-white/5 text-xl text-[#e4b9d1]">✧</span>
            <div><p className="text-[10px] font-bold uppercase tracking-[.22em] text-[#c5a9c5]">{accountFlow.eyebrow}</p><p className="mt-0.5 text-xs text-[#aaa7b5]">A space to be known, slowly.</p></div>
          </div>
          <div className="relative mt-8 max-w-md">
            <p className="text-xs font-bold uppercase tracking-[.2em] text-[#bda4c2]">A little place to belong</p>
            <h2 className="mt-4 font-serif text-4xl leading-[1.12] tracking-tight text-white sm:text-5xl">{accountFlow.storyHeading}</h2>
            <p className="mt-5 max-w-sm text-sm leading-7 text-[#c1beca]">{accountFlow.storyBody}</p>
            <p className="mt-8 font-serif text-lg italic text-[#d8b8d0]">{accountFlow.signoff}</p>
          </div>
          <div className="relative mt-10 grid grid-cols-3 gap-2 text-center">
            {([["01","Your profile"],["02","Your people"],["03","Your memories"]] as const).map(([number,label])=><div key={number} className="rounded-xl border border-white/10 bg-white/[.035] px-2 py-3"><span className="block text-[10px] font-bold tracking-widest text-[#c4a5c5]">{number}</span><span className="mt-1 block text-[11px] font-semibold text-[#c8c5d0]">{label}</span></div>)}
          </div>
        </aside>
        <div className="flex min-w-0 flex-col justify-center p-5 sm:p-9 lg:p-12">
          <div className="mb-6 flex items-center gap-2 text-xs font-semibold text-[#a9a6b4]"><span className="h-1.5 w-1.5 rounded-full bg-[#43b581]"/> A private account, made at your pace</div>
          <div className="[&_h1]:font-serif [&_h1]:text-3xl [&_h1]:leading-tight [&_h1]:text-white [&_p]:text-[#b8b6c3] [&_.auth-eyebrow]:mb-2 [&_.auth-eyebrow]:text-[10px] [&_.auth-eyebrow]:font-bold [&_.auth-eyebrow]:uppercase [&_.auth-eyebrow]:tracking-[.2em] [&_.auth-eyebrow]:text-[#bda4c2] [&_.auth-title]:mb-3 [&_.auth-intro]:mb-7 [&_.auth-intro]:text-sm [&_.auth-intro]:leading-6 [&_.auth-form]:space-y-4 [&_.auth-field]:block [&_.auth-field]:space-y-2 [&_.auth-field]:text-xs [&_.auth-field]:font-bold [&_.auth-field]:uppercase [&_.auth-field]:tracking-wider [&_.auth-field]:text-[#c8c6d0] [&_.auth-input]:mt-1 [&_.auth-input]:min-h-12 [&_.auth-input]:w-full [&_.auth-input]:rounded-xl [&_.auth-input]:border [&_.auth-input]:border-white/10 [&_.auth-input]:bg-[#181920] [&_.auth-input]:px-4 [&_.auth-input]:text-sm [&_.auth-input]:font-normal [&_.auth-input]:text-white [&_.auth-input]:outline-none [&_.auth-input]:transition [&_.auth-input]:focus:border-[#858bff] [&_.auth-input]:focus:ring-2 [&_.auth-input]:focus:ring-[#5865f2]/25 [&_.auth-submit]:mt-2 [&_.auth-submit]:inline-flex [&_.auth-submit]:min-h-12 [&_.auth-submit]:w-full [&_.auth-submit]:items-center [&_.auth-submit]:justify-center [&_.auth-submit]:rounded-xl [&_.auth-submit]:bg-[#5865f2] [&_.auth-submit]:px-5 [&_.auth-submit]:text-sm [&_.auth-submit]:font-bold [&_.auth-submit]:text-white [&_.auth-submit]:transition [&_.auth-submit]:hover:bg-[#4752c4] [&_.auth-submit]:disabled:opacity-50 [&_.auth-link]:mt-4 [&_.auth-link]:block [&_.auth-link]:text-left [&_.auth-link]:text-sm [&_.auth-link]:font-semibold [&_.auth-link]:text-[#b7b9ff] [&_.auth-link]:underline-offset-4 [&_.auth-link]:hover:underline [&_.auth-details]:mt-7 [&_.auth-details]:rounded-xl [&_.auth-details]:border [&_.auth-details]:border-white/10 [&_.auth-details]:bg-white/[.025] [&_.auth-details]:p-3 [&_.auth-details]:text-xs [&_.auth-details]:leading-5 [&_.auth-details]:text-[#a9a8b5] [&_.bubble-you]:rounded-xl [&_.bubble-you]:border [&_.bubble-you]:border-[#5865f2]/30 [&_.bubble-you]:bg-[#5865f2]/10 [&_.bubble-you]:p-4 [&_.bubble-you]:text-sm [&_.bubble-you]:leading-6">
            {children}
          </div>
          <p className="mt-8 text-center text-[11px] leading-5 text-[#777987]">Your profile starts private. You choose what becomes visible.</p>
        </div>
      </section>
    </main>
  );
}
