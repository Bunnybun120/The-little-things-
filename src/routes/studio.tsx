import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { useAuth } from "@/lib/auth";
import { CreativeStudio } from "@/components/desk/CreativeStudio";
import { Link } from "@tanstack/react-router";
import { StudioGuestPreview } from "@/components/desk/StudioGuestPreview";

export const Route = createFileRoute("/studio")({
  validateSearch: z.object({ room: z.string().default("overview").catch("overview"), preview: z.boolean().default(false).catch(false) }),
  head: () => ({
    meta: [
      { title: "The Creative Studio · The Little Things Between Us" },
      { name: "description", content: "The private creative studio." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: StudioRoute,
});

function StudioRoute() {
  const { ready, isOwner, userId, error } = useAuth();
  const { room, preview } = Route.useSearch();
  if (preview) return <StudioGuestPreview room={room} />;
  if (!ready) return <div className="studio-lock-screen">Turning the little key…</div>;
  if (userId && error) return <div className="studio-lock-screen" role="alert">{error}</div>;
  if (!userId || !isOwner) return <div className="studio-lock-screen"><div className="studio-lock-card"><span>✉</span><h1>This room is private.</h1><p>The Creative Studio is only for the keeper of this little archive.</p><Link to="/login" search={{ next: "" }}>Sign in to continue ♡</Link><Link to="/">Return to the front porch</Link></div></div>;
  return <CreativeStudio room={room} />;
}
