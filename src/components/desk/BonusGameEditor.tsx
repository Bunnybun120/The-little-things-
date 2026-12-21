import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { BookOpen, ChevronDown, ChevronUp, Eye, Plus, RotateCcw, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { bonusRounds, type BonusRound } from "@/data/bonus-game.generated";
import type { Json } from "@/integrations/supabase/types";

type BonusSettings = {
  title?: string;
  description?: string;
  rounds?: Record<number, Partial<BonusRound>>;
};

const defaultDescription = "322 rounds of hypotheticals, tiny confessions, questionable decisions, and a few very heartfelt detours. Pick an answer, add your own thoughts, and see what I said.";

const fieldClass = "mt-2 block w-full min-w-0 rounded-xl border border-border bg-background px-3 py-3 text-sm leading-relaxed text-foreground shadow-sm placeholder:text-muted-foreground/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring";
const fieldLabelClass = "block text-sm font-semibold text-foreground";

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
        [number]: { title, prompt, options: cleanedOptions, originalResponse, answer },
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
    <div className="studio-panel-stack bonus-editor">
      <section className="studio-panel space-y-4">
        <div>
          <span className="eyebrow">THE GAME AS A WHOLE</span>
          <h3 className="mt-1">Game introduction</h3>
          <p className="mt-1 text-sm text-muted-foreground">These two fields appear at the top of the visitor-facing Bonus Game page.</p>
        </div>
        <label className={fieldLabelClass}>Game name
          <input className={fieldClass} value={gameTitle} onChange={(event) => setGameTitle(event.target.value)} placeholder="The Bonus Game" />
        </label>
        <label className={fieldLabelClass}>Welcome message
          <textarea className={fieldClass} rows={3} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Tell players what this game is about…" />
        </label>
      </section>

      <section className="studio-panel space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="eyebrow">ROUND EDITOR · 322 ROUNDS</span>
            <h3 className="mt-1">Choose a round to edit</h3>
            <p className="mt-1 text-sm text-muted-foreground">Pick a round from the list. Your changes apply only to that round.</p>
          </div>
          <label className={fieldLabelClass + " sm:w-64"}>Round number and title
            <select className={fieldClass} value={number} onChange={(event) => setNumber(Number(event.target.value))}>
              {bonusRounds.map((round) => <option key={round.number} value={round.number}>Round {round.number} — {round.title}</option>)}
            </select>
          </label>
        </div>

        <div className="rounded-xl border border-border bg-muted/30 p-4">
          <span className="eyebrow">PART 1 · WHAT THE PLAYER SEES</span>
          <p className="mt-1 text-sm text-muted-foreground">This is the actual question card shown before someone answers.</p>
          <label className={fieldLabelClass + " mt-4"}>Short round heading
            <input className={fieldClass} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="A short title for this round" />
            <span className="mt-1 block text-xs font-normal text-muted-foreground">Example: “A perfect Sunday” or “The impossible choice”.</span>
          </label>
          <label className={fieldLabelClass + " mt-4"}>The scenario / question
            <textarea className={fieldClass} rows={5} value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="Write the full situation or question players will read…" />
            <span className="mt-1 block text-xs font-normal text-muted-foreground">Write exactly what you want the player to read. This is not your answer.</span>
          </label>
        </div>

        <div className="rounded-xl border border-border bg-muted/30 p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <span className="eyebrow">PART 2 · PLAYER CHOICES</span>
              <h4 className="mt-1 font-semibold">What can they pick?</h4>
              <p className="mt-1 text-sm text-muted-foreground">Each row becomes one selectable answer. There are no right or wrong answers.</p>
            </div>
            <span className="rounded-full bg-background px-3 py-1 text-xs font-semibold">{options.filter((item) => item.trim()).length} choices</span>
          </div>
          {options.length > 0 ? (
            <div className="mt-4 space-y-2">
              {options.map((option, index) => (
                <div key={index} className="flex min-w-0 items-center gap-2 rounded-xl border border-border bg-background p-2">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary">{String.fromCharCode(65 + index)}</span>
                  <input aria-label={`Choice ${index + 1}`} className={fieldClass + " mt-0 flex-1"} value={option} placeholder={`Choice ${index + 1} — write the answer players can choose`} onChange={(event) => updateOption(index, event.target.value)} />
                  <div className="flex shrink-0 items-center gap-1">
                    <button type="button" className="studio-quiet-action !m-0 !px-2 !py-2" aria-label={`Move choice ${index + 1} up`} disabled={index === 0} onClick={() => moveOption(index, -1)}><ChevronUp size={16} /></button>
                    <button type="button" className="studio-quiet-action !m-0 !px-2 !py-2" aria-label={`Move choice ${index + 1} down`} disabled={index === options.length - 1} onClick={() => moveOption(index, 1)}><ChevronDown size={16} /></button>
                    <button type="button" className="studio-quiet-action !m-0 !px-2 !py-2" aria-label={`Remove choice ${index + 1}`} onClick={() => { setOptions((items) => items.filter((_, itemIndex) => itemIndex !== index)); if (previewChoice === option) setPreviewChoice(""); }}><Trash2 size={15} /></button>
                  </div>
                </div>
              ))}
            </div>
          ) : <p className="mt-4 rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">No multiple-choice options. Players will answer in their own words.</p>}
          <button type="button" className="studio-quiet-action mt-3 inline-flex items-center gap-2" onClick={() => setOptions((items) => [...items, ""])}><Plus size={16} /> Add another answer choice</button>
        </div>

        <section className="rounded-xl border border-border bg-background p-4" aria-label="Live player preview">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-muted-foreground"><Eye size={16} /> PREVIEW · WHAT PLAYERS WILL SEE</div>
          <div className="rounded-xl bg-muted/50 p-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Round {number} · {title || "Your round title"}</span>
            <p className="mt-2 whitespace-pre-line font-medium">{prompt || "Your question will appear here…"}</p>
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
          <p className="mt-3 text-xs text-muted-foreground">Every choice is valid. Players may also write a little extra underneath.</p>
        </section>

        <div className="rounded-xl border border-border bg-muted/30 p-4">
          <span className="eyebrow">PART 3 · YOUR REPLY</span>
          <h4 className="mt-1 font-semibold">What they see after saving their answer</h4>
          <p className="mt-1 text-sm text-muted-foreground">These are your prerecorded answers. They are revealed after the player saves their response, not shown as choices.</p>
          <label className={fieldLabelClass + " mt-4"}>Your short / original answer
            <textarea className={fieldClass} rows={3} value={originalResponse} onChange={(event) => setOriginalResponse(event.target.value)} placeholder="Your original answer in a few words or sentences…" />
            <span className="mt-1 block text-xs font-normal text-muted-foreground">This appears as “My original answer” in the reveal.</span>
          </label>
          <label className={fieldLabelClass + " mt-4"}>Your longer answer / story
            <textarea className={fieldClass} rows={7} value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder="Add the full explanation, story, or ramble you want to reveal…" />
            <span className="mt-1 block text-xs font-normal text-muted-foreground">This appears as “The longer version” and is typed out for the player.</span>
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          <button className="studio-save-button" disabled={persist.isPending} onClick={saveRound}>{persist.isPending ? "Saving this round…" : "Save this round ♡"}</button>
          <button className="studio-quiet-action !mt-0 inline-flex items-center gap-2" disabled={persist.isPending || !copy.rounds?.[number]} onClick={restoreRound}><RotateCcw size={15} /> Restore recovered original</button>
        </div>
        <p className="text-xs text-muted-foreground">Edits are stored separately as overrides. The recovered 322-round source and players’ saved answers are not changed.</p>
      </section>
    </div>
  );
}
