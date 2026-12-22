import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import type { Settings, RevealMode, ModeDescriptions } from "@/lib/bank";
import { DEFAULT_MODE_DESCRIPTIONS } from "@/lib/bank";
import { settingsQuery } from "@/lib/bank";
import { THEMES } from "@/lib/theme";
import { btnPrimary, input } from "./shared";
import { SaveFeedback } from "@/components/app/SaveFeedback";
import { useUnsavedChangesWarning } from "@/components/app/save-state";
import { stableJson } from "@/lib/stable-json";
type App = "romantic" | "friendship";

export function SettingsEditor() {
  const qc = useQueryClient();
  const settings = useQuery(settingsQuery);
  const [form, setForm] = useState<Settings | null>(null);
  const [completion, setCompletion] = useState({ romantic: "", friendship: "", signoff: "" });
  const [theme, setTheme] = useState<string>("rosewater");
  const [allowRevise, setAllowRevise] = useState({ romantic: true, friendship: true });
  const [siteCopy, setSiteCopy] = useState<Record<string, string>>({});
  const [modeDescriptions, setModeDescriptions] = useState<ModeDescriptions>(DEFAULT_MODE_DESCRIPTIONS);
  const [dirty, setDirty] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  useUnsavedChangesWarning(dirty);

  useEffect(() => {
    if (!settings.data || dirty) return;
    setForm(settings.data);
    const m = settings.data as unknown as Record<string, unknown>;
    const comp = m["completion"] as { romantic?: string; friendship?: string; signoff?: string } | undefined;
    setCompletion({ romantic: comp?.romantic ?? "", friendship: comp?.friendship ?? "", signoff: comp?.signoff ?? "" });
    setTheme(typeof m["theme"] === "string" && THEMES.some((t) => t.slug === m["theme"]) ? m["theme"] : "rosewater");
    setAllowRevise((m["allow_revise"] as Settings["nosy_mode"]) ?? { romantic: true, friendship: true });
    setSiteCopy((m["site_copy"] as Record<string, string>) ?? {});
    const savedModes = m["mode_descriptions"] as ModeDescriptions | undefined;
    setModeDescriptions({ romantic: { ...DEFAULT_MODE_DESCRIPTIONS.romantic, ...savedModes?.romantic }, friendship: { ...DEFAULT_MODE_DESCRIPTIONS.friendship, ...savedModes?.friendship } });
  }, [settings.data, dirty]);

  const save = useMutation({
    mutationFn: async (rows: { key: string; value: Json }[]) => {
      const payload = rows.map((row) => ({ key: row.key, value: row.value as NonNullable<Json> }));
      const { data, error } = await supabase.from("site_settings")
        .upsert(payload, { onConflict: "key" })
        .select("key,value");
      if (error) throw error;
      const confirmed = new Map((data ?? []).map((row) => [row.key, row.value]));
      for (const row of rows) {
        if (!confirmed.has(row.key) || stableJson(confirmed.get(row.key)) !== stableJson(row.value)) {
          throw new Error(`Supabase did not confirm the exact value for “${row.key}”.`);
        }
      }
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["settings"] });
      setLastSavedAt(new Date().toISOString());
      setDirty(false);
    },
    onError: (cause) => {
      console.error("[Studio] Saving site settings failed.", cause);
    },
  });

  if (settings.error) return <p role="alert" className="text-destructive">Your saved settings could not be loaded: {settings.error.message}</p>;
  if (!settings.data || !form) return <p className="font-hand text-mauve">Fetching your words…</p>;

  const saveAll = () => save.mutate([
      { key: "disclaimer", value: form.disclaimer },
      { key: "missing_reply", value: form.missing_reply },
      { key: "reveal", value: form.reveal },
      { key: "nosy_mode", value: form.nosy_mode },
      { key: "apps", value: form.apps },
      { key: "completion", value: completion },
      { key: "theme", value: theme },
      { key: "allow_revise", value: allowRevise },
      { key: "site_copy", value: siteCopy },
      { key: "mode_descriptions", value: modeDescriptions },
    ]);

  const set = (patch: Partial<Settings>) => { setDirty(true); setForm({ ...form, ...patch }); };
  return (
    <div className="space-y-4">
      <SaveFeedback status={save.isPending ? "saving" : save.isError ? "error" : dirty ? "unsaved" : lastSavedAt ? "saved" : "idle"} lastSavedAt={lastSavedAt} error={save.error?.message} />

      <div className="paper space-y-3 p-5">
        <h3 className="text-2xl">Front porch copy</h3>
        {(["romantic", "friendship"] as App[]).map((a) => (
          <div key={a} className="grid gap-2 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="font-semibold capitalize">{a} title</span>
              <input className={`${input} mt-1`} value={form.apps[a].title} onChange={(e) => set({ apps: { ...form.apps, [a]: { ...form.apps[a], title: e.target.value } } })} />
            </label>
            <label className="block text-sm">
              <span className="font-semibold capitalize">{a} intro line</span>
              <input className={`${input} mt-1`} value={form.apps[a].intro} onChange={(e) => set({ apps: { ...form.apps, [a]: { ...form.apps[a], intro: e.target.value } } })} />
            </label>
          </div>
        ))}
        <label className="block text-sm">
          <span className="font-semibold">Full disclaimer ("How this works")</span>
          <textarea className={`${input} mt-1 font-hand`} rows={10} value={form.disclaimer} onChange={(e) => set({ disclaimer: e.target.value })} />
        </label>
      </div>

      <div className="paper space-y-3 p-5">
        <h3 className="text-2xl">The Front Porch · every word</h3>
        <p className="text-sm text-muted-foreground">Edit the welcome letter, navigation invitations, little explanations, disclaimer headings and question-jar invitation. Leave a field blank to use its built-in wording.</p>
        {[
          ["eyebrow","Top eyebrow"],["heroScript","Handwritten hero line"],["heroTitle","Main welcome heading"],["heroEmphasis","Italic welcome heading"],["heroDescription","Welcome paragraph"],["recipient","Letter recipient line"],["letterSignoff","Letter sign-off"],
          ["stripOneTitle","Intro note 1 · title"],["stripOneBody","Intro note 1 · description"],["stripTwoTitle","Intro note 2 · title"],["stripTwoBody","Intro note 2 · description"],["stripThreeTitle","Intro note 3 · title"],["stripThreeBody","Intro note 3 · description"],
          ["pathsEyebrow","Application choices · eyebrow"],["pathsTitle","Application choices · heading"],["pathsDescription","Application choices · description"],["romanticTag","Romantic card · ribbon"],["romanticDescription","Romantic card · description"],["friendshipTag","Friendship card · ribbon"],["friendshipDescription","Friendship card · description"],
          ["disclaimerEyebrow","Disclaimer · eyebrow"],["disclaimerTitle","Disclaimer · heading"],["disclaimerAside","Disclaimer · aside"],["disclaimerSignoff","Disclaimer · sign-off"],["jarEyebrow","Question jar · eyebrow"],["jarTitle","Question jar · heading"],["jarDescription","Question jar · description"],["finalQuote","Closing quote"]
        ].map(([key,label]) => {
          if (!key || !label) return null;
          return <label key={key} className="block text-sm"><span className="font-semibold">{label}</span><textarea className={`${input} mt-1`} rows={key.toLowerCase().includes("description") || key.includes("Aside") ? 3 : 2} value={siteCopy[key] ?? ""} placeholder="Leave blank to use the default wording" onChange={e=>{setDirty(true);setSiteCopy({...siteCopy,[key]:e.target.value});}}/></label>;
        })}
      </div>

      <div className="paper space-y-3 p-5">
        <h3 className="text-2xl">Completion letters & sign-off</h3>
        <label className="block text-sm">
          <span className="font-semibold">Wrap-up letter after the romantic app</span>
          <textarea className={`${input} mt-1 font-hand`} rows={5} value={completion.romantic} onChange={(e) => { setDirty(true); setCompletion({ ...completion, romantic: e.target.value }); }} />
        </label>
        <label className="block block text-sm">
          <span className="font-semibold">Wrap-up letter after the friendship app</span>
          <textarea className={`${input} mt-1 font-hand`} rows={5} value={completion.friendship} onChange={(e) => { setDirty(true); setCompletion({ ...completion, friendship: e.target.value }); }} />
        </label>
        <label className="block text-sm">
          <span className="font-semibold">Closing sign-off (your name, e.g. "Bunny ♡")</span>
          <input className={`${input} mt-1 font-hand`} value={completion.signoff} onChange={(e) => { setDirty(true); setCompletion({ ...completion, signoff: e.target.value }); }} />
        </label>
      </div>

      <div className="paper space-y-3 p-5">
        <h3 className="text-2xl">Default phrases & pacing</h3>
        <label className="block text-sm">
          <span className="font-semibold">Fallback message when a reply isn't written yet</span>
          <textarea className={`${input} mt-1`} rows={3} value={form.missing_reply} onChange={(e) => set({ missing_reply: e.target.value })} />
        </label>
        <label className="block text-sm">
          <span className="font-semibold">Default visitor reply animation</span>
          <select className={input + " mt-1"} value={form.reveal.mode} onChange={(e) => set({ reveal: { ...form.reveal, mode: e.target.value as RevealMode } })}>
            <option value="typing">Typewriter</option><option value="paragraph">One paragraph at a time</option><option value="indicator">Typing indicator, then reveal</option><option value="fade">Soft fade</option><option value="slide">Slide into the conversation</option><option value="pop">Little pop-in</option><option value="instant">Instant</option>
          </select>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="font-semibold">Typing speed · {form.reveal.charDelayMs} ms per character</span>
            <input type="range" min={0} max={80} className="mt-1 w-full" value={form.reveal.charDelayMs}
              onChange={(e) => set({ reveal: { ...form.reveal, charDelayMs: Number(e.target.value) } })} />
          </label>
          <label className="block text-sm">
            <span className="font-semibold">Indicator delay · {form.reveal.indicatorMs} ms before replying</span>
            <input type="range" min={0} max={4000} step={100} className="mt-1 w-full" value={form.reveal.indicatorMs}
              onChange={(e) => set({ reveal: { ...form.reveal, indicatorMs: Number(e.target.value) } })} />
          </label>
        </div>
      </div>

      <div className="paper space-y-3 p-5">
        <h3 className="text-2xl">Atmosphere & themes</h3>
        <div className="flex flex-wrap gap-2">
          {THEMES.map((t) => (
            <button key={t.slug} onClick={() => { setDirty(true); setTheme(t.slug); }} aria-pressed={theme === t.slug}
              className={`rounded-xl px-3 py-2 text-sm ${theme === t.slug ? "bg-rosewater font-bold text-berry" : "bg-card text-muted-foreground"}`}>
              {t.label}
            </button>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">The theme you pick restyles the whole site for every visitor.</p>
      </div>

      <div className="paper space-y-4 p-5">
        <h3 className="text-2xl">Standard & Nosy mode descriptions</h3>
        <p className="text-sm text-muted-foreground">These descriptions appear to visitors above the questions. Edit all four independently; the visitor can switch modes at any time without changing your global default.</p>
        {(["romantic", "friendship"] as App[]).map((a) => (
          <section key={a} className="space-y-2 rounded-xl border border-border/60 p-3">
            <h4 className="font-serif text-lg capitalize">{a} application</h4>
            {(["standard", "nosy"] as const).map((mode) => (
              <label key={mode} className="block text-sm"><span className="font-semibold capitalize">{mode} mode description</span><textarea className={`${input} mt-1`} rows={3} value={modeDescriptions[a][mode]} onChange={(e) => { setDirty(true); setModeDescriptions((current) => ({ ...current, [a]: { ...current[a], [mode]: e.target.value } })); }} /></label>
            ))}
          </section>
        ))}
      </div>

      <div className="paper space-y-3 p-5">
        <h3 className="text-2xl">Global toggles</h3>
        {(["romantic", "friendship"] as App[]).map((a) => (
          <div key={a} className="flex flex-wrap gap-6 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.nosy_mode[a]} onChange={(e) => set({ nosy_mode: { ...form.nosy_mode, [a]: e.target.checked } })} />
              <span>Full Nosy Mode on for <b>{a}</b> (shows the extra nosy chapters)</span>
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={allowRevise[a]} onChange={(e) => { setDirty(true); setAllowRevise({ ...allowRevise, [a]: e.target.checked } as Settings["nosy_mode"]); }} />
              <span>Respondents can revise submitted answers (<b>{a}</b>)</span>
            </label>
          </div>
        ))}
      </div>

      <button className={btnPrimary} disabled={save.isPending || !dirty} onClick={saveAll}>{save.isPending ? "Saving settings…" : "Save everything"}</button>
    </div>
  );
}
