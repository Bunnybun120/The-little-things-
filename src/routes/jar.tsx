import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { bankQuery } from "@/lib/bank";

export const Route = createFileRoute("/jar")({
  head: () => ({
    meta: [
      { title: "The Little Question Jar · The Little Things Between Us" },
      { name: "description", content: "Pull a random little question from the jar." },
      { property: "og:title", content: "The Little Question Jar" },
      { property: "og:description", content: "Pull a random little question from the jar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Jar,
});

function Jar() {
  const bank = useQuery(bankQuery("jar", "visitor"));
  const all = useMemo(() => (bank.data ?? []).filter((c) => !c.hidden).flatMap((c) => c.questions.filter((q) => !q.hidden && !q.archived_at).map((q) => ({ q, c }))), [bank.data]);
  const [i, setI] = useState<number | null>(null);
  const pick = all[i ?? 0];
  return (
    <div>
      <div className="eyebrow">A tiny interruption</div>
      <h1 className="my-2 text-4xl">Pick a little question.</h1>
      <p className="max-w-2xl text-muted-foreground">No chapters, no order. Just a random thing to ask each other when the conversation needs a little spark. ({all.length} slips in the jar)</p>
      <div className="paper question-jar-card mt-5 p-6 md:p-10">
        {pick && i !== null ? (
          <div key={pick.q.id} className="bubble-me fade-in">
            <span className="bubble-label text-mauve">{pick.c.title}</span>
            <p className="question-jar-prompt">{pick.q.text}</p>
          </div>
        ) : (
          <p className="font-hand text-lg text-mauve">The jar is full of folded little slips. Go on, pull one out ♡</p>
        )}
        <button disabled={!all.length} onClick={() => setI(Math.floor(Math.random() * all.length))} className="question-jar-action mt-5 rounded-xl bg-primary px-4 py-2 font-bold text-primary-foreground">Pull a question ✧</button>
        <p className="mt-3 font-hand text-sm text-muted-foreground">Answering, favourites and custom slips arrive in the next round.</p>
      </div>
    </div>
  );
}
