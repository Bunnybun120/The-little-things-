/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { settingsQuery } from "@/lib/bank";
import { useAuth } from "@/lib/auth";
import { BookHeart, BookOpen, Compass, Gamepad2, Heart, MailOpen, MessageCircle, Sparkles, UserRound } from "lucide-react";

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
  const forceLoggedOutPreview = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("studioPreview") === "logged-out";
  if (authReady && userId && !forceLoggedOutPreview) return <SignedInHome userId={userId} studioDesign={s.data?.studio_design ? { ...(s.data.studio_design.signedInSectionOrder ? { signedInSectionOrder: s.data.studio_design.signedInSectionOrder } : {}), ...(s.data.studio_design.signedInHiddenSections ? { signedInHiddenSections: s.data.studio_design.signedInHiddenSections } : {}) } : null} />;
  return (
    <div className="front-porch" data-studio-id="porch-root">
      {<div className="porch-preview-action"><span>Want to look around first?</span><Link to="/features"><span aria-hidden="true">✧</span> Explore the real features and spaces <span aria-hidden="true">↗︎</span></Link></div>}
      {authReady && <div className="porch-account-action">
        {userId && !forceLoggedOutPreview ? <><span>Your little place is saved.</span><Link to="/keeps" search={{tab:"our-world",hub:"profile"}}>Visit your profile <span aria-hidden="true">♡</span></Link></> : <><span>Already have a little place here?</span><Link to="/login">Sign in to save your answers <span aria-hidden="true">♡</span></Link></>}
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
          <div className="porch-hero-actions"><Link to="/romantic" search={{ ch: 0, q: 0 }}>Follow the maybe-more letter <span>↗︎</span></Link><Link to="/friendship" search={{ ch: 0, q: 0 }}>Or begin as friends <span>↗︎</span></Link></div>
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



function SignedInHome({ userId, studioDesign }: { userId: string; studioDesign?: { signedInSectionOrder?: string[]; signedInHiddenSections?: string[] } | null }) {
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
  const signedInSections = ["welcome", "stats", "directories", "activity", "reminder", "keeper", "closing"];
  const signedInOrder = studioDesign?.signedInSectionOrder ?? signedInSections;
  const signedInHidden = studioDesign?.signedInHiddenSections ?? [];
  const sectionOrder = (id: string) => Math.max(0, signedInOrder.indexOf(id) < 0 ? signedInSections.indexOf(id) : signedInOrder.indexOf(id));
  const sectionHidden = (id: string) => signedInHidden.includes(id);
  const displayName = person.displayName || person.preferredName || person.name || "there";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const completionFields = ["displayName", "bio", "pronouns", "interests", "photoURL"];
  const completion = completionFields.filter(key => String(person[key] ?? "").trim()).length;
  const total = counts.data?.answered ?? 0;
  const directories = [
    { title: "Your profile & identity", eyebrow: "START WITH YOURSELF", note: "Your profile, personality answers, preferences, boundaries and privacy controls.", icon: UserRound, href: "/keeps?tab=our-world&hub=profile", detail: "Profile · Personality · Preferences · Privacy", mark: "♡", ribbon: "your introduction" },
    { title: "Together rooms", eyebrow: "A SHARED LITTLE WORLD", note: "Your connection, daily questions, scrapbook, calendar, bedroom and shared activities.", icon: Heart, href: "/keeps?tab=our-world&hub=scrapbook", detail: "Connection · Daily question · Scrapbook · Calendar", mark: "✧", ribbon: "made for two" },
    { title: "Keepsake directory", eyebrow: "THINGS WORTH KEEPING", note: "Open the Vault, Then & Now, memory map, compatibility, reactions and your little ending.", icon: BookHeart, href: "/keeps?tab=vault", detail: "Vault · Memories · Reactions · Compatibility", mark: "❀", ribbon: "little treasures" },
    { title: "Letters & secrets", eyebrow: "SOMETHING JUST BETWEEN", note: "Write future letters, keep secrets, leave surprises and collect kind words.", icon: MailOpen, href: "/keeps?tab=letters", detail: "Letters · Little secrets · Surprises · Notifications", mark: "✉", ribbon: "sealed with care" },
    { title: "Games & conversations", eyebrow: "A LITTLE PLAYFUL MISCHIEF", note: "Continue either questionnaire, draw from the jar or start a game together.", icon: Gamepad2, href: "/play", detail: "Maybe-more · Friends first · Question jar · Bonus Game", mark: "✿", ribbon: "come play" },
    { title: "Discover", eyebrow: "FIND YOUR WAY AROUND", note: "Discover people who have chosen to make their profiles public.", icon: Compass, href: "/discover", detail: "Public profiles · Search people", mark: "⌖", ribbon: "look around" },
  ];
  const studioRooms = [
    { title: "Studio overview", note: "Your creative workbench and room directory.", href: "/studio?room=overview" },
    { title: "Page architect", note: "Arrange and preview the visitor-facing pages.", href: "/studio?room=page" },
    { title: "Design & decorations", note: "Themes, typography, colours, media and animation rooms.", href: "/studio?room=design" },
    { title: "Content & archive", note: "Questions, replies, chapters and recovered answers.", href: "/studio?room=archive" },
  ];
  return <main className="front-porch signed-in-porch signed-in-letter-home mx-auto w-full max-w-7xl space-y-6 px-3 py-4 md:px-7 md:py-7">
    <div className="porch-preview-action"><span>Welcome back to your little place.</span><Link to="/features"><span aria-hidden="true">✧</span> Explore the real features and spaces <span aria-hidden="true">↗︎</span></Link></div>
    <div className="porch-account-action"><span>Your account is tucked in safely.</span><Link to="/keeps" search={{ tab: "our-world", hub: "profile" }}>Open your profile <span aria-hidden="true">♡</span></Link></div>

    <section className="signed-in-welcome" data-studio-id="signed-home-welcome" data-porch-section="welcome" style={{ order: sectionOrder("welcome") }} hidden={sectionHidden("welcome")}>
      <span className="signed-in-welcome-ornament signed-in-ornament-left" aria-hidden="true">❀</span>
      <span className="signed-in-welcome-ornament signed-in-ornament-right" aria-hidden="true">✧</span>
      <div className="signed-in-postmark" aria-hidden="true"><span>YOUR</span><b>♡</b><small>LITTLE PLACE</small></div>
      <div className="signed-in-welcome-copy">
        <span className="porch-script" data-studio-id="signed-home-greeting">{greeting}, {displayName} ♡</span>
        <h1 data-studio-id="signed-home-welcome-title">Your little world.</h1>
        <p data-studio-id="signed-home-welcome-copy">A home for the conversations you're having, the rooms you're making your own, and the little moments you decide to keep. Pick up wherever you left off.</p>
        <div className="signed-in-welcome-actions">
          <Link to="/keeps" search={{ tab: "our-world", hub: "profile" }}>Visit your profile <span>↗︎</span></Link>
          <Link to="/play">Continue a conversation <span>♡</span></Link>
        </div>
      </div>
      <div className="signed-in-letter-edge"><span>A NOTE TO YOURSELF</span><b>Take your time.</b><i>There is room for all the little things ♡</i></div>
    </section>

    <section className="porch-intro-strip signed-in-stat-strip" aria-label="Your account at a glance" data-studio-id="signed-home-stats" data-porch-section="stats" style={{ order: sectionOrder("stats") }} hidden={sectionHidden("stats")}>
      <div><span className="strip-icon"><BookOpen size={18}/></span><div><b>{counts.isSuccess ? total : "—"} answers saved</b><small>Your conversations, kept safely.</small></div></div>
      <span className="strip-divider">✦</span>
      <div><span className="strip-icon"><Heart size={18}/></span><div><b>{counts.isSuccess ? counts.data.skipped : "—"} to revisit</b><small>Little questions you can return to.</small></div></div>
      <span className="strip-divider">✦</span>
      <div><span className="strip-icon"><UserRound size={18}/></span><div><b>{profile.isSuccess ? completion + "/5" : "—/5"} profile details</b><small>Your introduction is taking shape.</small></div></div>
    </section>

    <section className="signed-in-directory-section" data-studio-id="signed-home-directories" data-porch-section="directories" style={{ order: sectionOrder("directories") }} hidden={sectionHidden("directories")}>
      <div className="porch-section-heading"><span data-studio-id="signed-home-directory-eyebrow">YOUR LITTLE SPACES</span><h2 data-studio-id="signed-home-directory-heading">A directory of places to wander.</h2><p data-studio-id="signed-home-directory-description">Each door leads somewhere different. Come and go as you please.</p></div>
      <div className="signed-in-room-grid">
        {directories.map((item, index) => { const Icon = item.icon; return <article key={item.title} className={`path-letter signed-in-room-card ${index % 2 ? "signed-in-room-card-soft" : ""}`}>
          <div className="path-ribbon">{item.ribbon}</div>
          <div className="path-icon"><Icon size={21}/></div>
          <span className="path-number">{item.eyebrow}</span>
          <h3 data-studio-id={`signed-home-directory-title-${index + 1}`}>{item.title}</h3>
          <p data-studio-id={`signed-home-directory-description-${index + 1}`}>{item.note}</p>
          <div className="signed-in-room-detail">{item.detail}</div>
          <a href={item.href} className="signed-in-small-button signed-in-home-action" data-studio-id={`signed-home-directory-action-${index + 1}`}>Open this little room</a>
          <span className="path-flower" aria-hidden="true">{item.mark}</span>
        </article>; })}
      </div>
    </section>

    <section className="signed-in-lower-grid" data-studio-id="signed-home-lower-grid" data-porch-section="activity" style={{ order: sectionOrder("activity") }} hidden={sectionHidden("activity")}>
      <article className="signed-in-paper-panel signed-in-activity" data-studio-id="signed-home-activity">
        <div className="signed-in-panel-heading"><div><span className="porch-script" data-studio-id="signed-home-activity-eyebrow">a little activity feed</span><h2 data-studio-id="signed-home-activity-heading">Recently, you said…</h2><p data-studio-id="signed-home-activity-description">Small pieces of your story, gathered in one place.</p></div><span className="signed-in-panel-seal">♡</span></div>
        {activity.isLoading ? <p className="signed-in-empty-note">Gathering your recent answers…</p> : activity.data?.length ? <div className="signed-in-activity-list">{activity.data.slice(0, 6).map(item => <div key={item.id} className="signed-in-activity-note"><div><b>{item.question}</b><time>{new Date(item.updated_at).toLocaleDateString()}</time></div><p>{item.answer || (item.status === "skipped" ? "You saved this to revisit later." : "")}</p></div>)}</div> : <div className="signed-in-empty-note"><b>Your story starts with one little answer.</b><span>Choose a conversation and add the first page to your feed.</span><Link to="/romantic" search={{ ch: 0, q: 0 }} className="signed-in-small-button">Start a conversation <span aria-hidden="true">↗︎</span></Link></div>}
      </article>
      <aside className="signed-in-side-notes">
        <article className="signed-in-reminder-note" data-studio-id="home-reminder-card" data-porch-section="reminder" style={{ order: sectionOrder("reminder") }} hidden={sectionHidden("reminder")}><span className="signed-in-note-tape" data-studio-id="home-reminder-label">A LITTLE REMINDER</span><span className="signed-in-note-flower" data-studio-id="home-reminder-decoration">✿</span><h3 data-studio-id="home-reminder-title">You don't have to do everything today.</h3><p data-studio-id="home-reminder-copy">This place will keep your progress. Wander, answer one question, save a memory, or simply come back another time.</p><Link to="/jar" className="signed-in-small-button signed-in-home-action" data-studio-id="home-reminder-action">Open the Question Jar</Link></article>
        <article className="signed-in-studio-note" data-studio-id="home-keeper-panel" data-porch-section="keeper" style={{ order: sectionOrder("keeper") }} hidden={sectionHidden("keeper")}><span className="signed-in-note-tape" data-studio-id="home-keeper-label">FOR THE KEEPER</span><span className="signed-in-note-flower" data-studio-id="home-keeper-decoration">✧</span><h3 data-studio-id="home-keeper-title">Your creative rooms.</h3><p data-studio-id="home-keeper-copy">The page architect, design rooms, archive and content workbench stay together in your private studio.</p><div className="signed-in-studio-links">{studioRooms.map((room, index) => <Link key={room.title} to={room.href.split("?")[0] as "/studio"} search={{ room: room.href.split("=")[1] ?? "overview" }} data-studio-id={`home-keeper-room-${index + 1}`}><b data-studio-id={`home-keeper-room-title-${index + 1}`}>{room.title}</b><small data-studio-id={`home-keeper-room-copy-${index + 1}`}>{room.note}</small></Link>)}</div><Link to="/studio" search={{ room: "overview" }} className="signed-in-small-button signed-in-home-action" data-studio-id="home-keeper-action">Open Creative Studio</Link></article>
      </aside>
    </section>
    <p className="porch-last-line" data-studio-id="signed-home-closing" data-porch-section="closing" style={{ order: sectionOrder("closing") }} hidden={sectionHidden("closing")}>“The point isn't to give the perfect answer. It's to give me something real to respond to.”</p>
  </main>;
}
