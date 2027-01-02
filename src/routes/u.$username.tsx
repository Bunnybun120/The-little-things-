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
    midnight: { accent: "#8b91ff", surface: "#24252d", page: "#17181e" },
    rosewater: { accent: "#a94d70", surface: "#fff8f7", page: "#fff4f5" },
    lavender: { accent: "#7964ae", surface: "#fbf9ff", page: "#f5f1ff" },
    antique: { accent: "#806443", surface: "#fffaf0", page: "#f4ecdd" },
    peach: { accent: "#7b8b6b", surface: "#fffaf5", page: "#f7eee6" },
  } as const;
  const baseTheme = themes[(p.profileTheme ?? "midnight") as keyof typeof themes] ?? themes.midnight;
  const theme = { ...baseTheme, accent: p.profileAccentColor || baseTheme.accent, surface: p.profileSurfaceColor || baseTheme.surface, page: p.profileBackgroundColor || baseTheme.page };
  const profileText = p.profileTextColor || (p.profileTheme && p.profileTheme !== "midnight" ? "#35283a" : "#f2f1f5");
  const statusVariant = p.statusBubbleStyle ?? "speech";
  const statusBackground = p.statusBubbleBackgroundColor || theme.accent;
  const statusText = p.statusBubbleTextColor || profileText;
  const statusBorder = p.statusBubbleBorderColor || theme.accent;
  const presenceColors: Record<string,string> = { online: "#43b581", idle: "#faa61a", dnd: "#f04747", invisible: "#747f8d" };
  const presenceShape = String(p.statusPresenceShape ?? "dot");
  const presenceColor = String(p.statusPresenceColor ?? presenceColors[p.statusPresence ?? "online"] ?? presenceColors["online"]);
  const detailFields: [string,string][] = [["age","Age"],["birthday","Birthday"],["importantDate","Important date"],["anniversary","Anniversary"],["hobbies","Hobbies"],["favorites","Favorite things"],["personalityStyle","Personality"],["lifestyle","Lifestyle"],["values","Values"],["music","Music"],["filmsBooks","Films and books"],["funFacts","Fun facts"],["thingsToKnow","A little more about me"],["appearance","Appearance"],["bodyType","Body type"],["height","Height"],["style","Personal style"],["loveLanguage","Love language"],["conflictStyle","Conflict style"],["affection","Affection"],["idealRelationship","Ideal relationship"],["greenFlags","Green flags"],["dealbreakers","Dealbreakers"],["boundaries","Boundaries"],["relationshipHistory","Relationship history"],["religion","Religion"],["conversion","Views on conversion"],["abortion","Views on abortion"],["lgbtq","Views on LGBTQ+ topics"],["children","Children"],["marriage","Marriage"],["politicalValues","Political values"],["photoPreferences","Photo preferences"]];
  const layoutClass = p.profileLayout === "minimal" ? "rounded-xl" : p.profileLayout === "scrapbook" ? "rounded-[1.25rem] rotate-[0.15deg]" : "rounded-[2rem]";
  const sharedTabClass = "rounded-xl border border-white/10 bg-[#24252d] p-4 sm:p-5";
  const tabTitleClass = "text-[11px] font-bold uppercase tracking-[.18em] text-[#aeb0bd]";
  const cardTitleClass = "text-sm font-semibold text-[#f4f1f7]";
  const boardGroups = Object.entries(boardItems.reduce<Record<string, typeof boardItems>>((groups, item) => {
    (groups[item.category] ??= []).push(item);
    return groups;
  }, {}));
  const profileName = p.displayName || p.username || username;
  return (
    <main className="min-h-screen px-3 py-5 sm:px-5 sm:py-8" style={{...colorPaintStyle(theme.page),color:profileText}}>
      <div className="mx-auto w-full max-w-[1040px] space-y-4">
        <div className="flex items-center justify-between gap-3">
          <Link to="/people" className="inline-flex min-h-10 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-[#b8b8c4] transition hover:bg-white/5 hover:text-white"><ArrowLeft size={16}/> Discover</Link>
          {isOwner && <Link to="/keeps" search={{ tab: "our-world", hub: "profile" }} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#5865f2] px-4 text-sm font-bold text-white shadow-lg shadow-indigo-950/30 transition hover:bg-[#4752c4]"><Pencil size={14}/> Edit profile</Link>}
        </div>
        <article className="overflow-hidden rounded-[1.35rem] border shadow-[0_24px_70px_rgba(0,0,0,.28)]" style={{...colorPaintStyle(theme.surface),...colorPaintStyle(theme.accent,"border")}}>
          <div className="relative h-36 overflow-hidden bg-[linear-gradient(120deg,#51445f_0%,#786078_48%,#c28b9d_100%)] sm:h-48">
            {bannerURL && <img src={bannerURL} alt="" className="absolute inset-0 h-full w-full object-cover" style={{objectPosition:p.bannerPosition??"center"}}/>}
            <div className="absolute inset-0 bg-gradient-to-r from-black/35 via-transparent to-black/10"/>
            {!bannerURL && <div aria-hidden="true" className="absolute right-8 top-3 select-none text-[6rem] leading-none text-white/10 sm:right-16 sm:text-[8rem]">✿</div>}
            <div className="absolute bottom-3 left-5 text-[10px] font-bold uppercase tracking-[.2em] text-white/70 sm:left-8">PROFILE</div>
          </div>
          <div className="px-4 pb-5 sm:px-7 sm:pb-7">
            <div className="flex min-w-0 flex-wrap items-start gap-x-5 gap-y-3">
              <div className="relative -mt-12 h-28 w-28 shrink-0 sm:-mt-14 sm:h-32 sm:w-32">
                <div className="h-full w-full overflow-hidden rounded-full border-[6px] border-[#22232b] bg-[#3a3544] shadow-xl">
                  {photoURL ? <img src={photoURL} alt={profileName} className="h-full w-full object-cover"/> : <div className="grid h-full place-items-center text-4xl font-semibold text-[#d9b9d1]">{profileName.slice(0,1).toUpperCase()}</div>}
                </div>
                {p.statusPresence && <PresenceIndicator presence={p.statusPresence} shape={presenceShape} color={presenceColor} visible={p.statusPresenceVisible!==false}/>}
              </div>
              <div className="min-w-0 flex-1 pt-3">
                {p.status && <div className="mb-3 flex min-w-0 items-start overflow-visible"><StatusBubble text={p.status} emoji={p.statusBubbleEmoji} style={statusVariant} background={statusBackground} textColor={statusText} borderColor={statusBorder} className="max-w-full"/></div>}
                <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                  <h1 className="max-w-full break-words text-2xl font-bold tracking-tight text-white sm:text-[1.8rem]">{profileName}</h1>
                  {memberSinceLabel && <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-semibold text-[#bfc0cc]">Member since {memberSinceLabel}</span>}
                </div>
                <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#aeb0bd]">
                  <span className="truncate">@{p.username||username}</span>
                  {p.pronouns && <><span aria-hidden="true">·</span><span>{p.pronouns}</span></>}
                  <span className="inline-flex items-center gap-1.5 text-xs"><span className="h-1.5 w-1.5 rounded-full bg-[#43b581]"/> Public profile</span>
                </div>
              </div>
            </div>
            {p.bio && <p className="mt-5 max-w-3xl whitespace-pre-wrap break-words text-sm leading-7 text-[#d3d2dc]">{p.bio}</p>}
            {p.location && <p className="mt-2 text-xs text-[#9294a3]">⌖ {p.location}</p>}
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <Link to="/login" className="inline-flex min-h-10 items-center justify-center rounded-xl bg-[#5865f2] px-4 text-sm font-bold text-white transition hover:bg-[#4752c4]">Connect ♡</Link>
              <span className="text-xs text-[#9294a3]">Shared spaces open after both people accept an invite.</span>
            </div>
            <nav aria-label="Public profile sections" className="mt-6 flex gap-1 overflow-x-auto border-b border-white/10 [scrollbar-width:thin]">
              {([["main","Main"],["board","Board"],["activity","Activity"],["wishlist","Wishlist"]] as const).map(([id,label])=><button key={id} type="button" onClick={()=>setActiveTab(id)} aria-current={activeTab===id?"page":undefined} className={"relative min-h-12 shrink-0 px-4 text-sm font-semibold transition "+(activeTab===id?"text-white after:absolute after:inset-x-3 after:bottom-0 after:h-[3px] after:rounded-full after:bg-[#8b91ff]":"text-[#aeb0bd] hover:text-white")}>{label}{id==="board"&&boardItems.length>0&&<span className="ml-2 rounded-full bg-white/10 px-1.5 py-0.5 text-[10px]">{boardItems.length}</span>}{id==="activity"&&activityItems.length>0&&<span className="ml-2 rounded-full bg-white/10 px-1.5 py-0.5 text-[10px]">{activityItems.length}</span>}{id==="wishlist"&&wishlistItems.length>0&&<span className="ml-2 rounded-full bg-white/10 px-1.5 py-0.5 text-[10px]">{wishlistItems.length}</span>}</button>)}
            </nav>
            {activeTab==="main" && <section className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(250px,.85fr)]">
              <div className="space-y-4">
                {interests.length>0 && <section className={sharedTabClass}><h2 className={tabTitleClass}>About me</h2><div className="mt-3 flex flex-wrap gap-2">{interests.map(item=><span key={item} className="rounded-full bg-[#343541] px-3 py-1.5 text-xs font-semibold text-[#e2dfeb]">{item}</span>)}</div></section>}
                {detailFields.filter(([key])=>String((p as any)[key]??"").trim()).length>0 && <section className={sharedTabClass}><h2 className={tabTitleClass}>A little more</h2><div className="mt-3 grid gap-x-5 gap-y-4 sm:grid-cols-2">{detailFields.filter(([key])=>key!=="favorites"&&String((p as any)[key]??"").trim()).map(([key,label])=><div key={key} className="min-w-0"><h3 className="text-[10px] font-bold uppercase tracking-wider text-[#999baa]">{label}</h3><p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-[#e4e2e9]">{String((p as any)[key])}</p></div>)}</div></section>}
              </div>
              <aside className="space-y-4">
                <section className={sharedTabClass}><div className="flex items-center justify-between gap-2"><h2 className={tabTitleClass}>Connections</h2><span className="text-xs text-[#9294a3]">{safeLinks.length}</span></div>{safeLinks.length>0?<div className="mt-3 space-y-2">{safeLinks.map(item=><a key={item.url} href={item.url} target="_blank" rel="noreferrer" className="flex min-h-14 min-w-0 items-center gap-3 rounded-xl bg-[#2b2c35] px-3 py-2 transition hover:bg-[#333541]"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#3b3c48] text-base">{connectionGlyph(item.label)}</span><span className="min-w-0 flex-1 truncate text-sm font-semibold text-[#e5e4eb]">{item.label}</span><ExternalLink size={13} className="shrink-0 text-[#999baa]"/></a>)}</div>:<p className="mt-3 rounded-xl border border-dashed border-white/10 p-4 text-sm text-[#9294a3]">No public connections linked yet.</p>}</section>
                <section className={sharedTabClass}><h2 className={tabTitleClass}>Little things</h2><div className="mt-3 grid grid-cols-3 gap-2 text-center"><div className="rounded-xl bg-[#2b2c35] p-3"><p className="text-xl font-bold text-white">{boardItems.length}</p><p className="mt-1 text-[10px] text-[#aeb0bd]">Board</p></div><div className="rounded-xl bg-[#2b2c35] p-3"><p className="text-xl font-bold text-white">{activityItems.length}</p><p className="mt-1 text-[10px] text-[#aeb0bd]">Activity</p></div><div className="rounded-xl bg-[#2b2c35] p-3"><p className="text-xl font-bold text-white">{wishlistItems.length}</p><p className="mt-1 text-[10px] text-[#aeb0bd]">Wishlist</p></div></div></section>
              </aside>
            </section>}
            {activeTab==="board" && <section className="mt-5 space-y-5" aria-labelledby="profile-board-heading"><header><h2 id="profile-board-heading" className="text-xl font-bold text-white">Their Board</h2><p className="mt-1 text-sm text-[#aeb0bd]">Favorites, collections, current rotations, and things worth keeping.</p></header>{boardGroups.length?boardGroups.map(([category,items])=><section key={category} className="space-y-3"><div className="flex items-center justify-between gap-3"><h3 className="text-sm font-bold text-[#e8e6ee]">{category}</h3><span className="text-xs text-[#9294a3]">{items.length} {items.length===1?"item":"items"}</span></div>{/rotation/i.test(category)?<div className="space-y-2">{items.map(item=><article key={item.id} className="flex min-w-0 items-center gap-3 rounded-xl border border-white/10 bg-[#24252d] p-3"><div className="h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-[#343541]">{item.imageUrl?<img src={item.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover"/>:<div className="grid h-full place-items-center text-xl">🎮</div>}</div><div className="min-w-0 flex-1"><h4 className="break-words text-sm font-semibold text-white">{item.title}</h4>{item.description&&<p className="mt-0.5 line-clamp-2 text-xs text-[#aeb0bd]">{item.description}</p>}{item.url&&<a href={item.url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs text-[#aeb1ff] underline">Open <ExternalLink size={10}/></a>}</div>{item.badge&&<span className="shrink-0 rounded-full bg-[#383946] px-2 py-1 text-[10px] font-semibold text-[#d7d6e1]">{item.badge}</span>}</article>)}</div>:<div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{items.map((item,index)=><article key={item.id} className="min-w-0 overflow-hidden rounded-xl border border-white/10 bg-[#24252d]"><div className="aspect-[4/5] overflow-hidden bg-[#343541]">{item.imageUrl?<img src={item.imageUrl} alt={item.title} loading="lazy" className="h-full w-full object-cover"/>:<div className="grid h-full place-items-center bg-gradient-to-br from-[#3b3346] via-[#3b3445] to-[#4a3844] text-3xl text-[#d2a8c5]">{["✿","♡","✧","☾"][index%4]}</div>}</div><div className="space-y-1 p-3"><h4 className="break-words text-sm font-semibold text-white">{item.title}</h4>{item.description&&<p className="line-clamp-2 text-xs leading-5 text-[#aeb0bd]">{item.description}</p>}{item.badge&&<span className="inline-flex rounded-full bg-[#383946] px-2 py-1 text-[10px] font-semibold text-[#d7d6e1]">{item.badge}</span>}</div></article>)}</div>}</section>):<div className={sharedTabClass+" py-12 text-center"}><div className="text-3xl text-[#c8a5c1]">✿</div><p className="mt-3 font-semibold text-white">The board is waiting for its first pin.</p><p className="mt-1 text-sm text-[#aeb0bd]">Favorites, photos, notes, collections, and current rotations will live here.</p></div>}</section>}
            {activeTab==="activity" && <section className="mt-5 space-y-4" aria-labelledby="profile-activity-heading"><header><h2 id="profile-activity-heading" className="text-xl font-bold text-white">Recent activity</h2><p className="mt-1 text-sm text-[#aeb0bd]">Updates this person has chosen to share.</p></header>{activityItems.length?<ol className="relative space-y-3 before:absolute before:bottom-5 before:left-[1.15rem] before:top-5 before:w-px before:bg-white/10">{activityItems.map(item=><li key={item.id} className="relative flex min-w-0 gap-3 rounded-xl border border-white/10 bg-[#24252d] p-3 sm:p-4"><span className="relative z-10 mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-[#777fe7]/40 bg-[#353958] text-xs text-[#c6caff]">✦</span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="break-words text-sm font-semibold text-white">{item.title}</h3>{item.badge&&<span className="rounded-full bg-[#383946] px-2 py-1 text-[10px] font-semibold text-[#d7d6e1]">{item.badge}</span>}</div>{item.description&&<p className="mt-1 text-sm text-[#b9bac6]">{item.description}</p>}<p className="mt-2 text-[11px] text-[#9294a3]">{item.category}{item.date?" · "+formatActivityDate(item.date):""}</p>{item.url&&<a href={item.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs text-[#aeb1ff] underline">Open <ExternalLink size={11}/></a>}</div>{item.imageUrl&&<img src={item.imageUrl} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-lg object-cover"/>}</li>)}</ol>:<div className={sharedTabClass+" py-12 text-center"}><div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#343541] text-xl">♡</div><p className="mt-3 font-semibold text-white">No recent activity to show.</p><p className="mx-auto mt-1 max-w-sm text-sm text-[#aeb0bd]">Only activities deliberately shared to this profile appear here. Private conversations and keepsakes stay private.</p></div>}</section>}
            {activeTab==="wishlist" && <section className="mt-5 space-y-4" aria-labelledby="profile-wishlist-heading"><header><div className="flex items-end justify-between gap-3"><h2 id="profile-wishlist-heading" className="text-xl font-bold text-white">Wishlist</h2><span className="text-xs text-[#aeb0bd]">{wishlistItems.length} {wishlistItems.length===1?"item":"items"}</span></div><p className="mt-1 text-sm text-[#aeb0bd]">Things they'd love to own, try, visit, or experience.</p></header>{wishlistItems.length?<div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{wishlistItems.map(item=><article key={item.id} className="min-w-0 overflow-hidden rounded-xl border border-white/10 bg-[#24252d]"><div className="relative aspect-[4/5] overflow-hidden bg-[#343541]">{item.imageUrl?<img src={item.imageUrl} alt={item.title} loading="lazy" className="h-full w-full object-cover"/>:<div className="grid h-full place-items-center bg-gradient-to-br from-[#3b3346] via-[#3b3445] to-[#4a3844] text-4xl text-[#d2a8c5]">♡</div>}{item.priority&&<span className="absolute left-2 top-2 rounded-full bg-black/75 px-2 py-1 text-[10px] font-semibold text-white">{item.priority}</span>}</div><div className="space-y-1.5 p-3"><span className="text-[10px] font-bold uppercase tracking-wider text-[#aeb1ff]">{item.category}</span><h3 className="break-words text-sm font-semibold text-white">{item.title}</h3>{item.description&&<p className="line-clamp-2 text-xs leading-5 text-[#aeb0bd]">{item.description}</p>}{item.price&&<p className="text-xs font-semibold text-[#e5e3eb]">{item.price}</p>}{item.url&&<a href={item.url} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-[#aeb1ff] underline">View item <ExternalLink size={11}/></a>}</div></article>)}</div>:<div className={sharedTabClass+" py-12 text-center"}><div className="text-3xl text-[#d2a8c5]">♡</div><p className="mt-3 font-semibold text-white">A few wishes will find their way here.</p><p className="mt-1 text-sm text-[#aeb0bd]">Gift ideas, games, books, experiences, and places they'd love to visit.</p></div>}</section>}
          </div>
        </article>
        <p className="text-center text-xs text-[#777987]">Only information marked public is shown here. Private answers and shared keepsakes stay private.</p>
      </div>
    </main>
  );
}
