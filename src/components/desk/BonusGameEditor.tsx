import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ChevronDown, ChevronUp, Eye, Plus, RotateCcw, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { bonusRounds, type BonusRound } from "@/data/bonus-game.generated";
import type { Json } from "@/integrations/supabase/types";

type BonusSettings = {
  title?: string;
  description?: string;
  rounds?: Record<number, Partial<BonusRound>>;
};

const defaultDescription = "322 rounds of hypotheticals, tiny confessions, questionable decisions, and a few very heartfelt detours. Pick an answer, add your own thoughts, and see what I said.";

export function BonusGameEditor() {
  const qc = useQueryClient();
  const settings = useQuery({
    queryKey: ["bonus-game-settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("site_settings").select("value").eq("key", "bonus_game_settings").maybeSingle();
      if (error) throw error;
      return (data?.value ?? {}) as unknown as BonusSettings;
    },
  });
  const [copy, setCopy] = useState<BonusSettings>({});
  const [number, setNumber] = useState(1);
  const base = bonusRounds[number - 1]!;
  const current = useMemo<BonusRound>(() => ({ ...base, ...(copy.rounds?.[number] ?? {}) }) as BonusRound, [base, copy.rounds, number]);
  const [title, setTitle] = useState(base.title);
  const [prompt, setPrompt] = useState(base.prompt);
  const [options, setOptions] = useState<string[]>(base.options);
  const [originalResponse, setOriginalResponse] = useState(base.originalResponse);
  const [answer, setAnswer] = useState(base.answer);
  const [gameTitle, setGameTitle] = useState("The Bonus Game");
  const [description, setDescription] = useState(defaultDescription);
  const [previewChoice, setPreviewChoice] = useState("");

  useEffect(() => {
    if (!settings.data) return;
    setCopy(settings.data);
    setGameTitle(settings.data.title ?? "The Bonus Game");
    setDescription(settings.data.description ?? defaultDescription);
  }, [settings.data]);

  useEffect(() => {
    setTitle(current.title);
    setPrompt(current.prompt);
    setOptions([...current.options]);
    setOriginalResponse(current.originalResponse);
    setAnswer(current.answer);
    setPreviewChoice("");
  }, [number, current.title, current.prompt, current.options, current.originalResponse, current.answer]);

  const persist = useMutation({
    mutationFn: async (next: BonusSettings) => {
      const { error } = await supabase.from("site_settings").upsert({
        key: "bonus_game_settings",
        value: next as unknown as NonNullable<Json>,
        updated_at: new Date().toISOString(),
      }, { onConflict: "key" });
      if (error) throw error;
      return next;
    },
    onSuccess: async (next) => {
      setCopy(next);
      await qc.invalidateQueries({ queryKey: ["bonus-game-settings"] });
      toast("Bonus Game edits saved. ♡");
    },
    onError: (cause) => toast.error(cause instanceof Error ? cause.message : "The Bonus Game edits could not be saved."),
  });

  const saveRound = () => {
    const cleanedOptions = options.map((item) => item.trim()).filter(Boolean);
    const next: BonusSettings = {
      ...copy,
      title: gameTitle.trim() || "The Bonus Game",
      description,
      rounds: {
        ...(copy.rounds ?? {}),
        [number]: {
          title,
          prompt,
          options: cleanedOptions,
          originalResponse,
          answer,
        },
      },
    };
    persist.mutate(next);
  };

  const restoreRound = () => {
    const rounds = { ...(copy.rounds ?? {}) };
    delete rounds[number];
    persist.mutate({ ...copy, rounds });
  };

  const updateOption = (index: number, value: string) => {
    setOptions((items) => items.map((item, itemIndex) => itemIndex === index ? value : item));
  };
  const moveOption = (index: number, direction: -1 | 1) => {
    setOptions((items) => {
      const destination = index + direction;
      if (destination < 0 || destination >= items.length) return items;
      const next = [...items];
      [next[index], next[destination]] = [next[destination], next[index]];
      return next;
    });
  };

  if (settings.isError) return <p role="alert" className="text-sm text-destructive">The Bonus Game settings could not be loaded. Refresh and try again.</p>;
  if (settings.isLoading) return <p className="font-hand text-mauve">Opening the Bonus Game editing desk…</p>;

  return (
    <div className="studio-panel-stack">
      <section className="studio-panel space-y-3">
        <h3>Bonus Game introduction</h3>
        <label className="block text-sm">Game title<input className="studio-input mt-1" value={gameTitle} onChange={(event) => setGameTitle(event.target.value)} /></label>
        <label className="block text-sm">Introduction<textarea className="studio-input mt-1 min-h-24 w-full" value={description} onChange={(event) => setDescription(event.target.value)} /></label>
      </section>

      <section className="studio-panel space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><h3>Build a round</h3><p className="text-sm text-muted-foreground">Shape the prompt and its choices. Every answer is equally welcome; there are no right or wrong picks.</p></div>
          <label className="text-sm">Round<select className="studio-input mt-1" value={number} onChange={(event) => setNumber(Number(event.target.value))}>{bonusRounds.map((round) => <option key={round.number} value={round.number}>Round {round.number} · {round.title}</option>)}</select></label>
        </div>

        <label className="block text-sm">Round title<input className="studio-input mt-1" value={title} onChange={(event) => setTitle(event.target.value)} /></label>
        <label className="block text-sm">Scenario / prompt<textarea className="studio-input mt-1 min-h-28 w-full" value={prompt} onChange={(event) => setPrompt(event.target.value)} /></label>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><h4 className="font-semibold">Answer choices</h4><p className="text-sm text-muted-foreground">Each choice gets its own field. Add as many as the question needs.</p></div>
            <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">{options.filter((item) => item.trim()).length} choices</span>
          </div>
          {options.length > 0 ? (
            <div className="space-y-2">
              {options.map((option, index) => (
                <div key={index} className="flex items-center gap-2 rounded-xl border border-border bg-background/50 p-2">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary">{String.fromCharCode(65 + index)}</span>
                  <input
                    aria-label={`Choice ${index + 1}`}
                    className="studio-input min-w-0 flex-1"
                    value={option}
                    placeholder={`Write choice ${index + 1}…`}
                    onChange={(event) => updateOption(index, event.target.value)}
                  />
                  <div className="flex shrink-0 items-center gap-1">
                    <button type="button" className="studio-quiet-action !px-2 !py-2" aria-label={`Move choice ${index + 1} up`} title="Move up" disabled={index === 0} onClick={() => moveOption(index, -1)}><ChevronUp size={16} /></button>
                    <button type="button" className="studio-quiet-action !px-2 !py-2" aria-label={`Move choice ${index + 1} down`} title="Move down" disabled={index === options.length - 1} onClick={() => moveOption(index, 1)}><ChevronDown size={16} /></button>
                    <button type="button" className="studio-quiet-action !px-2 !py-2" aria-label={`Remove choice ${index + 1}`} title="Remove choice" onClick={() => { setOptions((items) => items.filter((_, itemIndex) => itemIndex !== index)); if (previewChoice === option) setPreviewChoice(""); }}><Trash2 size={15} /></button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-border p-5 text-center text-sm text-muted-foreground">This is an open-response round. Add choices whenever you want to make it multiple choice.</div>
          )}
          <button type="button" className="studio-quiet-action inline-flex items-center gap-2" onClick={() => setOptions((items) => [...items, ""])}><Plus size={16} /> Add a choice</button>
        </div>

        <section className="rounded-2xl border border-border bg-background/60 p-4" aria-label="Live player preview">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-muted-foreground"><Eye size={16} /> Live player preview</div>
          <div className="rounded-xl bg-muted/50 p-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Round {number} · {title || "A little question"}</span>
            <p className="mt-2 whitespace-pre-line font-medium">{prompt || "Your scenario will appear here…"}</p>
          </div>
          {options.filter((item) => item.trim()).length > 0 ? (
            <fieldset className="mt-3 space-y-2">
              <legend className="mb-2 font-hand text-mauve">What would you choose?</legend>
              {options.map((option, index) => option.trim() ? (
                <label key={index} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors ${previewChoice === option ? "border-primary bg-primary/10" : "border-border bg-background hover:bg-muted/60"}`}>
                  <input type="radio" name="bonus-editor-preview" checked={previewChoice === option} onChange={() => setPreviewChoice(option)} className="mt-1 accent-primary" />
                  <span>{option}</span>
                </label>
              ) : null)}
            </fieldset>
          ) : <p className="mt-3 text-sm text-muted-foreground">Players will see an open text response instead of choice buttons.</p>}
          <p className="mt-3 text-xs text-muted-foreground">No scores, no correct answers, no pressure. Players can also add their own thoughts.</p>
        </section>

        <label className="block text-sm">Original response<textarea className="studio-input mt-1 min-h-20 w-full" value={originalResponse} onChange={(event) => setOriginalResponse(event.target.value)} /></label>
        <label className="block text-sm">Expanded answer / keeper's reply<textarea className="studio-input mt-1 min-h-40 w-full" value={answer} onChange={(event) => setAnswer(event.target.value)} /></label>
        <div className="flex flex-wrap gap-2">
          <button className="studio-save-button" disabled={persist.isPending} onClick={saveRound}>{persist.isPending ? "Saving…" : "Save this round ♡"}</button>
          <button className="studio-quiet-action inline-flex items-center gap-2" disabled={persist.isPending || !copy.rounds?.[number]} onClick={restoreRound}><RotateCcw size={15} /> Restore recovered original</button>
        </div>
        <p className="text-xs text-muted-foreground">Your edits are saved as overrides. The recovered source rounds and players' saved answers stay untouched.</p>
      </section>
    </div>
  );
}
