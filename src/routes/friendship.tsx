import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { Conversation } from "@/components/app/Conversation";

export const Route = createFileRoute("/friendship")({
  validateSearch: z.object({ ch: z.number().default(0).catch(0), q: z.number().default(0).catch(0) }),
  head: () => ({
    meta: [
      { title: "The Friend-Shaped File · The Little Things Between Us" },
      { name: "description", content: "The friendship application: a cosy getting-to-know-you conversation for a potential new friend." },
      { property: "og:title", content: "The Friend-Shaped File · The Little Things Between Us" },
      { property: "og:description", content: "The friendship application: a cosy getting-to-know-you conversation for a potential new friend." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  const { ch, q } = Route.useSearch();
  return <Conversation app="friendship" ch={ch} q={q} />;
}
