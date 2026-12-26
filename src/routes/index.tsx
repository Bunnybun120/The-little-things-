/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { settingsQuery } from "@/lib/bank";
import { useAuth } from "@/lib/auth";
import { BookOpen, Heart, MailOpen, Sparkles } from "lucide-react";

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

