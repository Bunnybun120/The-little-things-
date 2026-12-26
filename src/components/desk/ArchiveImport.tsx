import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ownerBankQuery, btn, btnPrimary, input } from "./shared";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { recoveredReplies } from "@/data/recovered-replies.generated";
import { resolveArchiveQuestion, selectMappingsToPersist } from "@/lib/recovered-reply-matching";

type ReviewEntry = {
  number: number;
  app: "romantic" | "friendship" | "jar";
  question: string;
  answer: string;
  reason: string;
  questionId?: string;
  existingKind?: "published" | "draft";
  existingBody?: string | undefined;
};

type Report = {
  sourceReplies: number;
  matchedQuestions: number;
  unmatchedQuestions: number;
  publishedAdded: number;
  existingRecordsSkipped: number;
  unmatchedEntries: ReviewEntry[];
  skippedEntries: ReviewEntry[];
  duplicateEntriesSkipped: number;
};

const clearUnmatchedReportEntry = (current: Report, number: number, existing: boolean, published: boolean) => {
  const wasUnmatched = current.unmatchedEntries.some((item) => item.number === number);
  return {
    ...current,
    matchedQuestions: current.matchedQuestions + (wasUnmatched ? 1 : 0),
    unmatchedQuestions: Math.max(0, current.unmatchedQuestions - (wasUnmatched ? 1 : 0)),
    existingRecordsSkipped: current.existingRecordsSkipped + (wasUnmatched && existing ? 1 : 0),
    publishedAdded: current.publishedAdded + (wasUnmatched && published ? 1 : 0),
    unmatchedEntries: current.unmatchedEntries.filter((item) => item.number !== number),
    skippedEntries: current.skippedEntries.filter((item) => item.number !== number),
  };
};

const expectedApp = (number: number) => number <= 565 ? "romantic" : number <= 813 ? "friendship" : "jar";
const normalize = (value: string) => value.toLocaleLowerCase()
  .replace(/[’‘]/g, "'")
  // The recovered archive and the live question bank use mixed US/UK spelling.
  .replace(/\bcolour\b/g, "color")
  .replace(/\bbehaviour\b/g, "behavior")
  .replace(/\bhumour\b/g, "humor")
  .replace(/[^\p{L}\p{N}']+/gu, " ")
  .replace(/\s+/g, " ")
  .trim();

async function loadExistingRecords(table: "published_replies" | "reply_drafts") {
  const records = new Map<string, string>();
  for (let from = 0; ; from += 500) {
    const { data, error } = await supabase.from(table).select("question_id,body").range(from, from + 499);
    if (error) throw error;
    for (const row of data) records.set(row.question_id, row.body ?? "");
    if (data.length < 500) break;
  }
  return records;
}

export function ArchiveImport() {
  const queryClient = useQueryClient();
  const [report, setReport] = useState<Report | null>(null);
  const bank = useQuery(ownerBankQuery);
  const [editedAnswers, setEditedAnswers] = useState<Record<number, string>>({});
  const [selectedQuestions, setSelectedQuestions] = useState<Record<number, string>>({});
  const [savingEntry, setSavingEntry] = useState<number | null>(null);
  const [reviewSearch, setReviewSearch] = useState("");
  const [matchSearch, setMatchSearch] = useState<Record<number, string>>({});
  const [matchChapter, setMatchChapter] = useState<Record<number, string>>({});
  const [matchType, setMatchType] = useState<Record<number, string>>({});
  const savedMatches = useQuery({ queryKey: ["recovered-reply-matches"], queryFn: async () => {
    const { data, error } = await supabase.from("recovered_reply_matches").select("archive_number,app,question_id,question_text");
    if (error) throw error;
    return new Map(data.map((row) => [row.app + ":" + row.archive_number, row]));
  } });
  const [reviewApp, setReviewApp] = useState<"all" | "romantic" | "friendship" | "jar">("all");

  const filterReviewEntries = (entries: ReviewEntry[]) => entries.filter((entry) => (reviewApp === "all" || entry.app === reviewApp) && (!reviewSearch.trim() || [entry.question, entry.answer, entry.reason, String(entry.number)].join(" ").toLocaleLowerCase().includes(reviewSearch.trim().toLocaleLowerCase())));
  const allQuestionChoices = useMemo(() => (["romantic", "friendship", "jar"] as const).flatMap((app) => (bank.data?.[app] ?? []).flatMap((chapter) => chapter.questions
    .filter((question) => !question.archived_at)
    .map((question) => ({ id: question.id, text: question.text, chapter: chapter.title, chapterId: chapter.id, app, subsection: question.subsection ?? "", type: question.qtype ?? "" })))), [bank.data]);
  const chapterChoices = useMemo(() => {
    const seen = new Set<string>();
    return allQuestionChoices.flatMap((question) => {
      if (seen.has(question.chapterId)) return [];
      seen.add(question.chapterId);
      return [{ id: question.chapterId, app: question.app, title: question.chapter }];
    });
  }, [allQuestionChoices]);
  const typeChoices = useMemo(() => [...new Set(allQuestionChoices.map((question) => question.type).filter(Boolean))], [allQuestionChoices]);
  const visibleQuestionChoices = (entry: ReviewEntry) => {
    const query = (matchSearch[entry.number] ?? "").trim().toLocaleLowerCase();
    const chapterId = matchChapter[entry.number] ?? "";
    const type = matchType[entry.number] ?? "";
    // Avoid mounting hundreds of buttons for every unmatched archive entry.
    if (!query && !chapterId && !type) return [];
    return allQuestionChoices.filter((question) =>
      question.app === entry.app &&
      (!chapterId || question.chapterId === chapterId) &&
      (!type || question.type === type) &&
      (!query || [question.text, question.chapter, question.app, question.subsection, question.type].join(" ").toLocaleLowerCase().includes(query))
    ).slice(0, 40);
  };
  const saveReviewedEntry = async (entry: ReviewEntry, mode: "draft" | "publish") => {
    const questionId = selectedQuestions[entry.number];
    const body = (editedAnswers[entry.number] ?? entry.answer).trim();
    if (!questionId) { toast.error("Choose the matching question first."); return; }
    if (!body) { toast.error("Add an answer before saving."); return; }
    setSavingEntry(entry.number);
    try {
      // A previous review may already have saved this exact archive-to-question
      // assignment and its draft/reply. Treat that as completed instead of
      // asking the owner to match it again or reporting a duplicate.
      const { data: existingMatch, error: existingMatchError } = await supabase
        .from("recovered_reply_matches")
        .select("question_id")
        .eq("app", entry.app)
        .eq("archive_number", entry.number)
        .maybeSingle();
      if (existingMatchError) throw existingMatchError;

      const [publishedCheck, draftCheck] = await Promise.all([
        supabase.from("published_replies").select("question_id").eq("question_id", questionId).maybeSingle(),
        supabase.from("reply_drafts").select("question_id").eq("question_id", questionId).maybeSingle(),
      ]);
      if (publishedCheck.error) throw publishedCheck.error;
      if (draftCheck.error) throw draftCheck.error;

      const alreadySavedForThisEntry = existingMatch?.question_id === questionId;
      const targetAlreadyHasReply = Boolean(publishedCheck.data || draftCheck.data);
      if (targetAlreadyHasReply && !alreadySavedForThisEntry) {
        throw new Error("That question already has a published reply or saved draft. Its existing work was left untouched. Choose the question this archive entry was originally matched to, or select a different empty question.");
      }

      const { error: matchError } = await supabase.from("recovered_reply_matches").upsert({ archive_number: entry.number, app: entry.app, question_id: questionId, question_text: entry.question }, { onConflict: "app,archive_number" });
      if (matchError) throw matchError;
      await queryClient.invalidateQueries({ queryKey: ["recovered-reply-matches"] });

      // If the same mapping and saved content already exist, simply clear the
      // stale review card. Do not overwrite either the draft or published copy.
      if (alreadySavedForThisEntry && targetAlreadyHasReply) {
        setReport((current) => current ? clearUnmatchedReportEntry(current, entry.number, true, false) : current);
        toast.success("This archive entry was already matched and saved. It has been cleared from the review list ♡");
        return;
      }

      const payload = { question_id: questionId, body, follow_up_prompt: "", reveal_mode: "default" };
      if (mode === "publish") {
        // A published reply is the saved record. Do not also create a draft:
        // keeping both made the same answer appear twice in Studio.
        const { error } = await supabase.from("published_replies").upsert(payload, { onConflict: "question_id" });
        if (error) throw error;
      } else {
        const { error } = await supabase.from("reply_drafts").upsert(payload, { onConflict: "question_id" });
        if (error) throw error;
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["published_replies"] }),
        queryClient.invalidateQueries({ queryKey: ["reply-drafts"] }),
        queryClient.invalidateQueries({ queryKey: ["recovered-reply-matches"] }),
      ]);
      setReport((current) => current ? clearUnmatchedReportEntry(current, entry.number, false, mode === "publish") : current);
      toast.success(mode === "publish" ? "Reply published ♡" : "Reply saved as a draft ♡");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "That reply could not be saved.");
    } finally { setSavingEntry(null); }
  };

  const linkExistingReply = async (entry: ReviewEntry) => {
    const questionId = selectedQuestions[entry.number];
    if (!questionId) { toast.error("Choose the matching question first."); return; }
    setSavingEntry(entry.number);
    try {
      const [publishedCheck, draftCheck] = await Promise.all([
        supabase.from("published_replies").select("question_id").eq("question_id", questionId).maybeSingle(),
        supabase.from("reply_drafts").select("question_id").eq("question_id", questionId).maybeSingle(),
      ]);
      if (publishedCheck.error) throw publishedCheck.error;
      if (draftCheck.error) throw draftCheck.error;
      if (!publishedCheck.data && !draftCheck.data) {
        throw new Error("That question has no saved reply or draft to link to yet. Use Save draft or Publish instead.");
      }
      const { error } = await supabase.from("recovered_reply_matches").upsert({
        archive_number: entry.number,
        app: entry.app,
        question_id: questionId,
        question_text: entry.question,
      }, { onConflict: "app,archive_number" });
      if (error) throw error;
      await queryClient.invalidateQueries({ queryKey: ["recovered-reply-matches"] });
      setReport((current) => current ? clearUnmatchedReportEntry(current, entry.number, true, false) : current);
      toast.success("Linked to the existing saved reply. Its text was left untouched. ♡");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "The existing reply could not be linked.");
    } finally { setSavingEntry(null); }
  };

  const replaceExistingEntry = async (entry: ReviewEntry) => {
    if (!entry.questionId || !entry.existingKind) return;
    const body = (editedAnswers[entry.number] ?? entry.answer).trim();
    if (!body) { toast.error("Add an answer before replacing the existing reply."); return; }
    if (!window.confirm("Replace the existing saved reply with this recovered archive answer? This changes only this one reply.")) return;
    setSavingEntry(entry.number);
    try {
      const table = entry.existingKind === "published" ? "published_replies" : "reply_drafts";
      const { error } = await supabase.from(table).update({ body }).eq("question_id", entry.questionId);
      if (error) throw error;
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["published_replies"] }),
        queryClient.invalidateQueries({ queryKey: ["reply-drafts"] }),
      ]);
      setReport((current) => current ? { ...current, skippedEntries: current.skippedEntries.filter((item) => item.number !== entry.number) } : current);
      toast.success("The selected existing reply was updated ♡");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "The existing reply could not be updated.");
    } finally { setSavingEntry(null); }
  };

  const runImport = useMutation({
    mutationFn: async (reviewOnly: boolean): Promise<Report> => {
      const [chaptersResult, publishedRecords, draftRecords, savedMatchResult] = await Promise.all([
        supabase.from("chapters").select("id,app,position"),
        loadExistingRecords("published_replies"),
        loadExistingRecords("reply_drafts"),
        supabase.from("recovered_reply_matches").select("archive_number,app,question_id,question_text"),
      ]);
      if (chaptersResult.error) throw chaptersResult.error;
      if (savedMatchResult.error) throw savedMatchResult.error;
      const savedMatchMap = new Map(savedMatchResult.data.map((row) => [row.app + ":" + row.archive_number, row]));

      const publishedIds = new Set(publishedRecords.keys());
      const draftIds = new Set(draftRecords.keys());
      const chapterApps = new Map<string, { app: string; position: number }>(
        chaptersResult.data.map((chapter) => [chapter.id, { app: chapter.app, position: chapter.position }] as const),
      );
      const questionRows: Array<{ id: string; source_number: number | null; chapter_id: string; position: number; text: string; archived_at: string | null }> = [];
      for (let from = 0; ; from += 500) {
        const { data, error } = await supabase.from("questions")
          .select("id,source_number,chapter_id,position,text,archived_at")
          .range(from, from + 499);
        if (error) throw error;
        questionRows.push(...data);
        if (data.length < 500) break;
      }

      // Match by app + normalized wording. Saved matches to retired/archived
      // question rows are repaired only when exactly one active replacement
      // exists; ambiguous duplicates stay in the manual review queue.
      const byText = new Map<string, typeof questionRows>();
      for (const question of questionRows) {
        if (question.archived_at) continue;
        const chapter = chapterApps.get(question.chapter_id);
        if (!chapter) continue;
        const key = `${chapter.app}:${normalize(question.text)}`;
        const exactMatches = byText.get(key);
        if (exactMatches) exactMatches.push(question);
        else byText.set(key, [question]);
      }

      const candidates: Array<{ question_id: string; body: string; follow_up_prompt: string; reveal_mode: string; review: ReviewEntry }> = [];
      const unmatchedEntries: ReviewEntry[] = [];
      const skippedEntries: ReviewEntry[] = [];
      const newMatches: Array<{ archive_number: number; app: string; question_id: string; question_text: string }> = [];
      const usedQuestionIds = new Set<string>();
      let unmatchedQuestions = 0;
      let completedMatches = 0;
      let duplicateEntriesSkipped = 0;
      const unmatchedKeys = new Set<string>();
      const addUnmatched = (entry: ReviewEntry) => {
        const canonical = (value: string) => normalize(value).replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
        const key = `${entry.app}:${canonical(entry.question)}:${canonical(entry.answer)}`;
        if (unmatchedKeys.has(key)) return;
        unmatchedKeys.add(key);
        unmatchedQuestions += 1;
        unmatchedEntries.push(entry);
      };
      for (const item of recoveredReplies) {
        const app = expectedApp(item.number);
        const key = `${app}:${normalize(item.text)}`;
        const matches = byText.get(key) ?? [];
        const savedMatch = savedMatchMap.get(app + ":" + item.number);
        const savedQuestion = savedMatch ? questionRows.find((row) => row.id === savedMatch.question_id && chapterApps.get(row.chapter_id)?.app === app) : undefined;
        const resolution = resolveArchiveQuestion(savedQuestion, matches, Boolean(savedMatch));
        const question = resolution.question;

        // A stale saved mapping can point at a retired duplicate. If one exact
        // active replacement exists, repair the mapping without replacing its
        // existing reply. Otherwise preserve the entry for manual review.
        if (savedQuestion?.archived_at && !question) {
          if (publishedIds.has(savedQuestion.id) || draftIds.has(savedQuestion.id)) {
            completedMatches += 1;
            continue;
          }
          addUnmatched({
            number: item.number,
            app,
            question: item.text,
            answer: item.answer,
            reason: "This saved match points to an archived question and has no unique active replacement. Choose the correct active question to keep the recovered reply available.",
            questionId: savedQuestion.id,
          });
          continue;
        }

        if (!question || !item.answer.trim()) {
          addUnmatched({
            number: item.number,
            app,
            question: item.text,
            answer: item.answer,
            reason: !item.answer.trim() ? "The recovered entry has no answer text." : "No safe exact-wording match was found in this app's question bank.",
          });
          continue;
        }
        if (usedQuestionIds.has(question.id)) { duplicateEntriesSkipped += 1; continue; }
        usedQuestionIds.add(question.id);
        // A saved mapping with an existing published reply or draft is complete.
        // Keep it out of both review lists on every subsequent import check.
        if (savedMatch && !resolution.remapped && (publishedIds.has(question.id) || draftIds.has(question.id))) {
          completedMatches += 1;
          continue;
        }
        if (!savedMatch || resolution.remapped) newMatches.push({ archive_number: item.number, app, question_id: question.id, question_text: item.text });
        candidates.push({
          question_id: question.id,
          body: item.answer,
          follow_up_prompt: "",
          reveal_mode: "default",
          review: { number: item.number, app, question: item.text, answer: item.answer, reason: "" },
        });
      }

      // Review mode may persist a safe link to a reply/draft that already
      // exists, but it never writes or replaces reply content.
      const existingQuestionIds = new Set([...publishedIds, ...draftIds]);
      const mappingsToPersist = selectMappingsToPersist(reviewOnly, newMatches, existingQuestionIds);
      for (let from = 0; from < mappingsToPersist.length; from += 100) {
        const { error } = await supabase.from("recovered_reply_matches")
          .upsert(mappingsToPersist.slice(from, from + 100), { onConflict: "app,archive_number" });
        if (error) throw error;
      }

      let publishedAdded = 0;
      let existingRecordsSkipped = 0;
      for (let from = 0; from < candidates.length; from += 100) {
        const batch = candidates.slice(from, from + 100);
        const missing = batch.filter((row) => !publishedIds.has(row.question_id) && !draftIds.has(row.question_id));
        const missingIds = new Set(missing.map((row) => row.question_id));
        for (const row of batch) {
          if (!missingIds.has(row.question_id)) {
            existingRecordsSkipped += 1;
            skippedEntries.push({
              ...row.review,
              reason: publishedIds.has(row.question_id) ? "A published reply already exists; it was left untouched." : "A saved reply draft already exists; it was left untouched.",
              questionId: row.question_id,
              existingKind: publishedIds.has(row.question_id) ? "published" : "draft",
              existingBody: publishedIds.has(row.question_id) ? publishedRecords.get(row.question_id) : draftRecords.get(row.question_id),
            });
          }
        }
        if (missing.length && !reviewOnly) {
          const { data, error } = await supabase.from("published_replies")
            .upsert(missing.map(({ review: _review, ...row }) => row), { onConflict: "question_id", ignoreDuplicates: true })
            .select("question_id");
          if (error) throw error;
          publishedAdded += data?.length ?? 0;
          for (const row of missing) publishedIds.add(row.question_id);
        }
      }

      return {
        sourceReplies: recoveredReplies.length,
        matchedQuestions: candidates.length + completedMatches,
        unmatchedQuestions,
        publishedAdded,
        existingRecordsSkipped,
        unmatchedEntries,
        skippedEntries,
        duplicateEntriesSkipped,
      };
    },
    onSuccess: async (next, reviewOnly) => {
      setReport(next);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["published_replies"] }),
        queryClient.invalidateQueries({ queryKey: ["reply-drafts"] }),
      ]);
      toast(reviewOnly ? "Saved matches were checked and linked to existing replies where safe. No reply text was changed. ♡" : "The recovered replies have been checked and safely imported. ♡");
    },
    onError: (cause) => {
      console.error("[Archive import] Import failed.", cause);
      toast.error(cause instanceof Error ? cause.message : "The archive could not be imported.");
    },
  });

  return (
    <section className="paper space-y-4 p-5 md:p-7">
      <div>
        <span className="eyebrow">THE RECOVERED ARCHIVE</span>
        <h3 className="mt-2 text-2xl">Bring the completed replies into the library.</h3>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          The recovered archive is imported once. After that, the review button checks remaining matches and saves
          safe links to replies or drafts that already exist. It never re-imports or replaces their reply text.
          Existing published replies and drafts are preserved.
        </p>
      </div>
      <div className="rounded-xl border border-border bg-background/60 p-4 text-sm">
        <b>{recoveredReplies.length}</b> recovered answers are eligible for import from the completed archive.
        <span className="mt-1 block text-muted-foreground">Question wording is checked before an answer is attached, so uncertain matches are skipped for review.</span>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn} disabled={runImport.isPending || bank.isLoading || savedMatches.isLoading} onClick={() => runImport.mutate(true)}>
          {runImport.isPending ? "Loading archive status…" : "Review remaining matches"}
        </button>
        <button type="button" className="archive-import-run" disabled={runImport.isPending || bank.isLoading || savedMatches.isLoading} onClick={() => runImport.mutate(false)}>
          {runImport.isPending ? "Checking and importing…" : "Run initial / missing-replies import"}
        </button>
      </div>
      {savedMatches.isError && <p role="alert" className="text-sm text-destructive">Saved question matches could not be loaded: {savedMatches.error.message}</p>}
      {runImport.isError && <p role="alert" className="text-sm text-destructive">{runImport.error.message}</p>}
      {report && (
        <div className="rounded-xl border border-border bg-background/60 p-4">
          <h4 className="font-semibold">Import report</h4>
          <ul className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
            <li>{report.sourceReplies} recovered answers available</li>
            <li>{report.matchedQuestions} matched questions (including existing saved replies)</li>
            <li>{report.publishedAdded} new published replies added</li>
            <li>{report.existingRecordsSkipped} of those matches already had replies/drafts and were left untouched</li>
            <li>{report.unmatchedQuestions} unmatched entries needing review</li>
            <li>{report.duplicateEntriesSkipped} duplicate archive entries skipped to avoid attaching one question twice</li>
          </ul>
          <p className="mt-3 text-xs text-muted-foreground">The automatic import never replaces existing work. For skipped entries, you can inspect the current reply, edit the recovered text, and explicitly confirm a one-reply replacement. You can safely run the automatic import again; existing records are preserved.</p>
          {(report.unmatchedEntries.length > 0 || report.skippedEntries.length > 0) && (
            <div className="mt-5 space-y-3 border-t border-border pt-4">
              <h4 className="font-semibold">Review the entries that weren't added</h4>
              <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                <input className={input} value={reviewSearch} onChange={(event) => setReviewSearch(event.target.value)} placeholder="Search questions, answers, reasons, or archive numbers…" aria-label="Search unadded archive entries" />
                <select className={input} value={reviewApp} onChange={(event) => setReviewApp(event.target.value as typeof reviewApp)} aria-label="Filter unadded entries by application">
                  <option value="all">All sections</option><option value="romantic">Romantic</option><option value="friendship">Friendship</option><option value="jar">Question jar</option>
                </select>
              </div>
              {report.unmatchedEntries.length > 0 && (
                <details className="rounded-xl border border-border bg-background/50 p-3" open>
                  <summary className="cursor-pointer font-medium">{report.unmatchedEntries.length} unmatched entries · need a closer look</summary>
                  <div className="mt-3 space-y-3">
                    {filterReviewEntries(report.unmatchedEntries).map((entry) => (
                      <article key={entry.number} className="rounded-lg border border-border/70 p-3 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2"><b>Archive #{entry.number} · {entry.app}</b><span className="text-xs text-destructive">{entry.reason}</span></div>
                        <p className="mt-2 font-medium">{entry.question}</p>
                        <div className="mt-3 space-y-2">
                          <label className="block text-xs font-semibold">Find the matching question
                            <input className={`${input} mt-1`} value={matchSearch[entry.number] ?? ""} onChange={(event) => setMatchSearch((current) => ({ ...current, [entry.number]: event.target.value }))} placeholder="Search question wording, chapter, or topic…" />
                          </label>
                          <div className="grid gap-2 sm:grid-cols-2">
                            <label className="block text-xs font-semibold">Chapter
                              <select className={`${input} mt-1`} value={matchChapter[entry.number] ?? ""} onChange={(event) => setMatchChapter((current) => ({ ...current, [entry.number]: event.target.value }))}>
                                <option value="">All chapters</option>
                                {chapterChoices.map((chapter) => <option key={chapter.id} value={chapter.id}>{chapter.app} · {chapter.title}</option>)}
                              </select>
                            </label>
                            <label className="block text-xs font-semibold">Answer format
                              <select className={`${input} mt-1`} value={matchType[entry.number] ?? ""} onChange={(event) => setMatchType((current) => ({ ...current, [entry.number]: event.target.value }))}>
                                <option value="">All formats</option>
                                {typeChoices.map((type) => <option key={type} value={type}>{type.replace(/_/g, " ")}</option>)}
                              </select>
                            </label>
                          </div>
                          <div className="max-h-64 space-y-2 overflow-y-auto rounded-xl border border-border bg-background/50 p-2">
                            {!((matchSearch[entry.number] ?? "").trim() || matchChapter[entry.number] || matchType[entry.number]) && <p className="p-3 text-sm text-muted-foreground">Start typing a question or choose a chapter or format to find matches. Results are limited to 40 to keep the editor responsive.</p>}
                            {visibleQuestionChoices(entry).map((question) => (
                              <button type="button" key={question.id} onClick={() => setSelectedQuestions((current) => ({ ...current, [entry.number]: question.id }))} className={"w-full rounded-lg border p-3 text-left text-sm transition-colors " + (selectedQuestions[entry.number] === question.id ? "border-primary bg-primary/10" : "border-border hover:bg-muted")}>
                                <span className="block text-xs font-semibold text-muted-foreground">{question.chapter}{question.subsection ? " · " + question.subsection : ""}</span>
                                <span className="mt-1 block">{question.text}</span>
                                {question.type && <span className="mt-1 block text-[11px] capitalize text-muted-foreground">{question.type.replace(/_/g, " ")}</span>}
                              </button>
                            ))}
                            {(matchSearch[entry.number]?.trim() || matchChapter[entry.number] || matchType[entry.number]) && visibleQuestionChoices(entry).length === 0 && <p className="p-3 text-sm text-muted-foreground">No questions found in {entry.app}. Try another search or clear a filter.</p>}
                            {visibleQuestionChoices(entry).length === 40 && <p className="px-3 pb-2 text-xs text-muted-foreground">Showing the first 40 matches. Add more search terms to narrow the list.</p>}
                          </div>
                          <p className="text-xs text-muted-foreground">{visibleQuestionChoices(entry).length} matching questions · {allQuestionChoices.filter((question) => question.app === entry.app).length} in {entry.app}</p>
                          {selectedQuestions[entry.number] && <p className="text-xs font-medium text-primary">Selected: {(() => { const selected = allQuestionChoices.find((question) => question.id === selectedQuestions[entry.number]); return selected ? `${selected.app} · ${selected.chapter} · ${selected.text}` : "Question selected"; })()}</p>}
                        </div>
                        <label className="mt-3 block text-xs font-semibold">Recovered answer · edit before saving
                          <textarea className={`${input} mt-1`} rows={5} value={editedAnswers[entry.number] ?? entry.answer} onChange={(event) => setEditedAnswers((current) => ({ ...current, [entry.number]: event.target.value }))} placeholder="Write or restore the missing answer here…" />
                        </label>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button className={btn} disabled={savingEntry === entry.number} onClick={() => void saveReviewedEntry(entry, "draft")}>Save draft</button>
                          <button className={btnPrimary} disabled={savingEntry === entry.number} onClick={() => void saveReviewedEntry(entry, "publish")}>{savingEntry === entry.number ? "Saving…" : "Publish reply ♡"}</button>
                          <button className={btn} disabled={!selectedQuestions[entry.number] || savingEntry === entry.number} onClick={() => void linkExistingReply(entry)}>Link existing reply without replacing</button>
                        </div>
                      </article>
                    ))}
                  </div>
                </details>
              )}
              {report.skippedEntries.length > 0 && (
                <details className="rounded-xl border border-border bg-background/50 p-3">
                  <summary className="cursor-pointer font-medium">{report.skippedEntries.length} existing replies or drafts · preserved</summary>
                  <div className="mt-3 space-y-3">
                    {filterReviewEntries(report.skippedEntries).map((entry) => (
                      <article key={entry.number} className="rounded-lg border border-border/70 p-3 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2"><b>Archive #{entry.number} · {entry.app}</b><span className="text-xs text-muted-foreground">{entry.reason}</span></div>
                        <p className="mt-2 font-medium">{entry.question}</p>
                        <p className="mt-2 text-xs font-semibold">Current saved reply ({entry.existingKind === "published" ? "published" : "draft"})</p>
                        <p className="mt-1 whitespace-pre-wrap rounded-lg bg-muted p-2">{entry.existingBody || "The saved reply is currently blank."}</p>
                        <label className="mt-3 block text-xs font-semibold">Recovered archive answer · edit before replacing
                          <textarea className={`${input} mt-1`} rows={5} value={editedAnswers[entry.number] ?? entry.answer} onChange={(event) => setEditedAnswers((current) => ({ ...current, [entry.number]: event.target.value }))} />
                        </label>
                        <button className={btnPrimary} disabled={savingEntry === entry.number} onClick={() => void replaceExistingEntry(entry)}>{savingEntry === entry.number ? "Updating…" : "Replace this existing reply with recovered answer ♡"}</button>
                      </article>
                    ))}
                  </div>
                </details>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
