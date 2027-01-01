/* eslint-disable @typescript-eslint/no-explicit-any */
import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { settingsQuery } from "@/lib/bank";
import { applyPageStudioPalette } from "@/lib/theme";
import { applyStudioElementOverrides, registerStudioElements } from "@/lib/studio-elements";
import { BookHeart, Compass, Eye, Gamepad2, Heart, House, LogOut, Mail, Search, UserRound, WandSparkles, MessageCircle, Users, Sparkles, LayoutGrid, LockKeyhole } from "lucide-react";
import { toast } from "sonner";

export function Shell({ children }: { children: ReactNode }) {
  const { email, isOwner, userId } = useAuth();
  const siteSettings = useQuery(settingsQuery);
  const userProfile = useQuery({ queryKey: ["lt-hub-profile", userId], enabled: Boolean(userId), staleTime: 60_000, queryFn: async () => { const { data, error } = await (supabase as any).rpc("get_little_things_profile", { p_user_id: userId }); if (error) throw error; return data?.[0] ?? null; } });
  const inboxUnread = useQuery({
    queryKey: ["lt-direct-message-unread-count", userId],
    enabled: Boolean(userId),
    refetchInterval: 30_000,
    queryFn: async () => {
      const { count, error } = await (supabase as any)
        .from("little_things_direct_messages")
        .select("id", { count: "exact", head: true })
        .eq("recipient_id", userId)
        .is("read_at", null);
      if (error) throw error;
      return count ?? 0;
    },
  });
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const routeSearch = useRouterState({ select: (s) => s.location.search as Record<string, string | undefined> });
  const isAuthRoute = pathname === "/login";
  const isStudioRoute = pathname === "/studio";
  const environment = pathname.startsWith("/romantic") || pathname.startsWith("/friendship") ? "messages" : pathname.startsWith("/keeps") ? "together" : pathname.startsWith("/bonus-game") || pathname.startsWith("/play") ? "play" : "default";
  const activeHub = routeSearch["hub"] ?? "profile";
  const navigationLabels = siteSettings.data?.studio_design?.navigation;
  const navLabel = (key: keyof NonNullable<typeof navigationLabels>, fallback: string) => navigationLabels?.[key]?.trim() || fallback;
  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (cause) {
      console.error("[Auth] Sign-out failed.", cause);
      toast.error(cause instanceof Error ? cause.message : "You couldn't be signed out. Please try again.");
    }
  };
  useEffect(() => {
    const root = document.documentElement;
    const profile = userProfile.data?.profile ?? {};
    const accent = typeof profile.appAccentColor === "string" && /^#[0-9a-f]{6}$/i.test(profile.appAccentColor) ? profile.appAccentColor : "";
    if (accent) {
      const hex = accent.slice(1);
      const r = parseInt(hex.slice(0,2),16) / 255, g = parseInt(hex.slice(2,4),16) / 255, b = parseInt(hex.slice(4,6),16) / 255;
      const linear = [r,g,b].map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
      const luminance = .2126 * linear[0]! + .7152 * linear[1]! + .0722 * linear[2]!;
      root.style.setProperty("--primary", accent);
      root.style.setProperty("--berry", accent);
      root.style.setProperty("--ring", accent);
      root.style.setProperty("--primary-foreground", luminance > .42 ? "#30232a" : "#fffaf7");
    } else {
      root.style.removeProperty("--primary");
      root.style.removeProperty("--berry");
      root.style.removeProperty("--ring");
      root.style.removeProperty("--primary-foreground");
    }
    const width = profile.appContentWidth === "comfortable" ? "1180px" : profile.appContentWidth === "wide" ? "1600px" : "100%";
    root.style.setProperty("--app-content-max", width);
    root.dataset["userDensity"] = ["compact","cozy","spacious"].includes(profile.appDensity) ? profile.appDensity : "cozy";
    root.dataset["userMotion"] = profile.appMotion === "reduced" ? "reduced" : "system";
    return () => {
      root.style.removeProperty("--primary");
      root.style.removeProperty("--berry");
      root.style.removeProperty("--ring");
      root.style.removeProperty("--primary-foreground");
      root.style.removeProperty("--app-content-max");
      delete root.dataset["userDensity"];
      delete root.dataset["userMotion"];
    };
  }, [userProfile.data?.profile]);
  useEffect(() => {
    const design = siteSettings.data?.studio_design;
    const page = pathname.startsWith("/romantic") ? "romantic" : pathname.startsWith("/friendship") ? "friendship" : pathname.startsWith("/jar") ? "jar" : pathname.startsWith("/bonus-game") || pathname.startsWith("/play") ? "bonus" : "home";
    applyPageStudioPalette(design, page);
  }, [pathname, siteSettings.data?.studio_design]);
  useEffect(() => {
    const design = siteSettings.data?.studio_design;
    if (!design) return;
    // Assign the same deterministic IDs used by the Studio iframe, then apply
    // saved properties by ID. Old selector-keyed backups remain supported.
    const applyLegacyOverrides = (root: ParentNode) => {
      for (const [legacySelector, styles] of Object.entries(design.elementStyles ?? {})) {
        if (!legacySelector.startsWith("#") && !legacySelector.startsWith("body ")) continue;
        try {
          root.querySelectorAll<HTMLElement>(legacySelector).forEach((element) => {
            for (const [key, value] of Object.entries(styles)) {
              if (typeof value === "string") (element.style as unknown as Record<string, string>)[key] = value;
            }
          });
        } catch { /* An older selector may no longer exist after a page update. */ }
      }
      for (const [legacySelector, text] of Object.entries(design.elementText ?? {})) {
        if (!legacySelector.startsWith("#") && !legacySelector.startsWith("body ")) continue;
        try {
          root.querySelectorAll(legacySelector).forEach((element) => {
            if (element.children.length === 0 && element.textContent !== text) element.textContent = text;
          });
        } catch { /* Ignore stale legacy selectors. */ }
      }
    };
    registerStudioElements(document);
    applyStudioElementOverrides(document, design.elementStyles ?? {}, design.elementText ?? {});
    applyLegacyOverrides(document);

    // Some application routes hydrate their question content after the shell.
    // Apply overrides only to new subtrees instead of rescanning the whole page
    // on every React DOM update.
    const pending = new Set<Element>();
    let frame = 0;
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node.nodeType === Node.ELEMENT_NODE) pending.add(node as Element);
        }
      }
      if (!pending.size || frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const roots = [...pending].filter((element) => ![...pending].some((other) => other !== element && other.contains(element)));
        pending.clear();
        for (const root of roots) {
          registerStudioElements(document, root);
          applyStudioElementOverrides(root, design.elementStyles ?? {}, design.elementText ?? {});
          applyLegacyOverrides(root);
        }
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [pathname, siteSettings.data?.studio_design]);

  type NavItem = { to: string; label: string; displayLabel?: string; icon: typeof House; exact?: boolean; hub?: string };
  const primary: NavItem[] = [
    { to: "/", label: "Home", displayLabel: navLabel("home", "Home"), icon: House, exact: true },
    { to: "/romantic", label: "Conversations", displayLabel: navLabel("romantic", "Conversations"), icon: Heart },
    { to: "/messages", label: "Inbox", displayLabel: navLabel("inbox", "Inbox"), icon: MessageCircle },
    { to: "/keeps", label: "Together", displayLabel: navLabel("together", "Together"), icon: BookHeart, hub: "scrapbook" },
    { to: "/play", label: "Play", displayLabel: navLabel("play", "Play"), icon: Gamepad2 },
    { to: "/features", label: "Discover", displayLabel: navLabel("discover", "Discover"), icon: Compass },
    { to: "/keeps", label: "Profile", displayLabel: navLabel("profile", "Profile"), icon: UserRound, hub: "profile" },
  ];

  // Every non-home environment owns the primary navigation rail. This is
  // intentionally independent of authentication so visitors get the same IA.
  type ContextLink = { to: string; label: string; icon: typeof House; search?: Record<string, string> };
  const context = (() : { title: string; links: ContextLink[] } | null => {
    if (pathname === "/" || pathname === "/login") return null;
    if (pathname.startsWith("/studio")) return { title: "CREATIVE STUDIO", links: [
      {to:"/studio",label:navLabel("studio","Studio workrooms"),icon:WandSparkles},
    ]};
    if (pathname.startsWith("/desk")) return { title:"REPLY DESK", links:[
      {to:"/desk",label:"Overview",icon:LayoutGrid,search:{tab:"overview"}},
      {to:"/desk",label:"Questions & replies",icon:Mail,search:{tab:"questions"}},
      {to:"/desk",label:"Response preview",icon:Eye,search:{tab:"response-preview"}},
      {to:"/desk",label:"Chapters",icon:BookHeart,search:{tab:"chapters"}},
      {to:"/desk",label:"Little interruptions",icon:Sparkles,search:{tab:"interstitials"}},
      {to:"/desk",label:"Words & settings",icon:Search,search:{tab:"settings"}},
      {to:"/desk",label:"Respondents",icon:Users,search:{tab:"respondents"}},
      {to:"/desk",label:"Recovered archive",icon:LayoutGrid,search:{tab:"archive"}},
      {to:"/desk",label:"Bonus Game",icon:Gamepad2,search:{tab:"bonus-game"}},
      {to:"/desk",label:"Backups & safety",icon:LayoutGrid,search:{tab:"backups"}},
    ]};
    if (pathname.startsWith("/messages"))
      return {title:"PRIVATE INBOX",links:[
        {to:"/messages",label:"Private messages",icon:MessageCircle},
        {to:"/keeps",label:"Connection setup",icon:Users,search:{tab:"together"}},
      ]};
    if (pathname.startsWith("/romantic") || pathname.startsWith("/friendship"))
      return {title:"MESSAGES",links:[
        {to:"/romantic",label:navLabel("romantic","Romantic"),icon:Heart,search:{ch:"0",q:"0"}},
        {to:"/friendship",label:navLabel("friendship","Friendship"),icon:Users},
      ]};
    if (pathname.startsWith("/keeps") || pathname.startsWith("/jar"))
      return {title:"OUR SHARED SPACE",links:[
        {to:"/keeps",label:navLabel("together","Our shared space"),icon:BookHeart,search:{tab:"our-world",hub:"scrapbook"}},
        {to:"/keeps",label:navLabel("profile","Profiles"),icon:UserRound,search:{tab:"our-world",hub:"profile"}},
        {to:"/keeps",label:"Personality & connection",icon:Heart,search:{tab:"our-world",hub:"personality"}},
        {to:"/keeps",label:"Privacy & sharing",icon:Users,search:{tab:"our-world",hub:"privacy"}},
        {to:"/keeps",label:"Connection setup",icon:Users,search:{tab:"together"}},
        {to:"/keeps",label:"The Vault",icon:BookHeart,search:{tab:"vault"}},
        {to:"/keeps",label:"Then & Now",icon:Heart,search:{tab:"then"}},
        {to:"/keeps",label:"Surprise Letters",icon:Mail,search:{tab:"letters"}},
        {to:"/keeps",label:"Memory Map",icon:LayoutGrid,search:{tab:"map"}},
        {to:"/keeps",label:"Answer Reactions",icon:Heart,search:{tab:"reactions"}},
        {to:"/keeps",label:"Little Challenge",icon:Gamepad2,search:{tab:"challenge"}},
        {to:"/keeps",label:"Compatibility",icon:Sparkles,search:{tab:"constellation"}},
        {to:"/keeps",label:"Your Little Ending",icon:BookHeart,search:{tab:"ending"}},
        {to:"/keeps",label:"Little Secrets",icon:LockKeyhole,search:{tab:"secret-notes"}},
        {to:"/keeps",label:"Discoveries",icon:Sparkles,search:{tab:"discoveries"}},
        {to:"/jar",label:navLabel("jar","Prompt jar"),icon:Sparkles},
      ]};
    if (pathname.startsWith("/play") || pathname.startsWith("/bonus-game"))
      return {title:"PLAY TOGETHER",links:[
        {to:"/play",label:navLabel("play","Game directory"),icon:Gamepad2},
        {to:"/bonus-game",label:navLabel("bonus","Bonus game"),icon:Sparkles},
      ]};
    if (pathname.startsWith("/features") || pathname.startsWith("/people"))
      return {title:"DISCOVER",links:[
        {to:"/features",label:navLabel("discover","Explore features"),icon:Compass},
        {to:"/people",label:"People",icon:Users},
      ]};
    if (pathname.startsWith("/u/"))
      return {title:"PROFILE",links:[
        {to:pathname,label:"Profile",icon:UserRound},
        {to:"/keeps",label:"Shared space",icon:BookHeart,search:{tab:"our-world",hub:"scrapbook"}},
        {to:"/romantic",label:"Messages",icon:MessageCircle,search:{ch:"0",q:"0"}},
      ]};
    return {title:"YOUR SPACE",links:[
      {to:"/features",label:"Discover",icon:Compass},
      {to:"/people",label:"People",icon:Users},
      {to:"/play",label:"Play",icon:Gamepad2},
      {to:"/keeps",label:"Shared space",icon:BookHeart,search:{tab:"our-world",hub:"scrapbook"}},
    ]};
  })();
  const isContextActive = (item: ContextLink) => item.to === pathname && (!item.search || Object.entries(item.search).every(([key,value]) => String(routeSearch[key] ?? "") === value));
  const savedNavOrder = Array.isArray(userProfile.data?.profile?.appNavOrder) ? (userProfile.data.profile.appNavOrder as string[]).map(label => label === "Messages" ? "Conversations" : label) : [];
  const orderedPrimary = [...primary].sort((a,b) => { const ai=savedNavOrder.indexOf(a.label), bi=savedNavOrder.indexOf(b.label); return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi); });
  const isNavActive = (item: NavItem) => {
    if (item.hub) return pathname.startsWith("/keeps") && (item.hub === "scrapbook" ? activeHub !== "profile" : activeHub === item.hub);
    if (item.exact) return pathname === item.to;
    if (item.label === "Conversations") return pathname.startsWith("/romantic") || pathname.startsWith("/friendship");
    if (item.label === "Inbox") return pathname.startsWith("/messages");
    if (item.label === "Play") return pathname.startsWith("/play") || pathname.startsWith("/bonus-game");
    if (item.label === "Discover") return pathname.startsWith("/features") || pathname.startsWith("/people");
    return pathname.startsWith(item.to);
  };
  return (
    <div className={`app-frame${isAuthRoute ? " auth-shell" : ""}${context ? " contextual-shell" : ""}${isStudioRoute ? " studio-context-shell" : ""}`}>
      <div className="app-atmosphere" aria-hidden="true"><span>✧</span><span>✿</span><span>♡</span></div>
      {!context && !isStudioRoute && <aside className="app-sidebar">
        <Link to="/" className="app-wordmark"><span className="app-mark">♡</span><span><b>The Little Things</b><small>BETWEEN US</small></span></Link>
        <div className="app-sidebar-label">YOUR LITTLE WORLD</div>
        <nav className="app-nav" aria-label="Main navigation">
          {orderedPrimary.map((item) => {
            const Icon=item.icon;
            const active=item.exact ? pathname === item.to : item.to === "/keeps" ? pathname.startsWith("/keeps") && routeSearch["hub"] === item.hub : pathname.startsWith(item.to);
            return <Link key={item.label} to={item.to} {...(item.to === "/romantic" ? {search:{ch:0,q:0}} : item.hub ? {search:{tab:"our-world",hub:item.hub}} : {})} className={`app-nav-link${active ? " is-active" : ""}`}><Icon size={19}/><span>{item.displayLabel ?? item.label}</span>{item.label === "Inbox" && Boolean(inboxUnread.data) && <b className="app-nav-count">{inboxUnread.data}</b>}{active && <i/>}</Link>;
          })}
        </nav>
        <div className="app-sidebar-spacer"/>
        {isOwner && <div className="app-owner-tools"><span>YOUR WORKSHOP</span><Link to="/studio"><WandSparkles size={17}/> Creative Studio <span>↗</span></Link><Link to="/desk" search={{tab:"overview"}}><Mail size={17}/> Reply Desk</Link></div>}
        <div className="app-account">
          <span className="app-account-avatar">{email?.slice(0,1).toUpperCase() ?? "♡"}</span>
          <span className="app-account-copy">{email ? <><b>{email}</b><small>Signed in</small></> : <><b>Your account</b><small><Link to="/login">Sign in to save your place</Link></small></>}</span>
          {email && <button aria-label="Sign out" title="Sign out" onClick={() => void signOut()}><LogOut size={16}/></button>}
        </div>
      </aside>}
      {context && !isStudioRoute && <aside className="app-context-sidebar" aria-label={context.title}>
        <Link to="/" className="app-wordmark"><span className="app-mark">♡</span><span><b>The Little Things</b><small>BETWEEN US</small></span></Link>
        <div className="app-sidebar-label">{context.title}</div>
        <nav className="app-nav" aria-label={context.title}>
          {context.links.map((item) => { const Icon=item.icon; const active=isContextActive(item); return <Link key={item.label} to={item.to} {...(item.search ? {search:item.search as any} : {})} className={`app-nav-link${active ? " is-active" : ""}`}><Icon size={19}/><span>{item.label}</span>{active && <i/>}</Link>; })}
        </nav>
        <div className="app-sidebar-spacer"/>
        <div className="app-context-account">{email ? <><b>{email}</b><small>Signed in</small></> : <><b>Just looking around?</b><small>Explore public areas freely.</small><Link to="/login">Sign in or create an account</Link></>}</div>
      </aside>}
      {context && !isStudioRoute && <nav className="app-context-bottom" aria-label={context.title}>
        {context.links.map((item) => { const Icon=item.icon; const active=isContextActive(item); return <Link key={item.label} to={item.to} {...(item.search ? {search:item.search as any} : {})} className={active ? "is-active" : ""}><Icon size={18}/><span>{item.label}</span></Link>; })}
      </nav>}
      <div className="app-main-column">
        <header className="app-topbar">
          <div className="app-breadcrumb"><span>THE LITTLE THINGS</span><b>/</b><strong>{orderedPrimary.find(isNavActive)?.displayLabel ?? orderedPrimary.find(isNavActive)?.label ?? (pathname.startsWith("/people") ? "Discover people" : "Your space")}</strong></div>
          <div className="app-top-actions"><Link to="/" aria-label="Go to Home" title="Home"><House size={18}/></Link><Link to="/messages" aria-label="Private inbox" title="Inbox"><MessageCircle size={18}/>{Boolean(inboxUnread.data) && <b className="app-top-action-count">{inboxUnread.data}</b>}</Link><Link to="/features" aria-label="Discover" title="Discover"><Search size={18}/></Link><Link to="/keeps" aria-label="Your profile" title="Your profile"><UserRound size={18}/></Link></div>
        </header>
        <main className={`app-content${pathname === "/" ? " app-content--home" : " app-content--extended"}`} data-environment={environment} data-route={pathname}>{pathname === "/" ? children : <div className="extended-page-frame">{children}</div>}</main>
        <footer className="app-footer">made of small things &amp; a lot of heart <span>♡</span></footer>
      </div>
      {!isStudioRoute && <nav className="app-bottom-nav" aria-label="Main navigation">
        {orderedPrimary.map((item) => {
          const Icon=item.icon;
          const active=isNavActive(item);
          return <Link key={item.label} to={item.to} {...(item.to==="/romantic"?{search:{ch:0,q:0}}:item.hub?{search:{tab:"our-world",hub:item.hub}}:{})} className={active?"is-active":""}><Icon size={19}/><span>{item.displayLabel ?? item.label}</span>{item.label === "Inbox" && Boolean(inboxUnread.data) && <b className="app-nav-count">{inboxUnread.data}</b>}</Link>;
        })}
      </nav>}
    </div>
  );
}
