/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Heart, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { TypedReply } from "@/components/app/TypedReply";
import { VoiceMessageComposer } from "@/components/keeps/VoiceMessageComposer";
import { bonusRounds, type BonusRound } from "@/data/bonus-game.generated";

type BonusSettings = { title?: string; description?: string; rounds?: Record<number, Partial<BonusRound>> };
type SavedBonusAnswer = { round_number: number; selected_option: string | null; answer: string; updated_at: string; voice_path?: string | null; voice_duration_ms?: number | null };

const localAnswersKey = (userId: string) => `little-things-bonus-game-v1:${userId}`;
function readLocalAnswers(userId: string): SavedBonusAnswer[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(localAnswersKey(userId)) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((row): row is SavedBonusAnswer => row && typeof row === "object" && typeof row.round_number === "number" && typeof row.answer === "string" && (typeof row.selected_option === "string" || row.selected_option === null) && typeof row.updated_at === "string") : [];
  } catch { return []; }
}
function writeLocalAnswers(userId: string, rows: SavedBonusAnswer[]) {
  if (typeof window === "undefined") return;
  try { window.localStorage.setItem(localAnswersKey(userId), JSON.stringify(rows)); } catch { /* Local fallback is best-effort. */ }
}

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
  const { ready, userId, isOwner, error: authError } = useAuth();
  const queryClient = useQueryClient();
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState("");
  const [response, setResponse] = useState("");
  const [voicePath, setVoicePath] = useState("");
  const [voiceDuration, setVoiceDuration] = useState(0);
  const overrides = useQuery({
    queryKey: ["bonus-game-settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("site_settings").select("value").eq("key", "bonus_game_settings").maybeSingle();
      if (error) throw error;
      return (data?.value ?? {}) as unknown as BonusSettings;
    },
  });
  const rounds = useMemo<BonusRound[]>(() => bonusRounds.map((item) => ({ ...item, ...(overrides.data?.rounds?.[item.number] ?? {}) }) as BonusRound), [overrides.data]);
  const round = rounds[index]!;
  const gameTitle = overrides.data?.title || "The Bonus Game";
  const gameDescription = overrides.data?.description || "322 rounds of hypotheticals, tiny confessions, questionable decisions, and a few very heartfelt detours. Pick an answer, add your own thoughts, and see what I said.";
  // Restore the Keeper's original first-person answers from the recovered
  // 322-round archive for the owner account only. Existing edited answers are
  // deliberately preserved; only missing rounds are backfilled.
  const archiveRestore = useQuery({
    queryKey: ["bonus-game-owner-archive-restore", userId],
    enabled: Boolean(userId && isOwner),
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("bonus_game_answers")
        .select("round_number")
        .eq("user_id", userId!);
      if (error) throw error;
      const existing = new Set((data ?? []).map((item: { round_number: number }) => item.round_number));
      const missing = bonusRounds
        .filter((item) => !existing.has(item.number) && item.originalResponse.trim())
        .map((item) => ({
          user_id: userId!,
          round_number: item.number,
          selected_option: null,
          answer: item.originalResponse.trim(),
          updated_at: new Date().toISOString(),
        }));
      if (missing.length) {
        const { error: saveError } = await (supabase as any).from("bonus_game_answers")
          .upsert(missing, { onConflict: "user_id,round_number", ignoreDuplicates: true });
        if (saveError) throw saveError;
      }
      return { restored: missing.length };
    },
  });
  const answers = useQuery<{ rows: SavedBonusAnswer[]; synced: boolean }>({
    queryKey: ["bonus-game-answers", userId],
    enabled: Boolean(userId) && (!isOwner || archiveRestore.isSuccess || archiveRestore.isError),
    queryFn: async () => {
      const local = readLocalAnswers(userId!);
      const { data, error } = await (supabase as any).from("bonus_game_answers").select("*").eq("user_id", userId!);
      if (error) return { rows: local, synced: false };
      const rows = (data ?? []) as SavedBonusAnswer[];
      const remoteByRound = new Map<number, SavedBonusAnswer>(rows.map((item) => [item.round_number, item]));
      const pending = local.filter((item) => {
        const remote = remoteByRound.get(item.round_number);
        return !remote || new Date(item.updated_at).getTime() > new Date(remote.updated_at).getTime();
      });
      if (pending.length) {
        const { error: syncError } = await (supabase as any).from("bonus_game_answers").upsert(
          pending.map((item) => ({ ...item, user_id: userId! })),
          { onConflict: "user_id,round_number" },
        );
        if (syncError) return { rows: [...rows.filter((item) => !pending.some((localItem) => localItem.round_number === item.round_number)), ...pending], synced: false };
        const { data: refreshed, error: refreshError } = await (supabase as any).from("bonus_game_answers").select("*").eq("user_id", userId!);
        if (!refreshError) return { rows: (refreshed ?? []) as SavedBonusAnswer[], synced: true };
      }
      return { rows, synced: true };
    },
  });
  const saved = useMemo(() => answers.data?.rows.find((item) => item.round_number === round.number), [answers.data, round.number]);
  const completed = answers.data?.rows.filter((item) => item.answer.trim() || item.selected_option || item.voice_path).length ?? 0;
  const voiceUrl = useQuery({ queryKey: ["bonus-game-voice-url", userId, saved?.voice_path], enabled: Boolean(userId && saved?.voice_path), queryFn: async () => { const { data, error } = await supabase.storage.from("little-things-personal-voice").createSignedUrl(saved!.voice_path!, 3600); if (error) throw error; return data.signedUrl; } });


  useEffect(() => {
    setChoice(saved?.selected_option ?? "");
    setResponse(saved?.answer ?? "");
    setVoicePath(saved?.voice_path ?? "");
    setVoiceDuration(saved?.voice_duration_ms ?? 0);
  }, [round.number, round.title, saved?.selected_option, saved?.answer, saved?.voice_path, saved?.voice_duration_ms]);

  const save = useMutation({
    mutationFn: async () => {
      if (!userId) throw new Error("Please sign in to save your answers.");
      if (!choice && !response.trim() && !voicePath) throw new Error("Choose an option, write a response, or record a little voice answer first.");
      const record: SavedBonusAnswer = {
        round_number: round.number,
        selected_option: choice || null,
        answer: response.trim(),
        voice_path: voicePath || null,
        voice_duration_ms: voicePath ? voiceDuration : null,
        updated_at: new Date().toISOString(),
      };
      const { error } = await (supabase as any).from("bonus_game_answers").upsert({
        ...record,
        user_id: userId,
      }, { onConflict: "user_id,round_number" });
      if (error) {
        const local = readLocalAnswers(userId);
        writeLocalAnswers(userId, [...local.filter((item) => item.round_number !== round.number), record]);
        return { record, synced: false };
      }
      return { record, synced: true };
    },
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: ["bonus-game-answers", userId] });
      if (result.synced) toast("Tucked away safely in your account. ♡");
      else toast("Saved on this browser for now. Account sync is unavailable. ♡");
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
  if (!answers.data) return <p className="font-hand text-mauve">Finding your place in the game…</p>;

  return (
    <div className="conversation-page bonus-game-page">
      <div className="eyebrow"><Sparkles size={14} className="inline" /> A little side quest</div>
      <header className="conversation-heading">
        <div>
          <h1>{gameTitle}</h1>
          <p>{gameDescription}</p>
        </div>
        <div className="conversation-progress">
          <label htmlFor="bonus-round-picker">Your place in the game</label>
          <select id="bonus-round-picker" value={index} onChange={(event) => go(Number(event.target.value))}>
            {rounds.map((item, itemIndex) => <option key={item.number} value={itemIndex}>Round {item.number} · {item.title}</option>)}
          </select>
          <div className="conversation-progress-copy"><span>{completed} of {rounds.length} answered</span><span>{Math.round((completed / rounds.length) * 100)}%</span></div>
          <div className="conversation-progress-track" role="progressbar" aria-label="Bonus Game progress" aria-valuenow={completed} aria-valuemin={0} aria-valuemax={rounds.length}><span style={{ width: `${(completed / rounds.length) * 100}%` }} /></div>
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
          <textarea id="bonus-response" value={response} onChange={(event) => setResponse(event.target.value)} rows={5} placeholder="No perfect answers here. Ramble if you feel like it — or record your answer below." />
          <VoiceMessageComposer key={round.number} connectionId="personal" userId={userId} personal onUploaded={(path, duration) => { setVoicePath(path); setVoiceDuration(duration); }} />
          {voiceUrl.data && <div className="mt-3 rounded-xl bg-violet-50 p-3"><span className="mb-1 block text-xs font-semibold">🎙️ Your saved voice answer</span><audio controls preload="none" src={voiceUrl.data} className="w-full" /></div>}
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
              <TypedReply text={round.answer} mode="typing" charDelayMs={18} indicatorMs={850} />
            </div>
          </div>
        )}

        <div className="question-navigation">
          <button className="question-nav-secondary" onClick={() => go(index - 1)} disabled={index === 0}><ChevronLeft size={16} /> Previous round</button>
          <button className="question-nav-primary" onClick={() => go(index + 1)} disabled={index === rounds.length - 1}>Next little round <ChevronRight size={16} /></button>
        </div>
        <p className="question-note">{answers.data.synced ? "Your answers are saved to your account. You can revisit any round whenever you like. ♡" : "Account sync is unavailable right now. Your answers are saved on this browser for now. ♡"}</p>
      </article>
    </div>
  );
}
