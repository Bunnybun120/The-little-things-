import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { Conversation } from "@/components/app/Conversation";

export const Route = createFileRoute("/romantic")({
  validateSearch: z.object({ ch: z.number().default(0).catch(0), q: z.number().default(0).catch(0) }),
  head: () => ({
    meta: [
      { title: "The Maybe-More File · The Little Things Between Us" },
      { name: "description", content: "The romantic application: a long, honest conversation about maybe something more." },
      { property: "og:title", content: "The Maybe-More File · The Little Things Between Us" },
      { property: "og:description", content: "The romantic application: a long, honest conversation about maybe something more." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  const { ch, q } = Route.useSearch();
  return <Conversation app="romantic" ch={ch} q={q} />;
}
