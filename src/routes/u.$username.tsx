/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink, Pencil, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { colorPaintStyle } from "@/lib/color-style";
import { PresenceIndicator, StatusBubble } from "@/components/keeps/ProfileStatusVisuals";
import { parseActivityEntries, parseProfileCollection, type ProfileCollectionItem } from "@/lib/profile-collections";

function formatActivityDate(value: string): string {
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return value;
  const days = Math.max(0, Math.floor((Date.now() - timestamp) / 86400000));
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(timestamp));
}

type PublicProfile = { username: string; profile: { username?: string; memberSince?: string; displayName?: string; bio?: string; status?: string; statusBubbleStyle?: string; statusBubbleBackgroundColor?: string; statusBubbleTextColor?: string; statusBubbleBorderColor?: string; statusBubbleEmoji?: string; statusPresence?: string; statusPresenceShape?: string; statusPresenceColor?: string; statusPresenceVisible?: boolean; age?: string; wishlist?: string | unknown[]; boardItems?: string | unknown[]; activityEntries?: string | unknown[]; birthday?: string; importantDate?: string; anniversary?: string; conversion?: string; abortion?: string; lgbtq?: string; hobbies?: string; favorites?: string; personalityStyle?: string; lifestyle?: string; values?: string; music?: string; filmsBooks?: string; funFacts?: string; thingsToKnow?: string; appearance?: string; bodyType?: string; height?: string; style?: string; loveLanguage?: string; conflictStyle?: string; affection?: string; idealRelationship?: string; greenFlags?: string; dealbreakers?: string; boundaries?: string; relationshipHistory?: string; religion?: string; children?: string; marriage?: string; politicalValues?: string; photoPreferences?: string; profileBackgroundColor?: string; profileSurfaceColor?: string; profileAccentColor?: string; profileTextColor?: string; pronouns?: string; location?: string; photoURL?: string; photoPath?: string; bannerURL?: string; bannerPath?: string; bannerPosition?: string; profileTheme?: string; profileLayout?: string; interests?: string[] | string; highlights?: string[] | string; socialLinks?: string[] | Record<string,string> | string } };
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
  const parsedBoardItems = parseProfileCollection(p.boardItems);
  const boardItems: ProfileCollectionItem[] = parsedBoardItems.length ? parsedBoardItems : highlights.map((title,index)=>({id:`highlight-${index}`,title,category:"Pinned note",description:""}));
  const wishlistItems = parseProfileCollection(p.wishlist, "Wish");
  const activityItems = parseActivityEntries(p.activityEntries).filter(item => { const timestamp = item.date ? Date.parse(item.date) : Number.NaN; return Number.isFinite(timestamp) && timestamp <= Date.now() && Date.now() - timestamp <= 30*24*60*60*1000; }).slice(0,50);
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
        <nav aria-label="Public profile sections" className="mt-7 flex gap-1 overflow-x-auto border-b pb-3 [scrollbar-width:thin]">
          {([["main","Main"],["board","Board"],["activity","Activity"],["wishlist","Wishlist"]] as const).map(([id,label])=><button key={id} type="button" onClick={()=>setActiveTab(id)} aria-current={activeTab===id?"page":undefined} className={"min-h-11 min-w-[76px] flex-1 whitespace-nowrap rounded-t-xl border-b-2 px-3 py-2 text-sm font-semibold transition "+(activeTab===id?"border-primary bg-primary/10 text-foreground":"border-transparent text-muted-foreground hover:bg-muted/60 hover:text-foreground")}>{label}</button>)}
        </nav>
        {activeTab==="main" && <section className="mt-5 space-y-6">
          {interests.length>0 && <div><h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Things I love</h2><div className="mt-3 flex flex-wrap gap-2">{interests.map(item=><span key={item} className="rounded-full bg-secondary px-3 py-1.5 text-sm">{item}</span>)}</div></div>}
          {detailFields.filter(([key])=>String((p as any)[key]??"").trim()).length>0 && <div className="grid gap-3 sm:grid-cols-2">{detailFields.filter(([key])=>key!=="favorites"&&String((p as any)[key]??"").trim()).map(([key,label])=><article key={key} className="rounded-2xl border p-4" style={{...colorPaintStyle(theme.accent,"border"),background:/^(?:linear|radial|conic)-gradient\(/i.test(theme.accent)?theme.accent:theme.accent+"0b"}}><h2 className="text-xs font-semibold uppercase tracking-wider" style={colorPaintStyle(theme.accent,"text")}>{label}</h2><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6" style={{color:profileText}}>{String((p as any)[key])}</p></article>)}</div>}
          <div><h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Connections</h2>{safeLinks.length>0?<div className="mt-3 grid gap-2 sm:grid-cols-2">{safeLinks.map(item=><a key={item.url} href={item.url} target="_blank" rel="noreferrer" className="flex min-h-16 min-w-0 items-center gap-3 rounded-2xl border p-3 transition hover:bg-muted/50"><span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-muted text-lg">{connectionGlyph(item.label)}</span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{item.label}</span><span className="mt-0.5 block text-xs text-muted-foreground">External profile</span></span><ExternalLink size={14} className="shrink-0 text-muted-foreground"/></a>)}</div>:<p className="mt-3 rounded-2xl border border-dashed p-5 text-sm text-muted-foreground">No public connections linked yet.</p>}</div>
        </section>}
        {activeTab==="board" && <section className="mt-5 space-y-6" aria-labelledby="profile-board-heading">
          <header><h2 id="profile-board-heading" className="flex items-center gap-2 font-serif text-2xl"><Sparkles size={18}/> Their Board</h2><p className="mt-1 text-sm text-muted-foreground">A collection of favorites, current rotations, and little things worth keeping.</p></header>
          {boardItems.length ? <>{Object.entries(boardItems.reduce<Record<string,typeof boardItems>>((groups,item)=>{(groups[item.category]??=[]).push(item);return groups;},{})).map(([category,items])=><section key={category} className="space-y-3"><div className="flex items-end justify-between gap-3"><h3 className="font-semibold">{category}</h3><span className="text-xs text-muted-foreground">{items.length} {items.length===1?"item":"items"}</span></div>{/rotation/i.test(category)?<div className="space-y-2">{items.map(item=><article key={item.id} className="flex min-w-0 items-center gap-3 rounded-2xl border p-3" style={{...colorPaintStyle(theme.accent,"border"),background:theme.surface}}><div className="h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-muted">{item.imageUrl?<img src={item.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover"/>:<div className="grid h-full place-items-center text-xl">🎮</div>}</div><div className="min-w-0 flex-1"><h4 className="break-words text-sm font-semibold" style={{color:profileText}}>{item.title}</h4>{item.description&&<p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{item.description}</p>}{item.url&&<a href={item.url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs underline" style={colorPaintStyle(theme.accent,"text")}>Open <ExternalLink size={10}/></a>}</div>{item.badge&&<span className="shrink-0 rounded-full bg-muted px-2 py-1 text-[10px] font-semibold">{item.badge}</span>}</article>)}</div>:<div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{items.map(item=><article key={item.id} className="min-w-0 overflow-hidden rounded-2xl border shadow-sm" style={{...colorPaintStyle(theme.accent,"border"),background:theme.surface}}><div className="aspect-[4/5] overflow-hidden bg-muted">{item.imageUrl?<img src={item.imageUrl} alt={item.title} loading="lazy" className="h-full w-full object-cover"/>:<div className="grid h-full place-items-center bg-gradient-to-br from-rose-100 via-violet-100 to-amber-50 p-3 text-center text-3xl text-rose-500">{["✿","♡","✧","☾"][items.indexOf(item)%4]}</div>}</div><div className="space-y-1 p-3"><h4 className="break-words text-sm font-semibold" style={{color:profileText}}>{item.title}</h4>{item.description&&<p className="line-clamp-2 text-xs leading-5 text-muted-foreground">{item.description}</p>}{item.badge&&<span className="inline-flex rounded-full bg-muted px-2 py-1 text-[10px] font-semibold">{item.badge}</span>}{item.url&&<a href={item.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold underline" style={colorPaintStyle(theme.accent,"text")}>Open <ExternalLink size={11}/></a>}</div></article>)}</div>}</section>)}</> : <div className="rounded-2xl border border-dashed p-8 text-center"><div className="text-3xl">✿</div><p className="mt-2 font-medium">The board is waiting for its first pin.</p><p className="mt-1 text-sm text-muted-foreground">Favorites, collections, photos, notes, and current rotations will live here.</p></div>}
        </section>}
        {activeTab==="activity" && <section className="mt-5 space-y-4" aria-labelledby="profile-activity-heading"><header><h2 id="profile-activity-heading" className="font-serif text-2xl">Recent activity</h2><p className="mt-1 text-sm text-muted-foreground">Updates shared by this person in the last 30 days.</p></header>{activityItems.length ? <ol className="space-y-2">{activityItems.map(item=><li key={item.id} className="flex min-w-0 items-center gap-3 rounded-2xl border p-3 sm:p-4" style={{...colorPaintStyle(theme.accent,"border"),background:theme.surface}}><div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-muted">{item.imageUrl?<img src={item.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover"/>:<div className="grid h-full place-items-center text-xl">{item.category.toLowerCase().includes("game")?"🎮":"✦"}</div>}</div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="break-words text-sm font-semibold" style={{color:profileText}}>{item.title}</h3>{item.badge&&<span className="rounded-full bg-muted px-2 py-1 text-[10px] font-semibold">{item.badge}</span>}</div>{item.description&&<p className="mt-1 text-xs text-muted-foreground">{item.description}</p>}<p className="mt-1 text-[11px] text-muted-foreground">{item.category} · {item.date ? formatActivityDate(item.date) : ""}</p></div>{item.url&&<a href={item.url} target="_blank" rel="noreferrer" aria-label={`Open ${item.title}`} className="shrink-0 rounded-full border p-2"><ExternalLink size={14}/></a>}</li>)}</ol> : <div className="rounded-2xl border border-dashed p-7 text-center"><div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-muted text-xl">♡</div><p className="mt-3 font-medium">No recent activity to show.</p><p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">Only activities deliberately shared to this profile appear here. Private quiz answers, conversations, and keepsakes stay private.</p></div>}</section>}
        {activeTab==="wishlist" && <section className="mt-5 space-y-4" aria-labelledby="profile-wishlist-heading"><header><div className="flex items-end justify-between gap-3"><h2 id="profile-wishlist-heading" className="font-serif text-2xl">Wishlist</h2><span className="text-xs text-muted-foreground">{wishlistItems.length} {wishlistItems.length===1?"item":"items"}</span></div><p className="mt-1 text-sm text-muted-foreground">A visual collection of things they'd love to own, try, visit, or experience.</p></header>{wishlistItems.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{wishlistItems.map(item=><article key={item.id} className="min-w-0 overflow-hidden rounded-2xl border shadow-sm" style={{...colorPaintStyle(theme.accent,"border"),background:theme.surface}}><div className="relative aspect-[4/5] overflow-hidden bg-muted">{item.imageUrl?<img src={item.imageUrl} alt={item.title} loading="lazy" className="h-full w-full object-cover"/>:<div className="grid h-full place-items-center bg-gradient-to-br from-rose-100 via-violet-100 to-amber-50 p-3 text-4xl text-rose-500">♡</div>}{item.priority&&<span className="absolute left-2 top-2 rounded-full bg-black/70 px-2 py-1 text-[10px] font-semibold text-white">{item.priority}</span>}</div><div className="space-y-1.5 p-3"><span className="text-[10px] font-bold uppercase tracking-wider" style={colorPaintStyle(theme.accent,"text")}>{item.category}</span><h3 className="break-words text-sm font-semibold" style={{color:profileText}}>{item.title}</h3>{item.description&&<p className="line-clamp-2 text-xs leading-5 text-muted-foreground">{item.description}</p>}{item.price&&<p className="text-xs font-semibold" style={{color:profileText}}>{item.price}</p>}{item.url&&<a href={item.url} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold underline" style={colorPaintStyle(theme.accent,"text")}>View item <ExternalLink size={11}/></a>}</div></article>)}</div> : <div className="rounded-2xl border border-dashed p-8 text-center"><div className="text-3xl">♡</div><p className="mt-2 font-medium">A few wishes will find their way here.</p><p className="mt-1 text-sm text-muted-foreground">Add photos, gift ideas, games, books, experiences, and places you'd love to visit.</p></div>}</section>}
      </div>
    </article>
    <p className="text-center text-xs text-muted-foreground">This is the public part of this person's profile. Private answers and shared keepsakes are not included.</p>
  </main>;
}
