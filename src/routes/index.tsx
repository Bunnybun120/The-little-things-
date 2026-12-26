/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { settingsQuery } from "@/lib/bank";
import { useAuth } from "@/lib/auth";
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
  const order = (id: string) => Math.max(0, sectionOrder.indexOf(id));
  if (authReady && userId) return <SignedInHome userId={userId} />;
  return (
    <div className="front-porch" data-studio-id="porch-root">
      {<div className="porch-preview-action"><span>Want to look around first?</span><Link to="/features"><span aria-hidden="true">✧</span> Explore the real features and spaces <span aria-hidden="true">↗</span></Link></div>}
      {authReady && <div className="porch-account-action">
        {userId ? <><span>Your little place is saved.</span><Link to="/keeps" search={{tab:"our-world",hub:"profile"}}>Visit your profile <span aria-hidden="true">♡</span></Link></> : <><span>Already have a little place here?</span><Link to="/login">Sign in to save your answers <span aria-hidden="true">♡</span></Link></>}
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



function SignedInHome({ userId }: { userId: string }) {
  const profile = useQuery({
    queryKey: ["lt-hub-profile", userId],
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc("get_little_things_profile", { p_user_id: userId });
      if (error) throw error;
      return data?.[0] ?? null;
    },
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
    queryFn: async () => {
      const { data, error } = await supabase.from("answers").select("id,status").eq("user_id", userId);
      if (error) throw error;
      return { answered: (data ?? []).filter(item => item.status === "answered").length, skipped: (data ?? []).filter(item => item.status === "skipped").length };
    },
    staleTime: 0,
  });
  const person = profile.data?.profile ?? {};
  const displayName = person.displayName || person.preferredName || person.name || "there";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const completionFields = ["displayName", "bio", "pronouns", "interests", "photoURL"];
  const completion = completionFields.filter(key => String(person[key] ?? "").trim()).length;
  const total = counts.data?.answered ?? 0;
  const directories = [
    { title: "Your profile & identity", eyebrow: "START WITH YOURSELF", note: "Your profile, personality answers, preferences, boundaries and privacy controls.", icon: UserRound, href: "/keeps?tab=our-world&hub=profile", detail: "Profile · Personality · Preferences · Privacy" },
    { title: "Together rooms", eyebrow: "A SHARED LITTLE WORLD", note: "Your connection, daily questions, scrapbook, calendar, bedroom and shared activities.", icon: Heart, href: "/keeps?tab=our-world&hub=scrapbook", detail: "Connection · Daily question · Scrapbook · Calendar" },
    { title: "Keepsake directory", eyebrow: "THINGS WORTH KEEPING", note: "Open the Vault, Then & Now, memory map, compatibility, reactions and your little ending.", icon: BookHeart, href: "/keeps?tab=vault", detail: "Vault · Memories · Reactions · Compatibility" },
    { title: "Letters & secrets", eyebrow: "SOMETHING JUST BETWEEN", note: "Write future letters, keep secrets, leave surprises and collect kind words.", icon: MailOpen, href: "/keeps?tab=letters", detail: "Letters · Little secrets · Surprises · Notifications" },
    { title: "Games & conversations", eyebrow: "A LITTLE PLAYFUL MISCHIEF", note: "Continue either questionnaire, draw from the jar or start a game together.", icon: Gamepad2, href: "/play", detail: "Maybe-more · Friends first · Question jar · Bonus Game" },
    { title: "Discover & directory", eyebrow: "FIND YOUR WAY AROUND", note: "Browse the public feature directory and discover people who chose to be visible.", icon: Compass, href: "/features", detail: "Explore features · Public profiles · Search" },
  ];
  const studioRooms = [
    { title: "Studio overview", note: "Your creative workbench and room directory.", href: "/studio?room=overview" },
    { title: "Page architect", note: "Arrange and preview the visitor-facing pages.", href: "/studio?room=page" },
    { title: "Design & decorations", note: "Themes, typography, colours, media and animation rooms.", href: "/studio?room=design" },
    { title: "Content & archive", note: "Questions, replies, chapters and recovered answers.", href: "/studio?room=archive" },
  ];
  return <main className="front-porch signed-in-porch mx-auto w-full max-w-7xl space-y-6 px-3 py-4 md:px-7 md:py-7">
    <div className="porch-preview-action"><span>Welcome back to your little place.</span><Link to="/features"><span aria-hidden="true">✧</span> Explore the real features and spaces <span aria-hidden="true">↗</span></Link></div>
    <div className="porch-account-action"><span>Your account is tucked in safely.</span><Link to="/keeps" search={{ tab: "our-world", hub: "profile" }}>Open your profile <span aria-hidden="true">♡</span></Link></div>

    <section className="relative overflow-hidden rounded-[2rem] border border-rose-200/70 bg-gradient-to-br from-rose-50 via-background to-violet-50 p-6 shadow-sm md:p-9">
      <span aria-hidden="true" className="pointer-events-none absolute -right-2 -top-5 font-serif text-8xl text-rose-200/60">✧</span>
      <span aria-hidden="true" className="pointer-events-none absolute bottom-2 right-10 font-serif text-5xl text-violet-200/70">❀</span>
      <div className="relative flex flex-wrap items-start justify-between gap-5">
        <div className="max-w-3xl"><p className="font-hand text-lg text-rose-700">{greeting}, {displayName} ♡</p><h1 className="mt-2 font-serif text-4xl text-rose-950 md:text-5xl">Your little world.</h1><p className="mt-3 max-w-2xl text-sm leading-7 text-slate-700 md:text-base">A home for the conversations you're having, the rooms you're making your own, and the little moments you decide to keep. Pick up wherever you left off.</p></div>
        <Link to="/keeps" search={{ tab: "our-world", hub: "profile" }} className="inline-flex items-center gap-2 rounded-full border border-rose-200 bg-white/85 px-4 py-2.5 text-sm font-semibold text-rose-950 shadow-sm"><UserRound size={16}/> Your profile <ArrowUpRight size={14}/></Link>
      </div>
      <div className="relative mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-rose-100 bg-white/80 p-4"><b className="block text-2xl text-rose-900">{counts.isSuccess ? total : "—"}</b><span className="text-xs text-slate-600">Answers saved</span></div>
        <div className="rounded-2xl border border-rose-100 bg-white/80 p-4"><b className="block text-2xl text-rose-900">{counts.isSuccess ? counts.data.skipped : "—"}</b><span className="text-xs text-slate-600">Questions to revisit</span></div>
        <div className="col-span-2 rounded-2xl border border-rose-100 bg-white/80 p-4 sm:col-span-1"><div className="flex items-center justify-between"><b className="text-2xl text-rose-900">{profile.isSuccess ? `${completion}/5` : "—/5"}</b><span className="text-xs text-slate-600">Profile details</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-rose-100"><div className="h-full rounded-full bg-rose-500 transition-all" style={{ width: (profile.isSuccess ? completion / 5 * 100 : 0) + "%" }}/></div></div>
      </div>
    </section>

    <section className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2"><div><p className="font-hand text-lg text-rose-700">your little spaces</p><h2 className="font-serif text-2xl text-rose-950 md:text-3xl">Room directory</h2><p className="mt-1 text-sm text-slate-600">Your signed-in spaces, gathered in one place.</p></div><Link to="/features" className="text-sm font-semibold text-rose-800 hover:underline">Full feature directory ↗</Link></div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {directories.map((item, index) => { const Icon = item.icon; return <Link key={item.title} to={item.href.split("?")[0] as "/keeps" | "/play" | "/features"} search={item.href.startsWith("/keeps") ? (item.href.includes("vault") ? { tab: "vault" } : item.href.includes("letters") ? { tab: "letters" } : { tab: "our-world", hub: item.href.includes("profile") ? "profile" : "scrapbook" }) : undefined as never} className="group relative flex min-h-44 flex-col overflow-hidden rounded-2xl border border-rose-100/90 bg-gradient-to-br from-card via-card to-rose-50/70 p-5 shadow-sm transition hover:-translate-y-1 hover:border-rose-200 hover:shadow-md">
          <div className="flex items-start justify-between gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl border border-rose-100 bg-white/85 text-rose-800"><Icon size={20}/></span><span className="font-serif text-xl text-rose-300">{["♡","✧","❀","✉","✿","⌖"][index]}</span></div>
          <p className="mt-3 text-[9px] font-bold tracking-[.16em] text-rose-700">{item.eyebrow}</p><h3 className="mt-1 font-serif text-xl text-rose-950">{item.title}</h3><p className="mt-2 flex-1 text-xs leading-5 text-slate-600">{item.note}</p><p className="mt-3 border-t border-rose-100 pt-2 text-[9px] leading-4 text-rose-800/80">{item.detail}</p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-rose-800">Enter this directory <ArrowUpRight size={13}/></span>
        </Link>; })}
      </div>
    </section>

    <section className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(260px,.65fr)]">
      <article className="rounded-[1.75rem] border border-rose-100 bg-card/90 p-5 shadow-sm md:p-6"><div className="flex items-center justify-between gap-3"><div><p className="font-hand text-lg text-rose-700">a little activity feed</p><h2 className="font-serif text-2xl text-rose-950">Recently, you said…</h2></div><Heart className="text-rose-400" size={20}/></div>
        {activity.isLoading ? <p className="mt-5 text-sm text-muted-foreground">Gathering your recent answers…</p> : activity.data?.length ? <div className="mt-4 space-y-3">{activity.data.slice(0, 6).map(item => <div key={item.id} className="rounded-xl border border-rose-100/70 bg-rose-50/50 p-3"><div className="flex items-center justify-between gap-3"><b className="text-sm text-slate-800">{item.question}</b><span className="shrink-0 text-[10px] text-muted-foreground">{new Date(item.updated_at).toLocaleDateString()}</span></div><p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm leading-6 text-foreground/85">{item.answer || (item.status === "skipped" ? "You saved this to revisit later." : "")}</p></div>)}</div> : <div className="mt-5 rounded-xl bg-rose-50/70 p-5 text-center"><p className="font-serif text-lg text-rose-950">Your story starts with one little answer.</p><p className="mt-1 text-sm text-muted-foreground">Choose a conversation and add the first page to your feed.</p><Link to="/romantic" search={{ ch: 0, q: 0 }} className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-rose-800">Start a conversation <ArrowUpRight size={14}/></Link></div>}
      </article>
      <aside className="space-y-4"><article className="rounded-[1.5rem] border border-amber-200/70 bg-gradient-to-br from-amber-50/90 to-card p-5"><p className="font-hand text-lg text-amber-800">a small reminder</p><h3 className="mt-2 font-serif text-xl text-amber-950">You don't have to do everything today.</h3><p className="mt-2 text-sm leading-6 text-slate-600">This place will keep your progress. Wander, answer one question, save a memory, or simply come back another time.</p></article>
        <article className="rounded-[1.5rem] border border-violet-200/70 bg-gradient-to-br from-violet-50/80 to-card p-5"><p className="font-hand text-lg text-violet-800">for the keeper</p><h3 className="mt-2 font-serif text-xl text-violet-950">Your creative rooms.</h3><p className="mt-2 text-sm leading-6 text-slate-600">The page architect, design rooms, archive and content workbench stay together in your private studio.</p><div className="mt-3 grid gap-2">{studioRooms.map(room => <Link key={room.title} to={room.href.split("?")[0] as "/studio"} search={{ room: room.href.split("=")[1] ?? "overview" }} className="rounded-xl border border-violet-100 bg-white/80 p-3 hover:border-violet-300"><b className="block text-xs text-violet-950">{room.title} ↗</b><span className="mt-1 block text-[10px] leading-4 text-slate-600">{room.note}</span></Link>)}</div><Link to="/studio" search={{ room: "overview" }} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-violet-900">Open Creative Studio <ArrowUpRight size={14}/></Link></article>
      </aside>
    </section>
    <p className="porch-last-line">“The point isn't to give the perfect answer. It's to give me something real to respond to.”</p>
  </main>;
}
