/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BookHeart, Dice5, Heart, MessageCircle, Sparkles, Users, ArrowUpRight, Brain } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/play")({
  head: () => ({ meta: [
    { title: "Play together · The Little Things Between Us" },
    { name: "description", content: "Little games, questions and playful side quests." },
    { name: "robots", content: "noindex" },
  ] }),
  component: PlayHub,
});

function PlayHub() {
  const { userId } = useAuth();
  const progress = useQuery({
    queryKey: ["play-bonus-progress", userId],
    enabled: Boolean(userId),
    queryFn: async () => { const { data, error } = await (supabase as any).from("bonus_game_answers").select("round_number").eq("user_id", userId); if (error) throw error; return data?.length ?? 0; },
    staleTime: 60_000,
  });
  const activities = [
    { title: "The Bonus Game", kicker: "322 little side quests", body: "Hypotheticals, tiny confessions, ridiculous choices and heartfelt detours. Pick up where you left off.", href: "/bonus-game", icon: Dice5, mark: "🎲" },
    { title: "Games for two", kicker: "A shared little adventure", body: "This or That, Would You Rather, Truth or Dare, guessing games and custom rounds for your connected person.", href: "/keeps?tab=our-world&hub=games", icon: Users, mark: "♡" },
    { title: "The Question Jar", kicker: "A question for right now", body: "Pull something thoughtful, silly, nosy or unexpectedly revealing whenever conversation needs a spark.", href: "/jar", icon: Sparkles, mark: "✧" },
    { title: "Romantic questions", kicker: "A maybe-more conversation", body: "Explore the romantic question file, answer at your own pace, and revisit the things you have shared.", href: "/romantic", icon: Heart, mark: "💌" },
    { title: "Friendship questions", kicker: "A friends-first conversation", body: "Start with curiosity, build a friendship, and discover the little details that make someone who they are.", href: "/friendship", icon: MessageCircle, mark: "🍓" },
  ];
  return <main className="play-hub mx-auto max-w-6xl space-y-6 px-3 py-5 md:px-8 md:py-8">
    <header className="play-hub-hero overflow-hidden rounded-[2rem] border border-violet-200/70 bg-gradient-to-br from-violet-50 via-card to-amber-50 p-6 md:p-10">
      <div className="flex flex-wrap items-start justify-between gap-5"><div><p className="font-hand text-lg text-violet-800">a little mischief, a little magic</p><h1 className="mt-2 font-serif text-4xl text-violet-950 md:text-5xl">Come play. ♡</h1><p className="mt-3 max-w-2xl text-sm leading-7 text-slate-700 md:text-base">Not everything has to be serious. Pick a game, ask a ridiculous question, guess what someone else is thinking, or make up something entirely your own.</p></div><div className="play-hub-doodle" aria-hidden="true">✿</div></div>
      <div className="mt-6 flex flex-wrap gap-2"><span className="rounded-full border border-violet-100 bg-white/80 px-3 py-2 text-xs text-violet-950">322 Bonus Game rounds</span><span className="rounded-full border border-violet-100 bg-white/80 px-3 py-2 text-xs text-violet-950">Solo or together</span><span className="rounded-full border border-violet-100 bg-white/80 px-3 py-2 text-xs text-violet-950">Answers save as you go</span></div>
    </header>
    <section className="grid gap-4 md:grid-cols-2">
      {activities.map((activity,index)=>{const Icon=activity.icon;return <a key={activity.title} href={activity.href} className="play-activity-card group relative flex min-h-56 flex-col justify-between overflow-hidden rounded-[1.6rem] border bg-card/90 p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg md:p-6"><div className="flex items-start justify-between gap-3"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-secondary text-primary"><Icon size={22}/></span><span className="font-serif text-3xl text-primary/60">{activity.mark}</span></div><div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-muted-foreground">{activity.kicker}</p><h2 className="mt-1 font-serif text-2xl">{activity.title}</h2><p className="mt-2 max-w-lg text-sm leading-6 text-muted-foreground">{activity.body}</p><span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary">{index===0?"Continue playing":"Open activity"} <ArrowUpRight size={15}/></span></div></a>;})}
    </section>
    <section className="grid gap-4 md:grid-cols-[1fr_auto] md:items-center rounded-2xl border bg-card p-5 md:p-6"><div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary text-primary"><Brain size={19}/></span><div><h2 className="font-serif text-xl">Your little game shelf</h2><p className="mt-1 text-sm text-muted-foreground">Your Bonus Game answers are saved to your account and can be continued on another device.</p></div></div><div className="text-right"><b className="text-2xl">{progress.data ?? 0}</b><p className="text-xs text-muted-foreground">rounds answered</p></div></section>
    <p className="text-center text-xs text-muted-foreground">Play can be silly, sincere, competitive, or all three. There is no wrong way to spend a little time together. ♡</p>
  </main>;
}
