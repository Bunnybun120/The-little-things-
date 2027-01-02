/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { colorPaintStyle } from "@/lib/color-style";

type PublicProfile = { username: string; profile: { username?: string; displayName?: string; bio?: string; status?: string; statusBubbleStyle?: string; statusBubbleBackgroundColor?: string; statusBubbleTextColor?: string; statusBubbleBorderColor?: string; statusBubbleEmoji?: string; statusPresence?: string; statusPresenceShape?: string; statusPresenceColor?: string; age?: string; birthday?: string; importantDate?: string; anniversary?: string; conversion?: string; abortion?: string; lgbtq?: string; hobbies?: string; favorites?: string; personalityStyle?: string; lifestyle?: string; values?: string; music?: string; filmsBooks?: string; funFacts?: string; thingsToKnow?: string; appearance?: string; bodyType?: string; height?: string; style?: string; loveLanguage?: string; conflictStyle?: string; affection?: string; idealRelationship?: string; greenFlags?: string; dealbreakers?: string; boundaries?: string; relationshipHistory?: string; religion?: string; children?: string; marriage?: string; politicalValues?: string; photoPreferences?: string; profileBackgroundColor?: string; profileSurfaceColor?: string; profileAccentColor?: string; profileTextColor?: string; pronouns?: string; location?: string; photoURL?: string; photoPath?: string; bannerURL?: string; bannerPath?: string; bannerPosition?: string; profileTheme?: string; profileLayout?: string; interests?: string[] | string; highlights?: string[] | string; socialLinks?: string[] | Record<string,string> | string } };
function safeHttpsUrl(value?: string) { try { const url = new URL(value ?? ""); return url.protocol === "https:" ? url.href : undefined; } catch { return undefined; } }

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
  const bannerURL = publicMedia.data?.bannerURL ?? safeHttpsUrl(p.bannerURL);
  const photoURL = publicMedia.data?.photoURL ?? safeHttpsUrl(p.photoURL);
  const interests = Array.isArray(p.interests) ? p.interests : typeof p.interests === "string" ? p.interests.split(",").map(x=>x.trim()).filter(Boolean) : [];
  const highlights = Array.isArray(p.highlights) ? p.highlights : typeof p.highlights === "string" ? p.highlights.split("\n").map(x=>x.trim()).filter(Boolean) : [];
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
  const statusRadius = statusVariant === "soft" ? "18px" : statusVariant === "outline" ? "18px" : statusVariant === "glass" ? "16px" : "999px";
  const statusBubbleClass = statusVariant === "minimal" ? "border-0 border-b-2 rounded-none px-1.5 py-1 shadow-none bg-transparent" : statusVariant === "outline" ? "bg-transparent shadow-none" : statusVariant === "glass" ? "backdrop-blur-md shadow-lg" : "shadow-sm";
  const presenceColors: Record<string,string> = { online: "#43b581", idle: "#faa61a", dnd: "#f04747", invisible: "#747f8d" };
  const presenceShape = String(p.statusPresenceShape ?? "dot");
  const presenceColor = String(p.statusPresenceColor ?? presenceColors[p.statusPresence ?? "online"] ?? presenceColors["online"]);
  const presenceGlyph: Record<string,string> = { moon: "☾", star: "★", heart: "♥", diamond: "◆", sparkle: "✦" };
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
            <span role="img" aria-label={(p.statusPresence??"online")+" presence"} title={p.statusPresence??"online"} className={"absolute bottom-0 right-0 z-20 grid place-items-center shadow-sm "+(presenceShape==="dot"?"h-6 w-6 rounded-full border-[3px] border-white":"h-7 w-7 bg-transparent text-2xl font-black leading-none")} style={presenceShape==="dot"?{backgroundColor:presenceColor}:{color:presenceColor,textShadow:"0 1px 2px rgba(0,0,0,.35)"}}>{presenceShape==="dot"?"":presenceGlyph[presenceShape]??"✦"}</span>
          </div>
          <div className="min-w-0 flex-1 pt-1">
            {p.status && <div className={"relative inline-flex max-w-full items-center gap-2 border px-4 py-2.5 text-sm font-medium "+(statusVariant==="thinking"?"rounded-[48%] px-5 py-3":statusVariant==="excited"?"rounded-[38%_48%_42%_45%] px-5 py-3":statusVariant==="shouting"?"rounded-[8px] px-4 py-2.5":statusVariant==="whispering"?"rounded-[45%_55%_48%_52%] border-dashed px-4 py-2":"rounded-2xl")} style={{...colorPaintStyle(statusBackground),...colorPaintStyle(statusBorder,"border"),borderWidth:statusVariant==="whispering"?"1.5px":"1px",boxShadow:statusVariant==="excited"?"0 0 0 2px "+statusBorder+", 0 3px 12px rgba(0,0,0,.08)":undefined}}><span aria-hidden="true" className="absolute -bottom-[7px] left-5 h-3 w-3 rotate-45 border-b border-r" style={{backgroundColor:statusBackground,borderColor:statusBorder,borderWidth:"0 1px 1px 0"}}/>{statusVariant==="thinking"&&<span aria-hidden="true" className="absolute -bottom-4 left-5 flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-full border" style={{backgroundColor:statusBackground,borderColor:statusBorder}}/><i className="h-1.5 w-1.5 rounded-full border" style={{backgroundColor:statusBackground,borderColor:statusBorder}}/><i className="h-1 w-1 rounded-full border" style={{backgroundColor:statusBackground,borderColor:statusBorder}}/></span>}{statusVariant==="excited"&&<span aria-hidden="true" className="absolute -top-2 -right-2 text-lg" style={colorPaintStyle(statusBorder,"text")}>✦</span>}<span className="min-w-0 break-words" style={colorPaintStyle(statusText,"text")}>{p.statusBubbleEmoji?String(p.statusBubbleEmoji)+" ":""}{p.status}</span></div>}
          </div>
        </div>
        <h1 className="mt-4 font-serif text-4xl" style={colorPaintStyle(theme.accent,"text")}>{p.displayName || p.username}</h1>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground"><span>@{p.username || username}</span>{p.pronouns && <span>· {p.pronouns}</span>}<span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">Public profile</span></div>
        {p.bio && <p className="mt-5 max-w-2xl whitespace-pre-wrap text-base leading-7" style={{color:profileText}}>{p.bio}</p>}{p.location && <p className="mt-2 text-sm text-muted-foreground">⌖ {p.location}</p>}
        <div className="mt-6 flex flex-wrap gap-3"><a href={userId?"/keeps?tab=together":"/login"} className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground">Create a connection invite ♡</a><span className="self-center text-xs text-muted-foreground">Make an invite code to share with them. Shared spaces open only after both people accept.</span></div>
        {detailFields.filter(([key])=>String((p as any)[key]??"").trim()).length>0 && <section className="mt-7 grid gap-3 sm:grid-cols-2">{detailFields.filter(([key])=>String((p as any)[key]??"").trim()).map(([key,label])=><article key={key} className="rounded-2xl border p-4" style={{...colorPaintStyle(theme.accent,"border"),background:/^(?:linear|radial|conic)-gradient\(/i.test(theme.accent)?theme.accent:theme.accent+"0b"}}><h2 className="text-xs font-semibold uppercase tracking-wider" style={colorPaintStyle(theme.accent,"text")}>{label}</h2><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6" style={{color:profileText}}>{String((p as any)[key])}</p></article>)}</section>}
        {interests.length>0 && <section className="mt-7"><h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Things I love</h2><div className="mt-3 flex flex-wrap gap-2">{interests.map(item=><span key={item} className="rounded-full bg-secondary px-3 py-1.5 text-sm">{item}</span>)}</div></section>}
        {highlights.length>0 && <section className="mt-7"><h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground"><Sparkles size={15}/> Little highlights</h2><ul className="mt-3 grid gap-2 sm:grid-cols-2">{highlights.map(item=><li key={item} className="rounded-xl bg-muted/60 p-3 text-sm">{item}</li>)}</ul></section>}
        {safeLinks.length>0 && <section className="mt-7"><h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Find me elsewhere</h2><div className="mt-3 flex flex-wrap gap-2">{safeLinks.map(item=><a key={item.url} href={item.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium">{item.label} <ExternalLink size={13}/></a>)}</div></section>}
      </div>
    </article>
    <p className="text-center text-xs text-muted-foreground">This is the public part of this person's profile. Private answers and shared keepsakes are not included.</p>
  </main>;
}
