import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Gift, Heart, LockKeyhole, MapPin, Plus, Sparkles, Unlock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import type { Json } from "@/integrations/supabase/types";
import { SharedKeepsakes } from "@/components/keeps/SharedKeepsakes";
import { SharedSecretsRoom } from "@/components/keeps/SharedSecrets";
import { RelationshipHub } from "@/components/keeps/RelationshipHub";
import { VoiceMessageComposer } from "@/components/keeps/VoiceMessageComposer";

type VaultItem = { id: string; title: string; detail: string; category: string; favorite: boolean; createdAt: string };
type Letter = { id: string; title: string; openWhen: string; body: string; revealAt: string; createdAt: string };
type Memory = { id: string; title: string; date: string; place: string; song: string; note: string };
type Snapshot = { id: string; questionId: string; question: string; answer: string; capturedAt: string };
type Challenge = { id: string; prompt: string; answer: string; hint: string; answerVoicePath?: string; answerVoiceDuration?: number; guessVoicePath?: string; guessVoiceDuration?: number };
type Constellation = { id: string; topic: string; mine: string; theirs: string; relation: "aligned" | "complementary" | "different" };
type Space = { vault: VaultItem[]; letters: Letter[]; timeline: Memory[]; reactions: Record<string,string>; challenges: Challenge[]; constellations: Constellation[]; discoveries: string[]; answer_snapshots: Snapshot[] };
type SavedAnswer = { id: string; question_id: string; answer: string; created_at: string; updated_at: string; question: string };

const emptySpace: Space = { vault: [], letters: [], timeline: [], reactions: {}, challenges: [], constellations: [], discoveries: [], answer_snapshots: [] };
const tabs = [
  ["vault", "The Vault", "Little things worth keeping"],
  ["then", "Then & Now", "See how answers grow"],
  ["letters", "Surprise Letters", "Notes for another day"],
  ["map", "Memory Map", "Moments, places & songs"],
  ["reactions", "Answer Reactions", "Leave a little feeling"],
  ["challenge", "Little Challenge", "How well do you know me?"],
  ["constellation", "Compatibility", "Two perspectives, one sky"],
  ["ending", "Your Little Ending", "A letter made from your answers"],
  ["together", "Together", "Share answers, letters & reactions"],
  ["our-world", "Our Little World", "Profiles, daily questions, games & surprises"],
  ["secret-notes", "Little Secrets", "Private notes, delayed reveals & read receipts"],
  ["discoveries", "Little discoveries", "Find the hidden notes"],
] as const;
type Tab = typeof tabs[number][0];

function uid() { return crypto.randomUUID(); }
function parseSpace(value: unknown): Space {
  if (!value || typeof value !== "object") return emptySpace;
  const v = value as Partial<Space>;
  return {
    vault: Array.isArray(v.vault) ? v.vault : [],
    letters: Array.isArray(v.letters) ? v.letters : [],
    timeline: Array.isArray(v.timeline) ? v.timeline : [],
    reactions: v.reactions && typeof v.reactions === "object" ? v.reactions : {},
    challenges: Array.isArray(v.challenges) ? v.challenges : [],
    constellations: Array.isArray(v.constellations) ? v.constellations : [],
    discoveries: Array.isArray(v.discoveries) ? v.discoveries : [],
    answer_snapshots: Array.isArray(v.answer_snapshots) ? v.answer_snapshots : [],
  };
}
function dateLabel(value: string) {
  if (!value) return "A little while ago";
  return new Date(value + (value.length === 10 ? "T12:00:00" : "")).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });
}

export const Route = createFileRoute("/keeps")({
  validateSearch: z.object({ tab: z.string().optional(), hub: z.string().optional() }),
  head: () => ({ meta: [
    { title: "The Little Things · The Little Things Between Us" },
    { name: "description", content: "A private place for little details, letters, memories, and things worth keeping." },
    { name: "robots", content: "noindex" },
  ] }),
  component: Keeps,
});

function Keeps() {
  const { userId, ready } = useAuth();
  const { tab: requestedTab, hub: requestedHub } = Route.useSearch();
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>((requestedTab as Tab) || "our-world");
  const [space, setSpace] = useState<Space>(emptySpace);
  const [dirty, setDirty] = useState(false);
  const [notice, setNotice] = useState("");
  const [secretTaps, setSecretTaps] = useState(0);
  const [showEnding, setShowEnding] = useState(false);

  useEffect(() => {
    if (requestedTab && tabs.some(([id]) => id === requestedTab)) setTab(requestedTab as Tab);
    else if (!requestedTab) setTab("our-world");
  }, [requestedTab]);

  const spaceQuery = useQuery({
    queryKey: ["little-things-space", userId],
    enabled: ready && Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase.from("little_things_spaces").select("*").eq("user_id", userId!).maybeSingle();
      if (error) throw error;
      return data ? parseSpace(data) : emptySpace;
    },
  });
  const answersQuery = useQuery({
    queryKey: ["little-things-answers", userId],
    enabled: ready && Boolean(userId),
    queryFn: async (): Promise<SavedAnswer[]> => {
      const { data, error } = await supabase.from("answers").select("id,question_id,answer,created_at,updated_at").eq("user_id", userId!).eq("status", "answered").order("updated_at", { ascending: true });
      if (error) throw error;
      if (!data.length) return [];
      const ids = [...new Set(data.map((a) => a.question_id))];
      const { data: questions, error: qError } = await supabase.from("questions").select("id,text").in("id", ids);
      if (qError) throw qError;
      const questionMap = new Map((questions ?? []).map((q) => [q.id, q.text]));
      return data.filter((a) => a.answer.trim()).map((a) => ({ ...a, question: questionMap.get(a.question_id) ?? "A little question" }));
    },
  });

  useEffect(() => {
    if (spaceQuery.data && !dirty) setSpace(spaceQuery.data);
  }, [spaceQuery.data, dirty]);

  const save = useMutation({
    mutationFn: async (next: Space) => {
      if (!userId) throw new Error("Sign in to keep these little things safe.");
      const payload = {
        user_id: userId,
        vault: next.vault as unknown as NonNullable<Json>,
        letters: next.letters as unknown as NonNullable<Json>,
        timeline: next.timeline as unknown as NonNullable<Json>,
        reactions: next.reactions as unknown as NonNullable<Json>,
        challenges: next.challenges as unknown as NonNullable<Json>,
        constellations: next.constellations as unknown as NonNullable<Json>,
        discoveries: next.discoveries as unknown as NonNullable<Json>,
        answer_snapshots: next.answer_snapshots as unknown as NonNullable<Json>,
        updated_at: new Date().toISOString(),
      };
      const { error } = await supabase.from("little_things_spaces").upsert(payload, { onConflict: "user_id" });
      if (error) throw error;
    },
    onSuccess: async () => {
      setDirty(false);
      setNotice("Tucked away safely ♡");
      await qc.invalidateQueries({ queryKey: ["little-things-space", userId] });
    },
    onError: (error) => setNotice(error instanceof Error ? error.message : "That didn't save. Please try again."),
  });

  const update = (fn: (current: Space) => Space) => {
    setSpace((current) => fn(current));
    setDirty(true);
    setNotice("");
  };
  const answers = answersQuery.data ?? [];
  const snapshotsByQuestion = useMemo(() => {
    const grouped = new Map<string, Snapshot[]>();
    for (const snapshot of space.answer_snapshots) grouped.set(snapshot.questionId, [...(grouped.get(snapshot.questionId) ?? []), snapshot]);
    return grouped;
  }, [space.answer_snapshots]);
  const discoveries = [
    { id: "first-keep", title: "A little thing, kept close", description: "You tucked your first detail into the Vault.", unlocked: space.vault.length > 0, secret: "The smallest details are often the ones that stay." },
    { id: "letter-writer", title: "Dear future us", description: "You wrote a letter for another day.", unlocked: space.letters.length > 0, secret: "Some words are worth waiting for." },
    { id: "memory-maker", title: "Keeper of moments", description: "You saved a memory to your map.", unlocked: space.timeline.length > 0, secret: "A place becomes special when a memory lives there." },
    { id: "constellation", title: "Two stars, one sky", description: "You made your first compatibility constellation.", unlocked: space.constellations.length > 0, secret: "Being different doesn't mean being distant." },
    { id: "curious-heart", title: "Curiosity looks good on you", description: "You saved five or more little things.", unlocked: space.vault.length >= 5, secret: "You notice more than you think." },
    { id: "keeper-of-details", title: "Keeper of tiny details", description: "You saved ten things in your Vault.", unlocked: space.vault.length >= 10, secret: "Attention is one of the loveliest ways to care." },
    { id: "memory-weaver", title: "A map made of moments", description: "You saved three memories.", unlocked: space.timeline.length >= 3, secret: "The little moments are the story." },
    { id: "conversation-archivist", title: "A heart full of answers", description: "You answered twenty-five questions.", unlocked: answers.length >= 25, secret: "Every honest answer adds another page to your story." },
    { id: "secret-tap", title: "You found the hidden note", description: "You tapped the tiny heart five times.", unlocked: secretTaps >= 5 || space.discoveries.includes("secret-tap"), secret: "Psst. The best parts of this place are the things you discover by accident. ♡" },
  ];
  const ending = useMemo(() => {
    const keeps = space.vault.slice(0, 5).map((item) => item.title + (item.detail ? " — " + item.detail : ""));
    const memories = space.timeline.slice().sort((a,b) => b.date.localeCompare(a.date)).slice(0, 3).map((item) => item.title + (item.place ? " in " + item.place : ""));
    const answersText = answers.slice(-3).map((item) => item.answer);
    return [
      "A little collection of things that make a life feel like yours.",
      keeps.length ? "The details I want to remember: " + keeps.join("; ") + "." : "There are still little details waiting to be collected.",
      memories.length ? "The moments I keep returning to: " + memories.join("; ") + "." : "",
      answersText.length ? "And the words that tell the story best: " + answersText.join(" / ") : "",
      "Not every important thing is loud. Some of the best things are simply remembered."
    ].filter(Boolean).join("\n\n");
  }, [space.vault, space.timeline, answers]);

  useEffect(() => {
    const newlyUnlocked = discoveries.filter((d) => d.unlocked && !space.discoveries.includes(d.id)).map((d) => d.id);
    if (newlyUnlocked.length) {
      const next = { ...space, discoveries: [...space.discoveries, ...newlyUnlocked] };
      setSpace(next);
      setDirty(false);
      save.mutate(next);
    }
  // Discovery writes are deliberately tied only to unlock state.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [discoveries.map((d) => d.unlocked).join("|")]);

  if (!ready || (spaceQuery.isLoading && tab !== "our-world")) return <div className="paper mx-auto max-w-3xl p-8 text-center"><p className="font-hand text-xl text-mauve">Unlocking your little keepsake box…</p></div>;
  if (!userId) return <div className="paper mx-auto max-w-xl p-8 text-center"><LockKeyhole className="mx-auto" size={30}/><h1 className="mt-3 text-3xl">A private little place</h1><p className="mt-3 text-muted-foreground">Sign in to keep letters, details, and memories safely attached to your account.</p><Link to="/login" className="mt-5 inline-flex rounded-xl bg-primary px-5 py-3 font-bold text-primary-foreground">Sign in to open it ♡</Link></div>;
  if (spaceQuery.error && tab !== "our-world") return <p role="alert" className="text-destructive">Your keepsake box couldn't be opened: {spaceQuery.error.message}</p>;

  return <div className="mx-auto max-w-5xl">
    <div className="mb-6 rounded-[2rem] border border-rose-200/50 bg-gradient-to-br from-rose-50/90 via-background to-amber-50/80 p-6 shadow-sm md:p-9">
      <div className="flex items-center justify-between gap-3">
        <div><div className="eyebrow">A little world of your own</div><h1 className="mt-2 text-4xl md:text-5xl">The Little Things <span className="font-hand text-berry">♡</span></h1></div>
        <div className="flex flex-col items-center gap-1"><button aria-label="Tap the secret heart five times" onClick={() => { const next = secretTaps + 1; setSecretTaps(next); if (next >= 5 && !space.discoveries.includes("secret-tap")) update((current) => ({ ...current, discoveries: [...new Set([...current.discoveries, "secret-tap"])] })); }} className="rounded-full border border-rose-200 bg-white/70 p-3 text-2xl text-rose-500 transition hover:rotate-12 hover:scale-110">♡</button><span className="text-[10px] text-muted-foreground">{secretTaps > 0 && secretTaps < 5 ? `${secretTaps}/5` : " "}</span></div>
      </div>
      <p className="mt-3 max-w-2xl text-muted-foreground">A place for the details, words, and memories you don't want to lose. Your keepsakes are private to your account.</p>
      <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><span className="rounded-full bg-white/70 px-3 py-1.5">♡ {space.vault.length} keeps</span><span className="rounded-full bg-white/70 px-3 py-1.5">✉ {space.letters.length} letters</span><span className="rounded-full bg-white/70 px-3 py-1.5">✧ {space.timeline.length} memories</span><span className="rounded-full bg-white/70 px-3 py-1.5">☼ {space.discoveries.length} discoveries</span></div>
    </div>

    <div className="keeps-room-tabs mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Little Things rooms">
      {tabs.map(([id,label]) => <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`rounded-full border px-4 py-2 text-sm transition ${tab === id ? "border-primary bg-primary text-primary-foreground shadow-sm" : "border-border bg-card/70 text-muted-foreground hover:border-primary"}`}>{label}</button>)}
    </div>

    <div className="paper rounded-3xl p-5 md:p-8">
      {tab === "vault" && <Vault space={space} update={update}/>}
      {tab === "then" && <ThenNow answers={answers} snapshots={space.answer_snapshots} snapshotsByQuestion={snapshotsByQuestion} update={update}/>}
      {tab === "letters" && <Letters space={space} update={update}/>}
      {tab === "map" && <MemoryMap space={space} update={update}/>}
      {tab === "reactions" && <Reactions answers={answers} reactions={space.reactions} update={update}/>}
      {tab === "challenge" && <Challenges space={space} update={update} userId={userId}/>}
      {tab === "constellation" && <ConstellationRoom space={space} update={update}/>}
      {tab === "together" && <SharedKeepsakes userId={userId}/>}
      {tab === "our-world" && <RelationshipHub userId={userId} initialTab={requestedHub}/>}
      {tab === "secret-notes" && <SharedSecretsRoom userId={userId}/>}
      {tab === "discoveries" && <section><div className="eyebrow">A little treasure hunt</div><h2 className="mt-2 text-3xl">Little discoveries</h2><p className="mt-2 text-muted-foreground">Some notes appear as you explore. Tap the tiny heart at the top of this page five times to find one more.</p><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{discoveries.map((item) => <article key={item.id} className="rounded-2xl border bg-background/70 p-4"><div className="flex items-center gap-2 text-sm font-semibold">{item.unlocked ? <Unlock size={15}/> : <LockKeyhole size={15}/>} {item.unlocked ? item.title : "Something is tucked away…"}</div><p className="mt-2 text-xs text-muted-foreground">{item.unlocked ? item.description : "Keep exploring and this little secret may find you."}</p>{item.unlocked && <p className="mt-3 font-hand text-sm text-berry">{item.secret}</p>}</article>)}</div><p className="mt-4 text-xs text-muted-foreground">{discoveries.filter(d=>d.unlocked).length} of {discoveries.length} discoveries found. Unlocks are saved automatically.</p></section>}
      {tab === "ending" && <section><div className="eyebrow">A little letter, made from your own words</div><h2 className="mt-2 text-3xl">Your Little Ending</h2><p className="mt-2 text-muted-foreground">A changing keepsake made from the details and memories you've chosen to save, plus your own answered questions. Nothing is invented about another person.</p><div className="mt-5 whitespace-pre-wrap rounded-2xl border border-rose-200/60 bg-rose-50/50 p-5 font-serif text-lg leading-relaxed">{ending}</div><div className="mt-4 flex flex-wrap gap-2"><button onClick={() => { void navigator.clipboard.writeText(ending); setShowEnding(true); }} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 font-bold text-primary-foreground"><Copy size={16}/> Copy my little letter</button><button onClick={() => setShowEnding((v) => !v)} className="rounded-xl border px-4 py-2 text-sm">{showEnding ? "Hide" : "Show"} what shaped it</button></div>{showEnding && <p className="mt-3 text-sm text-muted-foreground">Built from {space.vault.length} saved details, {space.timeline.length} memories, and {answers.length} answered questions.</p>}</section>}
    </div>



    <div className="sticky bottom-3 z-10 mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200/70 bg-background/95 p-3 shadow-lg backdrop-blur">
      <span className="text-sm text-muted-foreground">{notice || (dirty ? "You have little changes waiting to be saved." : "Everything tucked away.")}</span>
      <button disabled={!dirty || save.isPending} onClick={() => save.mutate(space)} className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 font-bold text-primary-foreground disabled:opacity-50">{save.isPending ? "Tucking away…" : <><Check size={16}/> Save my little things</>}</button>
    </div>
  </div>;
}

function Vault({ space, update }: { space: Space; update: (fn:(s:Space)=>Space)=>void }) {
  const [title,setTitle] = useState(""); const [detail,setDetail] = useState(""); const [category,setCategory] = useState("Little preferences"); const [search,setSearch] = useState(""); const [filterCategory,setFilterCategory] = useState("All");
  const add = () => { if (!title.trim()) return; update(s => ({...s,vault:[{id:uid(),title:title.trim(),detail:detail.trim(),category,favorite:false,createdAt:new Date().toISOString()},...s.vault]})); setTitle(""); setDetail(""); };
  return <section><div className="eyebrow">Keep the details close</div><h2 className="mt-2 text-3xl">The Little Things Vault</h2><p className="mt-2 text-muted-foreground">Save favorites, habits, quirks, comfort things, little preferences, and details you want to remember.</p>
    <div className="mt-5 grid gap-3 rounded-2xl bg-rose-50/55 p-4 md:grid-cols-[1fr_1fr_180px_auto]"><input className="rounded-xl border bg-background p-3" placeholder="A little thing to remember…" value={title} onChange={e=>setTitle(e.target.value)}/><input className="rounded-xl border bg-background p-3" placeholder="The longer version (optional)" value={detail} onChange={e=>setDetail(e.target.value)}/><select className="rounded-xl border bg-background p-3" value={category} onChange={e=>setCategory(e.target.value)}>{["Little preferences","Comfort things","Habits & quirks","Favorites","Important details","Funny things","Other"].map(x=><option key={x}>{x}</option>)}</select><button onClick={add} className="rounded-xl bg-primary px-4 py-3 font-bold text-primary-foreground"><Plus size={16}/></button></div>
    <div className="mt-5 grid gap-2 md:grid-cols-[1fr_220px]"><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search your keepsakes…" className="rounded-xl border bg-background p-3"/><select value={filterCategory} onChange={e=>setFilterCategory(e.target.value)} className="rounded-xl border bg-background p-3"><option>All</option>{["Little preferences","Comfort things","Habits & quirks","Favorites","Important details","Funny things","Other"].map(x=><option key={x}>{x}</option>)}</select></div><div className="mt-5 grid gap-3 md:grid-cols-2">{space.vault.filter(item=>(filterCategory==="All"||item.category===filterCategory)&&((item.title+" "+item.detail).toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))).map(item=><article key={item.id} className="rounded-2xl border bg-card/60 p-4"><div className="flex items-start justify-between gap-2"><div><span className="text-xs font-semibold uppercase tracking-wide text-mauve">{item.category}</span><h3 className="mt-1 text-lg font-semibold">{item.title}</h3></div><button aria-label="Favorite detail" onClick={()=>update(s=>({...s,vault:s.vault.map(v=>v.id===item.id?{...v,favorite:!v.favorite}:v)}))} className="text-rose-500"><Heart fill={item.favorite?"currentColor":"none"}/></button></div>{item.detail&&<p className="mt-2 text-sm text-muted-foreground">{item.detail}</p>}<button onClick={()=>update(s=>({...s,vault:s.vault.filter(v=>v.id!==item.id)}))} className="mt-3 text-xs text-muted-foreground hover:text-destructive">Remove</button></article>)}</div>{!space.vault.length&&<p className="mt-6 text-center text-muted-foreground">Your Vault is waiting for its first little treasure. ♡</p>}</section>;
}

function ThenNow({answers,snapshots,snapshotsByQuestion,update}:{answers:SavedAnswer[];snapshots:Snapshot[];snapshotsByQuestion:Map<string,Snapshot[]>;update:(fn:(s:Space)=>Space)=>void}) {
  const [selected,setSelected]=useState(""); const answer=answers.find(a=>a.question_id===selected); const history=snapshotsByQuestion.get(selected)??[];
  return <section><div className="eyebrow">A little time capsule</div><h2 className="mt-2 text-3xl">Then & Now</h2><p className="mt-2 text-muted-foreground">Capture an answer today, revisit it later, and see what changed. Your earlier snapshots stay alongside the current answer.</p>
    {!answers.length?<p className="mt-5 rounded-xl bg-muted/50 p-4 text-sm text-muted-foreground">Once you've saved answers in the romantic or friendship conversations, they'll appear here.</p>:<><label className="mt-5 block text-sm font-semibold">Choose an answer to revisit<select className="mt-2 block w-full rounded-xl border bg-background p-3" value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Choose a question…</option>{answers.map(a=><option key={a.question_id} value={a.question_id}>{a.question}</option>)}</select></label>{answer&&<div className="mt-4 grid gap-3 md:grid-cols-2"><article className="rounded-2xl border bg-card/60 p-4"><span className="text-xs uppercase tracking-wide text-mauve">Now · last saved {dateLabel(answer.updated_at)}</span><p className="mt-2 font-serif text-lg">{answer.answer}</p><button onClick={()=>update(s=>({...s,answer_snapshots:[{id:uid(),questionId:answer.question_id,question:answer.question,answer:answer.answer,capturedAt:new Date().toISOString()},...s.answer_snapshots]}))} className="mt-4 rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">Save this as a time capsule</button></article><article className="rounded-2xl border bg-amber-50/50 p-4"><span className="text-xs uppercase tracking-wide text-mauve">Then · {history.length} saved snapshot{history.length===1?"":"s"}</span>{history.length?history.map(h=><div key={h.id} className="mt-3 border-b border-amber-200/60 pb-3 last:border-0"><span className="text-xs text-muted-foreground">{dateLabel(h.capturedAt)}</span><p className="mt-1 font-serif">{h.answer}</p></div>):<p className="mt-3 text-sm text-muted-foreground">Save a snapshot today. Come back after a little time has passed to compare.</p>}</article></div>}</>}
    <div className="mt-5 text-xs text-muted-foreground">{snapshots.length} time capsule{snapshots.length===1?"":"s"} saved.</div></section>;
}

function Letters({space,update}:{space:Space;update:(fn:(s:Space)=>Space)=>void}) {
  const [title,setTitle]=useState(""); const [openWhen,setOpenWhen]=useState("When I need a reminder"); const [body,setBody]=useState(""); const [revealAt,setRevealAt]=useState("");
  const add=()=>{if(!title.trim()||!body.trim())return;update(s=>({...s,letters:[{id:uid(),title:title.trim(),openWhen,body:body.trim(),revealAt,createdAt:new Date().toISOString()},...s.letters]}));setTitle("");setBody("");setRevealAt("");};
  const now=Date.now();
  return <section><div className="eyebrow">A note for another day</div><h2 className="mt-2 text-3xl">Surprise Letters</h2><p className="mt-2 text-muted-foreground">Write an “open when…” note to your future self or a future moment. Choose a date to keep it tucked away until then.</p>
    <div className="mt-5 space-y-3 rounded-2xl bg-rose-50/55 p-4"><input className="w-full rounded-xl border bg-background p-3" placeholder="Give your letter a little title…" value={title} onChange={e=>setTitle(e.target.value)}/><select className="w-full rounded-xl border bg-background p-3" value={openWhen} onChange={e=>setOpenWhen(e.target.value)}>{["When I need a reminder","When I miss someone","When something wonderful happens","When I'm having a difficult day","On a special date","Just because"].map(x=><option key={x}>{x}</option>)}</select><textarea className="min-h-32 w-full rounded-xl border bg-background p-3" placeholder="Write the words you want to find later…" value={body} onChange={e=>setBody(e.target.value)}/><label className="block text-sm font-semibold">Keep it sealed until (optional)<input className="mt-1 block w-full rounded-xl border bg-background p-3 font-normal" type="date" value={revealAt} onChange={e=>setRevealAt(e.target.value)}/></label><button onClick={add} className="rounded-xl bg-primary px-4 py-2.5 font-bold text-primary-foreground">Seal this little letter ♡</button></div>
    <div className="mt-5 grid gap-3 md:grid-cols-2">{space.letters.map(letter=>{const locked=Boolean(letter.revealAt)&&new Date(letter.revealAt+"T23:59:59").getTime()>now;return <article key={letter.id} className="rounded-2xl border bg-card/60 p-4"><div className="flex items-center gap-2 text-xs text-mauve">{locked?<LockKeyhole size={14}/>:<Gift size={14}/>} {locked?"Sealed until "+dateLabel(letter.revealAt):letter.openWhen}</div><h3 className="mt-2 text-xl">{letter.title}</h3>{locked?<p className="mt-3 text-sm text-muted-foreground">This letter is still tucked away. It will open on {dateLabel(letter.revealAt)}.</p>:<details className="mt-3"><summary className="cursor-pointer text-sm font-semibold text-berry">Open your letter ✉</summary><p className="mt-3 whitespace-pre-wrap font-serif leading-relaxed">{letter.body}</p></details>}<button onClick={()=>update(s=>({...s,letters:s.letters.filter(l=>l.id!==letter.id)}))} className="mt-4 text-xs text-muted-foreground hover:text-destructive">Remove letter</button></article>})}</div></section>;
}

function MemoryMap({space,update}:{space:Space;update:(fn:(s:Space)=>Space)=>void}) {
  const [title,setTitle]=useState(""); const [date,setDate]=useState(new Date().toISOString().slice(0,10)); const [place,setPlace]=useState(""); const [song,setSong]=useState(""); const [note,setNote]=useState("");
  const add=()=>{if(!title.trim())return;update(s=>({...s,timeline:[{id:uid(),title:title.trim(),date,place:place.trim(),song:song.trim(),note:note.trim()},...s.timeline]}));setTitle("");setPlace("");setSong("");setNote("");};
  return <section><div className="eyebrow">Pin a moment to your story</div><h2 className="mt-2 text-3xl">Memory Map</h2><p className="mt-2 text-muted-foreground">A timeline made of places, songs, milestones, and moments. It doesn't need a perfect date to matter.</p><div className="mt-5 grid gap-3 rounded-2xl bg-rose-50/55 p-4 md:grid-cols-2"><input className="rounded-xl border bg-background p-3" placeholder="What happened?" value={title} onChange={e=>setTitle(e.target.value)}/><input className="rounded-xl border bg-background p-3" type="date" value={date} onChange={e=>setDate(e.target.value)}/><input className="rounded-xl border bg-background p-3" placeholder="Where? (optional)" value={place} onChange={e=>setPlace(e.target.value)}/><input className="rounded-xl border bg-background p-3" placeholder="A song that belongs to it…" value={song} onChange={e=>setSong(e.target.value)}/><textarea className="min-h-20 rounded-xl border bg-background p-3 md:col-span-2" placeholder="What do you want to remember?" value={note} onChange={e=>setNote(e.target.value)}/><button onClick={add} className="rounded-xl bg-primary px-4 py-2.5 font-bold text-primary-foreground md:col-span-2">Pin this memory ✧</button></div><div className="mt-6 space-y-4">{space.timeline.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(item=><article key={item.id} className="relative ml-3 border-l-2 border-rose-200 pl-6 pb-3"><span className="absolute -left-[7px] top-1 h-3 w-3 rounded-full bg-rose-400 ring-4 ring-background"/><span className="text-xs text-mauve">{dateLabel(item.date)}</span><h3 className="mt-1 text-xl">{item.title}</h3>{item.place&&<p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground"><MapPin size={13}/>{item.place}</p>}{item.song&&<p className="mt-1 text-sm">♫ {item.song}</p>}{item.note&&<p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{item.note}</p>}<button onClick={()=>update(s=>({...s,timeline:s.timeline.filter(m=>m.id!==item.id)}))} className="mt-2 text-xs text-muted-foreground hover:text-destructive">Remove memory</button></article>)}</div>{!space.timeline.length&&<p className="mt-5 text-center text-muted-foreground">Your map is waiting for its first pin.</p>}</section>;
}

function Reactions({answers,reactions,update}:{answers:SavedAnswer[];reactions:Record<string,string>;update:(fn:(s:Space)=>Space)=>void}) {
  const choices=["♡","🥹","😂","✨","Tell me more","This is so you"];
  return <section><div className="eyebrow">A little feeling beside your words</div><h2 className="mt-2 text-3xl">Answer Reactions</h2><p className="mt-2 text-muted-foreground">Leave a small reaction on your saved answers. These notes are private to your account for now.</p>{answers.length?<div className="mt-5 space-y-3">{answers.map(a=><article key={a.id} className="rounded-2xl border bg-card/60 p-4"><h3 className="font-semibold">{a.question}</h3><p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm text-muted-foreground">{a.answer}</p><div className="mt-3 flex flex-wrap gap-2">{choices.map(choice=><button key={choice} onClick={()=>update(s=>{const next={...s.reactions};if(next[a.id]===choice)delete next[a.id];else next[a.id]=choice;return {...s,reactions:next};})} aria-pressed={reactions[a.id]===choice} className={`rounded-full border px-3 py-1.5 text-sm ${reactions[a.id]===choice?"border-primary bg-rose-100 text-berry":"bg-background"}`}>{choice}</button>)}</div></article>)}</div>:<p className="mt-5 rounded-xl bg-muted/50 p-4 text-sm text-muted-foreground">Your saved answers will appear here after you complete some conversation questions.</p>}</section>;
}

function PrivateVoiceClip({path,label}:{path:string;label:string}) {
  const [url,setUrl]=useState("");
  const [error,setError]=useState("");
  useEffect(()=>{let active=true;void supabase.storage.from("little-things-personal-voice").createSignedUrl(path,3600).then(({data,error:issue})=>{if(!active)return;if(issue)setError(issue.message);else setUrl(data.signedUrl);});return()=>{active=false;};},[path]);
  return <div className="mt-2 rounded-xl bg-violet-50 p-3"><div className="mb-1 text-xs font-semibold">🎙️ {label}</div>{url?<audio controls preload="none" src={url} className="w-full"/>:error?<p className="text-xs text-destructive">{error}</p>:<p className="text-xs text-muted-foreground">Preparing voice note…</p>}</div>;
}
function Challenges({space,update,userId}:{space:Space;update:(fn:(s:Space)=>Space)=>void;userId:string}) {
  const [prompt,setPrompt]=useState("");const [answer,setAnswer]=useState("");const [hint,setHint]=useState("");const [answerVoicePath,setAnswerVoicePath]=useState("");const [answerVoiceDuration,setAnswerVoiceDuration]=useState(0);const [guesses,setGuesses]=useState<Record<string,string>>({});const [revealed,setRevealed]=useState<string[]>([]);
  const add=()=>{if(!prompt.trim()||(!answer.trim()&&!answerVoicePath))return;update(s=>({...s,challenges:[{id:uid(),prompt:prompt.trim(),answer:answer.trim(),hint:hint.trim(),...(answerVoicePath?{answerVoicePath,answerVoiceDuration}: {})},...s.challenges]}));setPrompt("");setAnswer("");setHint("");setAnswerVoicePath("");setAnswerVoiceDuration(0);};
  return <section><div className="eyebrow">A tiny guessing game</div><h2 className="mt-2 text-3xl">Little Things Challenge</h2><p className="mt-2 text-muted-foreground">Create questions based on your favorites, habits, and little quirks. Guess with text or voice, then reveal the answer—including its voice note if you recorded one.</p>
    <div className="mt-5 grid gap-3 rounded-2xl bg-rose-50/55 p-4"><input className="rounded-xl border bg-background p-3" placeholder="Question: Which song always gets me?" value={prompt} onChange={e=>setPrompt(e.target.value)}/><input className="rounded-xl border bg-background p-3" placeholder="The answer (optional if you record it)" value={answer} onChange={e=>setAnswer(e.target.value)}/><VoiceMessageComposer key={answerVoicePath||"new-answer"} connectionId="personal" userId={userId} personal onUploaded={(path,duration)=>{setAnswerVoicePath(path);setAnswerVoiceDuration(duration);}}/>{answerVoicePath&&<PrivateVoiceClip path={answerVoicePath} label="Recorded answer"/>}<input className="rounded-xl border bg-background p-3" placeholder="A hint (optional)" value={hint} onChange={e=>setHint(e.target.value)}/><button onClick={add} disabled={!prompt.trim()||(!answer.trim()&&!answerVoicePath)} className="rounded-xl bg-primary px-4 py-2.5 font-bold text-primary-foreground disabled:opacity-50">Add a little challenge</button></div>
    <div className="mt-5 space-y-3">{space.challenges.map(challenge=><article key={challenge.id} className="rounded-2xl border p-4"><h3 className="font-semibold">{challenge.prompt}</h3>{challenge.hint&&<p className="mt-1 text-xs text-muted-foreground">Hint: {challenge.hint}</p>}<input className="mt-3 w-full rounded-xl border bg-background p-3" placeholder="Make a written guess (optional if you speak it)…" value={guesses[challenge.id]??""} onChange={e=>setGuesses(g=>({...g,[challenge.id]:e.target.value}))}/>
      <VoiceMessageComposer key={challenge.id} connectionId="personal" userId={userId} personal onUploaded={(path,duration)=>update(s=>({...s,challenges:s.challenges.map(x=>x.id===challenge.id?{...x,guessVoicePath:path,guessVoiceDuration:duration}:x)}))}/>
      {challenge.guessVoicePath&&<PrivateVoiceClip path={challenge.guessVoicePath} label="Your spoken guess"/>}
      {revealed.includes(challenge.id)&&<div className="mt-2 rounded-xl bg-rose-50 p-3 text-sm">{(guesses[challenge.id]??"").trim().toLocaleLowerCase()===challenge.answer.trim().toLocaleLowerCase()&&challenge.answer?"You got it! ♡":<>Your guess: <b>{guesses[challenge.id]||"A voice guess"}</b><br/>The answer: <b>{challenge.answer||"Listen to the answer below."}</b></>}{challenge.answerVoicePath&&<PrivateVoiceClip path={challenge.answerVoicePath} label="The recorded answer"/>}</div>}
      <div className="mt-3 flex gap-2"><button onClick={()=>setRevealed(r=>r.includes(challenge.id)?r.filter(id=>id!==challenge.id):[...r,challenge.id])} className="rounded-xl border px-3 py-2 text-sm">{revealed.includes(challenge.id)?"Hide answer":"Reveal answer"}</button><button onClick={()=>update(s=>({...s,challenges:s.challenges.filter(x=>x.id!==challenge.id)}))} className="rounded-xl border px-3 py-2 text-sm text-muted-foreground">Remove</button></div></article>)}</div>
  </section>;
}
function ConstellationRoom({space,update}:{space:Space;update:(fn:(s:Space)=>Space)=>void}) {
  const [topic,setTopic]=useState(""); const [mine,setMine]=useState(""); const [theirs,setTheirs]=useState(""); const [relation,setRelation]=useState<Constellation["relation"]>("aligned");
  const add=()=>{if(!topic.trim()||!mine.trim()||!theirs.trim())return;update(s=>({...s,constellations:[{id:uid(),topic:topic.trim(),mine:mine.trim(),theirs:theirs.trim(),relation},...s.constellations]}));setTopic("");setMine("");setTheirs("");};
  const names={aligned:"In the same orbit",complementary:"Different, but complementary",different:"A meaningful difference"};
  return <section><div className="eyebrow">Two perspectives, one sky</div><h2 className="mt-2 text-3xl">Compatibility Constellation</h2><p className="mt-2 text-muted-foreground">Compare perspectives you have permission to record. You enter both sides yourself; nothing is pulled from another account, and there is no score or pass/fail grade. Keep this private until both people choose to share it.</p><div className="mt-5 space-y-3 rounded-2xl bg-indigo-50/50 p-4"><input className="w-full rounded-xl border bg-background p-3" placeholder="What are we comparing? (e.g. how we recharge)" value={topic} onChange={e=>setTopic(e.target.value)}/><div className="grid gap-3 md:grid-cols-2"><textarea className="min-h-24 rounded-xl border bg-background p-3" placeholder="My perspective…" value={mine} onChange={e=>setMine(e.target.value)}/><textarea className="min-h-24 rounded-xl border bg-background p-3" placeholder="Their perspective (with permission)..." value={theirs} onChange={e=>setTheirs(e.target.value)}/></div><select className="w-full rounded-xl border bg-background p-3" value={relation} onChange={e=>setRelation(e.target.value as Constellation["relation"])}>{Object.entries(names).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select><button onClick={add} className="rounded-xl bg-primary px-4 py-2.5 font-bold text-primary-foreground">Add to our constellation</button></div><div className="mt-5 grid gap-3 md:grid-cols-2">{space.constellations.map(c=><article key={c.id} className="rounded-2xl border bg-card/60 p-4"><div className="flex items-center gap-2 text-sm text-indigo-700"><Sparkles size={15}/>{names[c.relation]}</div><h3 className="mt-2 text-lg font-semibold">{c.topic}</h3><div className="mt-3 grid grid-cols-2 gap-2"><p className="rounded-xl bg-background p-3 text-sm">{c.mine}</p><p className="rounded-xl bg-background p-3 text-sm">{c.theirs}</p></div><button onClick={()=>update(s=>({...s,constellations:s.constellations.filter(x=>x.id!==c.id)}))} className="mt-3 text-xs text-muted-foreground hover:text-destructive">Remove</button></article>)}</div></section>;
}
