import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { bankQuery, interstitialsQuery, pickInterstitial, repliesQuery, settingsQuery, type Question, type Interstitial } from "@/lib/bank";
import { TypedReply } from "./TypedReply";
import { AnswerInput } from "./AnswerInput";
import type { Tables } from "@/integrations/supabase/types";

type Answer = Tables<"answers">;
type Kind = "romantic" | "friendship";

export function Conversation({ app, ch, q }: { app: Kind; ch: number; q: number }) {
  const { ready, userId, error } = useAuth();
  if (!ready) return <p className="font-hand text-mauve">Opening the little file…</p>;
  if (!userId) return <SignInFirst app={app} error={error} />;
  return <Inner app={app} ch={ch} q={q} userId={userId} />;
}

function SignInFirst({ app, error }: { app: Kind; error: string | null }) {
  return (
    <div className="paper mx-auto max-w-xl p-8 text-center">
      <div className="text-4xl">{app === "romantic" ? "💌" : "🍓"}</div>
      <h2 className="my-3 text-3xl">Before we start talking…</h2>
      <p className="text-muted-foreground">Sign in with your email so your answers are saved just for you, and you can pick up right where you left off on any device.</p>
      {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
      <Link to="/login" search={{ next: app }} className="mt-5 inline-block rounded-xl bg-primary px-5 py-2.5 font-bold text-primary-foreground">Sign in or create an account ♡</Link>
    </div>
  );
}

function Inner({ app, ch, q, userId }: { app: Kind; ch: number; q: number; userId: string }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const bank = useQuery(bankQuery(app, userId));
  const settings = useQuery(settingsQuery);
  const replies = useQuery(repliesQuery);
  const inter = useQuery(interstitialsQuery(userId));
  const answers = useQuery({
    queryKey: ["answers", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("answers").select("*").eq("user_id", userId);
      if (error) throw error;
      return new Map(data.map((a) => [a.question_id, a]));
    },
  });

  const chapters = useMemo(() => {
    const nosy = settings.data?.nosy_mode[app] ?? true;
    return (bank.data ?? [])
      .filter((c) => !c.hidden && (nosy || !c.is_nosy))
      .map((c) => ({ ...c, questions: c.questions.filter((x) => !x.hidden && !x.archived_at) }))
      .filter((c) => c.questions.length > 0);
  }, [bank.data, settings.data, app]);

  if (bank.error || settings.error || answers.error) return <p className="text-destructive">Something went wrong loading the questions. Please refresh the page.</p>;
  if (!bank.data || !settings.data || !answers.data || !replies.data || !inter.data) return <p className="font-hand text-mauve">Unfolding the pages…</p>;

  const ci = Math.min(Math.max(ch, 0), chapters.length - 1);
  const chapter = chapters[ci];
  if (!chapter) return <p>No questions are available yet.</p>;
  const qi = Math.min(Math.max(q, 0), chapter.questions.length - 1);
  const question = chapter.questions[qi];
  if (!question) return null;
  const meta = settings.data.apps?.[app];
  if (!meta) return <p role="alert" className="text-destructive">The application details aren't available right now. Please try again later.</p>;
  const total = chapters.reduce((n, c) => n + c.questions.length, 0);
  const done = chapters.reduce((n, c) => n + c.questions.filter((x) => answers.data.has(x.id)).length, 0);
  const go = (c: number, qq: number) => navigate({ to: app === "romantic" ? "/romantic" : "/friendship", search: { ch: c, q: qq } });
  const next = () => (qi < chapter.questions.length - 1 ? go(ci, qi + 1) : ci < chapters.length - 1 ? go(ci + 1, 0) : toast("That's the very last question ♡ You can revisit any chapter whenever you like."));
  const prev = () => (qi > 0 ? go(ci, qi - 1) : ci > 0 ? go(ci - 1, (chapters[ci - 1]?.questions.length ?? 1) - 1) : undefined);

  return (
    <div>
      <div className="eyebrow">{app === "romantic" ? "♡ A conversation about maybe-more" : "✿ A conversation about friendship"}</div>
      <h1 className="my-2 text-4xl md:text-5xl">{meta.title}</h1>
      <p className="max-w-2xl text-muted-foreground">{meta.intro}</p>
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="Chapters" className="flex gap-1 overflow-x-auto rounded-2xl border bg-peach/60 p-2 lg:sticky lg:top-4 lg:max-h-[85vh] lg:flex-col lg:overflow-y-auto">
          {chapters.map((c, i) => {
            const a = c.questions.filter((x) => answers.data.has(x.id)).length;
            return (
              <button key={c.id} onClick={() => go(i, 0)} aria-current={i === ci}
                className={`min-w-[150px] rounded-xl px-3 py-2 text-left text-xs lg:min-w-0 ${i === ci ? "bg-rosewater font-bold text-berry" : "text-muted-foreground hover:bg-card"}`}>
                <small className="block text-[9px] tracking-[.13em]">CHAPTER {c.number ?? i + 1} · {a}/{c.questions.length}{a === c.questions.length ? " ♡" : ""}</small>
                {c.title}
              </button>
            );
          })}
        </nav>
        <div className="paper p-5 md:p-9">
          <div className="flex justify-between text-[10px] uppercase tracking-widest text-muted-foreground">
            <span>Chapter {chapter.number ?? ci + 1} · Question {qi + 1} of {chapter.questions.length}</span>
            <span>{done} of {total} answered · {Math.round((done / Math.max(total, 1)) * 100)}%</span>
          </div>
          <h3 className="mt-1 text-2xl">{chapter.title}</h3>
          <p className="mb-2 text-sm text-muted-foreground">{chapter.intro || chapter.description}</p>
          <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-linear-to-r from-chart-1 to-chart-2" style={{ width: `${(done / Math.max(total, 1)) * 100}%` }} /></div>
          <QuestionCard key={question.id} app={app} question={question} chapterId={chapter.id} followUps={chapter.follow_up_prompts}
            answer={answers.data.get(question.id)} userId={userId}
            reply={replies.data.get(question.id)} settings={settings.data} interstitials={inter.data}
            answeredCount={done} chapterRemaining={chapter.questions.filter((x) => !answers.data.has(x.id) && x.id !== question.id).length}
            onSaved={() => qc.invalidateQueries({ queryKey: ["answers", userId] })} onNext={next} />
          <div className="mt-6 flex flex-wrap justify-between gap-2">
            <button className="rounded-xl border bg-card px-4 py-2 text-sm font-bold text-secondary-foreground disabled:opacity-40" onClick={prev} disabled={ci === 0 && qi === 0}>← Back a question</button>
            <button className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground" onClick={next}>
              {qi < chapter.questions.length - 1 ? "Next little question →" : ci < chapters.length - 1 ? "Next little chapter →" : "That's the last one ♡"}
            </button>
          </div>
          <p className="mt-3 font-hand text-sm text-muted-foreground">✿ Take your time. You can skip anything and come back whenever — every answer saves to your account.</p>
        </div>
      </div>
    </div>
  );
}

const STATUS_LABEL: Record<string, string> = { skipped: "You skipped this one.", later: "Saved for later ♡", undisclosed: "You'd prefer not to say — totally fine." };

function QuestionCard(props: {
  app: Kind; question: Question; chapterId: string; followUps: string[]; answer: Answer | undefined; userId: string;
  reply: Tables<"published_replies"> | undefined; settings: NonNullable<ReturnType<typeof useQuery<Awaited<ReturnType<typeof settingsQuery.queryFn & {}>>>>["data"]>;
  interstitials: Interstitial[]; answeredCount: number; chapterRemaining: number; onSaved: () => void; onNext: () => void;
}) {
  const { question, answer, reply, settings, userId } = props;
  const draftKey = `ltbu-draft-${userId}-${question.id}`;
  const [text, setText] = useState(answer?.answer ?? "");
  const [isPrivate, setPrivate] = useState(answer?.is_private ?? false);
  const [editing, setEditing] = useState(!answer);
  const [justSubmitted, setJustSubmitted] = useState(false);
  const [follow, setFollow] = useState(answer?.follow_up ?? "");
  const [inter, setInter] = useState<Interstitial | null>(null);

  useEffect(() => {
    if (!answer) {
      const d = localStorage.getItem(draftKey);
      if (d) setText(d);
    }
  }, [answer, draftKey]);

  const save = useMutation({
    mutationFn: async (v: { status: string; answer?: string; follow_up?: string }) => {
      const { error } = await supabase.from("answers").upsert(
        { user_id: userId, question_id: question.id, answer: v.answer ?? text, status: v.status, is_private: isPrivate, follow_up: v.follow_up ?? follow, updated_at: new Date().toISOString() },
        { onConflict: "user_id,question_id" },
      );
      if (error) throw error;
    },
    onError: (cause) => {
      console.error("[Answers] Saving an application response failed.", cause);
      toast.error("That didn't save — check your connection and try again. Your words are still here.");
    },
  });

  const submit = (status: string) => {
    if (status === "answered" && !text.trim()) { toast("Write a little something first, or skip this one ♡"); return; }
    save.mutate({ status, answer: status === "answered" ? text : "" }, {
      onSuccess: () => {
        localStorage.removeItem(draftKey);
        props.onSaved();
        setEditing(false);
        if (status === "answered") {
          setJustSubmitted(true);
          setInter(pickInterstitial(props.interstitials, { app: props.app, chapterId: props.chapterId, questionId: question.id, answeredCount: props.answeredCount + (answer ? 0 : 1), chapterDone: props.chapterRemaining === 0 }));
        } else { toast(STATUS_LABEL[status] ?? "Saved"); props.onNext(); }
      },
    });
  };

  const answered = answer && answer.status === "answered" && !editing;
  const replyText = reply?.body?.trim() ? reply.body : settings.missing_reply;
  const mode = reply && reply.reveal_mode !== "default" ? (reply.reveal_mode as "instant") : settings.reveal.mode;
  const prompt = reply?.follow_up_prompt || "And then, one more thing… anything you'd like to say back?";

  return (
    <div className="fade-in">
      {question.subsection && <div className="tape mb-2 text-sm">{question.subsection}</div>}
      <div className="bubble-me max-w-3xl">
        <span className="bubble-label text-mauve">Me asking · No. {question.position + 1}</span>
        <p className="m-0 font-serif text-2xl leading-snug text-berry">{question.text}</p>
        <div className="mt-2 flex gap-2 font-hand text-sm text-mauve">
          {question.required ? <span>✎ this one's important to me</span> : <span>optional — skip it if you'd like</span>}
          {question.sensitive && <span>· a little personal, share only what feels okay</span>}
        </div>
      </div>

      {(!answer || editing) && (
        <div className="mt-4">
          <label htmlFor={`answer-${question.id}`} className="ml-2 font-hand text-mauve">Your side of the conversation…</label>
          <AnswerInput question={question} inputId={`answer-${question.id}`} value={text} onChange={(v) => { setText(v); localStorage.setItem(draftKey, v); }} />
          <label className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
            <input type="checkbox" checked={isPrivate} onChange={(e) => setPrivate(e.target.checked)} /> Answer privately (only I'll ever read it — never shown anywhere else)
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            <button disabled={save.isPending} onClick={() => submit("answered")} className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">{save.isPending ? "Saving…" : "Send my answer ♡"}</button>
            <button disabled={save.isPending} onClick={() => submit("later")} className="rounded-xl border bg-card px-3 py-2 text-sm disabled:opacity-50">I'd rather answer later</button>
            <button disabled={save.isPending} onClick={() => submit("undisclosed")} className="rounded-xl border bg-card px-3 py-2 text-sm disabled:opacity-50">I'd prefer not to say</button>
            <button disabled={save.isPending} onClick={() => submit("skipped")} className="rounded-xl border bg-card px-3 py-2 text-sm disabled:opacity-50">Skip</button>
          </div>
          {answer && answer.status !== "answered" && <p className="mt-2 font-hand text-sm text-muted-foreground">{STATUS_LABEL[answer.status]}</p>}
        </div>
      )}

      {answered && (
        <div className="mt-5 space-y-4">
          <div className="ml-auto max-w-[85%] bubble-you fade-in"><span className="bubble-label">Your turn {answer.is_private ? "· private" : ""}</span>{answer.answer}</div>
          <button className="ml-auto block font-hand text-sm text-muted-foreground underline" onClick={() => setEditing(true)}>edit my answer</button>
          <TypedReply text={replyText} mode={justSubmitted ? mode : "instant"} charDelayMs={settings.reveal.charDelayMs} indicatorMs={settings.reveal.indicatorMs} />
          {inter && <div className="sticker mx-auto max-w-md text-center fade-in">{inter.body}</div>}
          <div className="ml-6 border-l-2 border-ring pl-4">
            <strong className="font-serif text-lg text-berry">{prompt}</strong>
            {props.followUps.length > 0 && <ul className="mt-1 list-disc pl-5 text-sm text-muted-foreground">{props.followUps.map((f) => <li key={f}>{f}</li>)}</ul>}
            <textarea value={follow} onChange={(e) => setFollow(e.target.value)} placeholder="Your reaction or follow-up…" className="mt-2 min-h-[70px] w-full rounded-2xl border bg-card p-3" />
            <button className="mt-1 rounded-xl border bg-card px-3 py-1.5 text-sm" onClick={() => save.mutate({ status: "answered", answer: answer.answer, follow_up: follow }, { onSuccess: () => { toast("Follow-up tucked away ♡"); props.onSaved(); } })}>Save my follow-up</button>
          </div>
        </div>
      )}
    </div>
  );
}
