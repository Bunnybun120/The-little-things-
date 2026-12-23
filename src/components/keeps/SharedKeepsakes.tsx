/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Heart, Link2, Mail, MessageCircleHeart, Send, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { JourneyActivities } from "@/components/keeps/JourneyActivities";

type Connection = { id:string; inviter_id:string; invitee_id:string|null; status:string; relationship_stage?:string };
type StageRequest = { id:string; connection_id:string; requester_id:string; target_stage:string; status:string; created_at:string };
type GardenEntry = { id:string; connection_id:string; author_id:string; entry_type:string; title:string; note:string; created_at:string };
const stages = [{id:"strangers",label:"Strangers",note:"The first hello"},{id:"acquaintances",label:"Acquaintances",note:"Finding common ground"},{id:"friends",label:"Friends",note:"Trust, stories & inside jokes"},{id:"something_more",label:"Something More?",note:"Only if you both want it"},{id:"our_world",label:"Our Own Little World",note:"A connection you choose to nurture"}] as const;
type Answer = { id:string; user_id:string; question_id:string; answer:string; updated_at:string; question:string };
type Letter = { id:string; sender_id:string; recipient_id:string; title:string|null; open_when:string; body:string|null; reveal_at:string|null; opened_at:string|null };
type Reaction = { id:string; reactor_id:string; answer_owner_id:string; answer_id:string; reaction:string };
const choices = ["♡","🥹","😂","✨","Tell me more","This is so you"];
const compatibilityArea = (question:string) => {
  const q=question.toLowerCase();
  if(/communicat|listen|conflict|argument|apolog|talk about|express|emotion/.test(q)) return "Communication";
  if(/affection|touch|love language|romantic|attract|intimacy|flirt|compliment/.test(q)) return "Affection & connection";
  if(/religion|faith|politic|moral|value|lgbtq|abortion|family|children|marriage/.test(q)) return "Values & beliefs";
  if(/career|work|ambition|future|live|relocat|travel|money|home|lifestyle|routine/.test(q)) return "Lifestyle & future";
  if(/friend|social|party|alone|introvert|extrovert|hobby|interest|music|film|game/.test(q)) return "Personality & interests";
  return "Getting to know each other";
};


export function SharedKeepsakes({ userId }: { userId:string }) {
  const qc=useQueryClient();
  const [code,setCode]=useState(""); const [acceptCode,setAcceptCode]=useState("");
  const [title,setTitle]=useState(""); const [body,setBody]=useState(""); const [openWhen,setOpenWhen]=useState("Just because"); const [revealAt,setRevealAt]=useState(""); const [notice,setNotice]=useState(""); const [customReactions,setCustomReactions]=useState<Record<string,string>>({});
  const connections=useQuery({queryKey:["little-things-connections",userId],queryFn:async()=>{
    const {data,error}=await (supabase as any).from("little_things_connections").select("id,inviter_id,invitee_id,status,relationship_stage").or(`inviter_id.eq.${userId},invitee_id.eq.${userId}`);
    if(error) throw error; return (data??[]) as Connection[];
  }});
  const connection=connections.data?.find(c=>c.status==="accepted");
  const connectionId=connection?.id;
  const partnerId=connection?(connection.inviter_id===userId?connection.invitee_id:connection.inviter_id):null;
  useEffect(()=>{
    if(!partnerId)return;
    const channel=supabase.channel("little-things-live-"+userId)
      .on("postgres_changes",{event:"*",schema:"public",table:"answers",filter:"user_id=eq."+partnerId},()=>{void qc.invalidateQueries({queryKey:["little-things-shared-answers",userId,partnerId]});})
      .on("postgres_changes",{event:"*",schema:"public",table:"little_things_inbox_events",filter:"connection_id=eq."+connectionId},()=>{void qc.invalidateQueries({queryKey:["little-things-delivered-letters",userId]});})
      .on("postgres_changes",{event:"*",schema:"public",table:"little_things_answer_reactions"},()=>{void qc.invalidateQueries({queryKey:["little-things-shared-reactions",userId]});})
      .subscribe();
    const refresh=window.setInterval(()=>{void qc.invalidateQueries({queryKey:["little-things-delivered-letters",userId]});},60000);
    return()=>{window.clearInterval(refresh);void supabase.removeChannel(channel);};
  },[partnerId,userId,qc,connectionId]);
  const stageRequests=useQuery({queryKey:["little-things-stage-requests",connection?.id],enabled:Boolean(connection?.id),queryFn:async()=>{
    const {data,error}=await (supabase as any).from("little_things_stage_requests").select("*").eq("connection_id",connection!.id).order("created_at",{ascending:false});
    if(error) throw error; return (data??[]) as StageRequest[];
  }});
  const garden=useQuery({queryKey:["little-things-garden",connection?.id],enabled:Boolean(connection?.id),queryFn:async()=>{
    const {data,error}=await (supabase as any).from("little_things_garden_entries").select("*").eq("connection_id",connection!.id).order("created_at",{ascending:true});
    if(error) throw error; return (data??[]) as GardenEntry[];
  }});
  const [gardenTitle,setGardenTitle]=useState(""); const [gardenNote,setGardenNote]=useState(""); const [gardenType,setGardenType]=useState("seed");
  const currentStage=connection?.relationship_stage??"strangers";
  const nextStage=stages[stages.findIndex(s=>s.id===currentStage)+1];
  const pendingRequest=(stageRequests.data??[]).find(r=>r.status==="pending");
  const incomingRequest=pendingRequest&&pendingRequest.requester_id!==userId?pendingRequest:null;
  const requestStage=useMutation({mutationFn:async(target_stage:string)=>{
    if(!connection) throw new Error("Connect an account first.");
    const {error}=await (supabase as any).from("little_things_stage_requests").insert({connection_id:connection.id,requester_id:userId,target_stage});
    if(error) throw error;
  },onSuccess:()=>{setNotice("A little invitation has been sent. The next stage only happens if you both choose it. ♡");void qc.invalidateQueries({queryKey:["little-things-stage-requests",connection?.id]});}});
  const respondStage=useMutation({mutationFn:async({id,status}:{id:string;status:"accepted"|"declined"})=>{
    const {error}=await (supabase as any).from("little_things_stage_requests").update({status}).eq("id",id).eq("status","pending");
    if(error) throw error;
  },onSuccess:(_data,vars)=>{setNotice(vars.status==="accepted"?"You chose this next chapter together. ♡":"No pressure. Your current chapter stays just as it is.");void qc.invalidateQueries({queryKey:["little-things-connections",userId]});void qc.invalidateQueries({queryKey:["little-things-stage-requests",connection?.id]});}});
  const addGardenEntry=useMutation({mutationFn:async()=>{
    if(!connection||!gardenTitle.trim()) return;
    const {error}=await (supabase as any).from("little_things_garden_entries").insert({connection_id:connection.id,author_id:userId,entry_type:gardenType,title:gardenTitle.trim(),note:gardenNote.trim()});
    if(error) throw error;
  },onSuccess:()=>{setGardenTitle("");setGardenNote("");setNotice("A little thing has taken root in your shared garden. ♡");void qc.invalidateQueries({queryKey:["little-things-garden",connection?.id]});}});
  const answers=useQuery({queryKey:["little-things-shared-answers",userId,partnerId],enabled:Boolean(partnerId),queryFn:async()=>{
    const [p,m]=await Promise.all([
      (supabase as any).from("answers").select("id,user_id,question_id,answer,updated_at").eq("user_id",partnerId).eq("status","answered").eq("is_private",false),
      (supabase as any).from("answers").select("id,user_id,question_id,answer,updated_at").eq("user_id",userId).eq("status","answered")
    ]);
    if(p.error) throw p.error; if(m.error) throw m.error;
    const rows=[...(p.data??[]),...(m.data??[])]; const ids=[...new Set(rows.map((x:any)=>x.question_id))];
    if(!ids.length) return {partner:[] as Answer[],mine:[] as Answer[]};
    const {data:q,error}=await (supabase as any).from("questions").select("id,text").in("id",ids); if(error) throw error;
    const labels=new Map((q??[]).map((x:any)=>[x.id,x.text]));
    const map=(items:any[])=>items.map(x=>({...x,question:labels.get(x.question_id)??"A little question"})) as Answer[];
    return {partner:map(p.data??[]),mine:map(m.data??[])};
  }});
  const letters=useQuery({queryKey:["little-things-delivered-letters",userId],queryFn:async()=>{
    const {data,error}=await (supabase as any).rpc("list_little_things_delivered_letters");
    if(error) throw error; return (data??[]) as Letter[];
  }});
  const reactions=useQuery({queryKey:["little-things-shared-reactions",userId],enabled:Boolean(partnerId),queryFn:async()=>{
    const {data,error}=await (supabase as any).from("little_things_answer_reactions").select("*").or(`reactor_id.eq.${userId},answer_owner_id.eq.${userId}`);
    if(error) throw error; return (data??[]) as Reaction[];
  }});
  const disconnect=useMutation({mutationFn:async()=>{if(!connection)return;const {error}=await (supabase as any).from("little_things_connections").update({status:"revoked"}).eq("id",connection.id);if(error)throw error;},onSuccess:()=>{setCode("");setNotice("Connection ended. Shared answers are no longer available.");void qc.invalidateQueries({queryKey:["little-things-connections",userId]});}});
  const createInvite=useMutation({mutationFn:async()=>{const {data,error}=await (supabase as any).rpc("create_little_things_invite");if(error)throw error;return String(data);},onSuccess:(v:string)=>{setCode(v);setNotice("Share this one-use code privately with your person.");}});
  const acceptInvite=useMutation({mutationFn:async()=>{const {error}=await (supabase as any).rpc("accept_little_things_invite",{p_code:acceptCode.trim()});if(error)throw error;},onSuccess:()=>{setAcceptCode("");setNotice("You're connected. Your shared space is ready. ♡");void qc.invalidateQueries({queryKey:["little-things-connections",userId]});}});
  const sendLetter=useMutation({mutationFn:async()=>{
    if(!partnerId)throw new Error("Connect an account first.");
    const {error}=await (supabase as any).from("little_things_delivered_letters").insert({sender_id:userId,recipient_id:partnerId,title:title.trim(),open_when:openWhen,body:body.trim(),reveal_at:revealAt||null});
    if(error)throw error;
  },onSuccess:()=>{setTitle("");setBody("");setRevealAt("");setNotice("Letter delivered to their Together inbox. ♡");void qc.invalidateQueries({queryKey:["little-things-delivered-letters",userId]});}});
  const react=useMutation({mutationFn:async({answer,reaction}:{answer:Answer;reaction:string})=>{
    const existing=reactions.data?.find(r=>r.answer_id===answer.id&&r.reactor_id===userId);
    if(existing){const {error}=await (supabase as any).from("little_things_answer_reactions").delete().eq("id",existing.id);if(error)throw error;}
    if(existing?.reaction!==reaction){const {error}=await (supabase as any).from("little_things_answer_reactions").insert({reactor_id:userId,answer_owner_id:answer.user_id,answer_id:answer.id,reaction});if(error)throw error;}
  },onSuccess:(_data,variables)=>{setCustomReactions(p=>({...p,[variables.answer.id]:""}));void qc.invalidateQueries({queryKey:["little-things-shared-reactions",userId]});}});
  const markOpened=async(id:string)=>{const {error}=await (supabase as any).from("little_things_delivered_letters").update({opened_at:new Date().toISOString()}).eq("id",id);if(error)setNotice(error.message);else void qc.invalidateQueries({queryKey:["little-things-delivered-letters",userId]});};
  const stageIndex=stages.findIndex(s=>s.id===currentStage);
  const letterOccasions=stageIndex<2?["Just because","A little introduction","Something I wanted to share","A little encouragement","A question for you"]:stageIndex<3?["Just because","When you need a little encouragement","Something I noticed","A memory I wanted to keep","A question I have been meaning to ask"]:["Just because","When you miss me","When you need a reminder","When you are having a difficult day","When something wonderful happens","On a special date"];
  const answerAreaUnlocked=(question:string)=>{
    const area=compatibilityArea(question);
    if(stageIndex<1) return area==="Getting to know each other"||area==="Personality & interests";
    if(stageIndex<2) return area==="Getting to know each other"||area==="Personality & interests"||area==="Communication";
    if(stageIndex<3) return area!=="Affection & connection";
    return true;
  };
  const visiblePartnerAnswers=useMemo(()=>(answers.data?.partner??[]).filter(a=>answerAreaUnlocked(a.question)),[answers.data?.partner,currentStage]);
  const visibleMineAnswers=useMemo(()=>(answers.data?.mine??[]).filter(a=>answerAreaUnlocked(a.question)),[answers.data?.mine,currentStage]);
  const comparisons=useMemo(()=>{
    const mine=new Map(visibleMineAnswers.map(a=>[a.question_id,a]));
    return visiblePartnerAnswers.map(p=>({partner:p,mine:mine.get(p.question_id)})).filter(x=>x.mine);
  },[visibleMineAnswers,visiblePartnerAnswers]);
  const received=(letters.data??[]).filter(l=>l.recipient_id===userId); const sent=(letters.data??[]).filter(l=>l.sender_id===userId); const unreadLetters=received.filter(l=>!l.opened_at&&(!l.reveal_at||new Date(l.reveal_at+"T23:59:59").getTime()<=Date.now())).length;

  return <section className="space-y-8">
    <header><div className="eyebrow">A shared little world</div><h2 className="mt-2 text-3xl">Together ♡</h2><p className="mt-2 text-muted-foreground">Connect two accounts by invitation. Nothing is visible to strangers, and each person controls whether an answer is private.</p></header>
    <div className="rounded-2xl border bg-rose-50/50 p-5">
      <div className="flex items-center gap-2"><Users size={19}/><h3 className="text-xl font-semibold">Connect your person</h3></div>
      {partnerId?<div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-background p-3 text-sm"><span>Connected account · <b>{partnerId.slice(0,8)}…</b></span><button onClick={()=>{if(window.confirm("Disconnect this account? Shared answers will stop appearing for both of you."))disconnect.mutate();}} disabled={disconnect.isPending} className="rounded-lg border px-3 py-1.5 text-xs text-destructive">Disconnect</button></div>:<p className="mt-2 text-sm text-muted-foreground">Create a one-use code and send it to the other person, or enter a code they gave you. They must accept from their own account.</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button onClick={()=>createInvite.mutate()} disabled={createInvite.isPending||Boolean(partnerId)} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-bold text-primary-foreground disabled:opacity-50"><Link2 size={16}/> Create invite code</button>
        <div className="flex min-w-[220px] flex-1 gap-2"><input className="min-w-0 flex-1 rounded-xl border bg-background px-3 py-2" placeholder="Enter their code…" value={acceptCode} onChange={e=>setAcceptCode(e.target.value.toUpperCase())}/><button onClick={()=>acceptInvite.mutate()} disabled={!acceptCode.trim()||acceptInvite.isPending||Boolean(partnerId)} className="rounded-xl border px-4 py-2 font-semibold disabled:opacity-50">Connect</button></div>
      </div>
      {code&&<div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border bg-background p-3"><span className="font-mono text-xl font-bold tracking-[0.2em]">{code}</span><button onClick={()=>{void navigator.clipboard.writeText(code);setNotice("Invite code copied.");}} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm"><Copy size={14}/> Copy code</button><span className="text-xs text-muted-foreground">One use · share privately</span></div>}
      {notice&&<p role="status" className="mt-3 text-sm text-berry">{notice}</p>}
      {(createInvite.error||acceptInvite.error||sendLetter.error||react.error)&&<p role="alert" className="mt-2 text-sm text-destructive">{(createInvite.error||acceptInvite.error||sendLetter.error||react.error)?.message}</p>}
    </div>
    {partnerId&&<>
      <section className="space-y-5 rounded-3xl border border-rose-200/70 bg-gradient-to-br from-rose-50/80 via-background to-violet-50/70 p-5 md:p-6">
        <div><div className="eyebrow">A connection that grows at its own pace</div><h3 className="mt-2 text-2xl">Your little journey ♡</h3><p className="mt-2 max-w-2xl text-sm text-muted-foreground">You begin as strangers. Each next chapter is an invitation, never an assumption. Both people must agree before anything changes.</p></div>
        <div className="grid gap-2 sm:grid-cols-5">{stages.map((s,index)=>{const active=stages.findIndex(x=>x.id===currentStage);return <div key={s.id} className={`rounded-2xl border p-3 ${s.id===currentStage?"border-primary bg-white shadow-sm":"border-border/70 bg-background/60"}`}><div className="text-xs font-bold text-muted-foreground">0{index+1}</div><div className="mt-1 text-sm font-semibold">{s.label}</div><p className="mt-1 text-xs text-muted-foreground">{s.note}</p>{s.id===currentStage&&<span className="mt-2 inline-block rounded-full bg-rose-100 px-2 py-1 text-[10px] font-bold text-berry">Your chapter</span>}{index<active&&<span className="mt-2 inline-block text-[10px] font-semibold text-emerald-700">Already shared ✓</span>}</div>;})}</div>
        {incomingRequest?<div className="rounded-2xl border border-rose-200 bg-white/80 p-4"><p className="font-semibold">A new chapter invitation ♡</p><p className="mt-1 text-sm text-muted-foreground">They'd like to move to <b>{stages.find(s=>s.id===incomingRequest.target_stage)?.label??incomingRequest.target_stage}</b>. You can accept or decline; nothing changes unless you agree.</p><div className="mt-3 flex gap-2"><button onClick={()=>respondStage.mutate({id:incomingRequest.id,status:"accepted"})} disabled={respondStage.isPending} className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">Accept together ♡</button><button onClick={()=>respondStage.mutate({id:incomingRequest.id,status:"declined"})} disabled={respondStage.isPending} className="rounded-xl border px-4 py-2 text-sm">Not yet</button></div></div>:pendingRequest?<p className="rounded-xl bg-background/70 p-3 text-sm text-muted-foreground">Your invitation to move to {stages.find(s=>s.id===pendingRequest.target_stage)?.label} is waiting for their choice. No pressure.</p>:<div className="flex flex-wrap items-center gap-2"><label className="text-sm font-semibold" htmlFor="next-stage">Invite them to the next chapter</label><select id="next-stage" className="rounded-xl border bg-background px-3 py-2 text-sm" defaultValue="" onChange={e=>{const v=e.target.value;if(v)requestStage.mutate(v);e.currentTarget.value="";}}><option value="">Choose only if it feels right…</option>{nextStage&&<option value={nextStage.id}>{nextStage.label}</option>}</select></div>}
        {(requestStage.error||respondStage.error)&&<p role="alert" className="text-sm text-destructive">{(requestStage.error||respondStage.error)?.message}</p>}
      </section>
      <section className="space-y-4 rounded-3xl border border-emerald-200/70 bg-gradient-to-br from-emerald-50/70 via-background to-amber-50/70 p-5 md:p-6">
        <div className="eyebrow">A shared space that grows with you</div><h3 className="text-2xl">The Relationship Garden 🌱</h3><p className="text-sm text-muted-foreground">Plant little moments together. Seeds, discoveries, flowers, memories, inside jokes, and milestones become a shared scrapbook—not a score of how close you are.</p>
        <div className="grid gap-2 sm:grid-cols-[1fr_190px]"><input className="rounded-xl border bg-background px-3 py-2" placeholder="A little thing to plant…" value={gardenTitle} onChange={e=>setGardenTitle(e.target.value)}/><select className="rounded-xl border bg-background px-3 py-2" value={gardenType} onChange={e=>setGardenType(e.target.value)}><option value="seed">🌱 A new beginning</option><option value="leaf">🍃 A discovery</option><option value="flower">🌸 Something lovely</option><option value="memory">📷 A memory</option><option value="inside_joke">😂 An inside joke</option><option value="milestone">✨ A milestone</option></select></div>
        <textarea className="min-h-20 w-full rounded-xl border bg-background p-3" placeholder="Add a little context (optional)…" value={gardenNote} onChange={e=>setGardenNote(e.target.value)}/>
        <button onClick={()=>addGardenEntry.mutate()} disabled={!gardenTitle.trim()||addGardenEntry.isPending} className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-50">{addGardenEntry.isPending?"Planting…":"Plant it in our garden ♡"}</button>
        {addGardenEntry.error&&<p role="alert" className="text-sm text-destructive">{addGardenEntry.error.message}</p>}
        <div className="grid gap-2 sm:grid-cols-2">{(garden.data??[]).map(entry=><article key={entry.id} className="rounded-2xl border border-emerald-100 bg-white/80 p-3"><div className="text-xs text-muted-foreground">{({seed:"🌱 New beginning",leaf:"🍃 Discovery",flower:"🌸 Something lovely",memory:"📷 Memory",inside_joke:"😂 Inside joke",milestone:"✨ Milestone"} as Record<string,string>)[entry.entry_type]??"A little thing"} · {new Date(entry.created_at).toLocaleDateString()}</div><h4 className="mt-1 font-semibold">{entry.title}</h4>{entry.note&&<p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{entry.note}</p>}</article>)}</div>
        {!(garden.data??[]).length&&<p className="rounded-xl bg-white/60 p-3 text-sm text-muted-foreground">Your garden is waiting for its first little seed.</p>}
      </section>
      <JourneyActivities userId={userId} connectionId={connection!.id} stage={currentStage}/>
      <div className="space-y-4"><div className="flex items-center gap-2"><MessageCircleHeart size={19}/><h3 className="text-xl font-semibold">Compatibility from your real answers</h3></div><p className="text-sm text-muted-foreground">Matching shared answers are retrieved automatically, but the topics shown depend on your mutually chosen chapter. Strangers start with light introductions; deeper lifestyle and values conversations appear as friendship grows; affection-focused comparisons wait until you both choose Something More. Private answers are always excluded, and there is no score.</p>
        {comparisons.length?comparisons.map(({partner,mine})=><article key={partner.id} className="rounded-2xl border p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-semibold">{partner.question}</h4><span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-800">{compatibilityArea(partner.question)}</span></div><div className="mt-3 grid gap-3 md:grid-cols-2"><div className="rounded-xl bg-rose-50/70 p-3"><span className="text-xs font-semibold uppercase text-mauve">Your answer</span><p className="mt-2 whitespace-pre-wrap text-sm">{mine?.answer}</p></div><div className="rounded-xl bg-indigo-50/70 p-3"><span className="text-xs font-semibold uppercase text-indigo-700">Their shared answer</span><p className="mt-2 whitespace-pre-wrap text-sm">{partner.answer}</p></div></div><div className="mt-3 rounded-xl border border-dashed p-3"><span className="text-xs font-semibold uppercase text-mauve">A gentle follow-up</span><p className="mt-1 text-sm">“What part of this matters most to you?” · “Has your answer changed over time?” · “What would help you feel supported here?”</p></div></article>):<p className="rounded-xl bg-muted/40 p-4 text-sm text-muted-foreground">When you've both answered the same questions and chosen to share them, they'll appear here.</p>}
      </div>
      <div className="space-y-4"><div className="flex items-center gap-2"><Heart size={19}/><h3 className="text-xl font-semibold">Reactions you can both see</h3></div><p className="text-sm text-muted-foreground">React to their shared answers. Your reaction appears on their account, too.</p>
        {visiblePartnerAnswers.map(a=>{const mine=reactions.data?.find(r=>r.answer_id===a.id&&r.reactor_id===userId);return <article key={a.id} className="rounded-2xl border p-4"><h4 className="font-semibold">{a.question}</h4><p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{a.answer}</p><div className="mt-3 flex flex-wrap gap-2">{choices.map(choice=><button key={choice} onClick={()=>react.mutate({answer:a,reaction:choice})} aria-pressed={mine?.reaction===choice} className={`rounded-full border px-3 py-1.5 text-sm ${mine?.reaction===choice?"border-primary bg-rose-100 text-berry":"bg-background"}`}>{choice}</button>)}</div><div className="mt-3 flex flex-col gap-2 sm:flex-row"><input className="min-w-0 flex-1 rounded-xl border bg-background p-2.5 text-sm" placeholder="Or leave a little message…" maxLength={200} value={customReactions[a.id]??""} onChange={e=>setCustomReactions(p=>({...p,[a.id]:e.target.value}))}/><button disabled={!customReactions[a.id]?.trim()} onClick={()=>react.mutate({answer:a,reaction:customReactions[a.id]?.trim()??""})} className="rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50">Send note ♡</button></div></article>;})}
        {!(answers.data?.partner??[]).length&&<p className="text-sm text-muted-foreground">Their shared answers will appear here when they answer questions.</p>}
        <div className="pt-2"><h4 className="font-semibold">Reactions on your answers</h4>{visibleMineAnswers.map(a=>{const received=reactions.data?.filter(r=>r.answer_id===a.id&&r.answer_owner_id===userId)??[];return received.length?<article key={a.id} className="mt-2 rounded-xl bg-rose-50/60 p-3"><p className="text-sm font-medium">{a.question}</p><p className="mt-1 text-sm text-berry">{received.map(r=>r.reaction).join(" · ")}</p></article>:null;})}{!(reactions.data??[]).some(r=>r.answer_owner_id===userId)&&<p className="mt-1 text-sm text-muted-foreground">When they react to one of your shared answers, you'll see it here.</p>}</div>
      </div>
      <div className="space-y-4"><div className="flex items-center gap-2"><Mail size={19}/><h3 className="text-xl font-semibold">Letters that actually arrive {unreadLetters>0&&<span className="rounded-full bg-rose-100 px-2 py-1 text-xs font-semibold text-rose-800">{unreadLetters} new</span>}</h3></div><p className="text-sm text-muted-foreground">Send a letter directly to their account. It appears in their Together inbox, optionally sealed until a date.</p>
        <div className="space-y-3 rounded-2xl bg-rose-50/50 p-4"><input className="w-full rounded-xl border bg-background p-3" placeholder="Letter title…" value={title} onChange={e=>setTitle(e.target.value)}/><select className="w-full rounded-xl border bg-background p-3" value={openWhen} onChange={e=>setOpenWhen(e.target.value)}>{letterOccasions.map(x=><option key={x}>{x}</option>)}</select><textarea className="min-h-28 w-full rounded-xl border bg-background p-3" placeholder="Write something they can open…" value={body} onChange={e=>setBody(e.target.value)}/><label className="block text-sm font-semibold">Deliver sealed until (optional)<input className="mt-1 block w-full rounded-xl border bg-background p-3 font-normal" type="date" value={revealAt} onChange={e=>setRevealAt(e.target.value)}/></label><button onClick={()=>sendLetter.mutate()} disabled={!title.trim()||!body.trim()||sendLetter.isPending} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 font-bold text-primary-foreground disabled:opacity-50"><Send size={15}/> Send letter ♡</button></div>
        <div className="grid gap-3 md:grid-cols-2"><div><h4 className="font-semibold">Your inbox · {received.length}</h4>{received.map(l=>{const locked=Boolean(l.reveal_at)&&new Date(l.reveal_at+"T23:59:59").getTime()>Date.now();return <article key={l.id} className="mt-3 rounded-2xl border p-4"><div className="text-xs text-mauve">{l.open_when} · {locked?"Still sealed":"Ready to open"}</div><h5 className="mt-2 text-lg font-semibold">{locked?"A letter for later…":l.title??"A little letter"}</h5>{locked?<p className="mt-2 text-sm text-muted-foreground">This letter is sealed until {l.reveal_at}. ♡</p>:<details className="mt-2" onToggle={e=>{if((e.currentTarget as HTMLDetailsElement).open&&!l.opened_at)void markOpened(l.id);}}><summary className="cursor-pointer text-sm font-semibold text-berry">Open letter ✉</summary><p className="mt-3 whitespace-pre-wrap font-serif leading-relaxed">{l.body}</p></details>}</article>;})}{!received.length&&<p className="mt-2 text-sm text-muted-foreground">No delivered letters yet.</p>}</div><div><h4 className="font-semibold">Sent · {sent.length}</h4>{sent.map(l=><article key={l.id} className="mt-3 rounded-2xl border p-4"><h5 className="font-semibold">{l.title}</h5><p className="mt-2 text-xs text-muted-foreground">{l.opened_at?"Opened ♡":l.reveal_at?`Sealed until ${l.reveal_at}`:"Delivered"}</p></article>)}{!sent.length&&<p className="mt-2 text-sm text-muted-foreground">Your sent letters will appear here.</p>}</div></div>
      </div>
    </>}
    <p className="text-xs text-muted-foreground">This is account-to-account sharing, not a public internet feed. Both people must accept the connection. Only non-private answers are shared.</p>
  </section>;
}
