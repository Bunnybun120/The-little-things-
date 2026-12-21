import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { bonusRounds, type BonusRound } from "@/data/bonus-game.generated";
import type { Json } from "@/integrations/supabase/types";

type BonusSettings = {
  title?: string;
  description?: string;
  rounds?: Record<number, Partial<BonusRound>>;
};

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
  const [options, setOptions] = useState(base.options.join("\n"));
  const [originalResponse, setOriginalResponse] = useState(base.originalResponse);
  const [answer, setAnswer] = useState(base.answer);
  const [gameTitle, setGameTitle] = useState("The Bonus Game");
  const [description, setDescription] = useState("322 rounds of hypotheticals, tiny confessions, questionable decisions, and a few very heartfelt detours. Pick an answer, add your own thoughts, and see what I said.");

  useEffect(() => {
    if (!settings.data) return;
    setCopy(settings.data);
    setGameTitle(settings.data.title ?? "The Bonus Game");
    setDescription(settings.data.description ?? "322 rounds of hypotheticals, tiny confessions, questionable decisions, and a few very heartfelt detours. Pick an answer, add your own thoughts, and see what I said.");
  }, [settings.data]);

  useEffect(() => {
    setTitle(current.title);
    setPrompt(current.prompt);
    setOptions(current.options.join("\n"));
    setOriginalResponse(current.originalResponse);
    setAnswer(current.answer);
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
    const next: BonusSettings = {
      ...copy,
      title: gameTitle.trim() || "The Bonus Game",
      description,
      rounds: {
        ...(copy.rounds ?? {}),
        [number]: {
          title,
          prompt,
          options: options.split("\n").map((item) => item.trim()).filter(Boolean),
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

  if (settings.isError) return <p role="alert" className="text-sm text-destructive">The Bonus Game settings could not be loaded. Refresh and try again.</p>;
  if (settings.isLoading) return <p className="font-hand text-mauve">Opening the Bonus Game editing desk…</p>;

  return (
    <div className="studio-panel-stack">
      <section className="studio-panel space-y-3">
        <h3>Bonus Game introduction</h3>
        <label className="block text-sm">Game title<input className="studio-input mt-1" value={gameTitle} onChange={(event) => setGameTitle(event.target.value)} /></label>
        <label className="block text-sm">Introduction<textarea className="studio-input mt-1 min-h-24 w-full" value={description} onChange={(event) => setDescription(event.target.value)} /></label>
      </section>
      <section className="studio-panel space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><h3>Edit a round</h3><p className="text-sm text-muted-foreground">Every original round is here. Your changes are saved as overrides, so the recovered source remains intact.</p></div>
          <label className="text-sm">Round<select className="studio-input mt-1" value={number} onChange={(event) => setNumber(Number(event.target.value))}>{bonusRounds.map((round) => <option key={round.number} value={round.number}>Round {round.number} · {round.title}</option>)}</select></label>
        </div>
        <label className="block text-sm">Round title<input className="studio-input mt-1" value={title} onChange={(event) => setTitle(event.target.value)} /></label>
        <label className="block text-sm">Scenario / prompt<textarea className="studio-input mt-1 min-h-28 w-full" value={prompt} onChange={(event) => setPrompt(event.target.value)} /></label>
        <label className="block text-sm">Choices (one per line; leave blank for open-response rounds)<textarea className="studio-input mt-1 min-h-36 w-full" value={options} onChange={(event) => setOptions(event.target.value)} /></label>
        <label className="block text-sm">Original response<textarea className="studio-input mt-1 min-h-20 w-full" value={originalResponse} onChange={(event) => setOriginalResponse(event.target.value)} /></label>
        <label className="block text-sm">Expanded answer / keeper's reply<textarea className="studio-input mt-1 min-h-40 w-full" value={answer} onChange={(event) => setAnswer(event.target.value)} /></label>
        <div className="flex flex-wrap gap-2">
          <button className="studio-save-button" disabled={persist.isPending} onClick={saveRound}>{persist.isPending ? "Saving…" : "Save this round ♡"}</button>
          <button className="studio-quiet-action" disabled={persist.isPending || !copy.rounds?.[number]} onClick={restoreRound}>Restore recovered original</button>
        </div>
      </section>
    </div>
  );
}
