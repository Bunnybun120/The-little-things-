/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute, Link } from "@tanstack/react-router";
import { useDeferredValue, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Users, ArrowUpRight, X, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type PublicPerson = { username: string; profile: { username?: string; displayName?: string; bio?: string; pronouns?: string; location?: string; photoURL?: string; photoPath?: string; profileTheme?: string; bannerURL?: string; bannerPath?: string; interests?: string[] | string } };
function safeHttpsUrl(value?: string) { try { const url = new URL(value ?? ""); return url.protocol === "https:" ? url.href : undefined; } catch { return undefined; } }

export const Route = createFileRoute("/people")({
  head: () => ({ meta: [
    { title: "Discover people · The Little Things Between Us" },
    { name: "description", content: "Find people who have chosen to make their profiles public." },
    { name: "robots", content: "noindex" },
  ] }),
  component: PeopleDirectory,
});

function PeopleDirectory() {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query.trim());
  const people = useQuery({
    queryKey: ["public-little-things-people", deferredQuery],
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc("search_public_little_things_profiles", { p_query: deferredQuery, p_limit: 36 });
      if (error) throw error;
      return Promise.all(((data ?? []) as PublicPerson[]).map(async person => { const profile = person.profile ?? {}; const [photo, banner] = await Promise.all([profile.photoPath ? supabase.storage.from("little-things-profile-media").createSignedUrl(profile.photoPath, 3600) : Promise.resolve({ data: null, error: null }), profile.bannerPath ? supabase.storage.from("little-things-profile-media").createSignedUrl(profile.bannerPath, 3600) : Promise.resolve({ data: null, error: null })]); if (photo.error) throw photo.error; if (banner.error) throw banner.error; return { ...person, profile: { ...profile, photoURL: photo.data?.signedUrl ?? undefined, bannerURL: banner.data?.signedUrl ?? undefined } }; }));
    },
    staleTime: 30_000,
  });

  return <main className="mx-auto max-w-6xl space-y-6 px-3 py-6 md:px-8">
    <header className="overflow-hidden rounded-[2rem] border border-rose-200/70 bg-gradient-to-br from-rose-50 via-background to-violet-50 p-6 md:p-9">
      <div className="flex items-center gap-2 text-sm font-semibold text-rose-800"><Users size={17}/> A little corner of the community</div>
      <h1 className="mt-3 font-serif text-4xl text-rose-950 md:text-5xl">Find your people ♡</h1>
      <p className="mt-3 max-w-2xl leading-7 text-slate-700">Browse profiles belonging to people who have chosen to be discoverable. Only information they have deliberately made public appears here.</p>
      <label className="mt-6 flex max-w-2xl items-center gap-3 rounded-2xl border border-rose-200 bg-white/90 px-4"><Search size={19} className="shrink-0 text-rose-700"/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search usernames, names or bios…" aria-label="Search public profiles" className="min-h-14 w-full min-w-0 bg-transparent text-base text-slate-900 outline-none"/>{query && <button type="button" onClick={() => setQuery("")} aria-label="Clear profile search" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-600 hover:bg-rose-100"><X size={17}/></button>}</label>
    </header>
    {people.isLoading ? <div className="rounded-2xl border bg-card p-8 text-center text-muted-foreground">Finding the public profiles…</div>
      : people.error ? <div role="alert" className="rounded-2xl border border-destructive/30 bg-card p-6 text-center"><p className="text-sm text-destructive">The public directory couldn't load. Please try again in a moment.</p><button type="button" onClick={() => void people.refetch()} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold hover:bg-muted"><RefreshCw size={15}/> Try again</button></div>
      : people.data?.length ? <section className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {people.data.map(person => {
          const p = person.profile ?? {};
          const bannerURL = safeHttpsUrl(p.bannerURL); const photoURL = safeHttpsUrl(p.photoURL);
          const interests = Array.isArray(p.interests) ? p.interests : typeof p.interests === "string" ? p.interests.split(",").map(x => x.trim()).filter(Boolean) : [];
          return <article key={person.username} className="overflow-hidden rounded-[1.6rem] border bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="h-24 bg-gradient-to-r from-rose-100 via-violet-100 to-amber-100" style={bannerURL ? { backgroundImage: `linear-gradient(90deg,rgba(20,10,30,.08),rgba(20,10,30,.08)),url("${bannerURL}")`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}/>
            <div className="px-5 pb-5">
              <div className="-mt-10 flex items-end justify-between"><div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-4 border-card bg-rose-100 text-2xl text-rose-800">{photoURL ? <img src={photoURL} alt={`${p.displayName || person.username} profile`} className="h-full w-full object-cover"/> : (p.displayName ?? person.username).slice(0,1).toUpperCase()}</div><span className="mb-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">Public profile</span></div>
              <h2 className="mt-3 text-xl font-semibold">{p.displayName || person.username}</h2>
              <p className="text-sm text-muted-foreground">@{person.username}{p.pronouns ? " · "+p.pronouns : ""}</p>
              {p.bio && <p className="mt-3 line-clamp-3 text-sm leading-6">{p.bio}</p>}{p.location && <p className="mt-2 text-xs text-muted-foreground">⌖ {p.location}</p>}
              {interests.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{interests.slice(0,5).map(item=><span key={item} className="rounded-full bg-secondary px-2.5 py-1 text-xs">{item}</span>)}</div>}
              <Link to="/u/$username" params={{ username: person.username }} className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">View profile <ArrowUpRight size={15}/></Link>
            </div>
          </article>;
        })}
      </section>
      : <div className="rounded-2xl border bg-card p-10 text-center"><div className="text-3xl">♡</div><h2 className="mt-3 text-xl font-semibold">No public profiles found</h2><p className="mt-2 text-sm text-muted-foreground">{query ? "Try another name or username." : "When someone chooses public visibility, their profile can appear here."}</p></div>}
    <p className="text-center text-xs text-muted-foreground">Public profiles are opt-in. Private answers, personal keepsakes and connected-only information never appear in this directory.</p>
  </main>;
}
