import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { ownerBankQuery, btn, btnPrimary, input, APP_LABEL } from "./shared";

const APPS = ["romantic", "friendship", "jar"] as const;
type App = (typeof APPS)[number];

export function ChaptersEditor() {
  const qc = useQueryClient();
  const bank = useQuery(ownerBankQuery);
  const [app, setApp] = useState<App>("romantic");
  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ["owner-bank"] });
    void qc.invalidateQueries({ queryKey: ["bank"] });
  };

  const update = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<Tables<"chapters">> }) => {
      const { error } = await supabase.from("chapters").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const addChapter = useMutation({
    mutationFn: async () => {
      const max = Math.max(-1, ...bank.data![app].map((c) => c.position));
      const { error } = await supabase.from("chapters").insert({ app, position: max + 1, title: "New chapter — edit me" });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const removeChapter = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("chapters").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const move = useMutation({
    mutationFn: async ({ id, position }: { id: string; position: number }) => {
      const { error } = await supabase.from("chapters").update({ position }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  if (!bank.data) return <p className="font-hand text-mauve">Opening the table of contents…</p>;
  const chapters = [...bank.data[app]].sort((a, b) => a.position - b.position);

  const swap = (i: number, j: number) => {
    const a = chapters[i];
    const b = chapters[j];
    if (!a || !b) return;
    move.mutate({ id: a.id, position: b.position });
    move.mutate({ id: b.id, position: a.position });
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
        <button className={`${btn} ml-auto`} onClick={() => void addChapter.mutateAsync()}>+ Add chapter</button>
      </div>

      <ul className="space-y-3">
        {chapters.map((c, i) => (
          <li key={c.id} className="paper p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs">pos {c.position}</span>
              <div className="flex gap-1">
                <button className={btn} aria-label={`Move ${c.title} up`} disabled={i === 0} onClick={() => swap(i, i - 1)}>↑</button>
                <button className={btn} aria-label={`Move ${c.title} down`} disabled={i === chapters.length - 1} onClick={() => swap(i, i + 1)}>↓</button>
              </div>
              <input aria-label="Chapter title" className={`${input} flex-1 min-w-[180px]`} defaultValue={c.title}
                onBlur={(e) => e.target.value.trim() && e.target.value !== c.title && update.mutateAsync({ id: c.id, patch: { title: e.target.value.trim() } })} />
              <label className="flex items-center gap-1.5 text-sm">
                <input type="checkbox" checked={c.hidden} onChange={(e) => update.mutateAsync({ id: c.id, patch: { hidden: e.target.checked } })} />
                Hidden
              </label>
              <button className={btn} onClick={() => void removeChapter.mutateAsync(c.id)}>Delete</button>
            </div>
            <div className="mt-3 grid gap-3">
              <label className="block text-sm">
                <span className="font-semibold">Subtitle / description</span>
                <input className={`${input} mt-1`} defaultValue={c.description}
                  onBlur={(e) => e.target.value !== c.description && update.mutateAsync({ id: c.id, patch: { description: e.target.value } })} />
              </label>
              <label className="block text-sm">
                <span className="font-semibold">Introductory note (shown when the chapter opens)</span>
                <textarea className={`${input} mt-1`} rows={3} defaultValue={c.intro}
                  onBlur={(e) => e.target.value !== c.intro && update.mutateAsync({ id: c.id, patch: { intro: e.target.value } })} />
              </label>
              <label className="block text-sm">
                <span className="font-semibold">Follow-up prompts (one per line)</span>
                <textarea className={`${input} mt-1`} rows={3} defaultValue={c.follow_up_prompts.join("\n")}
                  onBlur={(e) => update.mutateAsync({ id: c.id, patch: { follow_up_prompts: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean) } })} />
              </label>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
