import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { BookmarkCheck, Heart, Shuffle } from "lucide-react";
import { bankQuery } from "@/lib/bank";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useUnsavedChangesWarning } from "@/components/app/save-state";

type JarSlip = { id: string; chapter: string; text: string };
type CustomJarQuestion = { id: string; text: string; createdAt: string };
type JarMemory = { favorites: string[]; answers: Record<string, string>; remaining: string[]; customQuestions: CustomJarQuestion[]; updatedAt?: string | undefined };
const STORAGE_KEY = "little-things-question-jar-v1";

function parseJarMemory(value: unknown): JarMemory {
  const source = value && typeof value === "object" ? value as Partial<JarMemory> : {};
  return {
    favorites: Array.isArray(source.favorites) ? source.favorites.filter((id): id is string => typeof id === "string") : [],
    answers: source.answers && typeof source.answers === "object" && !Array.isArray(source.answers) ? source.answers as Record<string, string> : {},
    remaining: Array.isArray(source.remaining) ? source.remaining.filter((id): id is string => typeof id === "string") : [],
    customQuestions: Array.isArray(source.customQuestions) ? source.customQuestions.filter((item): item is CustomJarQuestion => Boolean(item && typeof item.id === "string" && typeof item.text === "string" && typeof item.createdAt === "string")) : [],
    updatedAt: typeof source.updatedAt === "string" ? source.updatedAt : undefined,
  };
}

function shuffle<T,>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const left = copy[i]!;
    const right = copy[j]!;
    copy[i] = right;
    copy[j] = left;
  }
  return copy;
}

export const Route = createFileRoute("/jar")({
  head: () => ({
    meta: [
      { title: "The Little Question Jar · The Little Things Between Us" },
      { name: "description", content: "Pull a random little question from the jar." },
      { property: "og:title", content: "The Little Question Jar" },
      { property: "og:description", content: "Pull a random little question from the jar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Jar,
});

function Jar() {
  const bank = useQuery(bankQuery("jar", "visitor"));
  const { userId, ready: authReady } = useAuth();
  const storageKey = userId ? STORAGE_KEY + ":" + userId : STORAGE_KEY + ":guest";
  const jarMemoryQuery = useQuery({
    queryKey: ["question-jar-memory", userId],
    enabled: authReady && Boolean(userId),
    queryFn: async () => {
      if (!userId) return null;
      const { data, error } = await supabase.from("question_jar_memories").select("favorites,answers,remaining,custom_questions,updated_at").eq("user_id", userId).maybeSingle();
      if (error) throw error;
      return data ? parseJarMemory({ ...data, customQuestions: data.custom_questions, updatedAt: data.updated_at }) : null;
    },
  });
  const [cloudLoadedFor, setCloudLoadedFor] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const { mutate: syncJarMemory, isPending: isSyncing } = useMutation({
    mutationFn: async ({ uid, next }: { uid: string; next: JarMemory }) => {
      const { error } = await supabase.from("question_jar_memories").upsert({
        user_id: uid,
        favorites: next.favorites,
        answers: next.answers,
        remaining: next.remaining,
        custom_questions: next.customQuestions,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
    },
    onSuccess: () => setSyncError(null),
    onError: (error) => setSyncError(error instanceof Error ? error.message : "Your jar could not sync yet."),
  });
  const all = useMemo<JarSlip[]>(
    () => (bank.data ?? []).filter((chapter) => !chapter.hidden).flatMap((chapter) =>
      chapter.questions.filter((question) => !question.hidden && !question.archived_at)
        .map((question) => ({ id: question.id, chapter: chapter.title, text: question.text })),
    ),
    [bank.data],
  );
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [memory, setMemory] = useState<JarMemory>({ favorites: [], answers: {}, remaining: [], customQuestions: [] });
  const [loaded, setLoaded] = useState(false);
  const [loadedForKey, setLoadedForKey] = useState<string | null>(null);
  const [showFavorites, setShowFavorites] = useState(false);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customDraft, setCustomDraft] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [answerDraft, setAnswerDraft] = useState("");
  const [answerDraftDirty, setAnswerDraftDirty] = useState(false);
  useUnsavedChangesWarning(answerDraftDirty);

  useEffect(() => {
    if (!authReady) return;
    setLoaded(false);
    setLoadedForKey(null);
    setCloudLoadedFor(null);
    setSyncError(null);
    setCurrentId(null);
    setShowFavorites(false);
    setAnswerDraft("");
    setAnswerDraftDirty(false);
    try {
      const raw = window.localStorage.getItem(storageKey) ?? (!userId ? window.localStorage.getItem(STORAGE_KEY) : null);
      setMemory(raw ? parseJarMemory(JSON.parse(raw)) : { favorites: [], answers: {}, remaining: [], customQuestions: [] });
    } catch { setMemory({ favorites: [], answers: {}, remaining: [], customQuestions: [] }); }
    setLoaded(true);
    setLoadedForKey(storageKey);
  }, [authReady, storageKey, userId]);

  useEffect(() => {
    if (!loaded || loadedForKey !== storageKey || !userId || !jarMemoryQuery.isSuccess || cloudLoadedFor === userId) return;
    const cloud = jarMemoryQuery.data ?? { favorites: [], answers: {}, remaining: [], customQuestions: [] };
    const localIsNewer = Date.parse(memory.updatedAt ?? "") > Date.parse(cloud.updatedAt ?? "");
    const merged: JarMemory = {
      favorites: [...new Set([...memory.favorites, ...cloud.favorites])],
      answers: localIsNewer ? { ...cloud.answers, ...memory.answers } : { ...memory.answers, ...cloud.answers },
      remaining: localIsNewer && memory.remaining.length ? memory.remaining : cloud.remaining.length ? cloud.remaining : memory.remaining,
      customQuestions: [...new Map([...cloud.customQuestions, ...memory.customQuestions].map((item) => [item.id, item])).values()],
      updatedAt: localIsNewer ? memory.updatedAt : cloud.updatedAt ?? memory.updatedAt,
    };
    setMemory(merged);
    setCloudLoadedFor(userId);
  }, [loaded, loadedForKey, storageKey, userId, jarMemoryQuery.isSuccess, jarMemoryQuery.data, cloudLoadedFor, memory]);

  useEffect(() => {
    if (!loaded || loadedForKey !== storageKey) return;
    try { window.localStorage.setItem(storageKey, JSON.stringify(memory)); }
    catch { /* The jar remains usable when browser storage is unavailable. */ }
    if (userId && cloudLoadedFor === userId && jarMemoryQuery.isSuccess) {
      syncJarMemory({ uid: userId, next: memory });
    }
  }, [loaded, loadedForKey, memory, storageKey, userId, cloudLoadedFor, jarMemoryQuery.isSuccess, syncJarMemory]);

  const customSlips = memory.customQuestions.map((item) => ({ id: item.id, chapter: "Your own little questions", text: item.text }));
  const allSlips = [...all, ...customSlips];
  const visibleSlips = allSlips.filter((slip) => !searchTerm.trim() || (slip.chapter + " " + slip.text).toLowerCase().includes(searchTerm.trim().toLowerCase()));
  const current = allSlips.find((slip) => slip.id === currentId) ?? null; 
  const today = new Date();
  const dayNumber = Math.floor(new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime() / 86400000);
  const dailySlip = all.length ? all[((dayNumber % all.length) + all.length) % all.length] : null;
  const trailGroups = useMemo(() => {
    const grouped = new Map<string, JarSlip[]>();
    for (const slip of all) grouped.set(slip.chapter, [...(grouped.get(slip.chapter) ?? []), slip]);
    return [...grouped.entries()].map(([chapter, slips]) => ({ chapter, slips }));
  }, [all]);
  const favoriteSlips = allSlips.filter((slip) => memory.favorites.includes(slip.id));
  const answerCount = Object.values(memory.answers).filter((answer) => answer.trim()).length;
  function addCustomQuestion() { const text = customDraft.trim(); if (!text) return; const item = { id: "custom-" + crypto.randomUUID(), text, createdAt: new Date().toISOString() }; setMemory((previous) => ({ ...previous, customQuestions: [...previous.customQuestions, item], updatedAt: new Date().toISOString() })); setCustomDraft(""); setShowCustomForm(false); setCurrentId(item.id); setShowFavorites(false); }
  const jarReady = loaded && (!userId || cloudLoadedFor === userId || jarMemoryQuery.isError);

  useEffect(() => {
    setAnswerDraft(currentId ? memory.answers[currentId] ?? "" : "");
    setAnswerDraftDirty(false);
  }, [currentId, memory.answers]);

  function pullNext() {
    if (!allSlips.length) return;
    if (answerDraftDirty && !window.confirm("Discard this unsaved jar answer and pull another question?")) return;
    let deck = memory.remaining.filter((id) => allSlips.some((slip) => slip.id === id));
    if (!deck.length) deck = shuffle(allSlips.filter((slip) => slip.id !== currentId).map((slip) => slip.id));
    const [next, ...rest] = deck;
    if (next) {
      setCurrentId(next);
      setMemory((previous) => ({ ...previous, remaining: rest, updatedAt: new Date().toISOString() }));
      setShowFavorites(false);
    }
  }

  function saveAnswer() {
    if (!current) return;
    setMemory((previous) => ({ ...previous, answers: { ...previous.answers, [current.id]: answerDraft }, updatedAt: new Date().toISOString() }));
    setAnswerDraftDirty(false);
  }

  function openSlip(slip: JarSlip) {
    if (answerDraftDirty && !window.confirm("Discard this unsaved jar answer and open another question?")) return;
    setCurrentId(slip.id);
    setShowFavorites(false);
  } 

  function startTrail(slips: JarSlip[]) {
    if (!slips.length) return;
    if (answerDraftDirty && !window.confirm("Discard this unsaved jar answer and begin a new question trail?")) return;
    const ids = slips.map((slip) => slip.id);
    setCurrentId(ids[0] ?? null);
    setMemory((previous) => ({ ...previous, remaining: [...ids.slice(1), ...previous.remaining.filter((id) => !ids.includes(id))], updatedAt: new Date().toISOString() }));
    setShowFavorites(false);
  }

  return (
    <div className="question-jar-page min-w-0 w-full">
      <div className="eyebrow">A tiny interruption</div>
      <h1 className="my-2 text-4xl">Pick a little question.</h1>
      <p className="max-w-2xl text-muted-foreground">
        No chapters, no order. Just a random thing to ask each other when the conversation needs a little spark. ({allSlips.length} slips in the jar)
      </p>
      <div className="paper question-jar-card mt-5 p-6 md:p-10">
        {showFavorites ? (
          <section aria-label="Favorite questions">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div><span className="bubble-label text-mauve">Kept close</span><h2 className="mt-1 text-2xl">Your little favorites</h2></div>
              <button className="rounded-xl border px-3 py-2 text-sm" onClick={() => setShowFavorites(false)}>Back to the jar</button>
            </div>
            {favoriteSlips.length ? (
              <div className="grid gap-3">
                {favoriteSlips.map((slip) => (
                  <button key={slip.id} onClick={() => openSlip(slip)} className="rounded-xl border border-border/70 bg-background/70 p-4 text-left transition hover:border-primary">
                    <span className="bubble-label text-mauve">{slip.chapter}</span><span className="mt-1 block">{slip.text}</span>
                  </button>
                ))}
              </div>
            ) : <p className="text-muted-foreground">Nothing tucked away yet. Pull a slip and tap the heart to keep it.</p>}
          </section>
        ) : current ? (
          <div key={current.id} className="bubble-me fade-in">
            <span className="bubble-label text-mauve">{current.chapter}</span>
            <p className="question-jar-prompt">{current.text}</p>
            <button disabled={!jarReady} onClick={() => setMemory((previous) => ({
              ...previous,
              updatedAt: new Date().toISOString(),
              favorites: previous.favorites.includes(current.id)
                ? previous.favorites.filter((id) => id !== current.id)
                : [...previous.favorites, current.id],
            }))} className="mt-4 inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm">
              <Heart size={16} fill={memory.favorites.includes(current.id) ? "currentColor" : "none"} />
              {memory.favorites.includes(current.id) ? "Saved to favorites" : "Keep this question"}
            </button>
            <label className="mt-6 block text-sm font-semibold" htmlFor="jar-answer">Your answer</label>
            <textarea id="jar-answer" disabled={!jarReady} value={answerDraft} onChange={(event) => { setAnswerDraft(event.target.value); setAnswerDraftDirty(true); }}
              placeholder="There's room for the long version..." rows={4}
              className="mt-2 w-full rounded-xl border border-border bg-background/80 p-3 text-foreground outline-none focus:ring-2 focus:ring-primary/40" />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">{userId ? (jarMemoryQuery.isError || syncError ? "Saved on this device; account sync is paused." : cloudLoadedFor !== userId || isSyncing ? "Syncing your jar…" : "Saved to your account and this browser.") : "Saved on this browser when you tap save."}</span>
              <button disabled={!jarReady || !answerDraftDirty} onClick={saveAnswer} className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">Save my answer</button>
            </div>
          </div>
        ) : <p className="font-hand text-lg text-mauve">The jar is full of folded little slips. Go on, pull one out ♡</p>}

        <div className="mt-6 flex flex-wrap gap-2">
          <button type="button" onClick={() => setShowCustomForm((value) => !value)} className="rounded-xl border px-4 py-2 text-sm font-semibold">＋ Write your own question</button>
          <button disabled={!allSlips.length || !jarReady} onClick={pullNext} className="question-jar-action inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 font-bold text-primary-foreground">
            <Shuffle size={16} /> {current ? "Pull another question" : "Pull a question"} ✧
          </button>
          <button disabled={!jarReady} onClick={() => setShowFavorites(true)} className="inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm">
            <BookmarkCheck size={16} /> Favorites ({favoriteSlips.length})
          </button>
          <span className="ml-auto self-center text-xs text-muted-foreground">{answerCount} answer{answerCount === 1 ? "" : "s"} saved · no repeats until the jar cycles</span>
        </div>
        {showCustomForm && <form className="mt-4 rounded-2xl border border-border/70 bg-background/60 p-4" onSubmit={(event) => { event.preventDefault(); addCustomQuestion(); }}>
          <label htmlFor="custom-jar-question" className="block text-sm font-semibold">Your question</label>
          <textarea id="custom-jar-question" value={customDraft} onChange={(event) => setCustomDraft(event.target.value)} maxLength={500} rows={3} placeholder="What little thing would you like to ask?" className="mt-2 w-full rounded-xl border bg-background p-3" />
          <div className="mt-2 flex items-center justify-between gap-3"><span className="text-xs text-muted-foreground">{customDraft.length}/500 · saved on this device</span><button type="submit" disabled={!customDraft.trim()} className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">Add to my jar</button></div>
        </form>}
        <div className="mt-7">
          <label htmlFor="jar-search" className="block text-sm font-semibold">Find a question in the jar</label>
          <input id="jar-search" type="search" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Search questions or chapters…" className="mt-2 w-full rounded-xl border bg-background px-3 py-2" />
          {searchTerm.trim() && <div className="mt-2 grid gap-2 sm:grid-cols-2">{visibleSlips.slice(0,12).map((slip) => <button type="button" key={slip.id} onClick={() => openSlip(slip)} className="rounded-xl border p-3 text-left"><span className="bubble-label">{slip.chapter}</span><span className="mt-1 block text-sm">{slip.text}</span></button>)}</div>}
        </div>
      </div>
      <section className="mt-7 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]" aria-label="Daily question and question trails">
        <div className="paper rounded-2xl p-5 md:p-6">
          <span className="bubble-label text-mauve">A little thing for today · {today.toLocaleDateString(undefined, { month: "long", day: "numeric" })}</span>
          <h2 className="mt-2 text-2xl">The Daily Little Thing</h2>
          {dailySlip ? <><p className="mt-3 text-lg">{dailySlip.text}</p><p className="mt-2 text-xs text-muted-foreground">{dailySlip.chapter}</p><button disabled={!jarReady} onClick={() => openSlip(dailySlip)} className="mt-4 rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">Open today's question ♡</button></> : <p className="mt-3 text-muted-foreground">The jar is still being filled.</p>}
          <p className="mt-3 text-xs text-muted-foreground">The same question stays here all day, then a new little one appears tomorrow.</p>
        </div>
        <div className="paper rounded-2xl p-5 md:p-6">
          <span className="bubble-label text-mauve">Follow a thread</span>
          <h2 className="mt-2 text-2xl">Question Trails</h2>
          <p className="mt-2 text-sm text-muted-foreground">Take a little detour through one chapter instead of pulling completely random slips.</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {trailGroups.map((group) => <button key={group.chapter} disabled={!jarReady} onClick={() => startTrail(group.slips)} className="rounded-xl border border-border/70 bg-background/65 p-3 text-left transition hover:border-primary">
              <b className="block text-sm">{group.chapter}</b><span className="text-xs text-muted-foreground">{group.slips.length} little question{group.slips.length === 1 ? "" : "s"} · start this trail →</span>
            </button>)}
          </div>
        </div>
      </section>
      <p className="mt-4 font-hand text-sm text-muted-foreground">{userId ? "Your favorites, answers, and question queue sync to your account across devices." : "Guest saves stay on this browser. Sign in to sync your account jar across devices."}</p>{userId && (jarMemoryQuery.isError || syncError) && <div role="alert" className="mt-2 flex flex-wrap items-center gap-2 text-sm text-destructive"><span>Cloud sync is paused: {syncError ?? jarMemoryQuery.error?.message}</span><button className="rounded-lg border px-3 py-1 text-xs" onClick={() => { if (jarMemoryQuery.isError) void jarMemoryQuery.refetch(); else syncJarMemory({ uid: userId, next: memory }); }}>Try again</button></div>}
    </div>
  );
}
