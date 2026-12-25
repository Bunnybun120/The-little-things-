import { createFileRoute, Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { DirectMessages } from "@/components/app/DirectMessages";

export const Route = createFileRoute("/messages")({
  head: () => ({ meta: [
    { title: "Private inbox · The Little Things Between Us" },
    { name: "description", content: "A private conversation between connected accounts." },
    { name: "robots", content: "noindex" },
  ] }),
  component: MessagesPage,
});

function MessagesPage() {
  const { ready, userId } = useAuth();
  if (!ready) return <main className="p-8 text-center text-muted-foreground">Checking your account…</main>;
  if (!userId) return <main className="mx-auto max-w-xl space-y-4 p-8 text-center"><h1 className="font-serif text-3xl">Your private inbox ♡</h1><p className="text-sm text-muted-foreground">Sign in to open your private messages.</p><Link to="/login" className="inline-flex rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground">Sign in</Link></main>;
  return <DirectMessages userId={userId}/>;
}
