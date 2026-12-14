import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { settingsQuery, interstitialsQuery } from "@/lib/bank";import { btn, btnPrimary, input, APP_LABEL } from "./shared";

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
  const [body, setBody] = useState("");
  const [trigger, setTrigger] = useState("random");
  const [everyN, setEveryN] = useState(7);
  const [targetApp, setTargetApp] = useState<App | "">("");

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ["interstitials"] });
  };

  const create = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("interstitials").insert({
        body,
        trigger_type: trigger,
        every_n: trigger === "random" || trigger === "milestone" ? everyN : null,
        app: targetApp || null,
        published: true,
        position: (list.data?.length ?? 0),
      });
      if (error) throw error;
    },
    onSuccess: () => { setBody(""); invalidate(); },
  });

  const update = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<Tables<"interstitials">> }) => {
      const { error } = await supabase.from("interstitials").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("interstitials").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const setFrequency = useMutation({
    mutationFn: async (n: number) => {
      const updates = (list.data ?? []).filter((i) => i.trigger_type === "random");
      await Promise.all(updates.map((i) => supabase.from("interstitials").update({ every_n: n }).eq("id", i.id)));
    },
    onSuccess: invalidate,
  });

  if (!list.data || !settings.data) return <p className="font-hand text-mauve">Sorting through the interruptions…</p>;

  return (
    <div className="space-y-4">
      <div className="paper p-4">
        <h3 className="text-xl">How often they appear</h3>
        <p className="text-sm text-muted-foreground">Funny pause cards with the "random" trigger show up every N answered questions.</p>
        <div className="mt-2 flex items-center gap-3">
          <input type="number" min={1} max={50} className={`${input} max-w-[100px]`} defaultValue={list.data.find((i) => i.trigger_type === "random")?.every_n ?? 7}
            onBlur={(e) => { const n = Math.max(1, Number(e.target.value) || 7); setFrequency.mutate(n); }} />
          <span className="text-sm text-muted-foreground">questions between interruptions</span>
        </div>
      </div>

      <div className="paper p-4">
        <h3 className="text-xl">Add a new interruption</h3>
        <div className="mt-2 grid gap-3">
          <textarea className={input} rows={2} placeholder='The message they will see, e.g. "Congratulations! Another question conquered."' value={body} onChange={(e) => setBody(e.target.value)} />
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
              <select className={`${input} mt-1`} value={targetApp} onChange={(e) => setTargetApp(e.target.value as App | "")}>
                <option value="">Both romantic & friendship</option>
                {APPS.map((a) => <option key={a} value={a}>{APP_LABEL[a]}</option>)}
              </select>
            </label>
            <button className={btnPrimary} disabled={!body.trim() || create.isPending} onClick={() => void create.mutateAsync()}>Add interruption</button>
          </div>
        </div>
      </div>

      <ul className="space-y-2">
        {list.data.map((i) => (
          <li key={i.id} className="paper p-4">
            <div className="flex flex-wrap items-start gap-2">
              <textarea className={`${input} flex-1 min-w-[220px]`} rows={2} defaultValue={i.body}
                onBlur={(e) => e.target.value.trim() && e.target.value !== i.body && update.mutateAsync({ id: i.id, patch: { body: e.target.value.trim() } })} />
              <div className="flex flex-col gap-1">
                <select className={`${input} w-[220px]`} value={i.trigger_type} onChange={(e) => update.mutateAsync({ id: i.id, patch: { trigger_type: e.target.value } })}>
                  {Object.entries(TRIGGERS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
                <select className={`${input} w-[220px]`} value={i.app ?? ""} onChange={(e) => update.mutateAsync({ id: i.id, patch: { app: e.target.value || null } })}>
                  <option value="">Both apps</option>
                  {APPS.map((a) => <option key={a} value={a}>{APP_LABEL[a]}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="flex items-center gap-1.5 text-sm">
                  <input type="checkbox" checked={i.published} onChange={(e) => update.mutateAsync({ id: i.id, patch: { published: e.target.checked } })} />
                  Live
                </label>
                <button className={btn} onClick={() => void remove.mutateAsync(i.id)}>Remove</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
