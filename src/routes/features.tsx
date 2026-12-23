import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Search, Heart, Users, Gamepad2, UserRound, CalendarDays, Palette, ArrowUpRight, LockKeyhole } from "lucide-react";

type Feature = { name: string; group: string; description: string; href: "/" | "/keeps" | "/romantic" | "/bonus-game" | "/jar" | "/studio"; access: "public" | "account" | "owner"; ready: boolean };

const features: Feature[] = [
  // Together
  { name: "Two-person shared accounts", group: "Together", description: "Create a private shared space after both people accept an invitation.", href: "/keeps", access: "account", ready: true },
  { name: "Live answer exchange", group: "Together", description: "Exchange answers through the shared relationship rooms.", href: "/keeps", access: "account", ready: true },
  { name: "Mutual question mode", group: "Together", description: "Answer the same prompt and compare what each person chose to share.", href: "/keeps", access: "account", ready: true },
  { name: "Compatibility from shared answers", group: "Together", description: "Explore similarities and differences without turning compatibility into a pass/fail score.", href: "/keeps", access: "account", ready: true },
  { name: "Relationship timeline", group: "Together", description: "Keep meaningful milestones and memories together.", href: "/keeps", access: "account", ready: true },
  { name: "Daily question for both", group: "Together", description: "A shared prompt to give you something new to talk about.", href: "/keeps", access: "account", ready: true },
  { name: "Question challenges", group: "Together", description: "Send a personal question and see how well the other person knows you.", href: "/keeps", access: "account", ready: true },
  { name: "Conversation follow-ups", group: "Together", description: "Continue a conversation with a thoughtful next question.", href: "/romantic", access: "public", ready: true },
  { name: "Shared reactions and comments", group: "Together", description: "Leave a little reaction on an answer or shared keepsake.", href: "/keeps", access: "account", ready: true },
  { name: "Private or shared answers", group: "Together", description: "Choose what stays yours and what you intentionally share.", href: "/romantic", access: "account", ready: true },
  { name: "Delivered love letters", group: "Together", description: "Write a letter and send it into a shared space.", href: "/keeps", access: "account", ready: true },
  { name: "Private, anonymous and delayed secrets", group: "Together", description: "Send a secret with controlled visibility and reveal timing.", href: "/keeps", access: "account", ready: true },
  { name: "Shared scrapbook", group: "Together", description: "Collect captions, photos, voice notes and drawings in one place.", href: "/keeps", access: "account", ready: true },
  { name: "Jar of little things", group: "Together", description: "Keep small details and favourite things worth remembering.", href: "/keeps", access: "account", ready: true },
  { name: "Scheduled letters and surprises", group: "Together", description: "Prepare a note or surprise for a future moment.", href: "/keeps", access: "account", ready: true },
  { name: "Read receipts and delivery status", group: "Together", description: "See delivery and reading status where the recipient has enabled it.", href: "/keeps", access: "account", ready: true },
  { name: "Voice and video messages", group: "Together", description: "Share recorded voice notes and video messages in your private shared scrapbook.", href: "/keeps", access: "account", ready: true },
  { name: "Collaborative memory collections", group: "Together", description: "Build a collection of moments and details together.", href: "/keeps", access: "account", ready: true },
  { name: "Searchable keepsake archive", group: "Together", description: "Find the details and memories you have saved.", href: "/keeps", access: "account", ready: true },
  { name: "Personality portraits", group: "Together", description: "Bring your answers together into a gentle portrait of each person.", href: "/keeps", access: "account", ready: true },
  // Relationship insights
  { name: "Love language explorer", group: "Relationship insights", description: "Explore the ways you prefer to give and receive care.", href: "/keeps", access: "account", ready: true },
  { name: "Conflict style profile", group: "Relationship insights", description: "Reflect on how you handle disagreements and repair.", href: "/keeps", access: "account", ready: true },
  { name: "Affection preferences", group: "Relationship insights", description: "Share what kinds of affection feel comfortable and welcome.", href: "/keeps", access: "account", ready: true },
  { name: "Lifestyle compatibility", group: "Relationship insights", description: "Compare routines, energy, and everyday-life preferences.", href: "/keeps", access: "account", ready: true },
  { name: "Values and beliefs", group: "Relationship insights", description: "Explore the values that shape your decisions.", href: "/keeps", access: "account", ready: true },
  { name: "Ideal relationship builder", group: "Relationship insights", description: "Describe the kind of relationship you want to build.", href: "/keeps", access: "account", ready: true },
  { name: "Green flags and dealbreakers", group: "Relationship insights", description: "Make your needs, boundaries, and non-negotiables clear.", href: "/keeps", access: "account", ready: true },
  { name: "Then vs. now", group: "Relationship insights", description: "Revisit saved answers and notice how your thoughts change.", href: "/keeps", access: "account", ready: true },
  { name: "Compatibility conversation guide", group: "Relationship insights", description: "Use differences as invitations to understand one another.", href: "/keeps", access: "account", ready: true },
  // Games
  { name: "This or That", group: "Games", description: "Pick between two options and explain your choice.", href: "/bonus-game", access: "public", ready: true },
  { name: "Truth or Dare", group: "Games", description: "Choose a comfortable prompt and set your own boundaries.", href: "/bonus-game", access: "public", ready: true },
  { name: "How Well Do You Know Me?", group: "Games", description: "See whether your guesses match the answers someone shared.", href: "/keeps", access: "account", ready: true },
  { name: "Fortune Cookie", group: "Games", description: "Pull a light-hearted prompt for a little conversation.", href: "/jar", access: "public", ready: true },
  { name: "Would You Rather", group: "Games", description: "Choose between two impossible, silly, or revealing options.", href: "/bonus-game", access: "public", ready: true },
  { name: "Spin the Wheel", group: "Games", description: "Let a random prompt choose your next little challenge.", href: "/bonus-game", access: "public", ready: true },
  { name: "Guess each other's answers", group: "Games", description: "Predict a response before revealing the real one.", href: "/keeps", access: "account", ready: true },
  { name: "Finish each other's sentences", group: "Games", description: "Complete a sentence and compare your answers.", href: "/bonus-game", access: "public", ready: true },
  { name: "Who's more likely to?", group: "Games", description: "Pick who fits a playful scenario best.", href: "/bonus-game", access: "public", ready: true },
  { name: "Rank preferences", group: "Games", description: "Put favourite things in order and compare your lists.", href: "/bonus-game", access: "public", ready: true },
  { name: "Guess the memory", group: "Games", description: "Use clues to remember a moment together.", href: "/keeps", access: "account", ready: true },
  { name: "Custom quizzes and games", group: "Games", description: "Build your own question sets in the private editor.", href: "/studio", access: "owner", ready: true },
  { name: "Gentle streaks and achievements", group: "Games", description: "Celebrate showing up without pressure or punishment.", href: "/keeps", access: "account", ready: true },
  // Profiles
  { name: "Custom profile pages", group: "Profiles", description: "Create a personal profile in your shared world.", href: "/keeps", access: "account", ready: true },
  { name: "Photos, galleries and captions", group: "Profiles", description: "Add images and captions to your shared collections.", href: "/keeps", access: "account", ready: true },
  { name: "Favourite music, films, books and hobbies", group: "Profiles", description: "Keep the favourites that help someone get to know you.", href: "/keeps", access: "account", ready: true },
  { name: "Fun facts", group: "Profiles", description: "Collect the small facts that make a profile feel personal.", href: "/keeps", access: "account", ready: true },
  { name: "Social links with visibility controls", group: "Profiles", description: "Choose which links are visible to your connected person.", href: "/keeps", access: "account", ready: true },
  { name: "Boundaries and relationship preferences", group: "Profiles", description: "Share your boundaries and preferences intentionally.", href: "/keeps", access: "account", ready: true },
  { name: "Things you should know about me", group: "Profiles", description: "Create a short guide to the things that matter to you.", href: "/keeps", access: "account", ready: true },
  { name: "Profile themes and layouts", group: "Profiles", description: "Personalize how your profile looks in the shared space.", href: "/studio", access: "owner", ready: true },
  // Surprises
  { name: "Birthday and anniversary reminders", group: "Surprises", description: "Keep important dates in your shared calendar.", href: "/keeps", access: "account", ready: true },
  { name: "Scheduled compliments", group: "Surprises", description: "Prepare a kind note to arrive at a future time.", href: "/keeps", access: "account", ready: true },
  { name: "Random thinking-of-you messages", group: "Surprises", description: "Send a little message just because.", href: "/keeps", access: "account", ready: true },
  { name: "Surprise messages that unlock later", group: "Surprises", description: "Set a reveal date for a message or keepsake.", href: "/keeps", access: "account", ready: true },
  { name: "New letter and secret notifications", group: "Surprises", description: "Receive an in-app notice when something arrives.", href: "/keeps", access: "account", ready: true },
  { name: "Optional daily reminders", group: "Surprises", description: "Choose which gentle in-app reminders appear in your notification centre; background push and email are not enabled.", href: "/keeps", access: "account", ready: true },
  { name: "Send something nice", group: "Surprises", description: "Share a compliment or small note with your person.", href: "/keeps", access: "account", ready: true },
  { name: "Shared calendar", group: "Surprises", description: "Keep dates and little plans in one shared place.", href: "/keeps", access: "account", ready: true },
  // Creative Studio
  { name: "Universal theme editor", group: "Creative Studio", description: "Customize the look of the site in the private studio.", href: "/studio", access: "owner", ready: true },
  { name: "Create, duplicate, rename, import, export and share themes", group: "Creative Studio", description: "Manage reusable theme designs.", href: "/studio", access: "owner", ready: true },
  { name: "Custom reply bubbles", group: "Creative Studio", description: "Change reply bubble appearance and colors.", href: "/studio", access: "owner", ready: true },
  { name: "Custom fonts", group: "Creative Studio", description: "Choose typography for the experience.", href: "/studio", access: "owner", ready: true },
  { name: "Background designer", group: "Creative Studio", description: "Set backgrounds and decorative layers.", href: "/studio", access: "owner", ready: true },
  { name: "Decorations, stickers, illustrations and borders", group: "Creative Studio", description: "Arrange visual details around your pages.", href: "/studio", access: "owner", ready: true },
  { name: "Rearrangeable page builder", group: "Creative Studio", description: "Reorder and customize sections of the site.", href: "/studio", access: "owner", ready: true },
  { name: "Element-level editing", group: "Creative Studio", description: "Edit supported elements individually.", href: "/studio", access: "owner", ready: true },
  { name: "Theme inheritance and overrides", group: "Creative Studio", description: "Build themes with shared foundations and page-level overrides.", href: "/studio", access: "owner", ready: true },
  { name: "Phone, iPad and desktop previews", group: "Creative Studio", description: "Check layouts at different screen sizes.", href: "/studio", access: "owner", ready: true },
  { name: "Theme history, undo, redo and drafts", group: "Creative Studio", description: "Keep revisions and work on changes before publishing.", href: "/studio", access: "owner", ready: true },
  { name: "Custom animations and transitions", group: "Creative Studio", description: "Choose motion effects for supported elements.", href: "/studio", access: "owner", ready: true },
];

const groups = ["All features", "Together", "Relationship insights", "Games", "Profiles", "Surprises", "Creative Studio"] as const;

export const Route = createFileRoute("/features")({
  head: () => ({ meta: [
    { title: "Explore the features · The Little Things Between Us" },
    { name: "description", content: "Explore the little conversations, games, keepsakes, relationship tools and creative features." },
  ] }),
  component: FeatureDirectory,
});

function FeatureDirectory() {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<(typeof groups)[number]>("All features");
  const visible = useMemo(() => features.filter((feature) =>
    (group === "All features" || feature.group === group) &&
    (feature.name + " " + feature.description).toLowerCase().includes(query.trim().toLowerCase())
  ), [group, query]);
  const readyCount = features.filter((feature) => feature.ready).length;
  const icons = [Users, Heart, Gamepad2, UserRound, CalendarDays, Palette];
  const groupCounts = groups.slice(1).map((name) => ({ name, count: features.filter((feature) => feature.group === name).length }));
  return <main className="mx-auto max-w-6xl space-y-7 px-3 py-7 md:px-8">
    <header className="rounded-[2rem] border border-rose-200/70 bg-gradient-to-br from-rose-50 via-background to-violet-50 p-7 md:p-10">
      <p className="font-hand text-lg text-rose-700">a little map of everything inside</p>
      <h1 className="mt-2 font-serif text-4xl text-rose-950 md:text-6xl">The Little Things<br/><em>feature collection</em> ♡</h1>
      <p className="mt-4 max-w-2xl leading-7 text-slate-700">Browse the full collection. Public conversations and games can be explored without an account; private keepsakes and shared spaces require you to sign in. Your answers and personal details are never made public just because the website is public.</p>
      <div className="mt-6 flex flex-wrap gap-2"><span className="rounded-full bg-white/80 px-3 py-2 text-sm">{features.length} feature ideas</span><span className="rounded-full bg-white/80 px-3 py-2 text-sm">{readyCount} linked to existing app areas</span><span className="rounded-full bg-white/80 px-3 py-2 text-sm">Phone · iPad · desktop</span></div>
    </header>
    <section className="rounded-2xl border bg-card p-4 md:p-5">
      <label className="flex items-center gap-3 rounded-xl border bg-background px-3"><Search size={18} className="text-muted-foreground"/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a feature…" className="min-h-12 w-full bg-transparent outline-none"/></label>
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">{groups.map((name) => <button key={name} onClick={() => setGroup(name)} className={`shrink-0 rounded-full border px-4 py-2 text-sm ${group === name ? "border-rose-400 bg-rose-100 text-rose-950" : "bg-background hover:bg-rose-50"}`}>{name}</button>)}</div>
    </section>
    {groups.slice(1).filter((name) => group === "All features" || group === name).map((name, index) => {
      const Icon = icons[index];
      const items = visible.filter((feature) => feature.group === name);
      if (!items.length) return null;
      return <section key={name} className="space-y-3">
        <div className="flex items-center gap-3"><span className="rounded-xl bg-rose-50 p-3 text-rose-700"><Icon size={20}/></span><div><h2 className="font-serif text-2xl">{name}</h2><p className="text-xs text-muted-foreground">{groupCounts.find((item) => item.name === name)?.count ?? 0} entries</p></div></div>
        <div className="grid gap-3 md:grid-cols-2">
          {items.map((feature) => <article key={feature.name} className="rounded-2xl border bg-card p-4">
            <div className="flex items-start justify-between gap-2"><h3 className="font-semibold">{feature.name}</h3><span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold ${feature.ready ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}>{feature.ready ? "Existing app area" : "Still needs building"}</span></div>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{feature.description}</p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><span className="inline-flex items-center gap-1 text-xs text-muted-foreground">{feature.access === "public" ? "Open to visitors" : feature.access === "account" ? <><LockKeyhole size={12}/> Sign-in / connection needed</> : <><LockKeyhole size={12}/> Owner-only editor</>}</span><Link to={feature.href} className="inline-flex items-center gap-1 text-sm font-semibold text-rose-800 hover:underline">Open area <ArrowUpRight size={14}/></Link></div>
          </article>)}
        </div>
      </section>;
    })}
    {!visible.length && <p className="rounded-2xl border bg-card p-8 text-center text-muted-foreground">No features match that search. Try another little phrase. ♡</p>}
    <footer className="rounded-2xl bg-rose-50/70 p-5 text-sm leading-6 text-rose-950">A note about privacy: “public” means the website can be visited. It does not mean private answers, letters, profiles, or shared messages are visible to everyone. Each person controls what they share.</footer>
  </main>;
}
