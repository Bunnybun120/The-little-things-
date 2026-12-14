import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/login")({
  validateSearch: z.object({ next: z.string().optional() }),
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
  const { next } = Route.useSearch();
  const { userId } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);

  useEffect(() => {
    if (!userId) return;
    if (next === "romantic") navigate({ to: "/romantic", search: { ch: 0, q: 0 } });
    else if (next === "friendship") navigate({ to: "/friendship", search: { ch: 0, q: 0 } });
    else navigate({ to: "/" });
  }, [userId, next, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = mode === "in"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
    setBusy(false);
    if (res.error) { toast.error(res.error.message); return; }
    if (mode === "up" && !res.data.session) setCheckEmail(true);
  };

  const google = async () => {
    const r = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.origin } });
    if (r.error) toast.error("Google sign-in didn't work. Please try again.");
  };

  return (
    <div className="paper mx-auto max-w-md p-8">
      <div className="eyebrow">A tiny key for your little file</div>
      <h1 className="my-2 text-4xl">{mode === "in" ? "Welcome back ♡" : "Let's make you a key"}</h1>
      <p className="text-sm text-muted-foreground">Your answers are saved to your own account, so you can return on any device. Only you and I can ever read them.</p>
      <button onClick={google} className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#747775] bg-[#FFFFFF] px-3 py-2.5 text-sm font-medium text-[#1F1F1F]">
        <G /> Continue with Google
      </button>
      <div className="my-4 text-center font-hand text-mauve">— or with email —</div>
      {checkEmail ? (
        <p className="bubble-you">Check your inbox for a confirmation link, then come right back. ♡</p>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <label className="block text-sm">Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-xl border bg-card p-2.5" /></label>
          <label className="block text-sm">Password<input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full rounded-xl border bg-card p-2.5" /></label>
          <button disabled={busy} className="w-full rounded-xl bg-primary py-2.5 font-bold text-primary-foreground">{busy ? "One moment…" : mode === "in" ? "Sign in" : "Create my account"}</button>
        </form>
      )}
      <button className="mt-3 w-full text-sm text-muted-foreground underline" onClick={() => setMode(mode === "in" ? "up" : "in")}>
        {mode === "in" ? "New here? Create an account" : "Already have an account? Sign in"}
      </button>
      <details className="mt-5 text-xs text-muted-foreground">
        <summary className="cursor-pointer font-hand text-sm">What's stored, and who can see it?</summary>
        <p className="mt-2">Your email, and the answers, follow-ups and skip choices you send. Each respondent can only see their own answers. The owner of this site can read everyone's answers in a private desk and can delete a respondent's record on request. Nothing is shared publicly.</p>
      </details>
    </div>
  );
}
