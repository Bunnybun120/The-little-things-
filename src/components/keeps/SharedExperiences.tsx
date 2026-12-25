/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Plus, Save, Trash2, WandSparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export type SharedCreationKind = "mixtape" | "bedroom" | "story" | "dictionary" | "memory_quiz";
type Song = { title: string; artist: string; url: string };
type Choice = { label: string; target: string };
type Scene = { id: string; title: string; body: string; choices: Choice[] };
type QuizQuestion = { id: string; prompt: string; answer: string };
type CreationContent = { description?: string; songs?: Song[]; mood?: string; objects?: string[]; note?: string; scenes?: Scene[]; example?: string; questions?: QuizQuestion[] };
type SharedCreation = { id: string; connection_id: string; creator_id: string; kind: SharedCreationKind; title: string; content: CreationContent; created_at: string; updated_at: string };

const objectOptions = [
  { id: "bed", label: "A cosy bed", emoji: "🛏️" }, { id: "lamp", label: "Warm lamps", emoji: "🪔" },
  { id: "books", label: "Book stacks", emoji: "📚" }, { id: "plants", label: "Plants", emoji: "🪴" },
  { id: "plushies", label: "Plushies", emoji: "🧸" }, { id: "photos", label: "Photo wall", emoji: "🖼️" },
  { id: "stars", label: "Starry ceiling", emoji: "✨" }, { id: "music", label: "Music corner", emoji: "🎧" },
  { id: "snacks", label: "Snack shelf", emoji: "🍓" }, { id: "window", label: "Rainy window", emoji: "🌧️" },
];
const moods: Record<string, { label: string; background: string; accent: string }> = {
  rose: { label: "Rosewater evening", background: "linear-gradient(145deg,#fce7ef,#fff7f0)", accent: "#9b526e" },
  lavender: { label: "Lavender night", background: "linear-gradient(145deg,#e9e4ff,#f9efff)", accent: "#6f5a9c" },
  forest: { label: "Quiet forest", background: "linear-gradient(145deg,#e3f0e5,#f6f4e6)", accent: "#527b60" },
  midnight: { label: "Midnight observatory", background: "linear-gradient(145deg,#171a3b,#3e3567)", accent: "#e7ddff" },
  peach: { label: "Peachy morning", background: "linear-gradient(145deg,#ffe5d6,#fff5e6)", accent: "#a85d43" },
};
const kindCopy: Record<SharedCreationKind, { title: string; intro: string; create: string }> = {
  mixtape: { title: "Our mixtape", intro: "Collect songs that remind you of a moment, a person, or a feeling. Add a safe streaming link to open it in its original service.", create: "Create a mixtape" },
  bedroom: { title: "Our little bedroom", intro: "Build a shared imaginary room with the things that make it feel like yours. Your choices are saved to this connection.", create: "Save this room" },
  story: { title: "Our interactive story", intro: "Write a branching story together. Every choice takes you to a different scene you created.", create: "Save this story" },
  dictionary: { title: "Our private dictionary", intro: "Keep the words, nicknames, phrases and inside jokes that only make sense to the two of you.", create: "Add this word" },
  memory_quiz: { title: "Memory quizzes", intro: "Make a little quiz about moments you've shared, then take turns seeing what each of you remembers.", create: "Save this quiz" },
};

function starterScenes(): Scene[] {
  return [
    { id: "start", title: "The beginning", body: "The two of you find a tiny envelope tucked beneath the door. It has your names on it. What do you do?", choices: [{ label: "Open it together", target: "garden" }, { label: "Follow the little star drawn on it", target: "lights" }] },
    { id: "garden", title: "The secret garden", body: "Inside is a garden that remembers every small kindness. A flower opens and offers you a choice: leave a note for the future, or plant a new memory.", choices: [{ label: "Leave a note", target: "end" }, { label: "Plant a memory", target: "end" }] },
    { id: "lights", title: "The path of lights", body: "A trail of warm lights leads to a quiet room full of photographs that haven't happened yet. You can choose one to make into a promise.", choices: [{ label: "Choose a future adventure", target: "end" }, { label: "Make a tiny everyday promise", target: "end" }] },
  ];
}
function emptyContent(kind: SharedCreationKind): CreationContent {
  if (kind === "mixtape") return { description: "", songs: [] };
  if (kind === "bedroom") return { mood: "rose", objects: ["bed", "lamp", "plushies", "stars"], note: "" };
  if (kind === "story") return { description: "", scenes: starterScenes() };
  if (kind === "dictionary") return { description: "", example: "" };
  return { description: "", questions: [] };
}
function validExternalUrl(value: string) {
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}

export function SharedExperiences({ userId, connectionId, kind }: { userId: string; connectionId: string; kind: SharedCreationKind }) {
  const qc = useQueryClient();
  const copy = kindCopy[kind];
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState<CreationContent>(() => emptyContent(kind));
  const [songDraft, setSongDraft] = useState<Song>({ title: "", artist: "", url: "" });
  const [quizDraft, setQuizDraft] = useState<QuizQuestion>({ id: "", prompt: "", answer: "" });
  const [playStoryId, setPlayStoryId] = useState<string | null>(null);
  const [playSceneId, setPlaySceneId] = useState("start");
  const [storyFinished, setStoryFinished] = useState(false);
  const [quizPlayId, setQuizPlayId] = useState<string | null>(null);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizAnswer, setQuizAnswer] = useState("");
  const [quizReveal, setQuizReveal] = useState(false);
  const [notice, setNotice] = useState("");

  const creations = useQuery({
    queryKey: ["lt-shared-creations", connectionId, kind],
    enabled: Boolean(connectionId),
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("little_things_shared_creations").select("*").eq("connection_id", connectionId).eq("kind", kind).order("updated_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as SharedCreation[];
    },
  });

  useEffect(() => {
    if (!connectionId) return;
    const channel = supabase.channel("lt-shared-creations-" + connectionId + "-" + kind)
      .on("postgres_changes", { event: "*", schema: "public", table: "little_things_shared_creations", filter: "connection_id=eq." + connectionId }, () => {
        void qc.invalidateQueries({ queryKey: ["lt-shared-creations", connectionId, kind] });
      }).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [connectionId, kind, qc]);

  const save = useMutation({
    mutationFn: async () => {
      const cleanTitle = title.trim();
      if (!cleanTitle) throw new Error("Give this little creation a title first.");
      if (kind === "dictionary" && !content.description?.trim()) throw new Error("Add the meaning of this word or phrase.");
      if (kind === "mixtape" && !(content.songs?.length)) throw new Error("Add at least one song to your mixtape.");
      if (kind === "story" && !(content.scenes?.length)) throw new Error("Add at least one scene to your story.");
      if (kind === "memory_quiz" && !(content.questions?.length)) throw new Error("Add at least one memory question.");
      const payload = { title: cleanTitle, content, updated_at: new Date().toISOString() };
      const result = editingId
        ? await (supabase as any).from("little_things_shared_creations").update(payload).eq("id", editingId).eq("creator_id", userId)
        : await (supabase as any).from("little_things_shared_creations").insert({ ...payload, connection_id: connectionId, creator_id: userId, kind });
      if (result.error) throw result.error;
    },
    onSuccess: () => {
      setNotice("Saved to your shared space. ♡");
      setEditingId(null); setTitle(""); setContent(emptyContent(kind));
      setSongDraft({ title: "", artist: "", url: "" }); setQuizDraft({ id: "", prompt: "", answer: "" });
      void qc.invalidateQueries({ queryKey: ["lt-shared-creations", connectionId, kind] });
    },
    onError: (error: Error) => setNotice(error.message || "This couldn't be saved. Please try again."),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from("little_things_shared_creations").delete().eq("id", id).eq("creator_id", userId);
      if (error) throw error;
    },
    onSuccess: () => { setNotice("Removed from your shared space."); void qc.invalidateQueries({ queryKey: ["lt-shared-creations", connectionId, kind] }); },
    onError: (error: Error) => setNotice(error.message),
  });

  const updateContent = (patch: Partial<CreationContent>) => setContent(current => ({ ...current, ...patch }));
  const edit = (item: SharedCreation) => {
    setEditingId(item.id); setTitle(item.title); setContent({ ...emptyContent(kind), ...(item.content ?? {}) });
    setNotice("");
  };
  const addSong = () => {
    if (!songDraft.title.trim()) return;
    if (songDraft.url.trim() && !validExternalUrl(songDraft.url.trim())) { setNotice("Song links must use a secure https:// address."); return; }
    updateContent({ songs: [...(content.songs ?? []), { ...songDraft, title: songDraft.title.trim(), artist: songDraft.artist.trim(), url: songDraft.url.trim() }] });
    setSongDraft({ title: "", artist: "", url: "" });
  };
  const addQuizQuestion = () => {
    if (!quizDraft.prompt.trim() || !quizDraft.answer.trim()) return;
    updateContent({ questions: [...(content.questions ?? []), { ...quizDraft, id: crypto.randomUUID(), prompt: quizDraft.prompt.trim(), answer: quizDraft.answer.trim() }] });
    setQuizDraft({ id: "", prompt: "", answer: "" });
  };
  const addScene = () => {
    const scene: Scene = { id: crypto.randomUUID(), title: "A new scene", body: "", choices: [] };
    updateContent({ scenes: [...(content.scenes ?? []), scene] });
  };
  const patchScene = (id: string, patch: Partial<Scene>) => updateContent({ scenes: (content.scenes ?? []).map(scene => scene.id === id ? { ...scene, ...patch } : scene) });
  const currentStory = useMemo(() => creations.data?.find(item => item.id === playStoryId) ?? null, [creations.data, playStoryId]);
  const currentStoryScene = currentStory?.content.scenes?.find(scene => scene.id === playSceneId);
  const currentQuiz = useMemo(() => creations.data?.find(item => item.id === quizPlayId) ?? null, [creations.data, quizPlayId]);
  const currentQuizQuestion = currentQuiz?.content.questions?.[quizIndex];

  if (!connectionId) return <div className="rounded-2xl border border-dashed p-5 text-sm text-muted-foreground">Connect another account to create something together. Your personal content remains private until you choose to share it. <a href="/keeps?tab=together" className="ml-1 font-semibold text-primary underline">Set up your connection ♡</a></div>;

  return <section className="space-y-5">
    <header className="rounded-2xl border border-rose-200/70 bg-gradient-to-br from-rose-50 via-background to-violet-50 p-4 md:p-5">
      <div className="flex items-center gap-2 text-primary"><WandSparkles size={18}/><span className="text-xs font-bold uppercase tracking-[.16em]">Shared creation room</span></div>
      <h3 className="mt-2 font-serif text-2xl">{copy.title} ♡</h3><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{copy.intro}</p>
    </header>

    <div className="rounded-2xl border bg-card p-4 md:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-semibold">{editingId ? "Edit your creation" : copy.create}</h4>{editingId&&<button type="button" onClick={()=>{setEditingId(null);setTitle("");setContent(emptyContent(kind));}} className="text-xs underline">Cancel editing</button>}</div>
      <label className="mt-3 block space-y-1 text-sm font-medium">Title<input value={title} onChange={e=>setTitle(e.target.value)} maxLength={120} placeholder={kind==="dictionary"?"A word only we use…":"Give this a little name…"} className="w-full rounded-xl border bg-background p-3"/></label>

      {kind === "mixtape" && <div className="mt-3 space-y-3">
        <label className="block space-y-1 text-sm font-medium">The feeling behind this mixtape<textarea value={content.description??""} onChange={e=>updateContent({description:e.target.value})} rows={2} className="w-full rounded-xl border bg-background p-3" placeholder="Songs for rainy drives, long-distance nights, or a very specific memory…"/></label>
        <div className="rounded-xl border border-dashed p-3"><b className="text-sm">Add a song</b><div className="mt-2 grid gap-2 sm:grid-cols-3"><input value={songDraft.title} onChange={e=>setSongDraft(v=>({...v,title:e.target.value}))} aria-label="Song title" placeholder="Song title" className="min-w-0 rounded-lg border bg-background p-2 text-sm"/><input value={songDraft.artist} onChange={e=>setSongDraft(v=>({...v,artist:e.target.value}))} aria-label="Artist" placeholder="Artist" className="min-w-0 rounded-lg border bg-background p-2 text-sm"/><input value={songDraft.url} onChange={e=>setSongDraft(v=>({...v,url:e.target.value}))} aria-label="Secure song link" placeholder="https:// song link (optional)" className="min-w-0 rounded-lg border bg-background p-2 text-sm"/></div><button type="button" onClick={addSong} disabled={!songDraft.title.trim()} className="mt-2 inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold"><Plus size={14}/> Add to mixtape</button></div>
        {(content.songs??[]).map((song,index)=><div key={index} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-secondary/50 p-3 text-sm"><div><b>{song.title}</b><p className="text-xs text-muted-foreground">{song.artist||"Artist not added"}</p>{song.url&&validExternalUrl(song.url)&&<a href={song.url} target="_blank" rel="noreferrer" className="text-xs font-semibold text-primary underline">Open song link ↗</a>}</div><button type="button" onClick={()=>updateContent({songs:(content.songs??[]).filter((_,i)=>i!==index)})} aria-label={"Remove "+song.title} className="rounded-lg border p-2"><Trash2 size={14}/></button></div>)}
      </div>}

      {kind === "bedroom" && <div className="mt-3 space-y-3">
        <label className="block space-y-1 text-sm font-medium">Room mood<select value={content.mood??"rose"} onChange={e=>updateContent({mood:e.target.value})} className="w-full rounded-xl border bg-background p-3">{Object.entries(moods).map(([key,mood])=><option key={key} value={key}>{mood.label}</option>)}</select></label>
        <div><b className="text-sm">Choose what belongs in your room</b><div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">{objectOptions.map(item=><label key={item.id} className="flex items-center gap-2 rounded-xl border p-2 text-sm"><input type="checkbox" checked={(content.objects??[]).includes(item.id)} onChange={e=>updateContent({objects:e.target.checked?[...(content.objects??[]),item.id]:(content.objects??[]).filter(x=>x!==item.id)})}/><span>{item.emoji} {item.label}</span></label>)}</div></div>
        <label className="block space-y-1 text-sm font-medium">A note on the wall<textarea value={content.note??""} onChange={e=>updateContent({note:e.target.value})} rows={2} className="w-full rounded-xl border bg-background p-3" placeholder="A little message for the person who walks in…"/></label>
        <div className="rounded-2xl border p-4" style={{background:moods[content.mood??"rose"]?.background,color:moods[content.mood??"rose"]?.accent}}><p className="text-xs font-bold uppercase tracking-widest">Your shared room</p><h5 className="mt-1 font-serif text-2xl">{title||"A room for two"}</h5><div className="mt-4 flex min-h-20 flex-wrap items-center justify-center gap-4 text-3xl">{objectOptions.filter(item=>(content.objects??[]).includes(item.id)).map(item=><span key={item.id} title={item.label}>{item.emoji}</span>)}</div><p className="mt-3 text-center text-sm">{content.note||"Make this room feel like yours."}</p></div>
      </div>}

      {kind === "story" && <div className="mt-3 space-y-3">
        <label className="block space-y-1 text-sm font-medium">Story introduction<textarea value={content.description??""} onChange={e=>updateContent({description:e.target.value})} rows={2} className="w-full rounded-xl border bg-background p-3" placeholder="A little story that belongs to the two of you…"/></label>
        <div className="flex items-center justify-between gap-2"><b className="text-sm">Scenes & choices</b><button type="button" onClick={addScene} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold"><Plus size={13}/> Add scene</button></div>
        {(content.scenes??[]).map((scene,index)=><article key={scene.id} className="space-y-2 rounded-xl border p-3"><div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Scene {index+1}</div><input value={scene.title} onChange={e=>patchScene(scene.id,{title:e.target.value})} aria-label={"Scene "+(index+1)+" title"} className="w-full rounded-lg border bg-background p-2 text-sm" placeholder="Scene title"/><textarea value={scene.body} onChange={e=>patchScene(scene.id,{body:e.target.value})} aria-label={"Scene "+(index+1)+" story text"} rows={3} className="w-full rounded-lg border bg-background p-2 text-sm" placeholder="What happens here?"/><div className="space-y-2">{scene.choices.map((choice,choiceIndex)=><div key={choiceIndex} className="grid gap-2 sm:grid-cols-[1fr_180px_auto]"><input value={choice.label} onChange={e=>patchScene(scene.id,{choices:scene.choices.map((v,i)=>i===choiceIndex?{...v,label:e.target.value}:v)})} aria-label={"Scene "+(index+1)+" choice "+(choiceIndex+1)} className="min-w-0 rounded-lg border bg-background p-2 text-xs" placeholder="Choice text"/><select value={choice.target} onChange={e=>patchScene(scene.id,{choices:scene.choices.map((v,i)=>i===choiceIndex?{...v,target:e.target.value}:v)})} aria-label={"Scene "+(index+1)+" choice destination"} className="rounded-lg border bg-background p-2 text-xs"><option value="end">Finish story</option>{(content.scenes??[]).filter(target=>target.id!==scene.id).map(target=><option key={target.id} value={target.id}>{target.title||"Untitled scene"}</option>)}</select><button type="button" onClick={()=>patchScene(scene.id,{choices:scene.choices.filter((_,i)=>i!==choiceIndex)})} className="rounded-lg border px-2" aria-label="Remove choice"><Trash2 size={13}/></button></div>)}</div><button type="button" onClick={()=>patchScene(scene.id,{choices:[...scene.choices,{label:"Choose this path…",target:"end"}]})} className="text-xs font-semibold underline">Add a choice</button></article>)}
        {!content.scenes?.length&&<p className="rounded-xl bg-secondary/50 p-3 text-sm text-muted-foreground">Add a scene, then give it choices that lead to another scene or finish the story.</p>}
      </div>}

      {kind === "dictionary" && <div className="mt-3 space-y-3"><label className="block space-y-1 text-sm font-medium">What does it mean?<textarea value={content.description??""} onChange={e=>updateContent({description:e.target.value})} rows={3} className="w-full rounded-xl border bg-background p-3" placeholder="The meaning, story, or feeling behind this word…"/></label><label className="block space-y-1 text-sm font-medium">Example in a sentence<input value={content.example??""} onChange={e=>updateContent({example:e.target.value})} className="w-full rounded-xl border bg-background p-3" placeholder="Use it in a sentence only you two would understand…"/></label></div>}

      {kind === "memory_quiz" && <div className="mt-3 space-y-3"><div className="rounded-xl border border-dashed p-3"><b className="text-sm">Add a memory question</b><input value={quizDraft.prompt} onChange={e=>setQuizDraft(v=>({...v,prompt:e.target.value}))} aria-label="Memory quiz question" className="mt-2 w-full rounded-lg border bg-background p-2 text-sm" placeholder="Where did we go on that rainy afternoon?"/><input value={quizDraft.answer} onChange={e=>setQuizDraft(v=>({...v,answer:e.target.value}))} aria-label="Correct memory quiz answer" className="mt-2 w-full rounded-lg border bg-background p-2 text-sm" placeholder="The answer you want to remember"/><button type="button" onClick={addQuizQuestion} disabled={!quizDraft.prompt.trim()||!quizDraft.answer.trim()} className="mt-2 inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold"><Plus size={13}/> Add question</button></div>{(content.questions??[]).map((question,index)=><div key={question.id} className="flex items-start justify-between gap-2 rounded-xl bg-secondary/50 p-3 text-sm"><div><b>{index+1}. {question.prompt}</b><p className="mt-1 text-xs text-muted-foreground">Answer: {question.answer}</p></div><button type="button" onClick={()=>updateContent({questions:(content.questions??[]).filter(q=>q.id!==question.id)})} aria-label="Remove memory question" className="rounded-lg border p-2"><Trash2 size={13}/></button></div>)}</div>}

      <button type="button" onClick={()=>save.mutate()} disabled={save.isPending||!title.trim()} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-50"><Save size={15}/>{save.isPending?"Saving…":copy.create}</button>
      {notice&&<p role="status" className="mt-2 text-sm text-muted-foreground">{notice}</p>}
    </div>

    {kind === "story" && <section className="space-y-3 rounded-2xl border bg-card p-4"><h4 className="font-semibold">Play a story you've saved</h4>{(creations.data??[]).map(item=><button key={item.id} type="button" onClick={()=>{setPlayStoryId(item.id);setPlaySceneId(item.content.scenes?.[0]?.id??"start");setStoryFinished(false);}} className="flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left text-sm hover:bg-secondary/50"><span><b>{item.title}</b><small className="block text-muted-foreground">{item.content.scenes?.length??0} scenes</small></span><BookOpen size={17}/></button>)}{currentStory&&<article className="rounded-2xl bg-violet-50/70 p-4"><div className="text-xs font-bold uppercase tracking-widest text-violet-800">Choose your next page</div><h5 className="mt-2 font-serif text-2xl">{storyFinished?"The End":currentStoryScene?.title??"Story complete"}</h5><p className="mt-2 whitespace-pre-wrap text-sm leading-6">{storyFinished?"You reached the end of this little story. You can begin again whenever you like.":currentStoryScene?.body}</p>{!storyFinished&&(currentStoryScene?.choices??[]).map((choice,index)=><button key={index} type="button" onClick={()=>{if(choice.target==="end"){setStoryFinished(true);}else{setPlaySceneId(choice.target);}}} className="mt-2 block w-full rounded-xl border bg-white/80 p-3 text-left text-sm font-semibold">{choice.label}</button>)}{(storyFinished||!currentStoryScene?.choices?.length)&&<button type="button" onClick={()=>{setPlaySceneId(currentStory?.content.scenes?.[0]?.id??"start");setStoryFinished(false);}} className="mt-3 rounded-full border px-4 py-2 text-xs font-semibold">Start again</button>}</article>}</section>}

    {kind === "memory_quiz" && <section className="space-y-3 rounded-2xl border bg-card p-4"><h4 className="font-semibold">Take a memory quiz</h4>{(creations.data??[]).map(item=><button key={item.id} type="button" onClick={()=>{setQuizPlayId(item.id);setQuizIndex(0);setQuizAnswer("");setQuizReveal(false);}} className="flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left text-sm"><span><b>{item.title}</b><small className="block text-muted-foreground">{item.content.questions?.length??0} questions</small></span><BookOpen size={17}/></button>)}{currentQuiz&&currentQuizQuestion&&<article className="rounded-2xl bg-amber-50/70 p-4"><p className="text-xs font-bold uppercase tracking-widest text-amber-800">Memory check · {quizIndex+1} of {currentQuiz.content.questions?.length??0}</p><h5 className="mt-2 font-serif text-xl">{currentQuizQuestion.prompt}</h5><input value={quizAnswer} onChange={e=>{setQuizAnswer(e.target.value);setQuizReveal(false);}} aria-label="Your answer to the memory quiz" className="mt-3 w-full rounded-xl border bg-white p-3 text-sm" placeholder="What do you remember?"/>{quizReveal&&<p className="mt-3 rounded-xl bg-white p-3 text-sm">{quizAnswer.trim()&&quizAnswer.trim().toLocaleLowerCase()===currentQuizQuestion.answer.trim().toLocaleLowerCase()?"You remembered it! ♡":"The answer we saved was:"} <b>{currentQuizQuestion.answer}</b></p>}<div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={()=>setQuizReveal(true)} className="rounded-full border bg-white px-4 py-2 text-xs font-semibold">Check my answer</button><button type="button" onClick={()=>{setQuizIndex((quizIndex+1)%(currentQuiz.content.questions?.length??1));setQuizAnswer("");setQuizReveal(false);}} className="rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground">Next question</button></div></article>}</section>}

    <section className="space-y-3"><div className="flex items-center justify-between"><h4 className="font-semibold">Saved together · {(creations.data??[]).length}</h4>{creations.isLoading&&<span className="text-xs text-muted-foreground">Loading…</span>}</div>{creations.error&&<p role="alert" className="text-sm text-destructive">Your shared creations couldn't be loaded: {creations.error.message}</p>}
      {(creations.data??[]).map(item=><article key={item.id} className="rounded-2xl border bg-card p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><h5 className="font-semibold">{item.title}</h5><p className="text-xs text-muted-foreground">Saved {new Date(item.updated_at).toLocaleDateString()} · {item.creator_id===userId?"Created by you":"Created by your person"}</p></div><div className="flex gap-2">{item.creator_id===userId&&<button type="button" onClick={()=>edit(item)} className="rounded-lg border px-3 py-1.5 text-xs font-semibold">Edit</button>}<button type="button" onClick={()=>remove.mutate(item.id)} disabled={remove.isPending||item.creator_id!==userId} className="rounded-lg border px-3 py-1.5 text-xs font-semibold disabled:opacity-40" title={item.creator_id!==userId?"Only the creator can remove this item":"Remove"}><Trash2 size={13}/></button></div></div>
        {kind==="mixtape"&&<div className="mt-3 space-y-2">{item.content.description&&<p className="text-sm text-muted-foreground">{item.content.description}</p>}{(item.content.songs??[]).map((song,index)=><div key={index} className="flex items-center justify-between gap-2 rounded-xl bg-secondary/50 p-3 text-sm"><span>♫ <b>{song.title}</b>{song.artist?" · "+song.artist:""}</span>{song.url&&validExternalUrl(song.url)&&<a href={song.url} target="_blank" rel="noreferrer" className="shrink-0 text-xs font-semibold text-primary underline">Open ↗</a>}</div>)}</div>}
        {kind==="bedroom"&&<div className="mt-3 rounded-2xl p-4" style={{background:moods[item.content.mood??"rose"]?.background,color:moods[item.content.mood??"rose"]?.accent}}><div className="flex flex-wrap justify-center gap-4 text-3xl">{objectOptions.filter(object=>(item.content.objects??[]).includes(object.id)).map(object=><span key={object.id}>{object.emoji}</span>)}</div>{item.content.note&&<p className="mt-3 text-center text-sm">{item.content.note}</p>}</div>}
        {kind==="dictionary"&&<div className="mt-3 rounded-xl bg-secondary/50 p-3"><p className="whitespace-pre-wrap text-sm">{item.content.description}</p>{item.content.example&&<p className="mt-2 text-xs italic text-muted-foreground">“{item.content.example}”</p>}</div>}
        {kind==="story"&&<p className="mt-2 text-xs text-muted-foreground">{item.content.scenes?.length??0} story scenes · interactive choices</p>}
        {kind==="memory_quiz"&&<p className="mt-2 text-xs text-muted-foreground">{item.content.questions?.length??0} memory questions</p>}
      </article>)}
      {!creations.isLoading&&!(creations.data??[]).length&&<p className="rounded-xl border border-dashed p-5 text-center text-sm text-muted-foreground">Nothing here yet. Create the first little thing together. ♡</p>}
    </section>
  </section>;
}
