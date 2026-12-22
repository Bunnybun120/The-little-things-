import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { settingsQuery, interstitialsQuery } from "@/lib/bank";
import { ownerBankQuery } from "./shared";
import { btn, btnPrimary, input, APP_LABEL } from "./shared";
import { ReorderHandle } from "./ReorderHandle";
import { SaveFeedback } from "@/components/app/SaveFeedback";
import { useUnsavedChangesWarning } from "@/components/app/save-state";
import { moveBefore } from "@/lib/reorder";

type Interstitial = Tables<"interstitials">;

const TRIGGERS: Record<string, string> = {
  random: "Randomly every N answers",
  milestone: "Exactly after answer N",
  chapter_end: "When a chapter finishes",
  after_question: "After one specific question",
};

const APPS = ["romantic", "friendship", "jar"] as const;
type App = (typeof APPS)[number];

export function InterstitialsEditor() {
  const qc = useQueryClient();
  const list = useQuery(interstitialsQuery("desk"));
  const settings = useQuery(settingsQuery);
  const bank = useQuery(ownerBankQuery);
  const [body, setBody] = useState("");
  const [trigger, setTrigger] = useState("random");
  const [everyN, setEveryN] = useState(7);
  const [targetApp, setTargetApp] = useState<App | "">("");
  const [targetChapterId, setTargetChapterId] = useState("");
  const [targetQuestionId, setTargetQuestionId] = useState("");
  const [dirty, setDirty] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const targetQuestionApp = APPS.find((app) => bank.data?.[app].some((chapter) => chapter.questions.some((question) => question.id === targetQuestionId))) ?? null;
  const targetChapterApp = APPS.find((app) => bank.data?.[app].some((chapter) => chapter.id === targetChapterId)) ?? null;
  useUnsavedChangesWarning(dirty);

  const invalidate = async () => {
    await qc.invalidateQueries({ queryKey: ["interstitials"] });
  };
  const onSaved = async () => {
    await invalidate();
    setLastSavedAt(new Date().toISOString());
    setDirty(false);
    setSaveError(null);
  };
  const onError = (cause: unknown) => {
    const message = cause instanceof Error ? cause.message : "The change could not be saved.";
    console.error("[Studio] Saving interstitial changes failed.", cause);
    setSaveError(message);
    void invalidate();
    toast.error("That change didn't save. Your edits are still here.");
  };

  const create = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.from("interstitials").insert({
        body,
        trigger_type: trigger,
        every_n: trigger === "random" || trigger === "milestone" ? everyN : null,
        app: targetApp || (trigger === "after_question" ? targetQuestionApp : trigger === "chapter_end" ? targetChapterApp : null),
        chapter_id: trigger === "chapter_end" ? targetChapterId || null : null,
        question_id: trigger === "after_question" ? targetQuestionId || null : null,
        published: true,
        position: (list.data?.length ?? 0),
      }).select("id").single();
      if (error) throw error;
      if (!data) throw new Error("The new interruption was not confirmed by Supabase.");
    },
    onSuccess: async () => { setBody(""); await onSaved(); },
    onError,
  });

  const update = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<Tables<"interstitials">> }) => {
      const { data, error } = await supabase.from("interstitials").update(patch).eq("id", id).select("id").single();
      if (error) throw error;
      if (!data) throw new Error("The interruption update was not confirmed by Supabase.");
    },
    onSuccess: onSaved,
    onError,
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.from("interstitials").delete().eq("id", id).select("id").single();
      if (error) throw error;
      if (!data) throw new Error("The interruption removal was not confirmed by Supabase.");
    },
    onSuccess: onSaved,
    onError,
  });

  const setFrequency = useMutation({
    mutationFn: async (n: number) => {
      const updates = (list.data ?? []).filter((i) => i.trigger_type === "random");
      for (const item of updates) {
        const { data, error } = await supabase.from("interstitials").update({ every_n: n }).eq("id", item.id).select("id").single();
        if (error) throw error;
        if (!data) throw new Error(`The frequency for “${item.body.slice(0, 40)}” was not confirmed.`);
      }
    },
    onSuccess: onSaved,
    onError,
  });

  const reorder = useMutation({
    mutationFn: async ({ ids, movedId, targetId }: { ids: string[]; movedId: string; targetId: string | null }) => {
      const orderedIds = moveBefore(ids, movedId, targetId);
      for (const [position, id] of orderedIds.entries()) {
        const { data, error } = await supabase.from("interstitials").update({ position }).eq("id", id).select("id").single();
        if (error) throw error;
        if (!data) throw new Error(`The new position for interruption ${position + 1} was not confirmed.`);
      }
    },
    onSuccess: onSaved,
    onError,
  });

  if (list.error || settings.error) {
    const error = list.error ?? settings.error;
    return <p role="alert" className="text-destructive">The interruption library could not be loaded: {error?.message}</p>;
  }
  if (!list.data || !settings.data || !bank.data) return <p className="font-hand text-mauve">Sorting through the interruptions…</p>;
  const ordered = [...list.data].sort((a, b) => a.position - b.position);
  const busy = create.isPending || update.isPending || remove.isPending || setFrequency.isPending || reorder.isPending;
  const status = busy ? "saving" : saveError ? "error" : dirty ? "unsaved" : lastSavedAt ? "saved" : "idle";
  const moveBy = (index: number, delta: -1 | 1) => {
    const moved = ordered[index];
    if (!moved) return;
    const targetId = delta < 0 ? ordered[index - 1]?.id ?? null : ordered[index + 2]?.id ?? null;
    reorderItems(moved.id, targetId);
  };
  const reorderItems = (movedId: string, targetId: string | null) => {
    setDirty(true);
    setSaveError(null);
    reorder.mutate({ ids: ordered.map((item) => item.id), movedId, targetId });
  };

  return (
    <div className="space-y-4">
      <SaveFeedback status={status} lastSavedAt={lastSavedAt} error={saveError} />
      <div className="paper p-4">
        <h3 className="text-xl">How often they appear</h3>
        <p className="text-sm text-muted-foreground">Funny pause cards with the "random" trigger show up every N answered questions.</p>
        <div className="mt-2 flex items-center gap-3">
          <input type="number" min={1} max={50} className={`${input} max-w-[100px]`} defaultValue={list.data.find((i) => i.trigger_type === "random")?.every_n ?? 7}
            onChange={() => { setDirty(true); setSaveError(null); }}
            onBlur={(e) => { const n = Math.max(1, Number(e.target.value) || 7); setFrequency.mutate(n); }} />
          <span className="text-sm text-muted-foreground">questions between interruptions</span>
        </div>
      </div>

      <div className="paper p-4">
        <h3 className="text-xl">Add a new interruption</h3>
        <div className="mt-2 grid gap-3">
          <textarea className={input} rows={2} placeholder='The message they will see, e.g. "Congratulations! Another question conquered."' value={body} onChange={(e) => { setBody(e.target.value); setDirty(true); }} />
          <div className="flex flex-wrap items-end gap-3">
            <label className="block text-sm">
              <span className="font-semibold">When it fires</span>
              <select className={`${input} mt-1`} value={trigger} onChange={(e) => setTrigger(e.target.value)}>
                {Object.entries(TRIGGERS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            {(trigger === "random" || trigger === "milestone") && (
              <label className="block text-sm">
                <span className="font-semibold">N</span>
                <input type="number" min={1} className={`${input} mt-1 w-[90px]`} value={everyN} onChange={(e) => setEveryN(Math.max(1, Number(e.target.value) || 1))} />
              </label>
            )}
            <label className="block text-sm">
              <span className="font-semibold">Shows in</span>
              <select className={`${input} mt-1`} value={targetApp} onChange={(e) => { setTargetApp(e.target.value as App | ""); setTargetChapterId(""); setTargetQuestionId(""); }}>
                <option value="">Choose automatically / all apps</option>
                {APPS.map((a) => <option key={a} value={a}>{APP_LABEL[a]}</option>)}
              </select>
            </label>
            {trigger === "chapter_end" && <label className="block text-sm">
              <span className="font-semibold">After which chapter?</span>
              <select className={`${input} mt-1`} value={targetChapterId} onChange={(e) => setTargetChapterId(e.target.value)}>
                <option value="">Choose a chapter…</option>
                {APPS.filter((app) => !targetApp || targetApp === app).flatMap((app) => bank.data?.[app].map((chapter) => <option key={chapter.id} value={chapter.id}>{APP_LABEL[app]} · {chapter.title}</option>) ?? [])}
              </select>
            </label>}
            {trigger === "after_question" && <label className="block text-sm">
              <span className="font-semibold">After which question?</span>
              <select className={`${input} mt-1`} value={targetQuestionId} onChange={(e) => setTargetQuestionId(e.target.value)}>
                <option value="">Choose a question…</option>
                {APPS.filter((app) => !targetApp || targetApp === app).flatMap((app) => bank.data?.[app].flatMap((chapter) => chapter.questions.filter((question) => !question.archived_at).map((question) => <option key={question.id} value={question.id}>{APP_LABEL[app]} · {chapter.title} · {question.text}</option>)) ?? [])}
              </select>
            </label>}
            <button className={btnPrimary} disabled={!body.trim() || create.isPending || (trigger === "chapter_end" && !targetChapterId) || (trigger === "after_question" && !targetQuestionId)} onClick={() => create.mutate()}>Add interruption</button>
          </div>
        </div>
      </div>

      <ul className="space-y-2">
        {ordered.map((i, index) => (
          <li key={i.id} data-reorder-id={i.id} className="paper interstitial-editor-row p-4">
            <div className="interstitial-editor-copy">
              <textarea className={input} rows={3} defaultValue={i.body}
                onChange={() => { setDirty(true); setSaveError(null); }}
                onBlur={(e) => e.target.value.trim() && e.target.value !== i.body ? update.mutate({ id: i.id, patch: { body: e.target.value.trim() } }) : setDirty(false)} />
            </div>
            <div className="interstitial-editor-controls">
              <select className={input} value={i.trigger_type} onChange={(e) => { const next = e.target.value; setDirty(true); update.mutate({ id: i.id, patch: { trigger_type: next, question_id: null, chapter_id: null } }); }}>
                {Object.entries(TRIGGERS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              {(i.trigger_type === "random" || i.trigger_type === "milestone") && <label className="text-xs">Answer number / frequency
                <input type="number" min={1} max={1000} className={input} value={i.every_n ?? 7} onChange={(e) => update.mutate({ id: i.id, patch: { every_n: Math.max(1, Number(e.target.value) || 1) } })} />
              </label>}
              {i.trigger_type === "chapter_end" && <select className={input} aria-label="Trigger chapter" value={i.chapter_id ?? ""} onChange={(e) => update.mutate({ id: i.id, patch: { chapter_id: e.target.value || null } })}>
                <option value="">Choose chapter…</option>
                {APPS.flatMap((app) => bank.data[app].map((chapter) => <option key={chapter.id} value={chapter.id}>{APP_LABEL[app]} · {chapter.title}</option>))}
              </select>}
              {i.trigger_type === "after_question" && <select className={input} aria-label="Trigger question" value={i.question_id ?? ""} onChange={(e) => update.mutate({ id: i.id, patch: { question_id: e.target.value || null } })}>
                <option value="">Choose question…</option>
                {APPS.flatMap((app) => bank.data[app].flatMap((chapter) => chapter.questions.filter((question) => !question.archived_at).map((question) => <option key={question.id} value={question.id}>{APP_LABEL[app]} · {chapter.title} · {question.text}</option>)))}
              </select>
              <select className={input} value={i.app ?? ""} onChange={(e) => { setDirty(true); update.mutate({ id: i.id, patch: { app: e.target.value || null } }); }}>
                <option value="">Both apps</option>
                {APPS.map((a) => <option key={a} value={a}>{APP_LABEL[a]}</option>)}
              </select>
              <div className="flex flex-col gap-1">
                <label className="flex items-center gap-1.5 text-sm">
                  <input type="checkbox" checked={i.published} onChange={(e) => { setDirty(true); update.mutate({ id: i.id, patch: { published: e.target.checked } }); }} />
                  Live
                </label>
                <div className="flex gap-1">
                  <ReorderHandle id={i.id} label={i.body.slice(0, 40)} onMove={reorderItems} disabled={busy} />
                  <button className={btn} aria-label={`Move interruption ${index + 1} up`} disabled={index === 0 || busy} onClick={() => moveBy(index, -1)}>↑</button>
                  <button className={btn} aria-label={`Move interruption ${index + 1} down`} disabled={index === ordered.length - 1 || busy} onClick={() => moveBy(index, 1)}>↓</button>
                  <button className={btn} disabled={remove.isPending} onClick={() => { if (window.confirm("Remove this interruption?")) { setDirty(true); remove.mutate(i.id); } }}>Remove</button>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
