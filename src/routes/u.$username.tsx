/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink, Pencil, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { colorPaintStyle } from "@/lib/color-style";
import { PresenceIndicator, StatusBubble } from "@/components/keeps/ProfileStatusVisuals";

type PublicProfile = { username: string; profile: { username?: string; memberSince?: string; displayName?: string; bio?: string; status?: string; statusBubbleStyle?: string; statusBubbleBackgroundColor?: string; statusBubbleTextColor?: string; statusBubbleBorderColor?: string; statusBubbleEmoji?: string; statusPresence?: string; statusPresenceShape?: string; statusPresenceColor?: string; statusPresenceVisible?: boolean; age?: string; wishlist?: string; birthday?: string; importantDate?: string; anniversary?: string; conversion?: string; abortion?: string; lgbtq?: string; hobbies?: string; favorites?: string; personalityStyle?: string; lifestyle?: string; values?: string; music?: string; filmsBooks?: string; funFacts?: string; thingsToKnow?: string; appearance?: string; bodyType?: string; height?: string; style?: string; loveLanguage?: string; conflictStyle?: string; affection?: string; idealRelationship?: string; greenFlags?: string; dealbreakers?: string; boundaries?: string; relationshipHistory?: string; religion?: string; children?: string; marriage?: string; politicalValues?: string; photoPreferences?: string; profileBackgroundColor?: string; profileSurfaceColor?: string; profileAccentColor?: string; profileTextColor?: string; pronouns?: string; location?: string; photoURL?: string; photoPath?: string; bannerURL?: string; bannerPath?: string; bannerPosition?: string; profileTheme?: string; profileLayout?: string; interests?: string[] | string; highlights?: string[] | string; socialLinks?: string[] | Record<string,string> | string } };
function safeHttpsUrl(value?: string) { try { const url = new URL(value ?? ""); return url.protocol === "https:" ? url.href : undefined; } catch { return undefined; } }
function connectionGlyph(label: string) {
  const value = label.toLowerCase();
  if (/playstation|psn/.test(value)) return "🎮";
  if (/reddit/.test(value)) return "◉";
  if (/roblox/.test(value)) return "▣";
  if (/spotify/.test(value)) return "♫";
  if (/tiktok/.test(value)) return "♪";
  if (/^(?:x|twitter)\./.test(value)) return "𝕏";
  return "↗";
}

export const Route = createFileRoute("/u/$username")({
  head: () => ({ meta: [
    { title: "Public profile · The Little Things Between Us" },
    { name: "robots", content: "noindex" },
  ] }),
  component: PublicProfilePage,
});

function PublicProfilePage() {
  const { username } = Route.useParams();
  const { userId } = useAuth();
  const [activeTab, setActiveTab] = useState<"main"|"board"|"activity"|"wishlist">("main");
  const ownProfile = useQuery({
    queryKey: ["lt-public-profile-owner", userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc("get_little_things_profile", { p_user_id: userId });
      if (error) throw error;
      return data?.[0]?.profile ?? null;
    },
  });
  const result = useQuery({
    queryKey: ["public-little-things-profile", username],
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc("get_public_little_things_profile", { p_username: username });
      if (error) throw error;
      return ((data ?? [])[0] ?? null) as PublicProfile | null;
    },
    enabled: Boolean(username),
  });
  const publicMedia = useQuery({
    queryKey: ["public-little-things-profile-media", username],
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc("get_public_little_things_profile_media", { p_username: username });
      if (error) throw error;
      const media = data?.[0] ?? {};
      const [photo, banner] = await Promise.all([
        media.photo_path ? supabase.storage.from("little-things-profile-media").createSignedUrl(media.photo_path, 3600) : Promise.resolve({ data: null, error: null }),
        media.banner_path ? supabase.storage.from("little-things-profile-media").createSignedUrl(media.banner_path, 3600) : Promise.resolve({ data: null, error: null }),
      ]);
      if (photo.error) throw photo.error;
      if (banner.error) throw banner.error;
      return { photoURL: photo.data?.signedUrl, bannerURL: banner.data?.signedUrl };
    },
    enabled: Boolean(username && result.data),
  });
  if (result.isLoading) return <main className="mx-auto max-w-3xl p-8 text-center text-muted-foreground">Opening this little corner…</main>;
  if (result.error) return <main className="mx-auto max-w-3xl p-8 text-center"><p role="alert" className="text-destructive">This profile couldn't be loaded right now.</p><Link to="/people" className="mt-4 inline-flex text-sm underline">Back to discover</Link></main>;
  if (!result.data) return <main className="mx-auto max-w-3xl p-8 text-center"><div className="text-4xl">♡</div><h1 className="mt-3 text-2xl font-semibold">This profile isn't public</h1><p className="mt-2 text-sm text-muted-foreground">It may be private, unavailable, or the username may have changed.</p><Link to="/people" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold underline"><ArrowLeft size={15}/> Back to discover</Link></main>;

  const p = result.data.profile ?? {};
  const isOwner = Boolean(userId && ownProfile.data?.username && String(ownProfile.data.username).toLowerCase() === username.toLowerCase());
  const memberSinceLabel = p.memberSince ? new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(new Date(`${p.memberSince}-01T00:00:00Z`)) : null;
  const bannerURL = publicMedia.data?.bannerURL ?? safeHttpsUrl(p.bannerURL);
  const photoURL = publicMedia.data?.photoURL ?? safeHttpsUrl(p.photoURL);
  const interests = Array.isArray(p.interests) ? p.interests : typeof p.interests === "string" ? p.interests.split(",").map(x=>x.trim()).filter(Boolean) : [];
  const highlights = Array.isArray(p.highlights) ? p.highlights : typeof p.highlights === "string" ? p.highlights.split("\n").map(x=>x.trim()).filter(Boolean) : [];
  const wishlistItems = String(p.wishlist ?? "").split("\n").map(line=>line.trim()).filter(Boolean).map((line,index)=>{
    const [title,category,description,url] = line.split("|").map(part=>part.trim());
    return { id: index, title: title || "A little wish", category: category || "Wish", description: description || "", url: safeHttpsUrl(url) };
  });
  const links = Array.isArray(p.socialLinks) ? p.socialLinks.map(url=>({label:(()=>{try{return new URL(url).hostname;}catch{return "Link";}})(),url})) : typeof p.socialLinks === "string" ? p.socialLinks.split("\n").map(line=>line.trim()).filter(Boolean).map(line=>({label:(()=>{try{return new URL(line).hostname;}catch{return "Link";}})(),url:line})) : Object.entries(p.socialLinks ?? {}).map(([label,url])=>({label,url}));
  const safeLinks = links.filter(item => /^https:\/\//i.test(item.url));
  const themes = {
    rosewater: { accent: "#a94d70", surface: "#fff8f7", page: "#fff4f5" },
    lavender: { accent: "#7964ae", surface: "#fbf9ff", page: "#f5f1ff" },
    antique: { accent: "#806443", surface: "#fffaf0", page: "#f4ecdd" },
    peach: { accent: "#7b8b6b", surface: "#fffaf5", page: "#f7eee6" },
  } as const;
  const baseTheme = themes[p.profileTheme as keyof typeof themes] ?? themes.rosewater;
  const theme = { ...baseTheme, accent: p.profileAccentColor || baseTheme.accent, surface: p.profileSurfaceColor || baseTheme.surface, page: p.profileBackgroundColor || baseTheme.page };
  const profileText = p.profileTextColor || "#35283a";
  const statusVariant = p.statusBubbleStyle ?? "speech";
  const statusBackground = p.statusBubbleBackgroundColor || theme.accent;
  const statusText = p.statusBubbleTextColor || profileText;
  const statusBorder = p.statusBubbleBorderColor || theme.accent;
  const presenceColors: Record<string,string> = { online: "#43b581", idle: "#faa61a", dnd: "#f04747", invisible: "#747f8d" };
  const presenceShape = p.statusPresenceShape === "diamond" ? "star" : String(p.statusPresenceShape ?? "dot");
  const presenceColor = String(p.statusPresenceColor ?? presenceColors[p.statusPresence ?? "online"] ?? presenceColors["online"]);
  const detailFields: [string,string][] = [["age","Age"],["birthday","Birthday"],["importantDate","Important date"],["anniversary","Anniversary"],["hobbies","Hobbies"],["favorites","Favorite things"],["personalityStyle","Personality"],["lifestyle","Lifestyle"],["values","Values"],["music","Music"],["filmsBooks","Films and books"],["funFacts","Fun facts"],["thingsToKnow","A little more about me"],["appearance","Appearance"],["bodyType","Body type"],["height","Height"],["style","Personal style"],["loveLanguage","Love language"],["conflictStyle","Conflict style"],["affection","Affection"],["idealRelationship","Ideal relationship"],["greenFlags","Green flags"],["dealbreakers","Dealbreakers"],["boundaries","Boundaries"],["relationshipHistory","Relationship history"],["religion","Religion"],["conversion","Views on conversion"],["abortion","Views on abortion"],["lgbtq","Views on LGBTQ+ topics"],["children","Children"],["marriage","Marriage"],["politicalValues","Political values"],["photoPreferences","Photo preferences"]];
  const layoutClass = p.profileLayout === "minimal" ? "rounded-xl" : p.profileLayout === "scrapbook" ? "rounded-[1.25rem] rotate-[0.15deg]" : "rounded-[2rem]";
  return <main className="mx-auto max-w-4xl space-y-5 px-3 py-6 md:px-8" style={colorPaintStyle(theme.page)}>
    <Link to="/people" className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft size={16}/> Discover people</Link>
    <article className={"overflow-hidden border shadow-sm "+layoutClass} style={{...colorPaintStyle(theme.surface),...colorPaintStyle(theme.accent,"border")}}>
      <div className="h-40 bg-gradient-to-r from-rose-100 via-violet-100 to-amber-100 md:h-56" style={bannerURL ? { backgroundImage: `linear-gradient(90deg,rgba(20,10,30,.12),rgba(20,10,30,.12)),url("${bannerURL}")`, backgroundSize: "cover", backgroundPosition: p.bannerPosition ?? "center" } : undefined}/>
      <div className="px-5 pb-8 md:px-9">
        <div className="relative z-10 -mt-14 flex min-w-0 items-start gap-3 sm:gap-4 md:-mt-16">
          <div className="relative h-28 w-28 shrink-0 md:h-32 md:w-32">
            <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-full border-4 border-card bg-rose-100 text-4xl text-rose-800 shadow-md">{photoURL ? <img src={photoURL} alt="" className="h-full w-full object-cover"/> : (p.displayName ?? p.username ?? username).slice(0,1).toUpperCase()}</div>
            {p.statusPresence && <PresenceIndicator presence={p.statusPresence} shape={presenceShape} color={presenceColor} visible={p.statusPresenceVisible!==false} />}
          </div>
          <div className="min-w-0 flex-1 pt-1">
            {p.status && <div className="flex min-w-0 items-start justify-start overflow-visible"><StatusBubble text={p.status} emoji={p.statusBubbleEmoji} style={statusVariant} background={statusBackground} textColor={statusText} borderColor={statusBorder} className="max-w-full" /></div>}
          </div>
        </div>
        <h1 className="mt-4 font-serif text-4xl" style={colorPaintStyle(theme.accent,"text")}>{p.displayName || p.username}</h1>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground"><span>@{p.username || username}</span>{p.pronouns && <span>· {p.pronouns}</span>}{memberSinceLabel && <span>· Member since {memberSinceLabel}</span>}<span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">Public profile</span>{isOwner && <Link to="/keeps" search={{ tab: "our-world", hub: "profile" }} className="inline-flex min-h-10 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold"><Pencil size={14}/> Edit profile</Link>}</div>
        {p.bio && <p className="mt-5 max-w-2xl whitespace-pre-wrap text-base leading-7" style={{color:profileText}}>{p.bio}</p>}{p.location && <p className="mt-2 text-sm text-muted-foreground">⌖ {p.location}</p>}
        <div className="mt-6 flex flex-wrap gap-3"><a href={userId?"/keeps?tab=together":"/login"} className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground">Create a connection invite ♡</a><span className="self-center text-xs text-muted-foreground">Make an invite code to share with them. Shared spaces open only after both people accept.</span></div>
        <nav aria-label="Public profile sections" className="mt-7 grid grid-cols-2 gap-2 border-b pb-3 sm:grid-cols-4">
          {([["main","Main"],["board","Board"],["activity","Activity"],["wishlist","Wishlist"]] as const).map(([id,label])=><button key={id} type="button" onClick={()=>setActiveTab(id)} aria-current={activeTab===id?"page":undefined} className={"min-h-11 rounded-xl px-3 py-2 text-sm font-semibold transition "+(activeTab===id?"bg-primary text-primary-foreground shadow-sm":"bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground")}>{label}</button>)}
        </nav>
        {activeTab==="main" && <section className="mt-5 space-y-6">
          {interests.length>0 && <div><h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Things I love</h2><div className="mt-3 flex flex-wrap gap-2">{interests.map(item=><span key={item} className="rounded-full bg-secondary px-3 py-1.5 text-sm">{item}</span>)}</div></div>}
          {detailFields.filter(([key])=>String((p as any)[key]??"").trim()).length>0 && <div className="grid gap-3 sm:grid-cols-2">{detailFields.filter(([key])=>key!=="favorites"&&String((p as any)[key]??"").trim()).map(([key,label])=><article key={key} className="rounded-2xl border p-4" style={{...colorPaintStyle(theme.accent,"border"),background:/^(?:linear|radial|conic)-gradient\(/i.test(theme.accent)?theme.accent:theme.accent+"0b"}}><h2 className="text-xs font-semibold uppercase tracking-wider" style={colorPaintStyle(theme.accent,"text")}>{label}</h2><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6" style={{color:profileText}}>{String((p as any)[key])}</p></article>)}</div>}
          <div><h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Connections</h2>{safeLinks.length>0?<div className="mt-3 grid gap-2 sm:grid-cols-2">{safeLinks.map(item=><a key={item.url} href={item.url} target="_blank" rel="noreferrer" className="flex min-h-16 min-w-0 items-center gap-3 rounded-2xl border p-3 transition hover:bg-muted/50"><span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-muted text-lg">{connectionGlyph(item.label)}</span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{item.label}</span><span className="mt-0.5 block text-xs text-muted-foreground">External profile</span></span><ExternalLink size={14} className="shrink-0 text-muted-foreground"/></a>)}</div>:<p className="mt-3 rounded-2xl border border-dashed p-5 text-sm text-muted-foreground">No public connections linked yet.</p>}</div>
        </section>}
        {activeTab==="board" && <section className="mt-5 space-y-4" aria-labelledby="profile-board-heading"><div><h2 id="profile-board-heading" className="flex items-center gap-2 font-serif text-2xl"><Sparkles size={18}/> Their little corner</h2><p className="mt-1 text-sm text-muted-foreground">A scrapbook of notes, tiny facts and things they chose to pin.</p></div>{highlights.length>0?<div className="grid gap-3 sm:grid-cols-2">{highlights.map((item,index)=><article key={index} className={"relative min-h-28 overflow-hidden rounded-2xl border p-4 shadow-sm "+(index%3===0?"rotate-[-.35deg]":index%3===1?"rotate-[.25deg]":"")} style={{...colorPaintStyle(theme.accent,"border"),background:index%3===0?"color-mix(in srgb, "+theme.accent+" 8%, white)":index%3===1?"color-mix(in srgb, "+theme.surface+" 82%, "+theme.accent+")":theme.surface}}><span aria-hidden="true" className="absolute right-3 top-2 text-xl opacity-50">{["✿","♡","✧"][index%3]}</span><p className="relative whitespace-pre-wrap break-words pr-5 text-sm leading-6" style={{color:profileText}}>{item}</p></article>)}</div>:<div className="rounded-2xl border border-dashed p-7 text-center"><div className="text-3xl">✿</div><p className="mt-2 font-medium">A blank page, ready for little things.</p><p className="mt-1 text-sm text-muted-foreground">They haven't pinned anything to their board yet.</p></div>}</section>}
        {activeTab==="activity" && <section className="mt-5 space-y-4" aria-live="polite"><div><h2 className="font-serif text-2xl">Little updates</h2><p className="mt-1 text-sm text-muted-foreground">A timeline of things they choose to share around the site.</p></div><div className="rounded-2xl border border-dashed p-7 text-center"><div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-muted text-xl">♡</div><p className="mt-3 font-medium">Nothing shared here just yet.</p><p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">When they choose to share an update, it will appear here. Private quiz answers, conversations and keepsakes never belong in this feed.</p></div></section>}
        {activeTab==="wishlist" && <section className="mt-5 space-y-4" aria-labelledby="profile-wishlist-heading"><div><h2 id="profile-wishlist-heading" className="font-serif text-2xl">Things they'd love</h2><p className="mt-1 text-sm text-muted-foreground">A collection of wishes, gift ideas and experiences they'd like to have.</p></div>{wishlistItems.length>0?<div className="grid gap-3 sm:grid-cols-2">{wishlistItems.map(item=><article key={item.id} className="flex min-w-0 flex-col rounded-2xl border p-4 shadow-sm" style={{...colorPaintStyle(theme.accent,"border"),background:theme.surface}}><div className="flex items-start justify-between gap-3"><div className="min-w-0"><span className="text-[10px] font-bold uppercase tracking-[.16em]" style={colorPaintStyle(theme.accent,"text")}>{item.category}</span><h3 className="mt-1 break-words font-serif text-xl" style={{color:profileText}}>{item.title}</h3></div><span aria-hidden="true" className="text-2xl">♡</span></div>{item.description&&<p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-muted-foreground">{item.description}</p>}{item.url&&<a href={item.url} target="_blank" rel="noreferrer" className="mt-4 inline-flex min-h-10 items-center gap-2 self-start rounded-full border px-3 py-2 text-xs font-semibold hover:bg-muted/60">View wish <ExternalLink size={12}/></a>}</article>)}</div>:<div className="rounded-2xl border border-dashed p-7 text-center"><div className="text-3xl">♡</div><p className="mt-2 font-medium">A few wishes will find their way here.</p><p className="mt-1 text-sm text-muted-foreground">This collection is empty for now.</p></div>}</section>}
      </div>
    </article>
    <p className="text-center text-xs text-muted-foreground">This is the public part of this person's profile. Private answers and shared keepsakes are not included.</p>
  </main>;
}
