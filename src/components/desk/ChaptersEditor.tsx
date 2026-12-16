import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { ownerBankQuery, btn, btnPrimary, input, APP_LABEL } from "./shared";
import { ReorderHandle } from "./ReorderHandle";
import { SaveFeedback } from "@/components/app/SaveFeedback";
import { useUnsavedChangesWarning } from "@/components/app/save-state";
import { moveToPosition } from "@/lib/reorder";

const APPS = ["romantic", "friendship", "jar"] as const;
type App = (typeof APPS)[number];

export function ChaptersEditor() {
  const qc = useQueryClient();
  const bank = useQuery(ownerBankQuery);
  const [app, setApp] = useState<App>("romantic");
  const [dirty, setDirty] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const pendingFields = useRef(new Set<string>());
  useUnsavedChangesWarning(dirty);

  const markFieldDirty = (field: string) => {
    pendingFields.current.add(field);
    setDirty(true);
    setSaveError(null);
  };
  const settleField = (field: string) => {
    pendingFields.current.delete(field);
    setDirty(pendingFields.current.size > 0);
  };
  const invalidate = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["owner-bank"] }),
      qc.invalidateQueries({ queryKey: ["bank"] }),
    ]);
  };
  const onSaved = async () => {
    await invalidate();
    setLastSavedAt(new Date().toISOString());
    setDirty(pendingFields.current.size > 0);
    setSaveError(null);
  };
  const onError = (cause: unknown) => {
    const message = cause instanceof Error ? cause.message : "The change could not be saved.";
    console.error("[Studio] Saving chapter changes failed.", cause);
    setSaveError(message);
    void invalidate();
    toast.error("That chapter change didn't save. Your edits are still here.");
  };

  const update = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<Tables<"chapters">>; fieldKey?: string }) => {
      const { data, error } = await supabase.from("chapters").update(patch).eq("id", id).select("id").single();
      if (error) throw error;
      if (!data) throw new Error("The chapter update was not confirmed by Supabase.");
    },
    onSuccess: async (_data, variables) => {
      if (variables.fieldKey) pendingFields.current.delete(variables.fieldKey);
      await onSaved();
    },
    onError,
  });

  const addChapter = useMutation({
    mutationFn: async () => {
      const max = Math.max(-1, ...bank.data![app].map((c) => c.position));
      const { data, error } = await supabase.from("chapters").insert({ app, position: max + 1, title: "New chapter — edit me" }).select("id").single();
      if (error) throw error;
      if (!data) throw new Error("The new chapter was not confirmed by Supabase.");
    },
    onSuccess: onSaved,
    onError,
  });

  const removeChapter = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.from("chapters").delete().eq("id", id).select("id").single();
      if (error) throw error;
      if (!data) throw new Error("The chapter deletion was not confirmed by Supabase.");
    },
    onSuccess: onSaved,
    onError,
  });

  const reorder = useMutation({
    mutationFn: async ({ ids, movedId, targetId, placement }: { ids: string[]; movedId: string; targetId: string; placement: "before" | "after" }) => {
      const orderedIds = moveToPosition(ids, movedId, targetId, placement);
      const changed = orderedIds.flatMap((id, position) => ids[position] === id ? [] : [{ id, position }]);
      const results = await Promise.all(changed.map(async ({ id, position }) => {
        const { data, error } = await supabase.from("chapters").update({ position, number: position + 1 }).eq("id", id).select("id").single();
        return { position, data, error };
      }));
      const failed = results.find(({ data, error }) => error || !data);
      if (failed) throw failed.error ?? new Error(`The new position for chapter ${failed.position + 1} was not confirmed.`);
    },
    onSuccess: onSaved,
    onError,
  });

  if (bank.error) return <p role="alert" className="text-destructive">The chapter list could not be loaded: {bank.error.message}</p>;
  if (!bank.data) return <p className="font-hand text-mauve">Opening the table of contents…</p>;
  const chapters = [...bank.data[app]].sort((a, b) => a.position - b.position);

  const moveChapter = (movedId: string, targetId: string, placement: "before" | "after") => {
    setDirty(true);
    setSaveError(null);
    reorder.mutate({ ids: chapters.map((chapter) => chapter.id), movedId, targetId, placement });
  };
  const moveBy = (index: number, delta: -1 | 1) => {
    const moved = chapters[index];
    const target = chapters[index + delta];
    if (!moved || !target) return;
    moveChapter(moved.id, target.id, delta < 0 ? "before" : "after");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1" role="tablist" aria-label="Application">
        {APPS.map((a) => (
          <button key={a} onClick={() => setApp(a)} role="tab" aria-selected={app === a}
            className={`rounded-xl px-3 py-1.5 text-sm ${app === a ? "bg-rosewater font-bold text-berry" : "bg-card text-muted-foreground"}`}>
            {APP_LABEL[a]}
          </button>
        ))}
        <button className={`${btn} ml-auto`} disabled={addChapter.isPending} onClick={() => { setDirty(true); addChapter.mutate(); }}>+ Add chapter</button>
      </div>
      <SaveFeedback
        status={dirty ? (update.isPending || reorder.isPending || addChapter.isPending || removeChapter.isPending ? "saving" : saveError ? "error" : "unsaved") : lastSavedAt ? "saved" : "idle"}
        lastSavedAt={lastSavedAt}
        error={saveError}
      />

      <ul className="space-y-3">
        {chapters.map((c, i) => (
          <li key={c.id} data-reorder-id={c.id} className="paper p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs">pos {c.position}</span>
              <div className="flex gap-1">
                <ReorderHandle id={c.id} label={c.title} onMove={moveChapter} disabled={reorder.isPending} />
                <button className={btn} aria-label={`Move ${c.title} up`} disabled={i === 0 || reorder.isPending} onClick={() => moveBy(i, -1)}>↑</button>
                <button className={btn} aria-label={`Move ${c.title} down`} disabled={i === chapters.length - 1 || reorder.isPending} onClick={() => moveBy(i, 1)}>↓</button>
              </div>
              <input aria-label="Chapter title" className={`${input} flex-1 min-w-[180px]`} defaultValue={c.title}
                onChange={() => markFieldDirty(`${c.id}:title`)}
                onBlur={(e) => e.target.value.trim() && e.target.value !== c.title
                  ? update.mutate({ id: c.id, patch: { title: e.target.value.trim() }, fieldKey: `${c.id}:title` })
                  : settleField(`${c.id}:title`)} />
              <label className="flex items-center gap-1.5 text-sm">
                <input type="checkbox" checked={c.hidden} onChange={(e) => { setDirty(true); update.mutate({ id: c.id, patch: { hidden: e.target.checked } }); }} />
                Hidden
              </label>
              <button className={btn} disabled={removeChapter.isPending} onClick={() => {
                if (window.confirm(`Delete “${c.title}” and its questions, replies, and respondent answer references? This cannot be undone.`)) {
                  setDirty(true);
                  removeChapter.mutate(c.id);
                }
              }}>Delete</button>
            </div>
            <div className="mt-3 grid gap-3">
              <label className="block text-sm">
                <span className="font-semibold">Subtitle / description</span>
                <input className={`${input} mt-1`} defaultValue={c.description}
                  onChange={() => markFieldDirty(`${c.id}:description`)}
                  onBlur={(e) => e.target.value !== c.description
                    ? update.mutate({ id: c.id, patch: { description: e.target.value }, fieldKey: `${c.id}:description` })
                    : settleField(`${c.id}:description`)} />
              </label>
              <label className="block text-sm">
                <span className="font-semibold">Introductory note (shown when the chapter opens)</span>
                <textarea className={`${input} mt-1`} rows={3} defaultValue={c.intro}
                  onChange={() => markFieldDirty(`${c.id}:intro`)}
                  onBlur={(e) => e.target.value !== c.intro
                    ? update.mutate({ id: c.id, patch: { intro: e.target.value }, fieldKey: `${c.id}:intro` })
                    : settleField(`${c.id}:intro`)} />
              </label>
              <label className="block text-sm">
                <span className="font-semibold">Follow-up prompts (one per line)</span>
                <textarea className={`${input} mt-1`} rows={3} defaultValue={c.follow_up_prompts.join("\n")}
                  onChange={() => markFieldDirty(`${c.id}:follow-up`)}
                  onBlur={(e) => {
                    const followUps = e.target.value.split("\n").map((s) => s.trim()).filter(Boolean);
                    if (JSON.stringify(followUps) === JSON.stringify(c.follow_up_prompts)) settleField(`${c.id}:follow-up`);
                    else update.mutate({ id: c.id, patch: { follow_up_prompts: followUps }, fieldKey: `${c.id}:follow-up` });
                  }} />
              </label>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
