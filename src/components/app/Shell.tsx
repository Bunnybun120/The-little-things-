import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { settingsQuery } from "@/lib/bank";
import { applyPageStudioPalette } from "@/lib/theme";
import { applyStudioElementOverrides, registerStudioElements } from "@/lib/studio-elements";
import { BookHeart, Compass, Gamepad2, Heart, House, LogOut, Mail, Search, UserRound, WandSparkles } from "lucide-react";
import { toast } from "sonner";

export function Shell({ children }: { children: ReactNode }) {
  const { email, isOwner } = useAuth();
  const siteSettings = useQuery(settingsQuery);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const routeSearch = useRouterState({ select: (s) => s.location.search as Record<string, string | undefined> });
  const isAuthRoute = pathname === "/login";
  const environment = pathname.startsWith("/romantic") || pathname.startsWith("/friendship") ? "messages" : pathname.startsWith("/keeps") ? "together" : pathname.startsWith("/bonus-game") ? "play" : "default";
  const activeHub = routeSearch["hub"] ?? "profile";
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
    const design = siteSettings.data?.studio_design;
    const page = pathname.startsWith("/romantic") ? "romantic" : pathname.startsWith("/friendship") ? "friendship" : pathname.startsWith("/jar") ? "jar" : pathname.startsWith("/bonus-game") ? "bonus" : "home";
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

  type NavItem = { to: string; label: string; icon: typeof House; exact?: boolean; hub?: string };
  const primary: NavItem[] = [
    { to: "/", label: "Home", icon: House, exact: true },
    { to: "/romantic", label: "Messages", icon: Heart },
    { to: "/keeps", label: "Together", icon: BookHeart, hub: "scrapbook" },
    { to: "/bonus-game", label: "Play", icon: Gamepad2 },
    { to: "/features", label: "Discover", icon: Compass },
    { to: "/keeps", label: "Profile", icon: UserRound, hub: "profile" },
  ] as const;
  return (
    <div className={`app-frame${isAuthRoute ? " auth-shell" : ""}`}>
      <div className="app-atmosphere" aria-hidden="true"><span>✧</span><span>✿</span><span>♡</span></div>
      <aside className="app-sidebar">
        <Link to="/" className="app-wordmark"><span className="app-mark">♡</span><span><b>The Little Things</b><small>BETWEEN US</small></span></Link>
        <div className="app-sidebar-label">YOUR LITTLE WORLD</div>
        <nav className="app-nav" aria-label="Main navigation">
          {primary.map((item) => {
            const Icon=item.icon;
            const active=item.exact ? pathname === item.to : item.to === "/keeps" ? pathname.startsWith("/keeps") && routeSearch["hub"] === item.hub : pathname.startsWith(item.to);
            return <Link key={item.label} to={item.to} {...(item.to === "/romantic" ? {search:{ch:0,q:0}} : item.hub ? {search:{tab:"our-world",hub:item.hub}} : {})} className={`app-nav-link${active ? " is-active" : ""}`}><Icon size={19}/><span>{item.label}</span>{active && <i/>}</Link>;
          })}
        </nav>
        <div className="app-sidebar-spacer"/>
        {isOwner && <div className="app-owner-tools"><span>YOUR WORKSHOP</span><Link to="/studio"><WandSparkles size={17}/> Creative Studio <span>↗</span></Link><Link to="/desk" search={{tab:"overview"}}><Mail size={17}/> Reply Desk</Link></div>}
        <div className="app-account">
          <span className="app-account-avatar">{email?.slice(0,1).toUpperCase() ?? "♡"}</span>
          <span className="app-account-copy">{email ? <><b>{email}</b><small>Signed in</small></> : <><b>Your account</b><small><Link to="/login">Sign in to save your place</Link></small></>}</span>
          {email && <button aria-label="Sign out" title="Sign out" onClick={() => void signOut()}><LogOut size={16}/></button>}
        </div>
      </aside>
      <div className="app-main-column">
        <header className="app-topbar">
          <div className="app-breadcrumb"><span>THE LITTLE THINGS</span><b>/</b><strong>{primary.find((item)=>item.hub ? pathname.startsWith("/keeps") && activeHub===item.hub : item.exact ? pathname===item.to : pathname.startsWith(item.to))?.label ?? (pathname.startsWith("/people") ? "Discover people" : "Your space")}</strong></div>
          <div className="app-top-actions"><Link to="/features" aria-label="Discover" title="Discover"><Search size={18}/></Link><Link to="/keeps" aria-label="Your profile" title="Your profile"><UserRound size={18}/></Link></div>
        </header>
        <main className="app-content" data-environment={environment}>{children}</main>
        <footer className="app-footer">made of small things &amp; a lot of heart <span>♡</span></footer>
      </div>
      <nav className="app-bottom-nav" aria-label="Main navigation">
        {primary.map((item) => {
          const Icon=item.icon;
          const active=item.exact ? pathname===item.to : item.to==="/keeps" ? pathname.startsWith("/keeps") && activeHub === item.hub : pathname.startsWith(item.to);
          return <Link key={item.label} to={item.to} {...(item.to==="/romantic"?{search:{ch:0,q:0}}:item.hub?{search:{tab:"our-world",hub:item.hub}}:{})} className={active?"is-active":""}><Icon size={19}/><span>{item.label}</span></Link>;
        })}
      </nav>
    </div>
  );
}
