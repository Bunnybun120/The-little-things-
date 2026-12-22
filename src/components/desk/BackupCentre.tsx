import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { settingsQuery } from "@/lib/bank";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { btn, btnPrimary } from "./shared";

async function readAll(table: string) {
  const rows: Record<string, unknown>[] = [];
  for (let from = 0; ; from += 500) {
    const { data, error } = await supabase.from(table as never).select("*").range(from, from + 499);
    if (error) throw error;
    rows.push(...(data ?? []) as Record<string, unknown>[]);
    if ((data?.length ?? 0) < 500) break;
  }
  return rows;
}

function download(name: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function BackupCentre() {
  const settings = useQuery(settingsQuery);
  const [busy, setBusy] = useState(false);
  const [lastExport, setLastExport] = useState<string | null>(null);

  const exportBackup = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const tables = ["chapters", "questions", "interstitials", "published_replies", "reply_drafts", "respondents", "answers", "bonus_game_answers", "recovered_reply_matches", "studio_revisions", "site_settings", "user_roles", "question_jar_memories"];
      const entries = await Promise.all(tables.map(async (table) => [table, await readAll(table)] as const));
      const backup = {
        format: "the-little-things-between-us-backup",
        version: 1,
        exportedAt: new Date().toISOString(),
        note: "Read-only database backup. It includes application content, replies, visitor answers, Bonus Game answers, recovered-reply mappings, studio revisions, site settings, and the current account's visible role record, and that account's private Question Jar memory. Account-private tables are limited by RLS to the signed-in account. Uploaded binary files in Supabase Storage are not embedded; keep those storage objects separately.",
        settings: settings.data ?? null,
        includedTables: tables,
        tables: Object.fromEntries(entries),
      };
      const stamp = new Date().toISOString().slice(0, 10);
      download(`little-things-backup-${stamp}.json`, JSON.stringify(backup, null, 2), "application/json");
      setLastExport(new Date().toLocaleString());
      toast.success("Your content backup is ready ♡");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "The backup could not be created.");
    } finally {
      setBusy(false);
    }
  };

  const exportAnswersCsv = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const [people, answers, questions] = await Promise.all([
        readAll("respondents"), readAll("answers"), readAll("questions"),
      ]);
      const names = new Map(people.map((row) => [String(row["user_id"]), String(row["display_name"] || row["email"] || "Visitor")]));
      const prompts = new Map(questions.map((row) => [String(row["id"]), String(row["text"] ?? "")]));
      const quote = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""').replace(/\r?\n/g, " ")}"`;
      const rows = answers.map((row) => [
        names.get(String(row["user_id"])) ?? "Visitor",
        prompts.get(String(row["question_id"])) ?? String(row["question_id"] ?? ""),
        row["answer"], row["follow_up"], row["status"], row["is_private"] ? "private" : "shared", row["updated_at"],
      ].map(quote).join(","));
      download("little-things-visitor-answers.csv", ["Name,Question,Answer,Follow-up,Status,Visibility,Updated", ...rows].join("\n"), "text/csv;charset=utf-8");
      toast.success("Visitor answers exported ♡");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Answers could not be exported.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="paper space-y-4 p-5 md:p-7">
      <div><span className="eyebrow">KEEPER'S SAFETY DRAWER</span><h2 className="mt-2 text-2xl">Backups & keepsakes</h2>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Make a copy of the complete application database, including the question bank, replies, respondent answers, Bonus Game answers, recovered-reply mappings, Studio revisions, site settings and the current account's visible role record and private Question Jar memory. Account-private rows remain limited by RLS. This only reads existing data; it never changes or deletes anything in Supabase.</p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <article className="rounded-xl border border-border bg-background/60 p-4">
          <h3 className="font-semibold">Complete content backup</h3>
          <p className="my-2 text-sm text-muted-foreground">A single JSON file containing all application tables and saved answer records. Supabase Storage image files are not embedded.</p>
          <button className={btnPrimary} disabled={busy} onClick={() => void exportBackup()}>{busy ? "Preparing…" : "Export complete backup ♡"}</button>
        </article>
        <article className="rounded-xl border border-border bg-background/60 p-4">
          <h3 className="font-semibold">Visitor answers spreadsheet</h3>
          <p className="my-2 text-sm text-muted-foreground">A CSV you can open in Numbers, Excel or Google Sheets.</p>
          <button className={btn} disabled={busy} onClick={() => void exportAnswersCsv()}>{busy ? "Preparing…" : "Export answers CSV"}</button>
        </article>
      </div>
      {lastExport && <p className="text-xs text-muted-foreground">Last complete backup created in this session: {lastExport}</p>}
      <div className="rounded-xl border border-border bg-background/50 p-4 text-sm">
        <b>Important little safety note</b>
        <p className="mt-1 text-muted-foreground">Keep the downloaded backup somewhere private. It can contain personal visitor answers and email addresses. No automatic restore is offered here, so an old backup cannot accidentally overwrite newer work.</p>
      </div>
    </section>
  );
}
