/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { settingsQuery } from "@/lib/bank";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { ArrowUpRight, BookHeart, BookOpen, Compass, Gamepad2, Heart, MailOpen, MessageCircle, Sparkles, UserRound } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "The Little Things Between Us" },
      { name: "description", content: "Two little applications — romantic and friendship — told as a conversation, with replies written in advance." },
      { property: "og:title", content: "The Little Things Between Us" },
      { property: "og:description", content: "Two little applications told as a conversation, with replies written in advance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Porch,
});

function Porch() {
  const s = useQuery(settingsQuery);
  const { ready: authReady, userId } = useAuth();
  const copy = s.data?.site_copy;
  const c = (key: keyof NonNullable<typeof copy>, fallback: string) => copy?.[key] || fallback;
  const sectionOrder = s.data?.studio_design?.sectionOrder ?? ["eyebrow", "hero", "intro", "paths", "disclaimer", "jar", "closing"];
  const hiddenSections = s.data?.studio_design?.hiddenSections ?? [];
  if (authReady && userId) return <HomeDashboard userId={userId} />;
  const order = (id: string) => Math.max(0, sectionOrder.indexOf(id));
  return (
    <div className="front-porch" data-studio-id="porch-root">
      {(!authReady || !userId) && <div className="porch-preview-action"><span>Want to look around first?</span><Link to="/features"><span aria-hidden="true">✧</span> Explore the real features and spaces <span aria-hidden="true">↗</span></Link></div>}
      {authReady && !userId && <div className="porch-account-action">
        <span>Already have a little place here?</span>
        <Link to="/login">Sign in to save your answers <span aria-hidden="true">♡</span></Link>
      </div>}
      <div data-studio-id="porch-eyebrow" className="porch-eyebrow" data-porch-section="eyebrow" style={{order:order("eyebrow")}} hidden={hiddenSections.includes("eyebrow")}><span>✧</span> {c("eyebrow", "A little place to get to know one another")} <span>✧</span></div>
      <section data-studio-id="porch-hero" className="porch-hero" data-porch-section="hero" style={{order:order("hero")}} hidden={hiddenSections.includes("hero")}>
        <div className="porch-hero-ornament ornament-left" aria-hidden="true">❀</div>
        <div className="porch-hero-ornament ornament-right" aria-hidden="true">✧</div>
        <div className="porch-stamp"><span>OPEN</span><b>♡</b><small>WITH CARE</small></div>
        <div className="porch-hero-copy">
          <span className="porch-script">{c("heroScript", "a note before we begin")}</span>
          <h1 data-studio-id="porch-hero-title">{c("heroTitle", "Well, hello there.")}<br /><em>{c("heroEmphasis", "I'm glad you found me.")}</em></h1>
          <p>{c("heroDescription", "This is a small collection of conversations, questions, and the little things that make a person a person. Nothing here needs a perfect answer. I would much rather hear the long version.")}</p>
          <div className="porch-hero-actions"><Link to="/romantic" search={{ ch: 0, q: 0 }}>Follow the maybe-more letter <span>↗</span></Link><Link to="/friendship" search={{ ch: 0, q: 0 }}>Or begin as friends <span>↗</span></Link></div>
        </div>
        <div className="porch-letter-edge" aria-hidden="true"><span>{c("recipient", "to whoever is reading this")}</span><b>{c("letterSignoff", "with a little curiosity,")}</b><i>and an open heart ♡</i></div>
      </section>

      <section data-studio-id="porch-intro-strip" className="porch-intro-strip" data-porch-section="intro" style={{order:order("intro")}} hidden={hiddenSections.includes("intro")}>
        <div><span className="strip-icon"><MailOpen size={19} /></span><div><b>{c("stripOneTitle", "Not a test. Not an interview.")}</b><small>{c("stripOneBody", "Just a conversation that happens to have chapters.")}</small></div></div>
        <span className="strip-divider">✦</span>
        <div><span className="strip-icon"><BookOpen size={19} /></span><div><b>{c("stripTwoTitle", "One question at a time.")}</b><small>{c("stripTwoBody", "Your answers are yours; my replies are already written.")}</small></div></div>
        <span className="strip-divider">✦</span>
        <div><span className="strip-icon"><Heart size={19} /></span><div><b>{c("stripThreeTitle", "Take your time.")}</b><small>{c("stripThreeBody", "Come back whenever you like. Rambling is encouraged.")}</small></div></div>
      </section>

      <section data-studio-id="porch-paths" className="porch-paths" aria-labelledby="paths-heading" data-porch-section="paths" style={{order:order("paths")}} hidden={hiddenSections.includes("paths")}>
        <div className="porch-section-heading"><span>{c("pathsEyebrow", "CHOOSE YOUR LITTLE ADVENTURE")}</span><h2 id="paths-heading">{c("pathsTitle", "There are two letters waiting.")}</h2><p>{c("pathsDescription", "Pick the one that feels right. You can always come back for the other.")}</p></div>
        <div className="porch-path-grid">
          <article className="path-letter path-romance">
            <div className="path-ribbon">{c("romanticTag", "for a possible crush")}</div><div className="path-icon">♡</div>
            <span className="path-number">LETTER NO. 01</span><h3>{s.data?.apps?.romantic?.title ?? "The Maybe-More File"}</h3>
            <p>{c("romanticDescription", "Attraction, affection, the ex files, values, the future, and all the tiny things that make two people click. Yes, there are quite a few questions. I got carried away.")}</p>
            <Link to="/romantic" search={{ ch: 0, q: 0 }}>Open the romantic application <span>→</span></Link>
            <span className="path-flower">❀</span>
          </article>
          <article className="path-letter path-friendship">
            <div className="path-ribbon">{c("friendshipTag", "for a potential pal")}</div><div className="path-icon">✿</div>
            <span className="path-number">LETTER NO. 02</span><h3>{s.data?.apps?.friendship?.title ?? "The Friend-Shaped File"}</h3>
            <p>{c("friendshipDescription", "Your particular brand of chaos, how you show up for people, your social battery, your history, and what makes a friendship feel safe and lovely.")}</p>
            <Link to="/friendship" search={{ ch: 0, q: 0 }}>Open the friendship application <span>→</span></Link>
            <span className="path-flower">✾</span>
          </article>
        </div>
      </section>

      <section data-studio-id="porch-disclaimer" className="keeper-disclaimer" data-porch-section="disclaimer" style={{order:order("disclaimer")}} hidden={hiddenSections.includes("disclaimer")}>
        <div className="disclaimer-tape">{c("disclaimerEyebrow", "A VERY IMPORTANT NOTICE FROM THE KEEPER")}</div>
        <div className="disclaimer-topline"><span>PLEASE READ BEFORE PROCEEDING</span><span>✦ ✧ ✦</span></div>
        <h2 data-studio-id="porch-disclaimer-title">{c("disclaimerTitle", "I went through hell and back answering all these damn questions.")}</h2>
        <p className="disclaimer-aside">{c("disclaimerAside", "And yes, I answered every single one myself. Every chapter. Every nosy little follow-up. All of it. LMAOOO.")}</p>
        <div className="disclaimer-body">{s.data?.disclaimer ?? "I'm asking you to be thoughtful and honest, but please remember that this is meant to be enjoyable. You can take breaks, skip anything you don't want to answer, and return whenever you're ready."}</div>
        <span className="disclaimer-signoff">{c("disclaimerSignoff", "Thank you for appreciating the sheer labor of this ridiculous undertaking. ♡")}</span>
      </section>

      <section data-studio-id="porch-question-jar" className="porch-question-jar" data-porch-section="jar" style={{order:order("jar")}} hidden={hiddenSections.includes("jar")}>
        <div className="jar-doodle" aria-hidden="true">✧</div><div><span>{c("jarEyebrow", "A LITTLE SIDE QUEST")}</span><h2>{c("jarTitle", "Not ready for a whole application?")}</h2><p>{c("jarDescription", "Pull a question from the jar. Something thoughtful, silly, nosy, or unexpectedly revealing might come out.")}</p></div><div className="flex flex-wrap gap-3"><Link to="/jar"><Sparkles size={16} /> Pick from the question jar</Link><Link to="/bonus-game"><Sparkles size={16} /> Play the Bonus Game</Link></div>
      </section>
      <p data-studio-id="porch-closing-quote" className="porch-last-line" data-porch-section="closing" style={{order:order("closing")}} hidden={hiddenSections.includes("closing")}>“{c("finalQuote", "The point isn't to give the perfect answer. It's to give me something real to respond to.")}”</p>
    </div>
  );
}


function HomeDashboard({ userId }: { userId: string }) {
  const profile = useQuery({
    queryKey: ["lt-hub-profile", userId],
    queryFn: async () => { const { data, error } = await (supabase as any).rpc("get_little_things_profile", { p_user_id: userId }); if (error) throw error; return data?.[0] ?? null; },
    staleTime: 0,
  });
  const activity = useQuery({
    queryKey: ["home-recent-answers", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("answers").select("id,question_id,answer,updated_at,status").eq("user_id", userId).order("updated_at", { ascending: false }).limit(8);
      if (error) throw error;
      const ids = [...new Set((data ?? []).map(item => item.question_id))];
      const { data: questions, error: qError } = ids.length ? await supabase.from("questions").select("id,text").in("id", ids) : { data: [], error: null };
      if (qError) throw qError;
      const labels = new Map((questions ?? []).map(item => [item.id, item.text]));
      return (data ?? []).map(item => ({ ...item, question: labels.get(item.question_id) ?? "A little question" }));
    },
  });
  const counts = useQuery({
    queryKey: ["home-answer-counts", userId],
    queryFn: async () => { const { data, error } = await supabase.from("answers").select("id,status").eq("user_id", userId); if (error) throw error; return { answered: (data ?? []).filter(x => x.status === "answered").length, skipped: (data ?? []).filter(x => x.status === "skipped").length }; },
    staleTime: 0,
  });
  const person = profile.data?.profile ?? {};
  const displayName = person.displayName || person.preferredName || person.name || "there";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const completionFields = ["displayName","bio","pronouns","interests","photoURL"];
  const completion = completionFields.filter(key => String(person[key] ?? "").trim()).length;
  const total = counts.data?.answered ?? 0;
  const shortcuts = [
    { title: "Private messages", note: "Open your connected inbox", href: "/messages", icon: MailOpen, tone: "rose" },
    { title: "Romantic questions", note: "Continue the maybe-more conversation", href: "/romantic", icon: Heart, tone: "rose" },
    { title: "Friendship questions", note: "Pick up the friends-first conversation", href: "/friendship", icon: MessageCircle, tone: "sage" },
    { title: "Together", note: "Open your shared world", href: "/keeps?tab=our-world&hub=scrapbook", icon: BookHeart, tone: "gold" },
    { title: "Play", note: "Start a little side quest", href: "/play", icon: Gamepad2, tone: "violet" },
    { title: "Discover", note: "Explore features and people", href: "/features", icon: Compass, tone: "sage" },
  ];
  return <main className="mx-auto max-w-7xl space-y-6 px-3 py-4 md:px-7 md:py-7">
    <section className="overflow-hidden rounded-[2rem] border border-rose-200/70 bg-gradient-to-br from-rose-50 via-card to-violet-50 p-6 shadow-sm md:p-9">
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div><p className="font-hand text-lg text-rose-700">{greeting}, {displayName} ♡</p><h1 className="mt-2 font-serif text-4xl text-rose-950 md:text-5xl">Your little world.</h1><p className="mt-3 max-w-2xl text-sm leading-7 text-slate-700 md:text-base">A home for the conversations you're having, the things you're saving, and the little moments that make this place yours.</p></div>
        <Link to="/keeps" search={{tab:"our-world",hub:"profile"}} className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-white/80 px-4 py-2.5 text-sm font-semibold text-rose-950"><UserRound size={16}/> Your profile <ArrowUpRight size={14}/></Link>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3"><div className="rounded-2xl border border-rose-100 bg-white/75 p-4"><b className="block text-2xl text-rose-900">{counts.isSuccess ? total : "—"}</b><span className="text-xs text-slate-600">Answers saved</span></div><div className="rounded-2xl border border-rose-100 bg-white/75 p-4"><b className="block text-2xl text-rose-900">{counts.isSuccess ? counts.data.skipped : "—"}</b><span className="text-xs text-slate-600">Questions to revisit</span></div><div className="col-span-2 rounded-2xl border border-rose-100 bg-white/75 p-4 sm:col-span-1"><div className="flex items-center justify-between"><b className="text-2xl text-rose-900">{profile.isSuccess ? `${completion}/5` : "—/5"}</b><span className="text-xs text-slate-600">Profile details</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-rose-100"><div className="h-full rounded-full bg-rose-500" style={{width:(profile.isSuccess ? completion/5*100 : 0)+"%"}}/></div></div></div>
    </section>
    <section className="space-y-3"><div className="flex items-end justify-between"><div><p className="eyebrow">YOUR LITTLE SPACES</p><h2 className="mt-1 text-2xl">Jump back in</h2></div><Link to="/features" className="text-sm font-semibold text-rose-800">All features ↗</Link></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{shortcuts.map(item=>{const Icon=item.icon;return <a key={item.title} href={item.href} className="group flex min-h-32 items-start justify-between rounded-2xl border bg-card/90 p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"><div><span className="mb-3 grid h-10 w-10 place-items-center rounded-xl bg-secondary text-primary"><Icon size={19}/></span><b className="block text-base">{item.title}</b><span className="mt-1 block text-xs text-muted-foreground">{item.note}</span></div><ArrowUpRight size={17} className="text-muted-foreground transition group-hover:-translate-y-1 group-hover:translate-x-1"/></a>;})}</div></section>
    <section className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(260px,.65fr)]">
      <article className="rounded-2xl border bg-card/90 p-5 md:p-6"><div className="flex items-center justify-between gap-3"><div><p className="eyebrow">A LITTLE ACTIVITY FEED</p><h2 className="mt-1 text-2xl">Recently, you said…</h2></div><Heart className="text-rose-400" size={20}/></div>
        {activity.isLoading ? <p className="mt-5 text-sm text-muted-foreground">Gathering your recent answers…</p> : activity.data?.length ? <div className="mt-4 space-y-3">{activity.data.slice(0,6).map(item=><div key={item.id} className="rounded-xl bg-secondary/55 p-3"><div className="flex items-center justify-between gap-3"><b className="text-sm">{item.question}</b><span className="shrink-0 text-[10px] text-muted-foreground">{new Date(item.updated_at).toLocaleDateString()}</span></div><p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm leading-6 text-foreground/85">{item.answer || (item.status==="skipped"?"You saved this to revisit later.":"")}</p></div>)}</div> : <div className="mt-5 rounded-xl bg-secondary/50 p-5 text-center"><p className="font-serif text-lg">Your story starts with one little answer.</p><p className="mt-1 text-sm text-muted-foreground">Choose a conversation and add the first page to your feed.</p><Link to="/romantic" search={{ch:0,q:0}} className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-rose-800">Start a conversation <ArrowUpRight size={14}/></Link></div>}
      </article>
      <aside className="space-y-4"><article className="rounded-2xl border border-amber-200/70 bg-gradient-to-br from-amber-50/90 to-card p-5"><p className="eyebrow">A SMALL REMINDER</p><h3 className="mt-2 text-xl">You don't have to do everything today.</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">This place will keep your progress. Wander, answer one question, save a memory, or simply come back another time.</p></article><article className="rounded-2xl border bg-card p-5"><p className="eyebrow">MAKE IT YOURS</p><h3 className="mt-2 text-xl">Your profile is your control room.</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">Choose your colours, arrange your navigation, decide what is public, and keep the rest just for you.</p><Link to="/keeps" search={{tab:"our-world",hub:"profile"}} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-rose-800">Personalize your space <ArrowUpRight size={14}/></Link></article></aside>
    </section>
  </main>;
}
