import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { useAuth } from "@/lib/auth";
import { Overview } from "@/components/desk/Overview";
import { QuestionsEditor } from "@/components/desk/QuestionsEditor";
import { ChaptersEditor } from "@/components/desk/ChaptersEditor";
import { InterstitialsEditor } from "@/components/desk/InterstitialsEditor";
import { SettingsEditor } from "@/components/desk/SettingsEditor";
import { Respondents } from "@/components/desk/Respondents";
import { ArchiveImport } from "@/components/desk/ArchiveImport";
import { BonusGameEditor } from "@/components/desk/BonusGameEditor";
import { BackupCentre } from "@/components/desk/BackupCentre";

export const Route = createFileRoute("/desk")({
  validateSearch: z.object({ tab: z.string().default("overview").catch("overview") }),
  head: () => ({
    meta: [
      { title: "My Reply Desk · The Little Things Between Us" },
      { name: "description", content: "The private editing room." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "My Reply Desk" },
      { property: "og:description", content: "The private editing room." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Desk,
});

const TABS = [
  ["overview", "Overview"], ["questions", "Questions & replies"], ["chapters", "Chapters"],
  ["interstitials", "Little interruptions"], ["settings", "Words & settings"], ["respondents", "Respondents"],
  ["archive", "Recovered archive import"], ["bonus-game", "Bonus Game"], ["backups", "Backups & safety"],
] as const;

function Desk() {
  const { ready, isOwner, userId, error } = useAuth();
  const { tab } = Route.useSearch();
  if (!ready) return <p className="font-hand text-mauve">Checking the little lock…</p>;
  if (userId && error) return <p role="alert" className="text-destructive">{error}</p>;
  if (!userId || !isOwner)
    return (
      <div className="paper mx-auto max-w-md p-8 text-center">
        <h1 className="text-3xl">This desk is private ♡</h1>
        <p className="mt-2 text-muted-foreground">Only the owner can open the reply desk.</p>
        <Link to="/" className="mt-4 inline-block underline">Back to the front porch</Link>
      </div>
    );
  return (
    <div>
      <div className="eyebrow">Behind the little curtain</div>
      <h1 className="my-2 text-4xl">My reply desk</h1>
      <nav className="my-4 flex flex-wrap gap-1" aria-label="Desk sections">
        {TABS.map(([k, l]) => (
          <Link key={k} to="/desk" search={{ tab: k }} className={`rounded-xl px-3 py-2 text-sm ${tab === k ? "bg-rosewater font-bold text-berry" : "bg-card text-muted-foreground"}`}>{l}</Link>
        ))}
      </nav>
      {tab === "questions" ? <QuestionsEditor /> : tab === "chapters" ? <ChaptersEditor /> : tab === "interstitials" ? <InterstitialsEditor />
        : tab === "settings" ? <SettingsEditor /> : tab === "respondents" ? <Respondents /> : tab === "archive" ? <ArchiveImport /> : tab === "bonus-game" ? <BonusGameEditor /> : tab === "backups" ? <BackupCentre /> : <Overview />}
    </div>
  );
}
