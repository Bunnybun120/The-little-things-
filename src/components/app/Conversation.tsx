import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { bankQuery, interstitialsQuery, pickInterstitial, repliesQuery, settingsQuery, DEFAULT_MODE_DESCRIPTIONS, type Question, type Interstitial } from "@/lib/bank";
import { TypedReply } from "./TypedReply";
import { isCompletionCheckpoint } from "./conversation-state";
import { AnswerInput } from "./AnswerInput";
import { SaveFeedback } from "./SaveFeedback";
import { useUnsavedChangesWarning } from "./save-state";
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
  const [nosyOverride, setNosyOverride] = useState<boolean | null>(null);
  useEffect(() => {
    const saved = localStorage.getItem(`ltbu-mode-${app}`);
    setNosyOverride(saved === "standard" ? false : saved === "nosy" ? true : null);
  }, [app]);
  const globalNosy = settings.data?.nosy_mode[app] ?? true;
  const nosyEnabled = nosyOverride ?? globalNosy;
  const modeDescriptions = settings.data?.mode_descriptions ?? DEFAULT_MODE_DESCRIPTIONS;
  const answers = useQuery({
    queryKey: ["answers", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("answers").select("*").eq("user_id", userId);
      if (error) throw error;
      return new Map(data.map((a) => [a.question_id, a]));
    },
  });

  const chapters = useMemo(() => {
    return (bank.data ?? [])
      .filter((c) => !c.hidden && (nosyEnabled || !c.is_nosy))
      .map((c) => ({ ...c, questions: c.questions.filter((x) => !x.hidden && !x.archived_at) }))
      .filter((c) => c.questions.length > 0);
  }, [bank.data, nosyEnabled]);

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
  const skipped = [...answers.data.values()].filter((item) => item.status === "skipped").length;

  if (isCompletionCheckpoint({ completed: done, total, chapterIndex: ci, chapterCount: chapters.length, questionIndex: qi, questionCount: chapter.questions.length })) {
    return (
      <div className="conversation-page">
        <article className="paper mx-auto max-w-2xl space-y-4 p-7 text-center md:p-10">
          <div className="text-5xl" aria-hidden="true">{app === "romantic" ? "💌" : "🍓"}</div>
          <span className="eyebrow">A LITTLE MILESTONE</span>
          <h1 className="text-3xl md:text-4xl">You made it through every little question. ♡</h1>
          <p className="mx-auto max-w-lg text-muted-foreground">Your progress is saved to your account. You can come back to read, change or add to any answer whenever you like.</p>
          <div className="rounded-xl bg-muted p-4 text-sm">
            <b>{done} of {total}</b> questions have a saved response
            {skipped > 0 && <p className="mt-1 text-muted-foreground">{skipped} marked to skip for now. You can still revisit them.</p>}
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <button className="question-nav-primary" onClick={() => go(0, 0)}>Revisit the conversation</button>
            <Link to="/" className="question-nav-secondary">Back to the front porch</Link>
          </div>
        </article>
      </div>
    );
  }

  return (
    <div className="conversation-page">
      <div className="eyebrow">{app === "romantic" ? "♡ A conversation about maybe-more" : "✿ A conversation about friendship"}</div>
      <section className="paper mb-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between" aria-label="Conversation mode">
        <div><span className="eyebrow">{nosyEnabled ? "FULL CONVERSATION · NOSY MODE" : "GENTLE INTRODUCTION · STANDARD MODE"}</span><p className="mt-1 text-sm text-muted-foreground">{modeDescriptions[app]?.[nosyEnabled ? "nosy" : "standard"] ?? DEFAULT_MODE_DESCRIPTIONS[app][nosyEnabled ? "nosy" : "standard"]}</p></div>
        <button type="button" className="question-nav-secondary shrink-0" onClick={() => { const next = !nosyEnabled; setNosyOverride(next); localStorage.setItem(`ltbu-mode-${app}`, next ? "nosy" : "standard"); navigate({ to: app === "romantic" ? "/romantic" : "/friendship", search: { ch: 0, q: 0 } }); }} aria-pressed={nosyEnabled}>{nosyEnabled ? "Switch to Standard Mode" : "Enable Nosy Mode"} ♡</button>
      </section>
      <header className="conversation-heading">
        <div>
          <h1>{meta.title}</h1>
          <p>{meta.intro}</p>
        </div>
        <div className="conversation-progress">
          <label htmlFor="chapter-picker">Your place in the conversation</label>
          <select id="chapter-picker" value={ci} onChange={(event) => go(Number(event.target.value), 0)}>
            {chapters.map((item, index) => {
              const count = item.questions.filter((x) => answers.data.has(x.id)).length;
              return <option key={item.id} value={index}>Chapter {item.number ?? index + 1} · {item.title} · {count}/{item.questions.length}</option>;
            })}
          </select>
          <div className="conversation-progress-copy">
            <span>{done} of {total} questions answered</span>
            <span>{Math.round((done / Math.max(total, 1)) * 100)}%</span>
          </div>
          <div className="conversation-progress-track" role="progressbar" aria-label="Conversation progress" aria-valuenow={done} aria-valuemin={0} aria-valuemax={total}>
            <span style={{ width: `${(done / Math.max(total, 1)) * 100}%` }} />
          </div>
        </div>
      </header>
      <article className="paper question-workspace">
        <div className="question-chapter-heading">
          <div>
            <span>CHAPTER {chapter.number ?? ci + 1} · QUESTION {qi + 1} OF {chapter.questions.length}</span>
            <h2>{chapter.title}</h2>
          </div>
          <span className="question-progress-note">{chapter.questions.filter((x) => answers.data.has(x.id)).length}/{chapter.questions.length} in this chapter</span>
        </div>
        {(chapter.intro || chapter.description) && <p className="question-chapter-intro">{chapter.intro || chapter.description}</p>}
        <QuestionCard key={question.id} app={app} question={question} chapterId={chapter.id} followUps={chapter.follow_up_prompts}
          answer={answers.data.get(question.id)} userId={userId}
          reply={replies.data.get(question.id)} settings={settings.data} interstitials={inter.data}
          answeredCount={done} chapterRemaining={chapter.questions.filter((x) => !answers.data.has(x.id) && x.id !== question.id).length}
          onSaved={() => qc.invalidateQueries({ queryKey: ["answers", userId] })} onNext={next} />
        <div className="question-navigation">
          <button className="question-nav-secondary" onClick={prev} disabled={ci === 0 && qi === 0}>← Back a question</button>
          <button className="question-nav-primary" onClick={next}>
            {qi < chapter.questions.length - 1 ? "Next little question →" : ci < chapters.length - 1 ? "Next little chapter →" : "That's the last one ♡"}
          </button>
        </div>
        <p className="question-note">✿ Take your time. You can skip anything and come back whenever — every answer saves to your account.</p>
      </article>
    </div>
  );
}

const STATUS_LABEL: Record<string, string> = { skipped: "You skipped this one.", later: "Saved for later ♡", undisclosed: "You'd prefer not to say — totally fine." };

function QuestionCard(props: {
  app: Kind; question: Question; chapterId: string; followUps: string[]; answer: Answer | undefined; userId: string;
  reply: Tables<"published_replies"> | undefined; settings: NonNullable<ReturnType<typeof useQuery<Awaited<ReturnType<typeof settingsQuery.queryFn & {}>>>>["data"]>;
  interstitials: Interstitial[]; answeredCount: number; chapterRemaining: number; onSaved: () => Promise<void>; onNext: () => void;
}) {
  const { question, answer, reply, settings, userId } = props;
  const draftKey = `ltbu-draft-${userId}-${question.id}`;
  const privateDraftKey = `${draftKey}-private`;
  const followDraftKey = `${draftKey}-follow-up`;
  const [text, setText] = useState(answer?.answer ?? "");
  const [isPrivate, setPrivate] = useState(answer?.is_private ?? false);
  const [editing, setEditing] = useState(!answer);
  const [justSubmitted, setJustSubmitted] = useState(false);
  const [follow, setFollow] = useState(answer?.follow_up ?? "");
  const [inter, setInter] = useState<Interstitial | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(answer?.updated_at ?? null);
  useUnsavedChangesWarning(hasUnsavedChanges);

  useEffect(() => {
    const d = localStorage.getItem(draftKey);
    const privateDraft = localStorage.getItem(privateDraftKey);
    const followDraft = localStorage.getItem(followDraftKey);
    if (d !== null) setText(d);
    if (privateDraft !== null) setPrivate(privateDraft === "true");
    if (followDraft !== null) setFollow(followDraft);
    if (d !== null || privateDraft !== null || followDraft !== null) setHasUnsavedChanges(true);
  }, [answer, draftKey, followDraftKey, privateDraftKey]);

  const save = useMutation({
    mutationFn: async (v: { status: string; answer?: string; follow_up?: string; is_private: boolean }) => {
      const { data, error } = await supabase.from("answers").upsert(
        { user_id: userId, question_id: question.id, answer: v.answer ?? text, status: v.status, is_private: v.is_private, follow_up: v.follow_up ?? follow, updated_at: new Date().toISOString() },
        { onConflict: "user_id,question_id" },
      ).select("id,updated_at").single();
      if (error) throw error;
      if (!data) throw new Error("The answer could not be confirmed as saved.");
      return data;
    },
    onError: (cause) => {
      console.error("[Answers] Saving an application response failed.", cause);
      toast.error("That didn't save — check your connection and try again. Your words are still here.");
    },
  });

  const submit = (status: string) => {
    if (status === "answered" && !text.trim()) { toast("Write a little something first, or skip this one ♡"); return; }
    save.mutate({ status, answer: status === "answered" ? text : "", follow_up: follow, is_private: isPrivate }, {
    onSuccess: async (saved, variables) => {
      await props.onSaved();
      if (localStorage.getItem(draftKey) === variables.answer) localStorage.removeItem(draftKey);
      if (localStorage.getItem(privateDraftKey) === String(variables.is_private)) localStorage.removeItem(privateDraftKey);
      if (localStorage.getItem(followDraftKey) === variables.follow_up) localStorage.removeItem(followDraftKey);
      const hasLocalDraft = [draftKey, privateDraftKey, followDraftKey].some((key) => localStorage.getItem(key) !== null);
      setLastSavedAt(saved.updated_at);
      setHasUnsavedChanges(hasLocalDraft);
      setEditing(hasLocalDraft);
        if (status === "answered") {
          setJustSubmitted(true);
          setInter(pickInterstitial(props.interstitials, { app: props.app, chapterId: props.chapterId, questionId: question.id, answeredCount: props.answeredCount + (answer ? 0 : 1), chapterDone: props.chapterRemaining === 0 }));
        } else { toast(STATUS_LABEL[status] ?? "Saved"); props.onNext(); }
      },
    });
  };

  const answered = answer && answer.status === "answered" && !editing;
  const replyText = reply?.body?.trim() ? reply.body : settings.missing_reply;
  const mode = reply && reply.reveal_mode !== "default" ? (reply.reveal_mode as import("@/lib/bank").RevealMode) : settings.reveal.mode;
  const prompt = reply?.follow_up_prompt || "And then, one more thing… anything you'd like to say back?";

  return (
    <div className="fade-in">
      {question.subsection && <div className="tape mb-2 text-sm">{question.subsection}</div>}
      <div className="bubble-me question-prompt">
        <span className="bubble-label text-mauve">Me asking · No. {question.position + 1}</span>
        <p className="question-prompt-text">{question.text}</p>
        <div className="mt-2 flex gap-2 font-hand text-sm text-mauve">
          {question.required ? <span>✎ this one's important to me</span> : <span>optional — skip it if you'd like</span>}
          {question.sensitive && <span>· a little personal, share only what feels okay</span>}
        </div>
      </div>

      {(!answer || editing) && (
        <div className="answer-editor">
          <label htmlFor={`answer-${question.id}`} className="ml-2 font-hand text-mauve">Your side of the conversation…</label>
          <AnswerInput question={question} inputId={`answer-${question.id}`} value={text} onChange={(v) => { setText(v); setHasUnsavedChanges(true); localStorage.setItem(draftKey, v); }} />
          <label className="answer-private">
            <input type="checkbox" checked={isPrivate} onChange={(e) => { setPrivate(e.target.checked); localStorage.setItem(privateDraftKey, String(e.target.checked)); setHasUnsavedChanges(true); }} /> Answer privately (only I'll ever read it — never shown anywhere else)
          </label>
          <div className="question-actions">
            <button disabled={save.isPending} onClick={() => submit("answered")} className="question-send">{save.isPending ? "Saving…" : "Send my answer ♡"}</button>
            <button disabled={save.isPending} onClick={() => submit("later")}>I'd rather answer later</button>
            <button disabled={save.isPending} onClick={() => submit("undisclosed")}>I'd prefer not to say</button>
            <button disabled={save.isPending} onClick={() => submit("skipped")}>Skip</button>
          </div>
          <SaveFeedback status={save.isPending ? "saving" : save.isError ? "error" : hasUnsavedChanges ? "unsaved" : save.isSuccess ? "saved" : "idle"} lastSavedAt={lastSavedAt} error={save.error?.message} />
          {answer && answer.status !== "answered" && <p className="mt-2 font-hand text-sm text-muted-foreground">{STATUS_LABEL[answer.status]}</p>}
        </div>
      )}

      {answered && (
        <div className="mt-5 space-y-4">
          <div className="ml-auto max-w-[85%] bubble-you fade-in"><span className="bubble-label">Your turn {answer.is_private ? "· private" : ""}</span>{answer.answer}</div>
          <button className="ml-auto block font-hand text-sm text-muted-foreground underline" onClick={() => setEditing(true)}>edit my answer</button>
          <TypedReply text={replyText} {...(settings.studio_design?.replyBubbles?.[props.app] ? { background: settings.studio_design.replyBubbles[props.app] } : {})} mode={justSubmitted && settings.studio_design?.animationSettings?.reveal !== false ? mode : "instant"} charDelayMs={Math.max(5, settings.reveal.charDelayMs * 100 / Math.max(50, settings.studio_design?.animationSettings?.speed ?? 100))} indicatorMs={Math.round(settings.reveal.indicatorMs * 100 / Math.max(50, settings.studio_design?.animationSettings?.speed ?? 100))} motionDurationMs={Math.round((mode === "pop" ? 620 : 720) * 100 / Math.max(50, settings.studio_design?.animationSettings?.speed ?? 100))} paragraphDelayMs={Math.round(900 * 100 / Math.max(50, settings.studio_design?.animationSettings?.speed ?? 100))} />
          {inter && <div className="sticker mx-auto max-w-md text-center fade-in">{inter.body}</div>}
          <div className="answer-follow-up">
            <strong className="font-serif text-lg text-berry">{prompt}</strong>
            {props.followUps.length > 0 && <ul className="mt-1 list-disc pl-5 text-sm text-muted-foreground">{props.followUps.map((f) => <li key={f}>{f}</li>)}</ul>}
            <textarea value={follow} onChange={(e) => { setFollow(e.target.value); localStorage.setItem(followDraftKey, e.target.value); setHasUnsavedChanges(true); }} placeholder="Your reaction or follow-up…" />
            <button disabled={save.isPending} onClick={() => save.mutate({ status: "answered", answer: answer.answer, follow_up: follow, is_private: answer.is_private }, { onSuccess: async (saved, variables) => {
              await props.onSaved();
              if (localStorage.getItem(followDraftKey) === variables.follow_up) localStorage.removeItem(followDraftKey);
              const hasLocalDraft = [draftKey, privateDraftKey, followDraftKey].some((key) => localStorage.getItem(key) !== null);
              setLastSavedAt(saved.updated_at);
              setHasUnsavedChanges(hasLocalDraft);
              toast("Follow-up tucked away ♡");
            } })}>{save.isPending ? "Saving…" : "Save my follow-up"}</button>
            <SaveFeedback status={save.isPending ? "saving" : save.isError ? "error" : hasUnsavedChanges ? "unsaved" : save.isSuccess ? "saved" : "idle"} lastSavedAt={lastSavedAt} error={save.error?.message} />
          </div>
        </div>
      )}
    </div>
  );
}
