/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { VoiceMessageComposer } from "./VoiceMessageComposer";

type JourneyItem = { id:string; connection_id:string; author_id:string; item_type:string; title:string; body:string; reveal_at:string|null; voice_path:string|null; voice_duration_ms:number|null; created_at:string; voice_url?:string|null };
type JourneyReply = { id:string; item_id:string; author_id:string; body:string; voice_path:string|null; voice_duration_ms:number|null; created_at:string; voice_url?:string|null };
const activities = [
  {id:"interrogation",label:"The Interrogation Room",emoji:"🕵️",min:0,description:"Nosy questions, answered at your own pace."},
  {id:"challenge",label:"How Well Do You Know Me?",emoji:"🎯",min:1,description:"Make a guess, then compare what you thought with what they meant."},
  {id:"case_file",label:"The Case Files",emoji:"🔎",min:0,description:"Collect little clues and theories about each other."},
  {id:"noticed",label:"The Little Things I Noticed",emoji:"🍃",min:1,description:"Save a small detail you noticed about them."},
  {id:"postcard",label:"Little Postcards",emoji:"💌",min:1,description:"Send a short note or voice postcard."},
  {id:"tradition",label:"Our Little Traditions",emoji:"🕯️",min:1,description:"Keep track of rituals and recurring moments you want to make yours."},
  {id:"confession",label:"Things We Haven't Told Each Other",emoji:"🤍",min:2,description:"Share a thought, question, or confession when you're ready."},
  {id:"inside_joke",label:"The Things That Make Us, Us",emoji:"😂",min:2,description:"Keep inside jokes, nicknames, favourite phrases, and shared references."},
  {id:"time_capsule",label:"Our Relationship Time Capsule",emoji:"⏳",min:1,description:"Seal words, memories, or voice notes until a future date."},\n  {id:"then_now",label:"Then vs Now",emoji:"↻",min:1,description:"Answer an old question again and compare how your perspective has changed."},
] as const;
const prompts = [
  "What's a tiny thing that instantly improves your day?","What's a completely harmless hill you'll happily die on?",
  "What is something people often misunderstand about you?","What's a small kindness you still remember?",
  "What would your ideal lazy afternoon look like?","What's a very specific thing that makes you laugh?",
  "What is something you wish people asked you about more?","What's one thing you were convinced of as a child?",
  "What's a green flag you notice in a new friend?","What's a little habit you're secretly fond of?",
  "What makes you feel genuinely listened to?","What's something you want to try but haven't yet?"
];
const labels:Record<string,string>={interrogation:"Interrogation Room",challenge:"Guessing Game",case_file:"Case File",noticed:"Something I Noticed",postcard:"Little Postcard",tradition:"Our Tradition",confession:"A Confession",inside_joke:"Inside Joke",time_capsule:"Time Capsule"};
async function signedVoice(path:string|null){if(!path)return null;const {data,error}=await supabase.storage.from("little-things-voice").createSignedUrl(path,3600);if(error)throw error;return data.signedUrl;}
export function JourneyActivities({userId,connectionId,stage}:{userId:string;connectionId:string;stage:string}){
  const qc=useQueryClient();
  const [kind,setKind]=useState("interrogation");const [title,setTitle]=useState("");const [body,setBody]=useState("");const [revealAt,setRevealAt]=useState("");const [prompt,setPrompt]=useState("");
  const [voicePath,setVoicePath]=useState("");const [voiceDuration,setVoiceDuration]=useState(0);
  const [replyingTo,setReplyingTo]=useState<string|null>(null);const [replyBody,setReplyBody]=useState("");const [replyVoicePath,setReplyVoicePath]=useState("");const [replyVoiceDuration,setReplyVoiceDuration]=useState(0);
  const stageIndex=["strangers","acquaintances","friends","something_more","our_world"].indexOf(stage);
  const visibleActivities=useMemo(()=>activities.map(a=>({...a,locked:stageIndex<a.min})),[stageIndex]);
  const items=useQuery({queryKey:["little-things-journey-items",connectionId],queryFn:async()=>{
    const {data,error}=await (supabase as any).from("little_things_journey_items").select("*").eq("connection_id",connectionId).order("created_at",{ascending:false});
    if(error)throw error;return Promise.all(((data??[]) as JourneyItem[]).map(async item=>({...item,voice_url:await signedVoice(item.voice_path)})));
  }});
  const replies=useQuery({queryKey:["little-things-journey-replies",connectionId],queryFn:async()=>{
    const {data,error}=await (supabase as any).from("little_things_journey_replies").select("*").order("created_at",{ascending:true});
    if(error)throw error;
    const rows=(data??[]) as JourneyReply[];
    const itemIds=new Set((items.data??[]).map(x=>x.id));
    return Promise.all(rows.filter(x=>itemIds.has(x.item_id)).map(async r=>({...r,voice_url:await signedVoice(r.voice_path)})));
  },enabled:items.isSuccess});
  const add=useMutation({mutationFn:async()=>{
    if(!title.trim()&&!voicePath)throw new Error("Add a title, a note, or a voice message first.");
    const {error}=await (supabase as any).from("little_things_journey_items").insert({connection_id:connectionId,author_id:userId,item_type:kind,title:title.trim()||"A little voice note",body:body.trim(),reveal_at:revealAt?new Date(revealAt+"T23:59:59").toISOString():null,voice_path:voicePath||null,voice_duration_ms:voicePath?voiceDuration:null});
    if(error)throw error;
  },onSuccess:()=>{setTitle("");setBody("");setRevealAt("");setVoicePath("");setVoiceDuration(0);void qc.invalidateQueries({queryKey:["little-things-journey-items",connectionId]});}});
  const addReply=useMutation({mutationFn:async()=>{
    if(!replyBody.trim()&&!replyVoicePath)throw new Error("Write or record a reply first.");
    const {error}=await (supabase as any).from("little_things_journey_replies").insert({item_id:replyingTo,author_id:userId,body:replyBody.trim(),voice_path:replyVoicePath||null,voice_duration_ms:replyVoicePath?replyVoiceDuration:null});
    if(error)throw error;
  },onSuccess:()=>{setReplyBody("");setReplyVoicePath("");setReplyVoiceDuration(0);setReplyingTo(null);void qc.invalidateQueries({queryKey:["little-things-journey-replies",connectionId]});}});
  const pickPrompt=()=>{const next=prompts[Math.floor(Math.random()*prompts.length)];if(!next)return;setPrompt(next);setKind("interrogation");setTitle("A question for us");setBody(next);};
  const now=Date.now();
  return <section className="space-y-5 rounded-3xl border border-violet-200/70 bg-gradient-to-br from-violet-50/70 via-background to-rose-50/70 p-5 md:p-6">
    <div><div className="eyebrow">Little activities for every chapter</div><h3 className="mt-2 text-2xl">Things to discover together ✨</h3><p className="mt-2 text-sm text-muted-foreground">The activities open gradually as your connection grows. Nothing is a test of affection, and you can skip anything that doesn't feel right. Speak your answers instead of typing them whenever you like.</p></div>
    <section className="relative overflow-hidden rounded-3xl border border-indigo-200/60 bg-gradient-to-br from-indigo-950 via-violet-950 to-rose-950 p-5 text-white shadow-inner">
      <div className="pointer-events-none absolute inset-0 opacity-70" aria-hidden="true"><span className="absolute left-[8%] top-[18%] text-2xl">✦</span><span className="absolute left-[31%] top-[62%] text-sm">✧</span><span className="absolute right-[13%] top-[20%] text-3xl">✦</span><span className="absolute right-[38%] top-[76%] text-lg">✧</span><span className="absolute left-[70%] top-[43%] text-xs">✦</span></div>
      <div className="relative"><div className="text-xs font-bold uppercase tracking-[0.22em] text-violet-200">A tiny universe, made together</div><h3 className="mt-2 text-2xl">Our Little Universe ✨</h3><p className="mt-1 max-w-2xl text-sm text-violet-100/85">Every question, voice note, reply, and memory lights another little star. It isn't a measure of affection—just a constellation of things you've chosen to share.</p>
        <div className="mt-4 flex flex-wrap items-center gap-2" aria-label={`${Math.min(24,(items.data?.length??0)+(replies.data?.length??0))} stars lit`}>{Array.from({length:Math.max(3,Math.min(24,(items.data?.length??0)+(replies.data?.length??0)))},(_,i)=><span key={i} className={`inline-block rounded-full ${i<(items.data?.length??0)+(replies.data?.length??0)?"text-amber-200 drop-shadow-[0_0_8px_rgba(253,230,138,0.85)]":"text-indigo-300/35"}`} style={{fontSize:`${10+(i*7)%15}px`}}>✦</span>)}</div>
        <div className="mt-2 text-xs text-violet-200">{(items.data?.length??0)+(replies.data?.length??0)} little moments added to your sky</div>
      </div>
    </section>
    <section className="space-y-3 rounded-2xl border border-amber-200/70 bg-gradient-to-br from-amber-50/80 via-background to-rose-50/60 p-4">
      <div><div className="eyebrow">A few things are hiding in here…</div><h3 className="mt-1 text-xl">Secret discoveries 🔐</h3><p className="mt-1 text-sm text-muted-foreground">Little surprises appear as you use the space together. No rushing, no relationship score, and no pressure to unlock everything.</p></div>
      {(()=>{const all=items.data??[];const allReplies=replies.data??[];const discoveries=[{id:"first",name:"The First Little Thing",hint:"Add your first shared entry.",emoji:"🌱",unlocked:all.length>=1},{id:"voice",name:"A Voice to Remember",hint:"Leave a voice message in your shared space.",emoji:"🎙️",unlocked:all.some(x=>Boolean(x.voice_path))||allReplies.some(x=>Boolean(x.voice_path))},{id:"backforth",name:"A Conversation Takes Shape",hint:"Exchange three replies.",emoji:"💬",unlocked:allReplies.length>=3},{id:"collector",name:"Little Things Collector",hint:"Gather five shared entries.",emoji:"🧺",unlocked:all.length>=5},{id:"time",name:"Message from the Future",hint:"Create a time capsule.",emoji:"⏳",unlocked:all.some(x=>x.item_type==="time_capsule")},{id:"garden",name:"A Garden of Memories",hint:"Plant ten little moments.",emoji:"🌸",unlocked:all.length>=10}];return <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{discoveries.map(d=><div key={d.id} className={`rounded-xl border p-3 ${d.unlocked?"border-amber-200 bg-white/90":"border-dashed bg-white/45 opacity-75"}`}><div className="text-xl">{d.unlocked?d.emoji:"🔒"}</div><div className="mt-1 text-sm font-semibold">{d.unlocked?d.name:"A little secret"}</div><p className="mt-1 text-xs text-muted-foreground">{d.unlocked?"Discovered together ♡":d.hint}</p></div>)}</div>})()}
    </section>
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{visibleActivities.map(a=><button type="button" key={a.id} disabled={a.locked} onClick={()=>{setKind(a.id);setTitle("");setBody("");setRevealAt("");setVoicePath("");setVoiceDuration(0);}} className={`rounded-2xl border p-3 text-left transition ${kind===a.id?"border-primary bg-white shadow-sm":"border-border/70 bg-white/60"} ${a.locked?"cursor-not-allowed opacity-50":"hover:border-primary/60"}`}><div className="flex items-center justify-between gap-2"><span className="text-xl">{a.emoji}</span>{a.locked&&<span className="text-[10px] font-semibold text-muted-foreground">Unlocks later</span>}</div><h4 className="mt-2 text-sm font-semibold">{a.label}</h4><p className="mt-1 text-xs text-muted-foreground">{a.locked?"A later chapter, if you both choose to get there.":a.description}</p></button>)}</div>
    <div className="rounded-2xl border border-violet-100 bg-white/80 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-semibold">{activities.find(a=>a.id===kind)?.emoji} {activities.find(a=>a.id===kind)?.label}</h4><button type="button" onClick={pickPrompt} className="rounded-full border px-3 py-1.5 text-xs font-semibold">🎲 Pick a question for us</button></div>
      {prompt&&kind==="interrogation"&&<p className="mt-3 rounded-xl bg-violet-50 p-3 text-sm">{prompt}</p>}
      <div className="mt-3 space-y-3"><input className="w-full rounded-xl border bg-background p-3" placeholder="Give it a little title…" value={title} onChange={e=>setTitle(e.target.value)}/><textarea className="min-h-28 w-full rounded-xl border bg-background p-3" placeholder="Write a question, clue, confession, tradition, memory, or note… (or leave it blank and record)" value={body} onChange={e=>setBody(e.target.value)}/><VoiceMessageComposer key={kind} connectionId={connectionId} userId={userId} onUploaded={(p,d)=>{setVoicePath(p);setVoiceDuration(d);}}/>{(kind==="confession"||kind==="time_capsule")&&<label className="block text-sm font-semibold">Keep it sealed until (optional)<input type="date" className="mt-1 block w-full rounded-xl border bg-background p-3 font-normal" value={revealAt} onChange={e=>setRevealAt(e.target.value)}/></label>}<button type="button" onClick={()=>add.mutate()} disabled={(!title.trim()&&!voicePath)||add.isPending} className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-50">{add.isPending?"Saving…":"Add to our shared collection ♡"}</button>{add.error&&<p role="alert" className="text-sm text-destructive">{add.error.message}</p>}</div>
    </div>
    <div className="space-y-3"><h4 className="font-semibold">Our shared collection · {(items.data??[]).length}</h4>{(items.data??[]).map(item=>{const locked=Boolean(item.reveal_at)&&new Date(item.reveal_at!).getTime()>now;const itemReplies=(replies.data??[]).filter(r=>r.item_id===item.id);return <article key={item.id} className="rounded-2xl border bg-white/80 p-4"><div className="text-xs text-muted-foreground">{labels[item.item_type]??"Little thing"} · {new Date(item.created_at).toLocaleDateString()}</div><h5 className="mt-1 font-semibold">{locked?"🔒 A little surprise is sealed":item.title}</h5>{locked?<p className="mt-2 text-sm text-muted-foreground">This will open on {new Date(item.reveal_at!).toLocaleDateString()}.</p>:<>{item.body&&<p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{item.body}</p>}{item.voice_url&&<div className="mt-3 rounded-xl bg-violet-50 p-3"><div className="mb-1 text-xs font-semibold">🎙️ Voice message</div><audio controls preload="none" src={item.voice_url} className="w-full"/></div>}</>}
      {!locked&&<div className="mt-3 space-y-2">{itemReplies.map(r=><div key={r.id} className={`rounded-xl p-3 ${r.author_id===userId?"bg-rose-50":"bg-violet-50"}`}><div className="text-[11px] font-semibold text-muted-foreground">{r.author_id===userId?"Your reply":"Their reply"} · {new Date(r.created_at).toLocaleDateString()}</div>{r.body&&<p className="mt-1 whitespace-pre-wrap text-sm">{r.body}</p>}{r.voice_url&&<audio controls preload="none" src={r.voice_url} className="mt-2 w-full"/>}</div>)}
      <button type="button" onClick={()=>{setReplyingTo(replyingTo===item.id?null:item.id);setReplyBody("");setReplyVoicePath("");}} className="rounded-full border px-3 py-1.5 text-xs font-semibold">↩ Reply with text or voice</button>
      {replyingTo===item.id&&<div className="space-y-2 rounded-xl border border-dashed p-3"><textarea className="min-h-20 w-full rounded-xl border bg-background p-3 text-sm" placeholder={item.item_type==="challenge"||item.item_type==="interrogation"?"Your quiz answer… say it or type it!":"Write a little reply…"} value={replyBody} onChange={e=>setReplyBody(e.target.value)}/><VoiceMessageComposer key={item.id} connectionId={connectionId} userId={userId} onUploaded={(p,d)=>{setReplyVoicePath(p);setReplyVoiceDuration(d);}}/><button type="button" onClick={()=>addReply.mutate()} disabled={(!replyBody.trim()&&!replyVoicePath)||addReply.isPending} className="rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50">{addReply.isPending?"Sending…":"Send reply ♡"}</button>{addReply.error&&<p role="alert" className="text-xs text-destructive">{addReply.error.message}</p>}</div>}</div>}
    </article>;})}{items.isLoading&&<p className="text-sm text-muted-foreground">Gathering your little things…</p>}{!items.isLoading&&!(items.data??[]).length&&<p className="rounded-xl bg-white/60 p-3 text-sm text-muted-foreground">Your shared collection is waiting for its first entry.</p>}</div>
  </section>;
}
