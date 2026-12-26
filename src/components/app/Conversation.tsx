import { useEffect, useMemo, useState } from "react";
import { VoiceMessageComposer } from "@/components/keeps/VoiceMessageComposer";
import { VoiceAnswerPlayer } from "./VoiceAnswerPlayer";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { bankQuery, interstitialsQuery, pickInterstitial, repliesQuery, settingsQuery, DEFAULT_MODE_DESCRIPTIONS, type Question, type Interstitial } from "@/lib/bank";
import { TypedReply } from "./TypedReply";
import { isCompletionCheckpoint, isCompletedAnswerStatus } from "./conversation-state";
import { AnswerInput } from "./AnswerInput";
import { SaveFeedback } from "./SaveFeedback";
import { useUnsavedChangesWarning } from "./save-state";
import type { Tables } from "@/integrations/supabase/types";

type Answer = Tables<"answers">;
type Kind = "romantic" | "friendship";

export function Conversation({ app, ch, q, onNavigate }: { app: Kind; ch: number; q: number; onNavigate?: ((chapter: number, question: number) => void) | undefined }) {
  const { ready, userId, error } = useAuth();
  if (!ready) return <p className="font-hand text-mauve">Opening the little file…</p>;
  if (!userId) return <SignInFirst app={app} error={error} />;
  return <Inner app={app} ch={ch} q={q} userId={userId} onNavigate={onNavigate} />;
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

function Inner({ app, ch, q, userId, onNavigate }: { app: Kind; ch: number; q: number; userId: string; onNavigate?: ((chapter: number, question: number) => void) | undefined }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const bank = useQuery(bankQuery(app, userId));
  const settings = useQuery(settingsQuery);
  const replies = useQuery(repliesQuery);
  const inter = useQuery(interstitialsQuery(userId));
  const [nosyOverride, setNosyOverride] = useState<boolean | null>(null);
  const [hasStarted, setHasStarted] = useState<boolean | null>(null);
  useEffect(() => {
    const saved = localStorage.getItem(`ltbu-mode-${app}`);
    setNosyOverride(saved === "standard" ? false : saved === "nosy" ? true : null);
  }, [app]);
  useEffect(() => {
    setHasStarted(localStorage.getItem(`ltbu-quiz-started-${app}`) === "true");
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
  const isQuestionComplete = (questionId: string) => isCompletedAnswerStatus(answers.data.get(questionId)?.status);
  const done = chapters.reduce((n, c) => n + c.questions.filter((x) => isQuestionComplete(x.id)).length, 0);
  const go = (c: number, qq: number) => onNavigate ? onNavigate(c, qq) : navigate({ to: app === "romantic" ? "/romantic" : "/friendship", search: { ch: c, q: qq } });
  const next = () => (qi < chapter.questions.length - 1 ? go(ci, qi + 1) : ci < chapters.length - 1 ? go(ci + 1, 0) : toast("That's the very last question ♡ You can revisit any chapter whenever you like."));
  const prev = () => (qi > 0 ? go(ci, qi - 1) : ci > 0 ? go(ci - 1, (chapters[ci - 1]?.questions.length ?? 1) - 1) : undefined);
  const visibleQuestionIds = new Set(chapters.flatMap((item) => item.questions.map((question) => question.id)));
  const skipped = [...answers.data.values()].filter((item) => visibleQuestionIds.has(item.question_id) && item.status === "skipped").length;
  const unfinishedQuestions = chapters.flatMap((item, chapterIndex) => item.questions.map((question, questionIndex) => ({ chapterIndex, questionIndex, question }))).filter((item) => !isQuestionComplete(item.question.id));
  const nextUnfinished = unfinishedQuestions.find((item) => item.chapterIndex > ci || (item.chapterIndex === ci && item.questionIndex > qi)) ?? unfinishedQuestions[0];

  if (hasStarted === null && ch === 0 && q === 0) return <p className="font-hand text-mauve">Preparing your little introduction…</p>;
  if (hasStarted === false && ch === 0 && q === 0) {
    return (
      <div className="conversation-page">
        <nav className="conversation-switcher" aria-label="Choose a conversation"><Link to="/romantic" search={{ch:0,q:0}} aria-current={app==="romantic"?"page":undefined} className={app==="romantic"?"is-active":""}>♡ Maybe-more</Link><Link to="/friendship" search={{ch:0,q:0}} aria-current={app==="friendship"?"page":undefined} className={app==="friendship"?"is-active":""}>✿ Friends first</Link></nav>
        <article className="paper mx-auto max-w-3xl overflow-hidden rounded-[2rem] border border-rose-200/70 p-6 shadow-sm md:p-10">
          <div className="mb-5 flex items-center justify-between gap-4"><span className="eyebrow">A LITTLE NOTE BEFORE WE BEGIN</span><span className="font-serif text-4xl text-primary/70" aria-hidden="true">{app === "romantic" ? "♡" : "✿"}</span></div>
          <h1 className="font-serif text-3xl md:text-4xl">{meta.title}</h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-muted-foreground">{meta.intro}</p>
          <section className="mt-7 rounded-2xl border border-rose-100 bg-rose-50/60 p-5">
            <h2 className="font-serif text-xl">How this little conversation works</h2>
            <ul className="mt-3 grid gap-3 text-sm leading-6 text-foreground/85 sm:grid-cols-2">
              <li><b>♡ One question at a time.</b><br/>Take each chapter at your own pace. There is no timer and no perfect answer.</li>
              <li><b>✿ Your answers save as you go.</b><br/>You can leave and come back later, or edit an answer whenever you want.</li>
              <li><b>↺ Skipping is allowed.</b><br/>Skip anything you aren't ready to answer and revisit it when you feel comfortable.</li>
              <li><b>✉ Replies are part of the experience.</b><br/>The Keeper's responses are waiting alongside the questions, so it feels like a conversation.</li>
            </ul>
          </section>
          <section className="mt-5 rounded-2xl border border-violet-100 bg-violet-50/60 p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div><span className="eyebrow">CHOOSE YOUR COMFORT LEVEL</span><h2 className="mt-1 font-serif text-xl">{nosyEnabled ? "Nosy Mode · the full conversation" : "Standard Mode · a gentler introduction"}</h2><p className="mt-1 text-sm leading-6 text-muted-foreground">{modeDescriptions[app]?.[nosyEnabled ? "nosy" : "standard"] ?? DEFAULT_MODE_DESCRIPTIONS[app][nosyEnabled ? "nosy" : "standard"]}</p></div>
              <button type="button" className="question-nav-secondary shrink-0" onClick={() => { const next = !nosyEnabled; setNosyOverride(next); localStorage.setItem(`ltbu-mode-${app}`, next ? "nosy" : "standard"); }}>{nosyEnabled ? "Switch to Standard" : "Enable Nosy Mode"} ♡</button>
            </div>
          </section>
          <div className="mt-5 rounded-xl bg-secondary/55 p-4 text-sm leading-6"><b>A couple of things to know:</b> There are {total} questions across {chapters.length} chapters in this mode. You can answer in your own words, take breaks, and keep anything you share private using the controls on individual answers. {settings.data.disclaimer ? <span>{settings.data.disclaimer}</span> : null}</div>
          <div className="mt-7 flex flex-wrap items-center justify-between gap-3"><span className="text-xs text-muted-foreground">No rush. You're allowed to be wonderfully thorough. ♡</span><button className="question-nav-primary" onClick={() => { localStorage.setItem(`ltbu-quiz-started-${app}`, "true"); setHasStarted(true); }}>I'm ready — let's begin ↗</button></div>
        </article>
      </div>
    );
  }

  if (isCompletionCheckpoint({ completed: done, total, chapterIndex: ci, chapterCount: chapters.length, questionIndex: qi, questionCount: chapter.questions.length })) {
    return (
      <div className="conversation-page">
        <article className="paper mx-auto max-w-2xl space-y-4 p-7 text-center md:p-10">
          <div className="text-5xl" aria-hidden="true">{app === "romantic" ? "💌" : "🍓"}</div>
          <span className="eyebrow">A LITTLE MILESTONE</span>
          <h1 className="text-3xl md:text-4xl">You made it through every little question. ♡</h1>
          <p className="mx-auto max-w-lg text-muted-foreground">Your progress is saved to your account. You can come back to read, change or add to any answer whenever you like.</p>
          <div className="rounded-xl bg-muted p-4 text-sm">
            <b>{done} of {total}</b> questions completed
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
      <nav className="conversation-switcher" aria-label="Choose a conversation"><Link to="/romantic" search={{ch:0,q:0}} aria-current={app==="romantic"?"page":undefined} className={app==="romantic"?"is-active":""}>♡ Maybe-more</Link><Link to="/friendship" search={{ch:0,q:0}} aria-current={app==="friendship"?"page":undefined} className={app==="friendship"?"is-active":""}>✿ Friends first</Link></nav>
      <div className="eyebrow">{app === "romantic" ? "♡ A conversation about maybe-more" : "✿ A conversation about friendship"}</div>
      <section className="paper mb-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between" aria-label="Conversation mode">
        <div><span className="eyebrow">{nosyEnabled ? "FULL CONVERSATION · NOSY MODE" : "GENTLE INTRODUCTION · STANDARD MODE"}</span><p className="mt-1 text-sm text-muted-foreground">{modeDescriptions[app]?.[nosyEnabled ? "nosy" : "standard"] ?? DEFAULT_MODE_DESCRIPTIONS[app][nosyEnabled ? "nosy" : "standard"]}</p></div>
        <button type="button" className="question-nav-secondary shrink-0" onClick={() => { const next = !nosyEnabled; setNosyOverride(next); localStorage.setItem(`ltbu-mode-${app}`, next ? "nosy" : "standard"); if (onNavigate) onNavigate(0, 0); else navigate({ to: app === "romantic" ? "/romantic" : "/friendship", search: { ch: 0, q: 0 } }); }} aria-pressed={nosyEnabled}>{nosyEnabled ? "Switch to Standard Mode" : "Enable Nosy Mode"} ♡</button>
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
              const count = item.questions.filter((x) => isQuestionComplete(x.id)).length;
              return <option key={item.id} value={index}>Chapter {item.number ?? index + 1} · {item.title} · {count}/{item.questions.length}</option>;
            })}
          </select>
          <div className="conversation-progress-copy">
            <span>{done} of {total} questions completed</span>
            <span>{Math.round((done / Math.max(total, 1)) * 100)}%</span>
          </div>
          <div className="conversation-progress-track" role="progressbar" aria-label="Conversation progress" aria-valuenow={done} aria-valuemin={0} aria-valuemax={total}>
            <span style={{ width: `${(done / Math.max(total, 1)) * 100}%` }} />
          </div>
          {nextUnfinished && <button type="button" className="question-nav-secondary mt-3" onClick={() => go(nextUnfinished.chapterIndex, nextUnfinished.questionIndex)}>Jump to an unfinished question · {unfinishedQuestions.length} left</button>}
        </div>
      </header>
      <article className="paper question-workspace">
        <div className="question-chapter-heading">
          <div>
            <span>CHAPTER {chapter.number ?? ci + 1} · QUESTION {qi + 1} OF {chapter.questions.length}</span>
            <h2>{chapter.title}</h2>
          </div>
          <span className="question-progress-note">{chapter.questions.filter((x) => isQuestionComplete(x.id)).length}/{chapter.questions.length} completed in this chapter</span>
        </div>
        {(chapter.intro || chapter.description) && <p className="question-chapter-intro">{chapter.intro || chapter.description}</p>}
        <QuestionCard key={question.id} app={app} question={question} chapterId={chapter.id} followUps={chapter.follow_up_prompts}
          answer={answers.data.get(question.id)} userId={userId}
          reply={replies.data.get(question.id)} settings={settings.data} interstitials={inter.data}
          answeredCount={done} chapterRemaining={chapter.questions.filter((x) => !isQuestionComplete(x.id) && x.id !== question.id).length}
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
  const [voicePath, setVoicePath] = useState<string | null>(answer?.voice_path ?? null);
  const [removedVoicePath, setRemovedVoicePath] = useState<string | null>(null);
  const [voiceDuration, setVoiceDuration] = useState(answer?.voice_duration_ms ?? 0);
  const [voiceColor, setVoiceColor] = useState(answer?.voice_color ?? settings.studio_design?.voiceMessageStyle?.bubbleColor ?? "#f7dce8");
  const [voiceAccent, setVoiceAccent] = useState(answer?.voice_accent ?? settings.studio_design?.voiceMessageStyle?.accentColor ?? "#b85c83");
  const [voiceDecoration, setVoiceDecoration] = useState(answer?.voice_decoration ?? "♡");
  useUnsavedChangesWarning(hasUnsavedChanges);

  useEffect(() => {
    setVoicePath(answer?.voice_path ?? null);
    setRemovedVoicePath(null);
    setVoiceDuration(answer?.voice_duration_ms ?? 0);
    setVoiceColor(answer?.voice_color ?? "#f7dce8");
    setVoiceAccent(answer?.voice_accent ?? "#b85c83");
    setVoiceDecoration(answer?.voice_decoration ?? "♡");
  }, [answer]);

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
        { user_id: userId, question_id: question.id, answer: v.answer ?? text, status: v.status, is_private: v.is_private, follow_up: v.follow_up ?? follow, voice_path: voicePath, voice_duration_ms: voiceDuration || null, voice_color: voiceColor, voice_accent: voiceAccent, voice_decoration: voiceDecoration, updated_at: new Date().toISOString() },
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
    if (status === "answered" && !text.trim() && !voicePath) { toast("Write a little something or leave a voice message first ♡"); return; }
    save.mutate({ status, answer: status === "answered" ? text : "", follow_up: follow, is_private: isPrivate }, {
    onSuccess: async (saved, variables) => {
      if (removedVoicePath) await supabase.storage.from("little-things-personal-voice").remove([removedVoicePath]);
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
          <div className="mt-4 rounded-2xl border border-dashed border-berry/30 bg-rose-50/40 p-3 sm:p-4">
            <p className="mb-2 font-hand text-base text-mauve">Or say it out loud… 🎙️</p>
            {voicePath ? <div className="space-y-3"><VoiceAnswerPlayer path={voicePath} durationMs={voiceDuration} background={voiceColor} accent={voiceAccent} decoration={voiceDecoration} playerStyle={settings.studio_design?.voiceMessageStyle?.playerStyle ?? "waveform"} maxWidth={settings.studio_design?.voiceMessageStyle?.maxWidth ?? 720} /><div className="flex flex-wrap items-center gap-2"><button type="button" className="rounded-full border px-3 py-1.5 text-xs" onClick={() => { setRemovedVoicePath(voicePath); setVoicePath(null); setVoiceDuration(0); setHasUnsavedChanges(true); }}>Remove voice message</button><span className="text-xs text-muted-foreground">You can record a new one after removing this.</span></div></div> : <VoiceMessageComposer key={`${question.id}-${voicePath ?? "new"}`} connectionId="" userId={userId} personal onUploaded={(path, duration) => { setVoicePath(path); setVoiceDuration(duration); setHasUnsavedChanges(true); }} />}
            {voicePath && <div className="mt-3 space-y-2"><p className="text-xs font-semibold text-mauve">Make this voice bubble yours</p><div className="flex flex-wrap items-center gap-3"><label className="flex items-center gap-2 text-xs">Bubble <input aria-label="Voice bubble color" type="color" value={voiceColor} onChange={(e) => { setVoiceColor(e.target.value); setHasUnsavedChanges(true); }} className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent" /></label><label className="flex items-center gap-2 text-xs">Waveform <input aria-label="Voice waveform color" type="color" value={voiceAccent} onChange={(e) => { setVoiceAccent(e.target.value); setHasUnsavedChanges(true); }} className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent" /></label><label className="flex items-center gap-2 text-xs">Decoration <select aria-label="Voice message decoration" value={voiceDecoration} onChange={(e) => { setVoiceDecoration(e.target.value); setHasUnsavedChanges(true); }} className="rounded-lg border bg-card px-2 py-1"><option>♡</option><option>✿</option><option>✦</option><option>★</option><option>🦋</option><option>🍓</option><option>🌷</option><option>✨</option></select></label></div></div>}
          </div>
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
          <div className="ml-auto max-w-[85%] bubble-you fade-in"><span className="bubble-label">Your turn {answer.is_private ? "· private" : ""}</span>{answer.answer}{answer.voice_path && <div className="mt-3"><VoiceAnswerPlayer path={answer.voice_path} durationMs={answer.voice_duration_ms ?? 0} background={answer.voice_color ?? settings.studio_design?.voiceMessageStyle?.bubbleColor ?? "#f7dce8"} accent={answer.voice_accent ?? settings.studio_design?.voiceMessageStyle?.accentColor ?? "#b85c83"} decoration={answer.voice_decoration ?? "♡"} playerStyle={settings.studio_design?.voiceMessageStyle?.playerStyle ?? "waveform"} maxWidth={settings.studio_design?.voiceMessageStyle?.maxWidth ?? 720} /></div>}</div>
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
