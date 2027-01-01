import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Eye, EyeOff, Search, Sparkles } from "lucide-react";
import { DEFAULT_MODE_DESCRIPTIONS, repliesQuery, settingsQuery, type AppKind, type RevealMode } from "@/lib/bank";
import { TypedReply } from "@/components/app/TypedReply";
import { ownerBankQuery, draftsQuery, APP_LABEL, btn } from "./shared";

type PreviewApp = Exclude<AppKind, "jar">;

export function ResponsePreview() {
  const bank = useQuery(ownerBankQuery);
  const replies = useQuery(repliesQuery);
  const drafts = useQuery(draftsQuery);
  const settings = useQuery(settingsQuery);
  const [app, setApp] = useState<PreviewApp>("romantic");
  const [mode, setMode] = useState<"standard" | "nosy">("standard");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reveal, setReveal] = useState<RevealMode>("instant");
  const [showDrafts, setShowDrafts] = useState(true);

  const chapters = useMemo(() => (bank.data?.[app] ?? [])
    .filter((chapter) => !chapter.hidden && (mode === "nosy" || !chapter.is_nosy))
    .map((chapter) => ({ ...chapter, questions: chapter.questions.filter((question) => !question.hidden && !question.archived_at) }))
    .filter((chapter) => chapter.questions.length > 0), [bank.data, app, mode]);

  const items = useMemo(() => chapters.flatMap((chapter) => chapter.questions.map((question) => {
    const published = replies.data?.get(question.id);
    const draft = drafts.data?.get(question.id);
    const previewDraft = showDrafts && draft && (draft.body.trim() || draft.follow_up_prompt.trim());
    return { question, chapter, reply: previewDraft ? draft : published, isDraft: Boolean(previewDraft), published: Boolean(published) };
  })).filter((item) => !search.trim() || (item.question.text + " " + item.chapter.title + " " + (item.reply?.body ?? "")).toLowerCase().includes(search.trim().toLowerCase())), [chapters, replies.data, drafts.data, search, showDrafts]);

  const selected = items.find((item) => item.question.id === selectedId) ?? items[0] ?? null;
  const bubble = settings.data?.studio_design?.replyBubbles?.[app];
  const revealSettings = settings.data?.reveal ?? { mode: "typing" as RevealMode, charDelayMs: 22, indicatorMs: 1200 };
  const descriptions = settings.data?.mode_descriptions ?? DEFAULT_MODE_DESCRIPTIONS;

  if (bank.isLoading || replies.isLoading || drafts.isLoading || settings.isLoading) return <p className="font-hand text-mauve">Laying out your little answers…</p>;
  if (bank.error || replies.error || drafts.error || settings.error) return <p role="alert" className="text-destructive">Your response previews could not be loaded. Please refresh the desk.</p>;

  return (
    <div className="space-y-5">
      <section className="paper space-y-4 p-5 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><div className="eyebrow">The owner’s little viewing room</div><h2 className="mt-1 text-3xl">Response preview</h2><p className="mt-1 max-w-2xl text-sm text-muted-foreground">See your published replies and saved drafts in their visitor-facing bubble, without answering a single question.</p></div>
          <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-900">Private owner view</span>
        </div>
        <div className="flex flex-wrap gap-2" aria-label="Choose a quiz">
          {(["romantic", "friendship"] as const).map((kind) => <button key={kind} type="button" onClick={() => { setApp(kind); setSelectedId(null); }} aria-pressed={app === kind} className={app === kind ? "rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground" : btn}>{APP_LABEL[kind]}</button>)}
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <button type="button" onClick={() => setMode("standard")} aria-pressed={mode === "standard"} className={mode === "standard" ? "rounded-2xl border-2 border-primary bg-rose-50 p-4 text-left" : "rounded-2xl border bg-card p-4 text-left"}>
            <span className="flex items-center gap-2 font-semibold"><Eye size={17}/> Standard mode</span><span className="mt-1 block text-sm text-muted-foreground">{descriptions[app]?.standard ?? DEFAULT_MODE_DESCRIPTIONS[app].standard}</span>
          </button>
          <button type="button" onClick={() => setMode("nosy")} aria-pressed={mode === "nosy"} className={mode === "nosy" ? "rounded-2xl border-2 border-primary bg-rose-50 p-4 text-left" : "rounded-2xl border bg-card p-4 text-left"}>
            <span className="flex items-center gap-2 font-semibold"><EyeOff size={17}/> Nosy mode</span><span className="mt-1 block text-sm text-muted-foreground">{descriptions[app]?.nosy ?? DEFAULT_MODE_DESCRIPTIONS[app].nosy}</span>
          </button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
          <span>{items.filter((item) => item.reply?.body.trim()).length} replies with preview text · {items.length} visible questions</span>
          <label className="flex items-center gap-2"><input type="checkbox" checked={showDrafts} onChange={(event) => setShowDrafts(event.target.checked)} /> Include saved drafts</label>
        </div>
      </section>

      <section className="grid min-w-0 gap-4 xl:grid-cols-[minmax(260px,0.8fr)_minmax(0,1.2fr)]">
        <div className="paper min-w-0 p-4">
          <label className="flex items-center gap-2 rounded-xl border bg-card px-3 py-2"><Search size={16} className="text-muted-foreground"/><input className="min-w-0 flex-1 bg-transparent text-sm outline-none" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a question or reply…" /></label>
          <div className="mt-3 max-h-[70vh] space-y-2 overflow-y-auto pr-1">
            {items.map((item) => <button key={item.question.id} type="button" onClick={() => setSelectedId(item.question.id)} className={selected?.question.id === item.question.id ? "w-full rounded-xl border-2 border-primary bg-rose-50 p-3 text-left" : "w-full rounded-xl border bg-card p-3 text-left hover:bg-muted"}>
              <span className="mb-1 flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"><span>{item.chapter.title}</span>{item.isDraft ? <span className="text-amber-700">Draft</span> : item.published ? <span className="text-emerald-700">Published</span> : <span>No reply yet</span>}</span>
              <span className="block text-sm font-semibold leading-5">{item.question.text}</span>
            </button>)}
            {!items.length && <p className="p-4 text-sm text-muted-foreground">No questions match that search in this mode.</p>}
          </div>
        </div>

        <div className="paper min-w-0 p-5 md:p-7">
          {selected ? <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><div className="eyebrow">{selected.chapter.title}</div><h3 className="mt-1 text-xl font-semibold">Visitor-facing preview</h3></div>
              <div className="flex flex-wrap gap-2"><button type="button" className={btn} onClick={() => setReveal("instant")}>Show instantly</button><button type="button" className={btn} onClick={() => setReveal(selected.reply && selected.reply.reveal_mode !== "default" ? selected.reply.reveal_mode as RevealMode : settings.data?.reveal.mode ?? "typing")}><Sparkles size={14} className="mr-1 inline"/> Replay reveal</button></div>
            </div>
            <div className="mt-6 rounded-2xl border border-rose-100 bg-white/70 p-4 md:p-6">
              <div className="mb-4 text-xs font-bold uppercase tracking-[0.14em] text-muted-foreground">The question</div>
              <p className="font-serif text-lg leading-7">{selected.question.text}</p>
              {selected.reply?.body.trim() ? <div className="mt-6"><TypedReply key={selected.question.id + reveal + selected.reply.body} text={selected.reply.body} mode={reveal} charDelayMs={Math.max(5, revealSettings.charDelayMs * 100 / Math.max(50, settings.data?.studio_design?.animationSettings?.speed ?? 100))} indicatorMs={Math.round(revealSettings.indicatorMs * 100 / Math.max(50, settings.data?.studio_design?.animationSettings?.speed ?? 100))} motionDurationMs={Math.round((reveal === "pop" ? 620 : 720) * 100 / Math.max(50, settings.data?.studio_design?.animationSettings?.speed ?? 100))} paragraphDelayMs={Math.round(900 * 100 / Math.max(50, settings.data?.studio_design?.animationSettings?.speed ?? 100))} {...(bubble ? { background: bubble } : {})} /></div> : <div className="mt-6"><TypedReply key={selected.question.id + reveal + "missing"} text={settings.data?.missing_reply ?? "A reply has not been added here yet."} mode={reveal} charDelayMs={revealSettings.charDelayMs} indicatorMs={revealSettings.indicatorMs} {...(bubble ? { background: bubble } : {})} /></div>}
              {selected.reply?.follow_up_prompt?.trim() && <div className="mt-5 rounded-xl bg-rose-50 p-4"><div className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Follow-up prompt</div><p className="mt-1">{selected.reply.follow_up_prompt}</p></div>}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">Preview only. Nothing is submitted, published, or changed from this screen.</p>
          </> : <p className="text-sm text-muted-foreground">Choose a question to see its reply.</p>}
        </div>
      </section>
    </div>
  );
}
