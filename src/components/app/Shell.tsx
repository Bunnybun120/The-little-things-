import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import type { CSSProperties, ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { settingsQuery } from "@/lib/bank";
import { applyPageStudioPalette } from "@/lib/theme";
import { applyStudioElementOverrides, registerStudioElements } from "@/lib/studio-elements";
import { BookHeart, Flower2, Gamepad2, Heart, House, Mail, Sparkles, WandSparkles } from "lucide-react";
import { toast } from "sonner";

const correspondence = [
  { to: "/features", label: "Explore all features", note: "The full feature collection", icon: Sparkles },
  { to: "/", label: "The Front Porch", note: "Start here", icon: House },
  { to: "/romantic", label: "The Maybe-More File", note: "A little romance", icon: Heart },
  { to: "/friendship", label: "The Friend-Shaped File", note: "A new friendship", icon: Flower2 },
] as const;

const curiosities = [
  { to: "/jar", label: "The Little Question Jar", note: "Pick something unexpected", icon: Sparkles },
  { to: "/bonus-game", label: "The Bonus Game", note: "322 little side quests", icon: Gamepad2 },
  { to: "/keeps", label: "The Little Things", note: "Your private keepsake world", icon: BookHeart },
] as const;

export function Shell({ children }: { children: ReactNode }) {
  const { email, isOwner } = useAuth();
  const siteSettings = useQuery(settingsQuery);
  const labels = siteSettings.data?.studio_design?.navigation;
  const footer = siteSettings.data?.studio_design?.footer;
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isAuthRoute = pathname === "/login";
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

  return (
    <div className={`house-shell${isAuthRoute ? " auth-shell" : ""}`}>
      <div className="house-atmosphere" aria-hidden="true">
        <span className="atmosphere-sparkle sparkle-one">✧</span>
        <span className="atmosphere-sparkle sparkle-two">✦</span>
        <span className="atmosphere-flower flower-one">❀</span>
        <span className="atmosphere-flower flower-two">✿</span>
      </div>

      <aside className="house-sidebar">
        <Link to="/" className="house-brand" aria-label="The Little Things Between Us — home">
          <span className="brand-seal">♡</span>
          <span className="brand-name">The Little Things<br />Between Us</span>
          <span className="brand-caption">a collection of little conversations</span>
        </Link>

        <div className="sidebar-note">
          <span className="note-pin">✦</span>
          <p>Come in, get comfortable.<br />There's no such thing as<br />an answer that's too long.</p>
          <span className="note-signature">— with love, always</span>
        </div>

        <div className="nav-heading"><span>01</span> The correspondence</div>
        <nav className="house-nav" aria-label="The correspondence">
          {correspondence.map((item) => {
            const Icon = item.icon;
            const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
            const customLabel = item.to === "/" ? labels?.home : item.to === "/romantic" ? labels?.romantic : item.to === "/friendship" ? labels?.friendship : undefined;
            const content = <><span className="nav-icon"><Icon size={17} strokeWidth={1.65} /></span><span className="nav-copy"><span>{customLabel ?? item.label}</span><small>{item.note}</small></span><span className="nav-flourish" aria-hidden="true">›</span></>;
            return item.to === "/" ? (
              <Link key={item.to} to="/" activeOptions={{ exact: true }} className={`house-nav-link ${active ? "is-current" : ""}`}>{content}</Link>
            ) : (
              <Link key={item.to} to={item.to} {...(item.to === "/romantic" || item.to === "/friendship" ? { search: { ch: 0, q: 0 } } : {})} className={`house-nav-link ${active ? "is-current" : ""}`}>{content}</Link>
            );
          })}
        </nav>

        <div className="nav-heading nav-heading-spaced"><span>02</span> A little curiosity</div>
        <nav className="house-nav" aria-label="More to explore">
          {curiosities.map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.to);
            return (
              <Link key={item.to} to={item.to} className={`house-nav-link ${active ? "is-current" : ""}`}>
                <span className="nav-icon"><Icon size={17} strokeWidth={1.65} /></span>
                <span className="nav-copy"><span>{item.to === "/jar" ? labels?.jar ?? item.label : item.to === "/bonus-game" ? labels?.bonus ?? item.label : item.label}</span><small>{item.note}</small></span>
                <span className="nav-flourish" aria-hidden="true">›</span>
              </Link>
            );
          })}
        </nav>

        {isOwner && (
          <div className="private-drawer">
            <div className="nav-heading"><span>✉</span> Behind the scenes</div>
            <Link to="/studio" className={`studio-entry ${pathname.startsWith("/studio") || pathname.startsWith("/desk") ? "is-current" : ""}`}>
              <span className="studio-entry-icon"><WandSparkles size={19} /></span>
              <span><b>{labels?.studio ?? "The Creative Studio"}</b><small>Your private editing rooms</small></span>
              <span className="studio-entry-arrow">↗</span>
            </Link>
            <Link to="/desk" search={{ tab: "overview" }} className="quiet-desk-link"><Mail size={13} /> Classic Reply Desk</Link>
          </div>
        )}

        <div className="sidebar-bottom">
          <div className="sidebar-account">
            <span className="account-flower">✿</span>
            {email ? (
              <div className="account-copy"><span className="account-label">A little note from</span><b className="break-all">{email}</b><button onClick={() => void signOut()}>Put the key away · sign out</button></div>
            ) : (
              <div className="account-copy"><span className="account-label">Keep your place</span><Link to="/login">Sign in to save your answers ♡</Link></div>
            )}
          </div>
          <p className="sidebar-footer">made of small things &amp; a lot of heart</p>
        </div>
      </aside>

      <div className="house-main-column">
        <div className="site-decoration-layer" aria-hidden="true">
          {(siteSettings.data?.studio_design?.decorations ?? []).filter((d) => d.visible && d.page === (pathname === "/" ? "Front Porch" : pathname.startsWith("/romantic") ? "Romantic application" : pathname.startsWith("/friendship") ? "Friendship application" : pathname.startsWith("/jar") ? "Question Jar" : pathname.startsWith("/bonus-game") ? "Bonus Game" : pathname.startsWith("/keeps") ? "Little Things" : pathname === "/login" ? "Sign-in" : "")).map((d) => {
            const desktop = d.positions?.["desktop"] ?? d; const tablet = d.positions?.["tablet"] ?? desktop; const mobile = d.positions?.["mobile"] ?? tablet;
            const style = { "--deco-left-desktop": `${desktop.x}%`, "--deco-top-desktop": `${desktop.y}%`, "--deco-size-desktop": `${desktop.size}px`, "--deco-left-tablet": `${tablet.x}%`, "--deco-top-tablet": `${tablet.y}%`, "--deco-size-tablet": `${tablet.size}px`, "--deco-left-mobile": `${mobile.x}%`, "--deco-top-mobile": `${mobile.y}%`, "--deco-size-mobile": `${mobile.size}px`, opacity: d.opacity / 100, transform: `rotate(${d.rotate}deg)` } as CSSProperties;
            const asset = d.assetId ? siteSettings.data?.studio_design?.assets?.find((a) => a.id === d.assetId) : undefined;
            return <span key={d.id} className={`site-decoration ${d.animation && d.animation !== "none" ? `site-decoration-${d.animation}` : ""}`} style={style}>{asset ? <img src={asset.data} alt="" /> : d.glyph}</span>;
          })}
        </div>
        <header className="mobile-house-header">
          <Link to="/" className="mobile-brand"><span>♡</span> The Little Things Between Us</Link>
          {isOwner && <Link to="/studio" className="mobile-studio-link"><WandSparkles size={16} /> Studio</Link>}
        </header>
        <nav className="mobile-house-nav" aria-label="Main navigation">
          {correspondence.map((item) => {
            const Icon = item.icon;
            const className = pathname === item.to || (item.to !== "/" && pathname.startsWith(item.to)) ? "is-current" : "";
            const label = item.to === "/" ? labels?.home ?? item.label : item.to === "/romantic" ? labels?.romantic ?? item.label : item.to === "/friendship" ? labels?.friendship ?? item.label : item.label;
            return item.to === "/" ? <Link key={item.to} to="/" className={className}><Icon size={15} />{label.replace(/^The /, "")}</Link> : <Link key={item.to} to={item.to} {...(item.to === "/romantic" || item.to === "/friendship" ? { search: { ch: 0, q: 0 } } : {})} className={className}><Icon size={15} />{label.replace(/^The /, "")}</Link>;
          })}
          <Link to="/jar" className={pathname.startsWith("/jar") ? "is-current" : ""}><Sparkles size={15} /> {labels?.jar ?? "Question Jar"}</Link>
          <Link to="/bonus-game" className={pathname.startsWith("/bonus-game") ? "is-current" : ""}><Gamepad2 size={15} /> {labels?.bonus ?? "Bonus Game"}</Link>
          <Link to="/keeps" className={pathname.startsWith("/keeps") ? "is-current" : ""}><BookHeart size={15} /> Little Things</Link>
        </nav>
        <main className="house-content">
          {siteSettings.isError && pathname !== "/preview" && (
            <p role="alert" className="mb-5 rounded-xl border border-destructive/30 bg-card p-3 text-sm text-destructive">
              Some saved site content could not be loaded from Supabase. Please try again later.
            </p>
          )}
          {children}
          <footer className="house-footer"><span>❧</span> {footer ?? "made for the lovely little moments between hello and tell me more ♡"} <span>❧</span></footer>
        </main>
      </div>
    </div>
  );
}
