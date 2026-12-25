import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ChevronDown, ChevronUp, Eye, Plus, RotateCcw, Trash2, ArrowRight } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { ReorderHandle } from "./ReorderHandle";
import { SaveFeedback } from "@/components/app/SaveFeedback";
import { useUnsavedChangesWarning } from "@/components/app/save-state";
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
  const [roundSearch, setRoundSearch] = useState("");
  const filteredRounds = useMemo(() => bonusRounds.filter((round) => !roundSearch.trim() || [String(round.number), round.title, round.prompt].join(" ").toLocaleLowerCase().includes(roundSearch.trim().toLocaleLowerCase())), [roundSearch]);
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
  const [dirty, setDirty] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  useUnsavedChangesWarning(dirty);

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
      setDirty(false);
      setLastSavedAt(new Date().toISOString());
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
    setDirty(true);
    setOptions((items) => items.map((item, itemIndex) => itemIndex === index ? value : item));
  };
  const reorderOption = (movedId: string, targetId: string, placement: "before" | "after") => {
    const from = Number(movedId); const to = Number(targetId);
    if (!Number.isInteger(from) || !Number.isInteger(to) || from === to) return;
    setDirty(true);
    setOptions((items) => { const next = [...items]; const [moved] = next.splice(from, 1); const target = to > from ? to - 1 : to; next.splice(Math.max(0, target + (placement === "after" ? 1 : 0)), 0, moved ?? ""); return next; });
  };

  const moveOption = (index: number, direction: -1 | 1) => {
    setDirty(true);
    setOptions((items) => {
      const destination = index + direction;
      if (destination < 0 || destination >= items.length) return items;
      const current = items[index];
      const target = items[destination];
      if (current === undefined || target === undefined) return items;
      const next = [...items];
      next[index] = target;
      next[destination] = current;
      return next;
    });
  };

  if (settings.isError) return <p role="alert" className="text-sm text-destructive">The Bonus Game settings could not be loaded. Refresh and try again.</p>;
  if (settings.isLoading) return <p className="font-hand text-mauve">Opening the Bonus Game editing desk…</p>;

  return (
    <div className="studio-panel-stack bonus-game-editor">
      <section className="studio-panel bonus-game-intro">
        <span className="studio-room-overline">THE LITTLE SIDE QUEST</span><h3>Shape the Bonus Game</h3>
        <p>Each round is a small conversation. Set the scene, offer choices, then reveal your answer after someone saves theirs.</p>
        <div className="bonus-editor-fields">
          <label className="bonus-editor-field"><span>Game name <small>The heading visitors see</small></span><input className="studio-input" value={gameTitle} onChange={(event) => { setDirty(true); setGameTitle(event.target.value); }} /></label>
          <label className="bonus-editor-field"><span>Welcome note <small>The introduction shown before the rounds</small></span><textarea className="studio-input" rows={3} value={description} onChange={(event) => { setDirty(true); setDescription(event.target.value); }} /></label>
        </div>
      </section>
      <section className="studio-panel bonus-round-builder">
        <div className="bonus-editor-section-head"><div><span className="studio-room-overline">ROUND BUILDER</span><h3>Choose a round to edit</h3><p>Pick any of the 322 recovered rounds. Changes are saved separately over the original archive.</p></div>
          <label className="bonus-round-picker"><span>Find a round <small>{filteredRounds.length} matching rounds</small></span><input className="studio-input" value={roundSearch} onChange={(event) => setRoundSearch(event.target.value)} placeholder="Search title, prompt or round number…"/><select className="studio-input" value={number} onChange={(event) => { if (dirty && !window.confirm("Discard unsaved changes to this round?")) return; setDirty(false); setNumber(Number(event.target.value)); }}><option value={number}>Current · #{number}</option>{filteredRounds.filter((round) => round.number !== number).map((round) => <option key={round.number} value={round.number}>#{round.number} · {round.title}</option>)}</select></label>
        </div>
        <div className="bonus-editor-fields">
          <label className="bonus-editor-field"><span>Round heading <small>A short title for this scenario</small></span><input className="studio-input" value={title} onChange={(event) => { setDirty(true); setTitle(event.target.value); }} placeholder="Give this round a title…" /></label>
          <label className="bonus-editor-field"><span>Scenario shown to the player <small>The actual question or situation they read</small></span><textarea className="studio-input" rows={5} value={prompt} onChange={(event) => { setDirty(true); setPrompt(event.target.value); }} placeholder="Write the scenario in the way you want the player to experience it…" /></label>
        </div>
        <div className="bonus-choice-editor">
          <div className="bonus-editor-section-head"><div><h4>Player answer choices</h4><p>Each row becomes one selectable radio option. Drag the grip to reorder, or use the arrows.</p></div><span className="bonus-choice-count">{options.filter((item) => item.trim()).length} choices</span></div>
          {options.length ? <div className="bonus-choice-list">{options.map((option, index) => (
            <div key={index} data-reorder-id={String(index)} className="bonus-choice-row">
              <ReorderHandle id={String(index)} label={option || ("choice " + (index + 1))} onMove={reorderOption} />
              <span className="bonus-choice-letter">{String.fromCharCode(65 + index)}</span>
              <input aria-label={"Answer choice " + (index + 1)} className="studio-input" value={option} placeholder={"Write answer choice " + (index + 1) + "…"} onChange={(event) => updateOption(index, event.target.value)} />
              <div className="bonus-choice-actions">
                <button type="button" className="studio-quiet-action" aria-label={"Move choice " + (index + 1) + " up"} title="Move up" disabled={index === 0} onClick={() => moveOption(index, -1)}><ChevronUp size={16} /></button>
                <button type="button" className="studio-quiet-action" aria-label={"Move choice " + (index + 1) + " down"} title="Move down" disabled={index === options.length - 1} onClick={() => moveOption(index, 1)}><ChevronDown size={16} /></button>
                <button type="button" className="studio-quiet-action" aria-label={"Remove choice " + (index + 1)} title="Remove choice" onClick={() => { setDirty(true); setOptions((items) => items.filter((_, itemIndex) => itemIndex !== index)); if (previewChoice === option) setPreviewChoice(""); }}><Trash2 size={15} /></button>
              </div>
            </div>
          ))}</div> : <div className="bonus-open-response-note"><b>Open-response round</b><span>Players write their own answer. Add choices below to make this multiple choice.</span></div>}
          <button type="button" className="bonus-add-choice" onClick={() => { setDirty(true); setOptions((items) => [...items, ""]); }}><Plus size={16} /> Add an answer choice</button>
        </div>
        <section className="bonus-live-preview" aria-label="Live player preview">
          <div className="bonus-preview-heading"><Eye size={16} /><b>What the player will see</b><span>LIVE PREVIEW</span></div>
          <div className="bonus-preview-paper"><span className="bonus-preview-kicker">ROUND {number} · {title || "A little question"}</span><p>{prompt || "Your scenario will appear here…"}</p></div>
          {options.some((item) => item.trim()) ? <fieldset className="bonus-preview-options"><legend>What would you choose?</legend>{options.map((option, index) => option.trim() ? <label key={index} className={previewChoice === option ? "selected" : ""}><input type="radio" name="bonus-editor-preview" checked={previewChoice === option} onChange={() => setPreviewChoice(option)} /><span>{option}</span></label> : null)}</fieldset> : <p className="bonus-preview-empty">The player will get a written-response box instead of choice buttons.</p>}
          <p className="bonus-preview-footnote">Personality-style answers only. No scores, no right answers, no pressure.</p>
        </section>
      </section>
      <section className="studio-panel bonus-keeper-response">
        <span className="studio-room-overline">THE REVEAL</span><h3>Your answer, in two parts</h3><p>These are shown after the player saves their own answer. They are not answer choices.</p>
        <label className="bonus-editor-field"><span>My original answer <small>The short first-person answer in the first speech bubble</small></span><textarea className="studio-input" rows={4} value={originalResponse} onChange={(event) => { setDirty(true); setOriginalResponse(event.target.value); }} placeholder="Write the original answer exactly as you want it revealed…" /></label>
        <label className="bonus-editor-field"><span>The longer version <small>Your expanded keeper reply, shown with the typing effect</small></span><textarea className="studio-input" rows={7} value={answer} onChange={(event) => { setDirty(true); setAnswer(event.target.value); }} placeholder="Add the extra context, story, explanation, or ramble here…" /></label>
        <SaveFeedback status={persist.isPending ? "saving" : persist.isError ? "error" : dirty ? "unsaved" : lastSavedAt ? "saved" : "idle"} lastSavedAt={lastSavedAt} error={persist.error?.message} />
        <div className="bonus-editor-save-row"><button className="studio-save-button" disabled={persist.isPending || !dirty} onClick={saveRound}>{persist.isPending ? "Saving this round…" : "Save this round ♡"}</button><button className="studio-quiet-action" disabled={persist.isPending || !copy.rounds?.[number]} onClick={() => { if (!window.confirm(dirty ? "Discard your unsaved edits and restore the original recovered round?" : "Restore the original recovered wording for this round?")) return; restoreRound(); }}><RotateCcw size={15} /> Restore original recovered round</button></div>
        <p className="bonus-preservation-note">Your edits are stored as overrides. The original 322-round source archive and every player's saved answer remain untouched.</p>
      </section>
      <section className="studio-panel bonus-import-nudge"><div><b>Looking for the recovered application replies?</b><p>That is a separate import. It safely fills missing prerecorded answers without replacing existing replies or drafts.</p></div><Link to="/studio" search={{ room: "archive" }}>Open recovered archive import <ArrowRight size={16} /></Link></section>
    </div>
  );
}
