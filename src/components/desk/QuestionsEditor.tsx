import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Question } from "@/lib/bank";
import { QUESTION_TYPES, repliesQuery } from "@/lib/bank";
import { ownerBankQuery, draftsQuery, btn, btnPrimary, input, APP_LABEL } from "./shared";
import { ReorderHandle } from "./ReorderHandle";
import { SaveFeedback } from "@/components/app/SaveFeedback";
import { useUnsavedChangesWarning } from "@/components/app/save-state";
import { moveVisibleToPosition } from "@/lib/reorder";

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
  const [questionSearch, setQuestionSearch] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [draftBody, setDraftBody] = useState("");
  const [draftPrompt, setDraftPrompt] = useState("");
  const [replyRevealMode, setReplyRevealMode] = useState<"default" | "instant" | "indicator" | "typing" | "paragraph">("default");
  const [movingQuestionId, setMovingQuestionId] = useState<string | null>(null);
  const [targetChapterId, setTargetChapterId] = useState("");
  const [fullscreenReply, setFullscreenReply] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const pendingQuestionFields = useRef(new Set<string>());
  const replyDraftDirty = useRef(false);
  const draftBodyRef = useRef(draftBody);
  const draftPromptRef = useRef(draftPrompt);
  useUnsavedChangesWarning(dirty);

  draftBodyRef.current = draftBody;
  draftPromptRef.current = draftPrompt;

  const updateDirtyFromEditors = () => {
    setDirty(pendingQuestionFields.current.size > 0 || replyDraftDirty.current);
  };
  const markQuestionFieldDirty = (field: string) => {
    pendingQuestionFields.current.add(field);
    setDirty(true);
    setSaveError(null);
  };
  const settleQuestionField = (field: string) => {
    pendingQuestionFields.current.delete(field);
    updateDirtyFromEditors();
  };
  const markReplyDirty = () => {
    replyDraftDirty.current = true;
    setDirty(true);
    setSaveError(null);
  };

  const invalidateQuestions = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["owner-bank"] }),
      qc.invalidateQueries({ queryKey: ["bank"] }),
    ]);
  };
  const invalidateReplies = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["reply-drafts"] }),
      qc.invalidateQueries({ queryKey: ["published_replies"] }),
    ]);
  };
  const onSaved = async (kind: "questions" | "replies") => {
    await (kind === "questions" ? invalidateQuestions() : invalidateReplies());
    setLastSavedAt(new Date().toISOString());
    updateDirtyFromEditors();
    setSaveError(null);
  };
  const onError = (cause: unknown) => {
    const message = cause instanceof Error ? cause.message : "The change could not be saved.";
    console.error("[Studio] Saving question changes failed.", cause);
    setSaveError(message);
    void Promise.all([invalidateQuestions(), invalidateReplies()]);
    toast.error("That change didn't save. Your edits are still here.");
  };

  const updateQuestion = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<Question>; fieldKey?: string }) => {
      const { data, error } = await supabase.from("questions").update(patch).eq("id", id).select("id").single();
      if (error) throw error;
      if (!data) throw new Error("The question update was not confirmed by Supabase.");
    },
    onSuccess: async (_data, variables) => {
      if (variables.fieldKey) pendingQuestionFields.current.delete(variables.fieldKey);
      await onSaved("questions");
    },
    onError,
  });

  const addQuestion = useMutation({
    mutationFn: async ({ chapterId, atTop = false }: { chapterId: string; atTop?: boolean }) => {
      const questions = bank.data?.[app].find((c) => c.id === chapterId)?.questions ?? [];
      if (atTop) {
        for (const question of questions) {
          const { error } = await supabase.from("questions").update({ position: question.position + 1 }).eq("id", question.id);
          if (error) throw error;
        }
      }
      const { data, error } = await supabase.from("questions").insert({ chapter_id: chapterId, position: atTop ? 0 : questions.length, text: "New question — edit me", qtype: "long" }).select("id").single();
      if (error) throw error;
      if (!data) throw new Error("The new question was not confirmed by Supabase.");
      return data.id;
    },
    onSuccess: () => onSaved("questions"),
    onError,
  });

  const saveDraft = useMutation({
    mutationFn: async ({ questionId, body, prompt }: { questionId: string; body: string; prompt: string }) => {
      const { data, error } = await supabase
        .from("reply_drafts")
        .upsert({ question_id: questionId, body, follow_up_prompt: prompt, reveal_mode: replyRevealMode })
        .select("question_id")
        .single();
      if (error) throw error;
      if (!data) throw new Error("The saved reply draft was not confirmed by Supabase.");
    },
    onSuccess: async (_data, variables) => {
      if (draftBodyRef.current === variables.body && draftPromptRef.current === variables.prompt) replyDraftDirty.current = false;
      await onSaved("replies");
    },
    onError,
  });

  const publish = useMutation({
    mutationFn: async ({ questionId, body, prompt }: { questionId: string; body: string; prompt: string }) => {
      const { data: draft, error: draftError } = await supabase
        .from("reply_drafts")
        .upsert({ question_id: questionId, body, follow_up_prompt: prompt, reveal_mode: replyRevealMode })
        .select("question_id")
        .single();
      if (draftError) throw draftError;
      if (!draft) throw new Error("The reply draft was not confirmed before publishing.");
      const { data, error } = await supabase
        .from("published_replies")
        .upsert({ question_id: questionId, body, follow_up_prompt: prompt, reveal_mode: replyRevealMode })
        .select("question_id")
        .single();
      if (error) throw error;
      if (!data) throw new Error("The published reply was not confirmed by Supabase.");
    },
    onSuccess: async (_data, variables) => {
      if (draftBodyRef.current === variables.body && draftPromptRef.current === variables.prompt) replyDraftDirty.current = false;
      await onSaved("replies");
    },
    onError,
  });

  const unpublish = useMutation({
    mutationFn: async (questionId: string) => {
      const { data, error } = await supabase.from("published_replies").delete().eq("question_id", questionId).select("question_id").single();
      if (error) throw error;
      if (!data) throw new Error("The reply unpublish was not confirmed by Supabase.");
    },
    onSuccess: () => onSaved("replies"),
    onError,
  });

  const reorderQuestions = useMutation({
    mutationFn: async ({ ids, visibleIds, movedId, targetId, placement }: { ids: string[]; visibleIds: string[]; movedId: string; targetId: string; placement: "before" | "after"; app: App; chapterId: string }) => {
      const orderedIds = moveVisibleToPosition(ids, visibleIds, movedId, targetId, placement);
      const changed = orderedIds.flatMap((id, position) => ids[position] === id ? [] : [{ id, position }]);
      const results = await Promise.all(changed.map(async ({ id, position }) => {
        const { data, error } = await supabase.from("questions").update({ position }).eq("id", id).select("id").single();
        return { id, position, data, error };
      }));
      const failed = results.find(({ data, error }) => error || !data);
      if (failed) throw failed.error ?? new Error(`The new position for question ${failed.position + 1} was not confirmed.`);
    },
    onMutate: async (variables) => {
      await qc.cancelQueries({ queryKey: ownerBankQuery.queryKey });
      const previous = qc.getQueryData(ownerBankQuery.queryKey);
      const orderedIds = moveVisibleToPosition(variables.ids, variables.visibleIds, variables.movedId, variables.targetId, variables.placement);
      qc.setQueryData(ownerBankQuery.queryKey, (current) => {
        if (!current) return current;
        const chapters = current[variables.app].map((chapter) => {
          if (chapter.id !== variables.chapterId) return chapter;
          const questionsById = new Map(chapter.questions.map((question) => [question.id, question]));
          return {
            ...chapter,
            questions: orderedIds.flatMap((id, position) => {
              const question = questionsById.get(id);
              return question ? [{ ...question, position }] : [];
            }),
          };
        });
        return { ...current, [variables.app]: chapters };
      });
      return { previous };
    },
    onSuccess: () => onSaved("questions"),
    onError: (cause, _variables, context) => {
      if (context?.previous) qc.setQueryData(ownerBankQuery.queryKey, context.previous);
      onError(cause);
    },
  });

  const moveQuestion = useMutation({
    mutationFn: async (input: { questionId: string; targetId: string; sourceIds: string[]; targetIds: string[] }) => {
      const targetPosition = input.targetIds.length;
      const { data, error } = await supabase.from("questions")
        .update({ chapter_id: input.targetId, position: targetPosition })
        .eq("id", input.questionId)
        .select("id")
        .single();
      if (error) throw error;
      if (!data) throw new Error("The question's new chapter was not confirmed by Supabase.");

      const sourceIds = input.sourceIds.filter((id) => id !== input.questionId);
      const targetIds = [...input.targetIds, input.questionId];
      for (const [position, id] of sourceIds.entries()) {
        const { data: updated, error: updateError } = await supabase.from("questions").update({ position }).eq("id", id).select("id").single();
        if (updateError) throw updateError;
        if (!updated) throw new Error(`The new position for question ${position + 1} was not confirmed.`);
      }
      for (const [position, id] of targetIds.entries()) {
        const { data: updated, error: updateError } = await supabase.from("questions").update({ position }).eq("id", id).select("id").single();
        if (updateError) throw updateError;
        if (!updated) throw new Error(`The new position for question ${position + 1} was not confirmed.`);
      }
    },
    onSuccess: async () => {
      await onSaved("questions");
      setMovingQuestionId(null);
      setTargetChapterId("");
    },
    onError,
  });

  if (bank.error || drafts.error || replies.error) {
    const error = bank.error ?? drafts.error ?? replies.error;
    return <p role="alert" className="text-destructive">The question library could not be loaded: {error?.message}</p>;
  }
  if (!bank.data || !drafts.data || !replies.data) return <p className="font-hand text-mauve">Fetching every question…</p>;

  const chapters = bank.data[app];
  const current = chapters.find((c) => c.id === chapterId) ?? chapters[0];
  if (!current) return <p className="font-hand text-mauve">There are no chapters in this application yet.</p>;
  const open = current?.questions.find((q) => q.id === openId) ?? null;
  const visibleQuestions = current?.questions.filter((question) => !question.archived_at) ?? [];
  const allQuestionMatches = APPS.flatMap((section) => bank.data[section].flatMap((chapter) => chapter.questions.filter((question) => !question.archived_at && (!questionSearch.trim() || question.text.toLocaleLowerCase().includes(questionSearch.trim().toLocaleLowerCase()))).map((question) => ({ question, app: section, chapter }))));
  const orderedIds = current?.questions.map((question) => question.id) ?? [];
  const visibleIds = visibleQuestions.map((question) => question.id);
  const busy = updateQuestion.isPending || addQuestion.isPending || saveDraft.isPending || publish.isPending || unpublish.isPending || reorderQuestions.isPending || moveQuestion.isPending;
  const status = busy ? "saving" : saveError ? "error" : dirty ? "unsaved" : lastSavedAt ? "saved" : "idle";
  const moveBy = (ids: string[], visibleIds: string[], questionId: string, delta: -1 | 1) => {
    const index = visibleIds.indexOf(questionId);
    if (index < 0) return;
    const targetId = visibleIds[index + delta];
    if (!targetId) return;
    setDirty(true);
    setSaveError(null);
    reorderQuestions.mutate({ ids, visibleIds, movedId: questionId, targetId, placement: delta < 0 ? "before" : "after", app, chapterId: current?.id ?? "" });
  };

  const openReplyEditor = (q: Question) => {
    if (replyDraftDirty.current && !window.confirm("Discard the unsaved reply changes?")) return;
    const draft = drafts.data.get(q.id);
    const published = replies.data.get(q.id);
    setOpenId(q.id);
    setDraftBody(draft?.body ?? published?.body ?? "");
    setDraftPrompt(draft?.follow_up_prompt ?? published?.follow_up_prompt ?? "");
    setReplyRevealMode((draft?.reveal_mode ?? published?.reveal_mode ?? "default") as typeof replyRevealMode);
    replyDraftDirty.current = false;
    updateDirtyFromEditors();
    setSaveError(null);
    setFullscreenReply(false);
  };

  const closeReplyEditor = () => {
    if (replyDraftDirty.current && !window.confirm("Discard the unsaved reply changes?")) return;
    setOpenId(null);
    replyDraftDirty.current = false;
    updateDirtyFromEditors();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1" role="tablist" aria-label="Application">
        {APPS.map((a) => (
          <button key={a} onClick={() => {
            if (replyDraftDirty.current && !window.confirm("Discard the unsaved reply changes?")) return;
            replyDraftDirty.current = false;
            setApp(a);
            setChapterId(null);
            setMovingQuestionId(null);
            updateDirtyFromEditors();
          }} role="tab" aria-selected={app === a}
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
        <button className={btn} disabled={addQuestion.isPending || !current} onClick={() => current && addQuestion.mutate({ chapterId: current.id })}>+ Add question</button>
        <button className={btnPrimary} disabled={addQuestion.isPending || !current} onClick={() => current && addQuestion.mutate({ chapterId: current.id, atTop: true })}>Add at top ↑</button>
      </div>
      <label className="block space-y-1 text-sm"><span className="font-semibold">Search every question</span><input className={input} type="search" value={questionSearch} onChange={(event) => setQuestionSearch(event.target.value)} placeholder="Search romantic, friendship and question jar…" /><span className="text-xs text-muted-foreground">{questionSearch.trim() ? `${allQuestionMatches.length} matching questions across all sections` : "Searches all applications and chapters, not just the selected chapter."}</span></label>
      {questionSearch.trim() && <div className="max-h-72 space-y-1 overflow-y-auto rounded-xl border bg-card p-2">{allQuestionMatches.slice(0,100).map(({question,app:matchApp,chapter})=><button type="button" key={question.id} className="block w-full rounded-lg p-2 text-left text-sm hover:bg-muted" onClick={()=>{setApp(matchApp);setChapterId(chapter.id);setOpenId(question.id);const draft=drafts.data.get(question.id);const published=replies.data.get(question.id);setDraftBody(draft?.body??published?.body??"");setDraftPrompt(draft?.follow_up_prompt??published?.follow_up_prompt??"");setReplyRevealMode((draft?.reveal_mode??published?.reveal_mode??"default") as typeof replyRevealMode);}}><b>{APP_LABEL[matchApp]} · {chapter.title}</b><span className="block">{question.text}</span></button>)}{allQuestionMatches.length>100&&<p className="p-2 text-xs text-muted-foreground">Showing first 100 matches. Refine your search to narrow the list.</p>}{allQuestionMatches.length===0&&<p className="p-2 text-sm">No questions match that search.</p>}</div>}
      <SaveFeedback status={status} lastSavedAt={lastSavedAt} error={saveError} />

      <ul className="space-y-2">
        {visibleQuestions.map((q, index) => {
          const hasReply = replies.data.has(q.id);
          const hasDraft = drafts.data.has(q.id);
          return (
            <li key={q.id} data-reorder-id={q.id} className="paper question-editor-row p-4">
              <div className="question-editor-heading">
                <div className="question-editor-copy">
                  <p className="font-hand text-lg leading-snug">{q.text}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {QUESTION_TYPES[q.qtype] ?? q.qtype}
                    {q.required ? " · required" : ""}{q.sensitive ? " · sensitive" : ""}{q.hidden ? " · hidden" : ""}
                  </p>
                </div>
                <div className="question-editor-actions" role="toolbar" aria-label={`Editing controls for question ${index + 1}`}>
                  <span className={`rounded-full px-2 py-0.5 text-xs ${hasReply ? "bg-[hsl(150_40%_88%)] text-[hsl(150_40%_20%)]" : hasDraft ? "bg-[hsl(45_60%_88%)] text-[hsl(45_60%_25%)]" : "bg-muted text-muted-foreground"}`}>
                    {hasReply ? "reply published" : hasDraft ? "draft saved" : "no reply"}
                  </span>
                  <button className={btn} onClick={() => openId === q.id ? closeReplyEditor() : openReplyEditor(q)}>{openId === q.id ? "Close" : "Edit"}</button>
                  <ReorderHandle id={q.id} label={q.text} onMove={(movedId, targetId, placement) => {
                    setDirty(true);
                    setSaveError(null);
                    reorderQuestions.mutate({ ids: orderedIds, visibleIds, movedId, targetId, placement, app, chapterId: current.id });
                  }} disabled={busy} />
                  <button className={btn} aria-label={`Move question ${index + 1} up`} disabled={index === 0 || busy} onClick={() => moveBy(orderedIds, visibleIds, q.id, -1)}>↑</button>
                  <button className={btn} aria-label={`Move question ${index + 1} down`} disabled={index === visibleQuestions.length - 1 || busy} onClick={() => moveBy(orderedIds, visibleIds, q.id, 1)}>↓</button>
                  <button className={btn} disabled={busy} onClick={() => { setMovingQuestionId(movingQuestionId === q.id ? null : q.id); setTargetChapterId(""); }}>Move…</button>
                </div>
              </div>

              {movingQuestionId === q.id && (
                <div className="question-move-panel">
                  <label htmlFor={`move-question-${q.id}`}>Move this question to</label>
                  <select id={`move-question-${q.id}`} value={targetChapterId} onChange={(event) => setTargetChapterId(event.target.value)}>
                    <option value="">Choose a chapter</option>
                    {chapters.filter((chapter) => chapter.id !== current.id).map((chapter) => (
                      <option key={chapter.id} value={chapter.id}>{APP_LABEL[app]} · {chapter.title}</option>
                    ))}
                  </select>
                  <button className={btnPrimary} disabled={!targetChapterId || moveQuestion.isPending} onClick={() => {
                    const target = chapters.find((chapter) => chapter.id === targetChapterId);
                    if (!target) return;
                    setDirty(true);
                    moveQuestion.mutate({ questionId: q.id, targetId: target.id, sourceIds: current.questions.map((question) => question.id), targetIds: target.questions.map((question) => question.id) });
                  }}>{moveQuestion.isPending ? "Moving…" : "Move question"}</button>
                </div>
              )}

              {openId === q.id && open && (
                <div className={`mt-4 space-y-3 border-t pt-4 reply-writing-area${fullscreenReply ? " reply-editor-fullscreen" : ""}`}>
                  <div className="reply-editor-toolbar">
                    <strong>Question and reply editing</strong>
                    <button className={btn} type="button" onClick={() => setFullscreenReply((value) => !value)}>{fullscreenReply ? "Close writing mode" : "Full-screen writing mode"}</button>
                  </div>
                  <label className="block text-sm font-semibold" htmlFor={`qtext-${q.id}`}>Question wording</label>
                  <textarea id={`qtext-${q.id}`} className={input} rows={2} defaultValue={open.text}
                    onChange={() => markQuestionFieldDirty(`${open.id}:text`)}
                    onBlur={(e) => e.target.value.trim() && e.target.value !== open.text
                      ? updateQuestion.mutate({ id: open.id, patch: { text: e.target.value.trim() }, fieldKey: `${open.id}:text` })
                      : settleQuestionField(`${open.id}:text`)} />

                  <div className="grid gap-3 sm:grid-cols-3">
                    <label className="block text-sm">
                      <span className="font-semibold">Answer type</span>
                      <select className={`${input} mt-1`} value={open.qtype} onChange={(e) => { const fieldKey = `${open.id}:qtype`; markQuestionFieldDirty(fieldKey); updateQuestion.mutate({ id: open.id, patch: { qtype: e.target.value }, fieldKey }); }}>
                        {Object.entries(QUESTION_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>
                    </label>
                    <label className="flex items-end gap-2 text-sm">
                      <input type="checkbox" checked={open.required} onChange={(e) => { const fieldKey = `${open.id}:required`; markQuestionFieldDirty(fieldKey); updateQuestion.mutate({ id: open.id, patch: { required: e.target.checked }, fieldKey }); }} />
                      <span>Required</span>
                    </label>
                    <label className="flex items-end gap-2 text-sm">
                      <input type="checkbox" checked={open.hidden} onChange={(e) => { const fieldKey = `${open.id}:hidden`; markQuestionFieldDirty(fieldKey); updateQuestion.mutate({ id: open.id, patch: { hidden: e.target.checked }, fieldKey }); }} />
                      <span>Hidden from visitors</span>
                    </label>
                  </div>

                  {OPTION_TYPES.has(open.qtype) && (
                    <label className="block text-sm">
                      <span className="font-semibold">Choices (one per line)</span>
                      <textarea className={`${input} mt-1`} rows={4} defaultValue={optionsToText(open.options)}
                        onChange={() => markQuestionFieldDirty(`${open.id}:options`)}
                        onBlur={(e) => {
                          const options = e.target.value.split("\n").map((s) => s.trim()).filter(Boolean);
                          const fieldKey = `${open.id}:options`;
                          if (JSON.stringify(options) === JSON.stringify(open.options)) settleQuestionField(fieldKey);
                          else updateQuestion.mutate({ id: open.id, patch: { options }, fieldKey });
                        }} />
                    </label>
                  )}

                  <div className="space-y-2 rounded-xl bg-muted p-3">
                    <p className="text-sm font-semibold">Your reply (what they'll hear in your voice after they answer)</p>
                    <label className="block text-sm"><span className="font-semibold">Reply reveal animation</span><select className={`${input} mt-1`} value={replyRevealMode} onChange={(event)=>{setReplyRevealMode(event.target.value as typeof replyRevealMode);markReplyDirty();}}><option value="default">Use site-wide animation</option><option value="instant">Show immediately</option><option value="indicator">Typing indicator, then reveal</option><option value="typing">Type the reply character by character</option><option value="paragraph">Reveal one paragraph at a time</option></select></label>
                    <textarea className={`${input} reply-body-input`} rows={8} placeholder="Write the answer you'd give…" value={draftBody} onChange={(e) => { draftBodyRef.current = e.target.value; setDraftBody(e.target.value); markReplyDirty(); }} />
                    <input className={input} placeholder='Follow-up prompt (optional), e.g. "Tell me more!"' value={draftPrompt} onChange={(e) => { draftPromptRef.current = e.target.value; setDraftPrompt(e.target.value); markReplyDirty(); }} />
                    <div className="flex flex-wrap gap-2">
                      <button className={btn} disabled={saveDraft.isPending} onClick={() => saveDraft.mutate({ questionId: open.id, body: draftBody, prompt: draftPrompt })}>Save draft</button>
                      <button className={btnPrimary} disabled={!draftBody.trim() || publish.isPending} onClick={() => publish.mutate({ questionId: open.id, body: draftBody, prompt: draftPrompt })}>Publish reply</button>
                      {hasReply && <button className={btn} disabled={unpublish.isPending} onClick={() => unpublish.mutate(open.id)}>Unpublish</button>}
                    </div>
                  </div>
                  <SaveFeedback status={status} lastSavedAt={lastSavedAt} error={saveError} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
