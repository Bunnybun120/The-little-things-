import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Question } from "@/lib/bank";
import { QUESTION_TYPES, repliesQuery } from "@/lib/bank";
import { ownerBankQuery, draftsQuery, btn, btnPrimary, input, APP_LABEL } from "./shared";

const APPS = ["romantic", "friendship", "jar"] as const;
type App = (typeof APPS)[number];

const OPTION_TYPES = new Set(["multiple", "multiple_explain", "select_all", "this_or_that"]);

function optionsToText(options: unknown): string {
  if (!Array.isArray(options)) return "";
  return options.map((o) => (typeof o === "string" ? o : String((o as { label?: string })?.label ?? ""))).join("\n");
}

export function QuestionsEditor() {
  const qc = useQueryClient();
  const bank = useQuery(ownerBankQuery);
  const drafts = useQuery(draftsQuery);
  const replies = useQuery(repliesQuery);
  const [app, setApp] = useState<App>("romantic");
  const [chapterId, setChapterId] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [draftBody, setDraftBody] = useState("");
  const [draftPrompt, setDraftPrompt] = useState("");

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ["owner-bank"] });
    void qc.invalidateQueries({ queryKey: ["reply-drafts"] });
    void qc.invalidateQueries({ queryKey: ["published_replies"] });
    void qc.invalidateQueries({ queryKey: ["bank"] });
  };

  const updateQuestion = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<Question> }) => {
      const { error } = await supabase.from("questions").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const addQuestion = useMutation({
    mutationFn: async (chapterId: string) => {
      const count = bank.data?.[app].find((c) => c.id === chapterId)?.questions.length ?? 0;
      const { error } = await supabase.from("questions").insert({ chapter_id: chapterId, position: count, text: "New question — edit me", qtype: "long" });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const saveDraft = useMutation({
    mutationFn: async (questionId: string) => {
      const { error } = await supabase
        .from("reply_drafts")
        .upsert({ question_id: questionId, body: draftBody, follow_up_prompt: draftPrompt, reveal_mode: "default" });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const publish = useMutation({
    mutationFn: async (questionId: string) => {
      const { error } = await supabase
        .from("published_replies")
        .upsert({ question_id: questionId, body: draftBody, follow_up_prompt: draftPrompt, reveal_mode: "default" });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  const unpublish = useMutation({
    mutationFn: async (questionId: string) => {
      const { error } = await supabase.from("published_replies").delete().eq("question_id", questionId);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  if (!bank.data || !drafts.data || !replies.data) return <p className="font-hand text-mauve">Fetching every question…</p>;

  const chapters = bank.data[app];
  const current = chapters.find((c) => c.id === chapterId) ?? chapters[0];
  const open = current?.questions.find((q) => q.id === openId) ?? null;

  const openReplyEditor = (q: Question) => {
    const draft = drafts.data.get(q.id);
    const published = replies.data.get(q.id);
    setOpenId(q.id);
    setDraftBody(draft?.body ?? published?.body ?? "");
    setDraftPrompt(draft?.follow_up_prompt ?? published?.follow_up_prompt ?? "");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1" role="tablist" aria-label="Application">
        {APPS.map((a) => (
          <button key={a} onClick={() => { setApp(a); setChapterId(null); }} role="tab" aria-selected={app === a}
            className={`rounded-xl px-3 py-1.5 text-sm ${app === a ? "bg-rosewater font-bold text-berry" : "bg-card text-muted-foreground"}`}>
            {APP_LABEL[a]}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-sm text-muted-foreground" htmlFor="chapter-pick">Chapter</label>
        <select id="chapter-pick" className={`${input} max-w-md`} value={current?.id ?? ""} onChange={(e) => setChapterId(e.target.value)}>
          {chapters.map((c) => (
            <option key={c.id} value={c.id}>{c.number ? `Ch. ${c.number}` : "Ch."} {c.title} ({c.questions.filter((q) => !q.archived_at).length})</option>
          ))}
        </select>
        <button className={btn} onClick={() => current && void addQuestion.mutateAsync(current.id)}>+ Add question</button>
      </div>

      <ul className="space-y-2">
        {current?.questions.filter((q) => !q.archived_at).map((q) => {
          const hasReply = replies.data.has(q.id);
          const hasDraft = drafts.data.has(q.id);
          return (
            <li key={q.id} className="paper p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="font-hand text-lg leading-snug">{q.text}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {QUESTION_TYPES[q.qtype] ?? q.qtype}
                    {q.required ? " · required" : ""}{q.sensitive ? " · sensitive" : ""}{q.hidden ? " · hidden" : ""}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-1">
                  <span className={`rounded-full px-2 py-0.5 text-xs ${hasReply ? "bg-[hsl(150_40%_88%)] text-[hsl(150_40%_20%)]" : hasDraft ? "bg-[hsl(45_60%_88%)] text-[hsl(45_60%_25%)]" : "bg-muted text-muted-foreground"}`}>
                    {hasReply ? "reply published" : hasDraft ? "draft saved" : "no reply"}
                  </span>
                  <button className={btn} onClick={() => openReplyEditor(q)}>{openId === q.id ? "Close" : "Edit"}</button>
                </div>
              </div>

              {openId === q.id && open && (
                <div className="mt-4 space-y-3 border-t pt-4">
                  <label className="block text-sm font-semibold" htmlFor={`qtext-${q.id}`}>Question wording</label>
                  <textarea id={`qtext-${q.id}`} className={input} rows={2} defaultValue={open.text}
                    onBlur={(e) => e.target.value.trim() && e.target.value !== open.text && updateQuestion.mutateAsync({ id: open.id, patch: { text: e.target.value.trim() } })} />

                  <div className="grid gap-3 sm:grid-cols-3">
                    <label className="block text-sm">
                      <span className="font-semibold">Answer type</span>
                      <select className={`${input} mt-1`} value={open.qtype} onChange={(e) => updateQuestion.mutateAsync({ id: open.id, patch: { qtype: e.target.value } })}>
                        {Object.entries(QUESTION_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>
                    </label>
                    <label className="flex items-end gap-2 text-sm">
                      <input type="checkbox" checked={open.required} onChange={(e) => updateQuestion.mutateAsync({ id: open.id, patch: { required: e.target.checked } })} />
                      <span>Required</span>
                    </label>
                    <label className="flex items-end gap-2 text-sm">
                      <input type="checkbox" checked={open.hidden} onChange={(e) => updateQuestion.mutateAsync({ id: open.id, patch: { hidden: e.target.checked } })} />
                      <span>Hidden from visitors</span>
                    </label>
                  </div>

                  {OPTION_TYPES.has(open.qtype) && (
                    <label className="block text-sm">
                      <span className="font-semibold">Choices (one per line)</span>
                      <textarea className={`${input} mt-1`} rows={4} defaultValue={optionsToText(open.options)}
                        onBlur={(e) => updateQuestion.mutateAsync({ id: open.id, patch: { options: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean) } })} />
                    </label>
                  )}

                  <div className="space-y-2 rounded-xl bg-muted p-3">
                    <p className="text-sm font-semibold">Your reply (what they'll hear in your voice after they answer)</p>
                    <textarea className={input} rows={5} placeholder="Write the answer you'd give…" value={draftBody} onChange={(e) => setDraftBody(e.target.value)} />
                    <input className={input} placeholder='Follow-up prompt (optional), e.g. "Tell me more!"' value={draftPrompt} onChange={(e) => setDraftPrompt(e.target.value)} />
                    <div className="flex flex-wrap gap-2">
                      <button className={btn} disabled={saveDraft.isPending} onClick={() => void saveDraft.mutateAsync(open.id)}>Save draft</button>
                      <button className={btnPrimary} disabled={!draftBody.trim() || publish.isPending} onClick={() => void publish.mutateAsync(open.id)}>Publish reply</button>
                      {hasReply && <button className={btn} disabled={unpublish.isPending} onClick={() => void unpublish.mutateAsync(open.id)}>Unpublish</button>}
                    </div>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
