import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Heart, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { TypedReply } from "@/components/app/TypedReply";
import { bonusRounds, type BonusRound } from "@/data/bonus-game.generated";

type BonusSettings = { title?: string; description?: string; rounds?: Record<number, Partial<BonusRound>> };

export const Route = createFileRoute("/bonus-game")({
  head: () => ({
    meta: [
      { title: "The Bonus Game · The Little Things Between Us" },
      { name: "description", content: "A little collection of playful, nosy, and heartfelt bonus rounds." },
      { property: "og:title", content: "The Bonus Game" },
      { property: "og:description", content: "322 little bonus rounds, each with a story behind it." },
    ],
  }),
  component: BonusGame,
});

function BonusGame() {
  const { ready, userId, error: authError } = useAuth();
  const queryClient = useQueryClient();
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState("");
  const [response, setResponse] = useState("");
  const overrides = useQuery({
    queryKey: ["bonus-game-settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("site_settings").select("value").eq("key", "bonus_game_settings").maybeSingle();
      if (error) throw error;
      return (data?.value ?? {}) as unknown as BonusSettings;
    },
  });
  const rounds = useMemo(() => bonusRounds.map((item) => ({ ...item, ...(overrides.data?.rounds?.[item.number] ?? {}) })), [overrides.data]);
  const round = rounds[index]!;
  const gameTitle = overrides.data?.title || "The Bonus Game";
  const gameDescription = overrides.data?.description || "322 rounds of hypotheticals, tiny confessions, questionable decisions, and a few very heartfelt detours. Pick an answer, add your own thoughts, and see what I said.";
  const answers = useQuery({
    queryKey: ["bonus-game-answers", userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase.from("bonus_game_answers").select("*").eq("user_id", userId!);
      if (error) throw error;
      return data;
    },
  });
  const saved = useMemo(() => answers.data?.find((item) => item.round_number === round.number), [answers.data, round.number]);
  const completed = answers.data?.filter((item) => item.answer.trim() || item.selected_option).length ?? 0;

  useEffect(() => {
    setChoice(saved?.selected_option ?? "");
    setResponse(saved?.answer ?? "");
  }, [round.number, round.title, saved?.selected_option, saved?.answer]);

  const save = useMutation({
    mutationFn: async () => {
      if (!userId) throw new Error("Please sign in to save your answers.");
      if (!choice && !response.trim()) throw new Error("Choose an option or write a little response first.");
      const { error } = await supabase.from("bonus_game_answers").upsert({
        user_id: userId,
        round_number: round.number,
        selected_option: choice || null,
        answer: response.trim(),
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id,round_number" });
      if (error) throw error;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["bonus-game-answers", userId] });
      toast("Tucked away safely. ♡");
    },
    onError: (cause) => toast.error(cause instanceof Error ? cause.message : "That answer could not be saved. Please try again."),
  });

  const go = (next: number) => {
    setIndex(Math.min(Math.max(next, 0), rounds.length - 1));
  };

  if (!ready) return <p className="font-hand text-mauve">Opening the little game…</p>;
  if (!userId) return (
    <div className="paper mx-auto max-w-xl p-8 text-center">
      <div className="text-4xl">🎀</div>
      <h1 className="my-3 text-3xl">Before we play…</h1>
      <p className="text-muted-foreground">Sign in so your answers to the Bonus Game can be saved to your account and picked up on another device.</p>
      {authError && <p role="alert" className="mt-3 text-sm text-destructive">{authError}</p>}
      <Link to="/login" className="mt-5 inline-block rounded-xl bg-primary px-5 py-2.5 font-bold text-primary-foreground">Sign in or create an account ♡</Link>
    </div>
  );
  if (answers.isError) return <p role="alert" className="text-destructive">The Bonus Game answers could not be loaded. Please refresh and try again.</p>;
  if (!answers.data) return <p className="font-hand text-mauve">Finding your place in the game…</p>;

  return (
    <div className="conversation-page bonus-game-page">
      <div className="eyebrow"><Sparkles size={14} className="inline" /> A little side quest</div>
      <header className="conversation-heading">
        <div>
          <h1>The Bonus Game</h1>
          <p>322 rounds of hypotheticals, tiny confessions, questionable decisions, and a few very heartfelt detours. Pick an answer, add your own thoughts, and see what I said.</p>
        </div>
        <div className="conversation-progress">
          <label htmlFor="bonus-round-picker">Your place in the game</label>
          <select id="bonus-round-picker" value={index} onChange={(event) => go(Number(event.target.value))}>
            {rounds.map((item, itemIndex) => <option key={item.number} value={itemIndex}>Round {item.number} · {item.title}</option>)}
          </select>
          <div className="conversation-progress-copy"><span>{completed} of {rounds.length} answered</span><span>{Math.round((completed / rounds.length) * 100)}%</span></div>
          <div className="conversation-progress-track" role="progressbar" aria-label="Bonus Game progress" aria-valuenow={completed} aria-valuemin={0} aria-valuemax={rounds.length}><span style={{ width: `${(completed / bonusRounds.length) * 100}%` }} /></div>
        </div>
      </header>

      <article className="paper question-workspace bonus-round-workspace">
        <div className="question-chapter-heading">
          <div><span>ROUND {round.number} OF {bonusRounds.length}</span><h2>{round.title || "A little question"}</h2></div>
          {saved && <span className="question-progress-note"><Heart size={13} className="inline" /> saved</span>}
        </div>
        <div className="bubble-me question-prompt">
          <span className="bubble-label text-mauve">A little scenario · No. {round.number}</span>
          <p className="question-prompt-text whitespace-pre-line">{round.prompt}</p>
        </div>

        {round.options.length > 0 && (
          <fieldset className="answer-editor mt-5">
            <legend className="mb-3 font-hand text-mauve">What would you choose?</legend>
            <div className="grid gap-2">
              {round.options.map((option) => (
                <label key={option} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors ${choice === option ? "border-primary bg-primary/10" : "border-border bg-background/50 hover:bg-muted/60"}`}>
                  <input type="radio" name={`bonus-round-${round.number}`} value={option} checked={choice === option} onChange={() => setChoice(option)} className="mt-1 accent-primary" />
                  <span>{option}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <div className="answer-editor mt-5">
          <label htmlFor="bonus-response" className="ml-2 font-hand text-mauve">{round.options.length ? "Anything you'd like to add? (optional)" : "Your answer…"} </label>
          <textarea id="bonus-response" value={response} onChange={(event) => setResponse(event.target.value)} rows={5} placeholder="No perfect answers here. Ramble if you feel like it." />
          <div className="question-actions">
            <button className="question-send" onClick={() => save.mutate()} disabled={save.isPending}>{save.isPending ? "Saving…" : "Save my answer ♡"}</button>
          </div>
          {save.isError && <p role="alert" className="text-sm text-destructive">{save.error.message}</p>}
        </div>

        {saved && (
          <div className="mt-7 space-y-4 border-t border-border pt-6">
            <div className="bubble-you"><span className="bubble-label">My original answer</span><p className="whitespace-pre-line">{round.originalResponse}</p></div>
            <div className="rounded-2xl bg-muted/50 p-5">
              <span className="bubble-label text-mauve">The longer version</span>
              <TypedReply text={round.answer} mode="instant" charDelayMs={0} indicatorMs={0} />
            </div>
          </div>
        )}

        <div className="question-navigation">
          <button className="question-nav-secondary" onClick={() => go(index - 1)} disabled={index === 0}><ChevronLeft size={16} /> Previous round</button>
          <button className="question-nav-primary" onClick={() => go(index + 1)} disabled={index === rounds.length - 1}>Next little round <ChevronRight size={16} /></button>
        </div>
        <p className="question-note">Your answers are saved to your account. You can revisit any round whenever you like. ♡</p>
      </article>
    </div>
  );
}
