import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ownerBankQuery, btn, input } from "./shared";

type Respondent = { user_id: string; email: string | null; display_name: string; created_at: string };
type Answer = { id: string; user_id: string; question_id: string; answer: string; follow_up: string; status: string; is_private: boolean; updated_at: string };
type BonusGameAnswer = { id: string; user_id: string; round_number: number; selected_option: string | null; answer: string; updated_at: string };

const CSV = (v: string) => `"${(v ?? "").replace(/"/g, '""').replace(/\r?\n/g, " ")}"`;

export function Respondents() {
  const qc = useQueryClient();
  const bank = useQuery(ownerBankQuery);
  const [openId, setOpenId] = useState<string | null>(null);
  const [editingAnswer, setEditingAnswer] = useState<{ id: string; answer: string; followUp: string; isPrivate: boolean } | null>(null);
  const [editingBonus, setEditingBonus] = useState<{ id: string; answer: string; selectedOption: string } | null>(null);

  const people = useQuery({
    queryKey: ["respondents"],
    queryFn: async () => {
      const out: Respondent[] = [];
      for (let f = 0; ; f += 1000) {
        const { data, error } = await supabase.from("respondents").select("*").range(f, f + 999);
        if (error) throw error;
        out.push(...data);
        if (data.length < 1000) break;
      }
      return out;
    },
  });

  const answers = useQuery({
    queryKey: ["all-answers"],
    queryFn: async () => {
      const out: Answer[] = [];
      for (let f = 0; ; f += 1000) {
        const { data, error } = await supabase.from("answers").select("*").range(f, f + 999);
        if (error) throw error;
        out.push(...data);
        if (data.length < 1000) break;
      }
      return out;
    },
  });

  const bonusAnswers = useQuery({
    queryKey: ["all-bonus-game-answers"],
    queryFn: async () => {
      const out: BonusGameAnswer[] = [];
      for (let f = 0; ; f += 1000) {
        const { data, error } = await supabase.from("bonus_game_answers").select("*").range(f, f + 999);
        if (error) throw error;
        out.push(...data);
        if (data.length < 1000) break;
      }
      return out;
    },
  });

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ["respondents"] });
    void qc.invalidateQueries({ queryKey: ["all-answers"] });
    void qc.invalidateQueries({ queryKey: ["all-bonus-game-answers"] });
  };

  const updateAnswer = useMutation({
    mutationFn: async (value: { id: string; answer: string; followUp: string; isPrivate: boolean }) => {
      const { error } = await supabase.from("answers").update({
        answer: value.answer,
        status: value.answer.trim() ? "answered" : "skipped",
        follow_up: value.followUp,
        is_private: value.isPrivate,
        updated_at: new Date().toISOString(),
      }).eq("id", value.id);
      if (error) throw error;
    },
    onSuccess: () => { setEditingAnswer(null); invalidate(); },
  });

  const updateBonusAnswer = useMutation({
    mutationFn: async (value: { id: string; answer: string; selectedOption: string }) => {
      const { error } = await supabase.from("bonus_game_answers").update({
        answer: value.answer,
        selected_option: value.selectedOption || null,
        updated_at: new Date().toISOString(),
      }).eq("id", value.id);
      if (error) throw error;
    },
    onSuccess: () => { setEditingBonus(null); invalidate(); },
  });

  const removeRespondent = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase.from("respondents").delete().eq("user_id", userId);
      if (error) throw error;
    },
    onSuccess: () => { setOpenId(null); invalidate(); },
  });

  if (people.isError || answers.isError || bonusAnswers.isError || bank.isError) return <p role="alert" className="text-sm text-destructive">The guest answers could not be loaded. {people.error?.message ?? answers.error?.message ?? bonusAnswers.error?.message ?? bank.error?.message}</p>;
  if (!people.data || !answers.data || !bonusAnswers.data || !bank.data) return <p className="font-hand text-mauve">Looking up the guest list…</p>;

  const questionText = new Map<string, string>();
  for (const app of ["romantic", "friendship", "jar"] as const)
    for (const c of bank.data[app]) for (const q of c.questions) questionText.set(q.id, `${app === "romantic" ? "Romantic" : app === "friendship" ? "Friendship" : "Jar"} · ${c.title} · ${q.text}`);

  const byUser = new Map<string, Answer[]>();
  for (const a of answers.data) byUser.set(a.user_id, [...(byUser.get(a.user_id) ?? []), a]);
  const bonusByUser = new Map<string, BonusGameAnswer[]>();
  for (const answer of bonusAnswers.data) bonusByUser.set(answer.user_id, [...(bonusByUser.get(answer.user_id) ?? []), answer]);

  const exportCsv = (userId: string, name: string) => {
    const rows = (byUser.get(userId) ?? [])
      .sort((a, b) => a.updated_at.localeCompare(b.updated_at))
      .map((a) => [questionText.get(a.question_id) ?? a.question_id, a.answer, a.follow_up, a.is_private ? "private" : "shared", a.updated_at].map(CSV).join(","));
    const bonusRows = (bonusByUser.get(userId) ?? [])
      .sort((a, b) => a.round_number - b.round_number)
      .map((a) => [("Bonus Game · Round #" + a.round_number), a.selected_option ?? "", a.answer, "Bonus Game", a.updated_at].map(CSV).join(","));
    const blob = new Blob([`"Question / Round","Answer / Choice","Follow-up / Detail","Visibility","Answered at"\n${[...rows, ...bonusRows].join("\n")}`], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `answers-${name.replace(/[^a-z0-9]+/gi, "-").toLowerCase() || userId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{people.data.length} people have signed in. Open someone to read their answers, export them, or remove their record.</p>
      {people.data.map((p) => {
        const mine = byUser.get(p.user_id) ?? [];
        const bonusMine = bonusByUser.get(p.user_id) ?? [];
        const answered = mine.filter((a) => a.status === "answered" || a.answer).length + bonusMine.filter((a) => a.answer || a.selected_option).length;
        const open = openId === p.user_id;
        const name = p.display_name || p.email || p.user_id.slice(0, 8);
        return (
          <div key={p.user_id} className="paper p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button className="text-left" onClick={() => setOpenId(open ? null : p.user_id)} aria-expanded={open}>
                <span className="font-hand text-lg">{name}</span>
                <span className="ml-2 text-sm text-muted-foreground">{p.email} · {answered} answered · joined {new Date(p.created_at).toLocaleDateString()}</span>
              </button>
              <div className="flex gap-1">
                <button className={btn} onClick={() => exportCsv(p.user_id, name)}>Export CSV</button>
                <button className={btn} disabled={!open} onClick={() => { if (confirm(`Delete ${name}'s record and all their answers? This cannot be undone.`)) removeRespondent.mutate(p.user_id); }}>
                  Delete record
                </button>
              </div>
            </div>
            {open && (
              <ul className="mt-3 max-h-[420px] space-y-2 overflow-auto border-t pt-3">
                {mine.length === 0 && bonusMine.length === 0 && <li className="text-sm text-muted-foreground">No answers yet.</li>}
                {mine.map((a) => (
                  <li key={a.id} className="rounded-xl bg-muted p-3 text-sm">
                    <p className="font-medium">{questionText.get(a.question_id) ?? "Question"}</p>
                    {editingAnswer?.id === a.id ? <div className="mt-2 space-y-2"><label className="block text-xs font-semibold">Answer<textarea className={input+" mt-1 min-h-24"} value={editingAnswer.answer} onChange={e=>setEditingAnswer(current=>current?{...current,answer:e.target.value}:current)}/></label><label className="block text-xs font-semibold">Follow-up<textarea className={input+" mt-1 min-h-16"} value={editingAnswer.followUp} onChange={e=>setEditingAnswer(current=>current?{...current,followUp:e.target.value}:current)}/></label><label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={editingAnswer.isPrivate} onChange={e=>setEditingAnswer(current=>current?{...current,isPrivate:e.target.checked}:current)}/> Keep this answer private</label><div className="flex gap-2"><button type="button" className={btn} disabled={updateAnswer.isPending} onClick={()=>updateAnswer.mutate(editingAnswer)}>{updateAnswer.isPending?"Saving…":"Save entry"}</button><button type="button" className={btn} onClick={()=>setEditingAnswer(null)}>Cancel</button></div>{updateAnswer.error&&<p role="alert" className="text-xs text-destructive">{updateAnswer.error.message}</p>}</div> : <><p className="mt-1 whitespace-pre-wrap">{a.answer || <i>— {a.status === "skipped" ? "skipped" : "no answer"} —</i>}</p>{a.follow_up && <p className="mt-1 text-muted-foreground">Follow-up: {a.follow_up}</p>}<p className="mt-1 text-xs text-muted-foreground">{a.is_private ? "Private answer" : "Shared"} · updated {new Date(a.updated_at).toLocaleString()}</p><button type="button" className="mt-2 text-xs font-semibold underline" onClick={()=>setEditingAnswer({id:a.id,answer:a.answer??"",followUp:a.follow_up??"",isPrivate:a.is_private})}>Edit entry</button></>}
                  </li>
                ))}
                {bonusMine.length > 0 && <li className="pt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Bonus Game answers</li>}
                {bonusMine.sort((a, b) => a.round_number - b.round_number).map((a) => (
                  <li key={"bonus-" + a.id} className="rounded-xl border border-border/70 bg-background/60 p-3 text-sm">
                    <p className="font-medium">Bonus Game · Round #{a.round_number}</p>
                    {editingBonus?.id === a.id ? <div className="mt-2 space-y-2"><label className="block text-xs font-semibold">Selected choice<input className={input+" mt-1"} value={editingBonus.selectedOption} onChange={e=>setEditingBonus(current=>current?{...current,selectedOption:e.target.value}:current)}/></label><label className="block text-xs font-semibold">Written answer<textarea className={input+" mt-1 min-h-20"} value={editingBonus.answer} onChange={e=>setEditingBonus(current=>current?{...current,answer:e.target.value}:current)}/></label><div className="flex gap-2"><button type="button" className={btn} disabled={updateBonusAnswer.isPending} onClick={()=>updateBonusAnswer.mutate(editingBonus)}>{updateBonusAnswer.isPending?"Saving…":"Save entry"}</button><button type="button" className={btn} onClick={()=>setEditingBonus(null)}>Cancel</button></div>{updateBonusAnswer.error&&<p role="alert" className="text-xs text-destructive">{updateBonusAnswer.error.message}</p>}</div> : <>{a.selected_option && <p className="mt-1">Choice: {a.selected_option}</p>}<p className="mt-1 whitespace-pre-wrap">{a.answer || <i>No written detail</i>}</p><p className="mt-1 text-xs text-muted-foreground">Updated {new Date(a.updated_at).toLocaleString()}</p><button type="button" className="mt-2 text-xs font-semibold underline" onClick={()=>setEditingBonus({id:a.id,answer:a.answer??"",selectedOption:a.selected_option??""})}>Edit entry</button></>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}
