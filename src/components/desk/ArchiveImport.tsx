import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { recoveredReplies } from "@/data/recovered-replies.generated";

type Report = {
  sourceReplies: number;
  matchedQuestions: number;
  unmatchedQuestions: number;
  publishedAdded: number;
  existingRecordsSkipped: number;
};

const expectedApp = (number: number) => number <= 565 ? "romantic" : number <= 813 ? "friendship" : "jar";
const normalize = (value: string) => value.toLocaleLowerCase()
  .replace(/[’‘]/g, "'")
  .replace(/[^\p{L}\p{N}']+/gu, " ")
  .replace(/\s+/g, " ")
  .trim();

async function loadAllQuestionIds(table: "published_replies" | "reply_drafts") {
  const ids: string[] = [];
  for (let from = 0; ; from += 500) {
    const { data, error } = await supabase.from(table).select("question_id").range(from, from + 499);
    if (error) throw error;
    ids.push(...data.map((row) => row.question_id));
    if (data.length < 500) break;
  }
  return new Set(ids);
}

export function ArchiveImport() {
  const queryClient = useQueryClient();
  const [report, setReport] = useState<Report | null>(null);

  const runImport = useMutation({
    mutationFn: async (): Promise<Report> => {
      const [chaptersResult, publishedIds, draftIds] = await Promise.all([
        supabase.from("chapters").select("id,app"),
        loadAllQuestionIds("published_replies"),
        loadAllQuestionIds("reply_drafts"),
      ]);
      if (chaptersResult.error) throw chaptersResult.error;

      const chapterApps = new Map<string, { app: string; position: number }>(
        chaptersResult.data.map((chapter) => [chapter.id, { app: chapter.app, position: chapter.position }] as const),
      );
      const questionRows: Array<{ id: string; source_number: number | null; chapter_id: string; position: number; text: string }> = [];
      for (let from = 0; ; from += 500) {
        const { data, error } = await supabase.from("questions")
          .select("id,source_number,chapter_id,position,text")
          .range(from, from + 499);
        if (error) throw error;
        questionRows.push(...data);
        if (data.length < 500) break;
      }

      // source_number is chapter-local in Supabase (each chapter starts at 1),
      // while the recovered archive uses one continuous number across all apps.
      // Match by app + exact normalized question wording instead of treating the
      // archive's global number as a chapter-local source_number.
      const byText = new Map<string, typeof questionRows>();
      const byApp = new Map<string, typeof questionRows>();
      for (const question of questionRows) {
        const chapter = chapterApps.get(question.chapter_id);
        if (!chapter) continue;
        const key = `${chapter.app}:${normalize(question.text)}`;
        byText.set(key, [...(byText.get(key) ?? []), question]);
        byApp.set(chapter.app, [...(byApp.get(chapter.app) ?? []), question]);
      }
      for (const questions of byApp.values()) {
        questions.sort((a, b) => {
          const chapterA = chapterApps.get(a.chapter_id)?.position ?? 0;
          const chapterB = chapterApps.get(b.chapter_id)?.position ?? 0;
          return chapterA - chapterB || a.position - b.position;
        });
      }

      const candidates: Array<{ question_id: string; body: string; follow_up_prompt: string; reveal_mode: string }> = [];
      let unmatchedQuestions = 0;
      for (const item of recoveredReplies) {
        const app = expectedApp(item.number);
        const key = `${app}:${normalize(item.text)}`;
        const matches = byText.get(key) ?? [];
        let question = matches.length === 1 ? matches[0] : undefined;

        // A handful of prompts intentionally repeat. Use the archive's global
        // question number only to disambiguate those exact-text matches.
        if (!question && matches.length > 1) {
          const ordinal = app === "romantic" ? item.number + 1
            : app === "friendship" ? item.number - 565
            : item.number - 813;
          const numberedCandidate = byApp.get(app)?.[ordinal - 1];
          if (numberedCandidate && normalize(numberedCandidate.text) === normalize(item.text)) {
            question = numberedCandidate;
          }
        }

        if (!question || !item.answer.trim()) {
          unmatchedQuestions += 1;
          continue;
        }
        candidates.push({
          question_id: question.id,
          body: item.answer,
          follow_up_prompt: "",
          reveal_mode: "default",
        });
      }

      let publishedAdded = 0;
      let existingRecordsSkipped = 0;
      for (let from = 0; from < candidates.length; from += 100) {
        const batch = candidates.slice(from, from + 100);
        const missing = batch.filter((row) => !publishedIds.has(row.question_id) && !draftIds.has(row.question_id));
        existingRecordsSkipped += batch.length - missing.length;
        if (missing.length) {
          const { data, error } = await supabase.from("published_replies")
            .upsert(missing, { onConflict: "question_id", ignoreDuplicates: true })
            .select("question_id");
          if (error) throw error;
          publishedAdded += data?.length ?? 0;
        }
      }

      return {
        sourceReplies: recoveredReplies.length,
        matchedQuestions: candidates.length,
        unmatchedQuestions,
        publishedAdded,
        existingRecordsSkipped,
      };
    },
    onSuccess: async (next) => {
      setReport(next);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["published_replies"] }),
        queryClient.invalidateQueries({ queryKey: ["reply-drafts"] }),
      ]);
      toast("The recovered replies have been checked and safely imported. ♡");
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
          The build checks all 903 numbered questions and prepares only answers with a recovered response.
          This import matches each recovered answer to its app and exact question wording. Existing published replies and
          drafts are left exactly as they are; missing entries are added without replacing anything.
        </p>
      </div>
      <div className="rounded-xl border border-border bg-background/60 p-4 text-sm">
        <b>{recoveredReplies.length}</b> recovered answers are eligible for import from the completed archive.
        <span className="mt-1 block text-muted-foreground">Question wording is checked before an answer is attached, so uncertain matches are skipped for review.</span>
      </div>
      <button className="question-send" disabled={runImport.isPending} onClick={() => runImport.mutate()}>
        {runImport.isPending ? "Checking and importing… please keep this room open" : "Import missing replies safely ♡"}
      </button>
      {runImport.isError && <p role="alert" className="text-sm text-destructive">{runImport.error.message}</p>}
      {report && (
        <div className="rounded-xl border border-border bg-background/60 p-4">
          <h4 className="font-semibold">Import report</h4>
          <ul className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
            <li>{report.sourceReplies} recovered answers available</li>
            <li>{report.matchedQuestions} matched questions</li>
            <li>{report.publishedAdded} new published replies added</li>
            <li>{report.existingRecordsSkipped} questions with existing replies/drafts skipped</li>
            <li>{report.unmatchedQuestions} unmatched entries skipped</li>
          </ul>
          <p className="mt-3 text-xs text-muted-foreground">The importer never updates, publishes over, or deletes an existing reply or draft. You can safely run it again; already imported records will be ignored.</p>
        </div>
      )}
    </section>
  );
}
