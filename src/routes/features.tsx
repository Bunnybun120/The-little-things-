import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Heart, Users, Gamepad2, UserRound, BookHeart, Sparkles, ArrowUpRight, LockKeyhole, MessageCircle } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { Conversation } from "@/components/app/Conversation";
import { DEFAULT_ONBOARDING_CONTENT, onboardingContentQuery } from "@/lib/onboarding";

type Feature = { name: string; group: string; description: string; label: string; tab?: string; hub?: string; publicTo?: "/romantic" | "/friendship" | "/jar" | "/bonus-game" | "/messages" | "/people" };

const features: Feature[] = [
  { name: "Your profile", group: "My profile", description: "Add your name, photo, favourites, personality, preferences and the little details that make you you.", label: "Open profile", tab: "our-world", hub: "profile" },
  { name: "Personality & connection quiz", group: "My profile", description: "Choose the personality, affection, conflict, lifestyle, values and boundaries that feel true to you, then compare only what you choose to share.", label: "Take the questionnaire", tab: "our-world", hub: "personality" },
  { name: "Private inbox", group: "Messages", description: "Send private messages to the person connected to your account. Only the two connected accounts can read the conversation.", label: "Open inbox", tab: "", publicTo: "/messages" },
  { name: "Discover public profiles", group: "Messages", description: "Find people who have chosen to make their profiles public, then create an invite code if you would like to connect.", label: "Find people", publicTo: "/people" },
  { name: "Search your conversation", group: "Messages", description: "Find a word or phrase in your private message history without scrolling through every message.", label: "Search messages", publicTo: "/messages" },
  { name: "Message notifications", group: "Messages", description: "See unread private messages alongside letters, secrets and other shared-space updates.", label: "Open notifications", tab: "our-world", hub: "notifications" },
  { name: "Your preferences & boundaries", group: "My profile", description: "Choose what matters to you, what feels comfortable, and what stays private.", label: "Edit preferences", tab: "our-world", hub: "profile" },
  { name: "Privacy & sharing", group: "My profile", description: "Control profile visibility, private fields and what you choose to share with a connected person.", label: "Review privacy", tab: "our-world", hub: "privacy" },
  { name: "Your personal portrait", group: "My profile", description: "Bring the answers you choose to share together into a small portrait of you.", label: "View portrait", tab: "our-world", hub: "profile" },
  { name: "Connection & relationship stages", group: "Together", description: "Create an invite, accept a connection code and choose the pace of your shared journey together.", label: "Set up a connection", tab: "together" },
  { name: "Daily question", group: "Together", description: "Answer a shared prompt, choose what to share and use mutual reveal so neither person sees the other's answer until both share.", label: "Today's question", tab: "our-world", hub: "daily" },
  { name: "Mutual answer mode", group: "Together", description: "Keep shared answers hidden from each other until both people choose to share. The database enforces the reveal rule.", label: "Set mutual reveal", tab: "our-world", hub: "daily" },
  { name: "Shared journey activities", group: "Together", description: "Exchange voice notes, clues, confessions, traditions, challenges and little discoveries at your own pace.", label: "Explore the journey", tab: "together" },
  { name: "Relationship time capsule", group: "Together", description: "Seal a note, memory or voice message until a future date you choose.", label: "Make a time capsule", tab: "together" },
  { name: "Compatibility insights", group: "Together", description: "Compare the details both people choose to share. Differences are conversation starters, not scores.", label: "Explore insights", tab: "our-world", hub: "insights" },
  { name: "Shared calendar", group: "Together", description: "Remember birthdays, anniversaries, milestones and little plans.", label: "Open calendar", tab: "our-world", hub: "calendar" },
  { name: "Virtual bedroom", group: "Together", description: "Build an imaginary shared room with a mood, keepsakes and little details that feel like yours.", label: "Decorate your room", tab: "our-world", hub: "bedroom" },
  { name: "Games for two", group: "Games", description: "Play This or That, Would You Rather, Truth or Dare, guessing games and custom rounds together.", label: "Play together", tab: "our-world", hub: "games" },
  { name: "Question jar", group: "Games", description: "Pull a thoughtful, silly or unexpected question whenever you need a conversation starter.", label: "Pick a question", tab: "", publicTo: "/jar" },
  { name: "Bonus Game", group: "Games", description: "Explore the larger collection of playful questions and mini-challenges.", label: "Play Bonus Game", tab: "", publicTo: "/bonus-game" },
  { name: "Interactive stories", group: "Games", description: "Create branching stories together and choose what happens next.", label: "Write a story", tab: "our-world", hub: "stories" },
  { name: "Memory quizzes", group: "Games", description: "Make little quizzes about shared memories and see what each of you remembers.", label: "Make a memory quiz", tab: "our-world", hub: "memory_quiz" },
  { name: "Your keepsake vault", group: "Keepsakes", description: "Save favourite details, meaningful answers and things you want to remember.", label: "Open your vault", tab: "vault" },
  { name: "Answer reactions", group: "Keepsakes", description: "Leave a small reaction on answers your connected person has chosen to share.", label: "React to answers", tab: "reactions" },
  { name: "Compatibility constellation", group: "Keepsakes", description: "Compare the perspectives you both choose to share, without turning them into a score.", label: "See your constellation", tab: "constellation" },
  { name: "Your Little Ending", group: "Keepsakes", description: "Create a changing letter from the details and answers you have chosen to save.", label: "Open your ending", tab: "ending" },
  { name: "Little discoveries", group: "Keepsakes", description: "Find small hidden notes and discoveries as you explore your own space.", label: "Find discoveries", tab: "discoveries" },
  { name: "Then & Now", group: "Keepsakes", description: "Save an answer again later and notice how your thoughts have grown.", label: "See your journey", tab: "then" },
  { name: "Memory map", group: "Keepsakes", description: "Keep moments, places, songs and notes in one personal timeline.", label: "Open memories", tab: "map" },
  { name: "Our mixtape", group: "Keepsakes", description: "Collect the songs and secure listening links that belong to your shared memories.", label: "Make a mixtape", tab: "our-world", hub: "mixtape" },
  { name: "Our private dictionary", group: "Keepsakes", description: "Keep nicknames, inside jokes, made-up words and phrases with their meanings.", label: "Open our dictionary", tab: "our-world", hub: "dictionary" },
  { name: "Shared scrapbook", group: "Keepsakes", description: "Collect photos, captions, drawings, voice notes and videos in your private shared space.", label: "Open scrapbook", tab: "our-world", hub: "scrapbook" },
  { name: "Letters & surprises", group: "Surprises", description: "Write a note for now or schedule a surprise for a future moment.", label: "Write a letter", tab: "our-world", hub: "surprises" },
  { name: "Open-when letters", group: "Surprises", description: "Write letters for a particular feeling or future moment and choose when they can be opened.", label: "Write an open-when letter", tab: "letters" },
  { name: "Little secrets", group: "Surprises", description: "Send private notes with controlled visibility and scheduled reveals.", label: "Open secrets", tab: "secret-notes" },
  { name: "Compliment jar", group: "Surprises", description: "Keep kind words close and pick one whenever you need a reminder.", label: "Open compliment jar", tab: "our-world", hub: "jar" },
  { name: "Notifications & reminders", group: "Surprises", description: "See new letters, secrets and in-app reminders, and choose which notices you want.", label: "Notification centre", tab: "our-world", hub: "notifications" },
];

const groups = [
  { name: "My profile", icon: UserRound, note: "Start with yourself" },
  { name: "Messages", icon: MessageCircle, note: "Private words between connected people" },
  { name: "Conversations", icon: Heart, note: "Get to know each other" },
  { name: "Together", icon: Users, note: "Shared moments and insights" },
  { name: "Games", icon: Gamepad2, note: "A little playful mischief" },
  { name: "Keepsakes", icon: BookHeart, note: "Things worth keeping" },
  { name: "Surprises", icon: Sparkles, note: "Little thoughtful things" },
] as const;

export const Route = createFileRoute("/features")({
  head: () => ({ meta: [
    { title: "Your little world · The Little Things Between Us" },
    { name: "description", content: "Your profile, conversations, games and keepsakes in one connected place." },
    { name: "robots", content: "noindex" },
  ] }),
  component: FeatureDirectory,
});

function FeaturePreview({ feature }: { feature: Feature }) {
  const isProfile = feature.group === "My profile";
  const isMessage = feature.group === "Messages";
  const isTogether = feature.group === "Together";
  const isGame = feature.group === "Games";
  const isKeepsake = feature.group === "Keepsakes";
  const isSurprise = feature.group === "Surprises";
  const glyph = isProfile ? "♡" : isMessage ? "✉" : isTogether ? "✧" : isGame ? "✿" : isKeepsake ? "❀" : "封";
  const accent = isProfile ? "from-rose-100 to-pink-50" : isMessage ? "from-sky-100 to-indigo-50" : isTogether ? "from-violet-100 to-rose-50" : isGame ? "from-amber-100 to-orange-50" : isKeepsake ? "from-emerald-100 to-teal-50" : "from-fuchsia-100 to-rose-50";
  const lines = isProfile ? ["A little introduction", "Things I love · My boundaries"] : isMessage ? ["A private note", "Only your connection can read this"] : isTogether ? ["Your shared little world", "Two perspectives · One space"] : isGame ? ["Pick a prompt", "Your turn · Their turn"] : isKeepsake ? ["Saved with care", "A moment worth keeping"] : ["A little something for later", "Open when the moment feels right"];
  return <div aria-label={feature.name + " preview"} className={`feature-preview relative overflow-hidden rounded-2xl border border-white/80 bg-gradient-to-br ${accent} p-3 shadow-inner`}>
    <div className="flex items-center justify-between"><span className="rounded-full bg-white/75 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[.16em] text-slate-600">A peek inside</span><span className="font-serif text-xl text-rose-700">{glyph}</span></div>
    <div className="mt-3 rounded-xl border border-white/90 bg-white/80 p-3 shadow-sm">
      <div className="flex items-center gap-2"><span className="grid h-7 w-7 place-items-center rounded-full bg-rose-100 font-serif text-rose-800">{glyph}</span><div className="min-w-0 flex-1"><div className="h-2 w-24 max-w-full rounded-full bg-slate-300/80"/><div className="mt-1 h-1.5 w-16 rounded-full bg-slate-200"/></div><span className="text-[10px] text-rose-700">♡</span></div>
      <p className="mt-3 font-serif text-sm font-semibold text-slate-800">{feature.name}</p>
      {lines.map((line,index)=><div key={line} className="mt-2 flex items-center gap-2 rounded-lg bg-slate-50/90 px-2.5 py-2"><span className="text-xs text-rose-500">{index===0?"✧":"♡"}</span><span className="text-[10px] leading-4 text-slate-600">{line}</span></div>)}
      <div className="mt-3 flex gap-1.5"><span className="h-1.5 w-10 rounded-full bg-rose-300"/><span className="h-1.5 w-6 rounded-full bg-violet-200"/><span className="h-1.5 w-8 rounded-full bg-amber-200"/></div>
    </div>
    <span aria-hidden="true" className="pointer-events-none absolute -bottom-3 -right-1 rotate-12 font-serif text-5xl text-white/65">✧</span>
  </div>;
}

function FeatureDirectory() {
  const { userId } = useAuth();
  const onboarding = useQuery(onboardingContentQuery);
  const guide = onboarding.data ?? DEFAULT_ONBOARDING_CONTENT;
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<(typeof groups)[number]["name"]>("My profile");
  const [conversationApp, setConversationApp] = useState<"romantic" | "friendship">("romantic");
  const [conversationPosition, setConversationPosition] = useState({ chapter: 0, question: 0 });
  const visible = useMemo(() => features.filter((feature) =>
    feature.group === group && (feature.name + " " + feature.description).toLowerCase().includes(query.trim().toLowerCase())
  ), [group, query]);

  return <main className="mx-auto max-w-6xl space-y-6 px-3 py-6 md:px-8">
    <header className="rounded-[2rem] border border-rose-200/70 bg-gradient-to-br from-rose-50 via-background to-violet-50 p-6 md:p-9">
      <p className="font-hand text-lg text-rose-700">one little place for all the things between us</p>
      <h1 className="mt-2 font-serif text-4xl text-rose-950 md:text-5xl">Your little world ♡</h1>
      <div className="mt-4"><Link to="/people" className="inline-flex items-center gap-2 rounded-full border border-rose-300 bg-white/80 px-4 py-2 text-sm font-semibold text-rose-950">Discover people <ArrowUpRight size={14}/></Link></div>
      <p className="mt-3 max-w-2xl leading-7 text-slate-700">Everything belongs together here. Start with your profile, then explore conversations, shared activities, games and keepsakes. Your private details stay private unless you choose to share them.</p>
      {!userId && <div className="mt-5 flex flex-wrap gap-3"><Link to="/login" className="rounded-full bg-rose-800 px-5 py-3 text-sm font-semibold text-white">Create your profile / sign in ♡</Link><Link to="/romantic" search={{ ch: 0, q: 0 }} className="rounded-full border border-rose-300 bg-white/70 px-5 py-3 text-sm font-semibold text-rose-950">Explore conversations</Link></div>}
      {userId && <div className="mt-5 flex flex-wrap gap-2"><span className="rounded-full bg-white/80 px-3 py-2 text-sm">Your profile is the starting point</span><span className="rounded-full bg-white/80 px-3 py-2 text-sm">Private by default</span><span className="rounded-full bg-white/80 px-3 py-2 text-sm">Phone · iPad · desktop</span></div>}
    </header>
    <section className="space-y-4 rounded-3xl border border-violet-200/70 bg-gradient-to-br from-violet-50/80 via-card to-rose-50/70 p-5 md:p-7">
      <div><p className="font-hand text-lg text-violet-800">{guide.eyebrow}</p><h2 className="mt-1 font-serif text-2xl text-violet-950 md:text-3xl">{guide.title}</h2><p className="mt-2 max-w-3xl text-sm leading-7 text-slate-700">{guide.description}</p></div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {guide.steps.map((step,index)=>{const href=step.key==="profile"?(userId?"/keeps?tab=our-world&hub=profile":"/login"):step.key==="conversation"?"/romantic?ch=0&q=0":step.key==="connection"?(userId?"/keeps?tab=together":"/login"):step.key==="shared"?(userId?"/keeps?tab=our-world&hub=scrapbook":"/login"):"/play";return <article key={step.key} className="flex min-w-0 flex-col rounded-2xl border border-white/80 bg-white/75 p-3 shadow-sm"><span className="grid h-8 w-8 place-items-center rounded-full bg-violet-100 text-sm font-bold text-violet-900">{index+1}</span><h3 className="mt-3 font-semibold text-violet-950">{step.title}</h3><p className="mt-1 flex-1 text-xs leading-5 text-slate-700">{step.body}</p><a href={href} className="mt-3 inline-flex min-h-9 items-center text-xs font-bold text-rose-800 underline underline-offset-4">{userId||["conversation","play"].includes(step.key)?"Open this space":"Sign in to continue"} ↗</a></article>;})}
      </div>
    </section>
    <section className="rounded-2xl border bg-card p-4 md:p-5">
      {group !== "Conversations" && <label className="flex items-center gap-3 rounded-xl border bg-background px-3"><Search size={18} className="text-muted-foreground"/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find something…" className="min-h-12 w-full bg-transparent outline-none"/></label>}
      <div className="mt-4 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Your feature sections">
        {groups.map((item) => { const Icon = item.icon; return <button key={item.name} role="tab" aria-selected={group === item.name} onClick={() => setGroup(item.name)} className={`flex shrink-0 items-center gap-2 rounded-full border px-4 py-2.5 text-sm transition ${group === item.name ? "border-rose-400 bg-rose-100 text-rose-950" : "bg-background hover:bg-rose-50"}`}><Icon size={15}/>{item.name}</button>; })}
      </div>
    </section>
    <section className="feature-page min-w-0 space-y-3">
      <div><p className="font-hand text-rose-700">{groups.find(item => item.name === group)?.note}</p><h2 className="font-serif text-2xl">{group}</h2></div>
      {group === "Conversations" ? <div className="space-y-4 rounded-2xl border bg-card p-4 md:p-6">
        <div><p className="text-sm text-muted-foreground">Choose how you'd like to get to know someone. Both conversations stay inside this tab, and your place is remembered as you move through the questions.</p></div>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Conversation type">
          <button role="tab" aria-selected={conversationApp === "romantic"} onClick={() => { setConversationApp("romantic"); setConversationPosition({ chapter: 0, question: 0 }); }} className={`rounded-full border px-4 py-2 text-sm ${conversationApp === "romantic" ? "border-rose-400 bg-rose-100 text-rose-950" : "bg-background"}`}>♡ Maybe-more</button>
          <button role="tab" aria-selected={conversationApp === "friendship"} onClick={() => { setConversationApp("friendship"); setConversationPosition({ chapter: 0, question: 0 }); }} className={`rounded-full border px-4 py-2 text-sm ${conversationApp === "friendship" ? "border-rose-400 bg-rose-100 text-rose-950" : "bg-background"}`}>✿ Friends first</button>
        </div>
        <Conversation key={conversationApp} app={conversationApp} ch={conversationPosition.chapter} q={conversationPosition.question} onNavigate={(chapter, question) => setConversationPosition({ chapter, question })}/>
      </div> : <div className="grid gap-3 md:grid-cols-2">
        {visible.map((feature) => <article key={feature.name} className="group min-w-0 overflow-hidden rounded-2xl border border-rose-100/80 bg-card p-3 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-rose-200 hover:shadow-md sm:p-4">
          <FeaturePreview feature={feature}/>
          <h3 className="mt-4 font-serif text-lg font-semibold">{feature.name}</h3>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">{feature.description}</p>
          <div className="mt-4">
            {feature.publicTo ? <Link to={feature.publicTo} {...(feature.publicTo === "/romantic" || feature.publicTo === "/friendship" ? { search: { ch: 0, q: 0 } } : {})} className="inline-flex items-center gap-1 text-sm font-semibold text-rose-800 hover:underline">{feature.label} <ArrowUpRight size={14}/></Link>
              : userId ? <Link to="/keeps" search={{ tab: feature.tab || "our-world", hub: feature.hub }} className="inline-flex items-center gap-1 text-sm font-semibold text-rose-800 hover:underline">{feature.label} <ArrowUpRight size={14}/></Link>
              : <Link to="/login" className="inline-flex items-center gap-1 text-sm font-semibold text-rose-800 hover:underline"><LockKeyhole size={13}/> Sign in to use this <ArrowUpRight size={14}/></Link>}
          </div>
        </article>)}
      </div>}
      {group !== "Conversations" && !visible.length && <p className="rounded-2xl border bg-card p-8 text-center text-muted-foreground">Nothing matches that search yet. Try another little phrase. ♡</p>}
    </section>
    {userId && <div className="rounded-2xl border border-rose-200/70 bg-rose-50/60 p-4 text-sm leading-6 text-rose-950">A shared space becomes available after another person accepts your connection. Until then, your profile, private answers and personal keepsakes are still yours to use.</div>}
  </main>;
}
