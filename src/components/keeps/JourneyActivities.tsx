import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

type JourneyItem = { id:string; connection_id:string; author_id:string; item_type:string; title:string; body:string; reveal_at:string|null; created_at:string };
const activities = [
  {id:"interrogation",label:"The Interrogation Room",emoji:"🕵️",min:0,description:"Nosy questions, answered at your own pace."},
  {id:"challenge",label:"How Well Do You Know Me?",emoji:"🎯",min:0,description:"Make a guess, then compare what you thought with what they meant."},
  {id:"case_file",label:"The Case Files",emoji:"🔎",min:0,description:"Collect little clues and theories about each other."},
  {id:"noticed",label:"The Little Things I Noticed",emoji:"🍃",min:1,description:"Save a small detail you noticed about them."},
  {id:"postcard",label:"Little Postcards",emoji:"💌",min:1,description:"Send a short note to brighten their day. (Text postcards for now.)"},
  {id:"tradition",label:"Our Little Traditions",emoji:"🕯️",min:1,description:"Keep track of rituals and recurring moments you want to make yours."},
  {id:"confession",label:"Things We Haven't Told Each Other",emoji:"🤍",min:2,description:"Share a thought, question, or confession when you're ready."},
  {id:"inside_joke",label:"The Things That Make Us, Us",emoji:"😂",min:2,description:"Keep inside jokes, nicknames, favourite phrases, and shared references."},
  {id:"time_capsule",label:"Our Relationship Time Capsule",emoji:"⏳",min:1,description:"Seal words and memories until a future date."},
] as const;
const prompts = [
  "What's a tiny thing that instantly improves your day?",
  "What's a completely harmless hill you'll happily die on?",
  "What is something people often misunderstand about you?",
  "What's a small kindness you still remember?",
  "What would your ideal lazy afternoon look like?",
  "What's a very specific thing that makes you laugh?",
  "What is something you wish people asked you about more?",
  "What's one thing you were convinced of as a child?",
  "What's a green flag you notice in a new friend?",
  "What's a little habit you're secretly fond of?",
  "What makes you feel genuinely listened to?",
  "What's something you want to try but haven't yet?"
];
const labels:Record<string,string>={interrogation:"Interrogation Room",challenge:"Guessing Game",case_file:"Case File",noticed:"Something I Noticed",postcard:"Little Postcard",tradition:"Our Tradition",confession:"A Confession",inside_joke:"Inside Joke",time_capsule:"Time Capsule"};
export function JourneyActivities({userId,connectionId,stage}:{userId:string;connectionId:string;stage:string}){
  const qc=useQueryClient();
  const [kind,setKind]=useState("interrogation"); const [title,setTitle]=useState(""); const [body,setBody]=useState(""); const [revealAt,setRevealAt]=useState(""); const [prompt,setPrompt]=useState("");
  const stageIndex=["strangers","acquaintances","friends","something_more","our_world"].indexOf(stage);
  const visibleActivities=useMemo(()=>activities.map(a=>({...a,locked:stageIndex<a.min})),[stageIndex]);
  const items=useQuery({queryKey:["little-things-journey-items",connectionId],queryFn:async()=>{
    const {data,error}=await (supabase as any).from("little_things_journey_items").select("*").eq("connection_id",connectionId).order("created_at",{ascending:false});
    if(error) throw error; return (data??[]) as JourneyItem[];
  }});
  const add=useMutation({mutationFn:async()=>{
    if(!title.trim()) throw new Error("Give this little thing a title first.");
    const {error}=await (supabase as any).from("little_things_journey_items").insert({connection_id:connectionId,author_id:userId,item_type:kind,title:title.trim(),body:body.trim(),reveal_at:revealAt?new Date(revealAt+"T23:59:59").toISOString():null});
    if(error) throw error;
  },onSuccess:()=>{setTitle("");setBody("");setRevealAt("");void qc.invalidateQueries({queryKey:["little-things-journey-items",connectionId]});}});
  const pickPrompt=()=>{const next=prompts[Math.floor(Math.random()*prompts.length)];setPrompt(next);setKind("interrogation");setTitle("A question for us");setBody(next);};
  const now=Date.now();
  return <section className="space-y-5 rounded-3xl border border-violet-200/70 bg-gradient-to-br from-violet-50/70 via-background to-rose-50/70 p-5 md:p-6">
    <div><div className="eyebrow">Little activities for every chapter</div><h3 className="mt-2 text-2xl">Things to discover together ✨</h3><p className="mt-2 text-sm text-muted-foreground">The activities open gradually as your connection grows. Nothing is a test of affection, and you can skip anything that doesn't feel right.</p></div>
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{visibleActivities.map(a=><button type="button" key={a.id} disabled={a.locked} onClick={()=>{setKind(a.id);setTitle("");setBody("");setRevealAt("");}} className={`rounded-2xl border p-3 text-left transition ${kind===a.id?"border-primary bg-white shadow-sm":"border-border/70 bg-white/60"} ${a.locked?"cursor-not-allowed opacity-50": "hover:border-primary/60"}`}><div className="flex items-center justify-between gap-2"><span className="text-xl">{a.emoji}</span>{a.locked&&<span className="text-[10px] font-semibold text-muted-foreground">Unlocks later</span>}</div><h4 className="mt-2 text-sm font-semibold">{a.label}</h4><p className="mt-1 text-xs text-muted-foreground">{a.locked?"A later chapter, if you both choose to get there.":a.description}</p></button>)}</div>
    <div className="rounded-2xl border border-violet-100 bg-white/80 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-semibold">{activities.find(a=>a.id===kind)?.emoji} {activities.find(a=>a.id===kind)?.label}</h4><button type="button" onClick={pickPrompt} className="rounded-full border px-3 py-1.5 text-xs font-semibold">🎲 Pick a question for us</button></div>
      {prompt&&kind==="interrogation"&&<p className="mt-3 rounded-xl bg-violet-50 p-3 text-sm">{prompt}</p>}
      <div className="mt-3 space-y-3"><input className="w-full rounded-xl border bg-background p-3" placeholder="Give it a little title…" value={title} onChange={e=>setTitle(e.target.value)}/><textarea className="min-h-28 w-full rounded-xl border bg-background p-3" placeholder="Write a question, clue, confession, tradition, memory, or note…" value={body} onChange={e=>setBody(e.target.value)}/>{(kind==="confession"||kind==="time_capsule")&&<label className="block text-sm font-semibold">Keep it sealed until (optional)<input type="date" className="mt-1 block w-full rounded-xl border bg-background p-3 font-normal" value={revealAt} onChange={e=>setRevealAt(e.target.value)}/></label>}<button type="button" onClick={()=>add.mutate()} disabled={!title.trim()||add.isPending} className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-50">{add.isPending?"Saving…":"Add to our shared collection ♡"}</button>{add.error&&<p role="alert" className="text-sm text-destructive">{add.error.message}</p>}</div>
    </div>
    <div className="space-y-3"><h4 className="font-semibold">Our shared collection · {(items.data??[]).length}</h4>{(items.data??[]).map(item=>{const locked=Boolean(item.reveal_at)&&new Date(item.reveal_at!).getTime()>now;return <article key={item.id} className="rounded-2xl border bg-white/80 p-4"><div className="text-xs text-muted-foreground">{labels[item.item_type]??"Little thing"} · {new Date(item.created_at).toLocaleDateString()}</div><h5 className="mt-1 font-semibold">{locked?"🔒 A little surprise is sealed":item.title}</h5>{locked?<p className="mt-2 text-sm text-muted-foreground">This will open on {new Date(item.reveal_at!).toLocaleDateString()}.</p>:<p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{item.body}</p>}</article>;})}{items.isLoading&&<p className="text-sm text-muted-foreground">Gathering your little things…</p>}{!items.isLoading&&!(items.data??[]).length&&<p className="rounded-xl bg-white/60 p-3 text-sm text-muted-foreground">Your shared collection is waiting for its first entry.</p>}</div>
  </section>;
}
