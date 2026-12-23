import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { settingsQuery, type StudioDesign } from "@/lib/bank";

export const THEMES = [
  { slug: "rosewater", label: "Rosewater Blush" },
  { slug: "champagne", label: "Champagne & Espresso" },
  { slug: "scrapbook", label: "Vintage Scrapbook" },
  { slug: "evening", label: "Evening Paper" },
] as const;
export type ThemeSlug = (typeof THEMES)[number]["slug"];

const THEME_CACHE_KEY = "ltbu:theme-snapshot:v1";
const THEME_STYLE_PROPERTIES = [
  "--background", "--foreground", "--primary", "--primary-foreground", "--rose", "--berry", "--gold",
  "--card", "--card-foreground", "--popover", "--popover-foreground", "--secondary", "--secondary-foreground",
  "--muted", "--muted-foreground", "--accent", "--accent-foreground", "--border", "--input", "--ring",
  "--sidebar", "--sidebar-foreground", "--sidebar-primary", "--sidebar-primary-foreground", "--sidebar-accent",
  "--sidebar-accent-foreground", "--sidebar-border", "--sidebar-ring", "--blush", "--rosewater", "--petal",
  "--lavender", "--mauve", "--peach", "--champagne", "--champagne-ink", "--sage", "--sage-ink", "--lace",
  "--dot", "--shadow-soft", "--site-max-width", "--site-width-desktop", "--site-width-tablet", "--site-width-mobile", "--site-padding-desktop", "--site-padding-tablet", "--site-padding-mobile", "--site-type-scale-desktop", "--site-type-scale-tablet", "--site-type-scale-mobile", "--studio-heading-font", "--studio-body-font",
  "--studio-heading-scale", "--studio-body-scale", "--studio-letter-spacing", "--studio-line-height",
  "--studio-motion-intensity", "--studio-motion-speed", "--studio-card-radius",
];

function persistThemeSnapshot(root: HTMLElement = document.documentElement) {
  try {
    const styles: Record<string, string> = {};
    for (const name of THEME_STYLE_PROPERTIES) {
      const value = root.style.getPropertyValue(name);
      if (value) styles[name] = value;
    }
    const data: Record<string, string> = {};
    for (const name of [
      "ornaments", "motion", "studioFont", "studioAnimations", "studioHover", "studioReveal",
      "studioCardShadow", "studioCardBorder", "hideOrnamentsDesktop", "hideOrnamentsTablet", "hideOrnamentsMobile",
    ]) {
      const value = root.dataset[name];
      if (value) data[name] = value;
    }
    localStorage.setItem(THEME_CACHE_KEY, JSON.stringify({
      version: 1,
      theme: root.getAttribute("data-theme") ?? "rosewater",
      styles,
      data,
    }));
  } catch {
    // Storage can be unavailable in private browsing; the live theme still applies.
  }
}

/** Keep every semantic surface token in step with the active palette. */
function applyPaletteTokens(
  palette: StudioDesign["palette"],
  root: HTMLElement,
  semantic?: StudioDesign["semanticColors"],
) {
  const { paper, ink, rose, berry, gold } = palette;
  const set = (name: string, value: string) => root.style.setProperty(name, value);
  set("--background", paper);
  set("--foreground", ink);
  set("--primary", rose);
  set("--primary-foreground", paper);
  set("--rose", rose);
  set("--berry", berry);
  set("--gold", gold);
  set("--card", `color-mix(in srgb, ${paper} 94%, ${rose})`);
  set("--card-foreground", ink);
  set("--popover", `color-mix(in srgb, ${paper} 96%, ${rose})`);
  set("--popover-foreground", ink);
  set("--secondary", `color-mix(in srgb, ${paper} 82%, ${rose})`);
  set("--secondary-foreground", berry);
  set("--muted", `color-mix(in srgb, ${paper} 90%, ${ink})`);
  set("--muted-foreground", `color-mix(in srgb, ${ink} 70%, ${paper})`);
  set("--accent", `color-mix(in srgb, ${paper} 82%, ${gold})`);
  set("--accent-foreground", berry);
  set("--border", `color-mix(in srgb, ${paper} 76%, ${ink})`);
  set("--input", `color-mix(in srgb, ${paper} 72%, ${ink})`);
  set("--ring", rose);
  set("--sidebar", `color-mix(in srgb, ${paper} 88%, ${rose})`);
  set("--sidebar-foreground", ink);
  set("--sidebar-primary", rose);
  set("--sidebar-primary-foreground", paper);
  set("--sidebar-accent", `color-mix(in srgb, ${paper} 92%, ${gold})`);
  set("--sidebar-accent-foreground", berry);
  set("--sidebar-border", `color-mix(in srgb, ${paper} 76%, ${ink})`);
  set("--sidebar-ring", rose);
  set("--blush", `color-mix(in srgb, ${paper} 84%, ${rose})`);
  set("--rosewater", `color-mix(in srgb, ${paper} 78%, ${rose})`);
  set("--petal", `color-mix(in srgb, ${paper} 70%, ${rose})`);
  set("--lavender", `color-mix(in srgb, ${paper} 84%, ${berry})`);
  set("--mauve", berry);
  set("--peach", `color-mix(in srgb, ${paper} 80%, ${gold})`);
  set("--champagne", `color-mix(in srgb, ${paper} 78%, ${gold})`);
  set("--champagne-ink", berry);
  set("--sage", `color-mix(in srgb, ${paper} 84%, ${ink})`);
  set("--sage-ink", ink);
  set("--lace", `color-mix(in srgb, ${paper} 90%, ${gold})`);
  set("--dot", `color-mix(in srgb, ${paper} 82%, ${rose})`);
  set("--shadow-soft", `0 14px 36px -12px color-mix(in srgb, ${berry} 22%, transparent), 0 2px 0 color-mix(in srgb, ${gold} 12%, transparent)`);
  if (semantic) {
    const overrides: Array<[keyof NonNullable<StudioDesign["semanticColors"]>, string]> = [
      ["surface", "--card"], ["surfaceText", "--card-foreground"],
      ["secondary", "--secondary"], ["secondaryText", "--secondary-foreground"],
      ["muted", "--muted"], ["mutedText", "--muted-foreground"],
      ["accent", "--accent"], ["accentText", "--accent-foreground"],
      ["border", "--border"], ["input", "--input"], ["focusRing", "--ring"],
    ];
    for (const [key, token] of overrides) {
      const value = semantic[key];
      if (value) set(token, value);
    }
    if (semantic.surface) set("--popover", semantic.surface);
    if (semantic.surfaceText) set("--popover-foreground", semantic.surfaceText);
  }
}

/** Applies the slug as data-theme on <html>; rosewater (default) removes the attribute. */
export function applyTheme(slug: string) {
  const root = document.documentElement;
  if (slug === "rosewater" || !THEMES.some((t) => t.slug === slug)) root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", slug);
  persistThemeSnapshot(root);
}

/** Applies the owner's complete saved design as shared site-wide design tokens. */
export function applyStudioDesign(
  design: StudioDesign | undefined,
  root: HTMLElement = document.documentElement,
) {
  if (!design) return;
  applyPaletteTokens(design.palette, root, design.semanticColors);
  root.style.setProperty("--site-max-width", design.canvas === "narrow" ? "1080px" : design.canvas === "wide" ? "1580px" : "1320px");
  root.dataset["ornaments"] = design.ornaments;
  root.dataset["motion"] = design.motion ? "on" : "off";
  root.dataset["studioFont"] = design.font;
  const responsive = design.responsive;
  if (responsive) {
    for (const device of ["desktop", "tablet", "mobile"] as const) {
      const item = responsive[device];
      if (!item) continue;
      root.style.setProperty(`--site-width-${device}`, `${item.width}px`);
      root.style.setProperty(`--site-padding-${device}`, `${item.padding}px`);
      root.style.setProperty(`--site-type-scale-${device}`, `${item.typeScale / 100}`);
      root.dataset[`hideOrnaments${device.charAt(0).toUpperCase()}${device.slice(1)}`] = item.hideOrnaments ? "true" : "false";
    }
  }
  if (design.animationSettings) {
    root.dataset["studioAnimations"] = design.animationSettings.enabled ? "on" : "off";
    root.dataset["studioHover"] = design.animationSettings.hover ? "on" : "off";
    root.dataset["studioReveal"] = design.animationSettings.reveal ? "on" : "off";
    root.style.setProperty("--studio-motion-intensity", String(design.animationSettings.intensity / 100));
    root.style.setProperty("--studio-motion-speed", `${100 / Math.max(50, design.animationSettings.speed)}s`);
  }
  if (design.typography) {
    root.style.setProperty("--studio-heading-font", design.typography.headingFamily);
    root.style.setProperty("--studio-body-font", design.typography.bodyFamily);
    root.style.setProperty("--studio-heading-scale", String(design.typography.headingScale / 100));
    root.style.setProperty("--studio-body-scale", String(design.typography.bodyScale / 100));
    root.style.setProperty("--studio-letter-spacing", `${design.typography.letterSpacing}px`);
    root.style.setProperty("--studio-line-height", String(design.typography.lineHeight));
  }
  if (design.componentStyles?.["paper-card"]) {
    const card = design.componentStyles["paper-card"];
    root.style.setProperty("--studio-card-radius", `${card.radius}px`);
    root.dataset["studioCardShadow"] = card.shadow ? "on" : "off";
    root.dataset["studioCardBorder"] = card.border ? "on" : "off";
  }
  persistThemeSnapshot(root);
}

export function useSiteTheme(pathname = "/") {
  const settings = useQuery(settingsQuery);
  useEffect(() => {
    if (!settings.data) return;
    const m = settings.data as unknown as Record<string, unknown>;
    applyTheme(typeof m["theme"] === "string" ? m["theme"] : "rosewater");
    const design = settings.data.studio_design;
    applyStudioDesign(design);
    const page: "home" | "romantic" | "friendship" | "jar" | "bonus" =
      pathname === "/" ? "home" :
      pathname.startsWith("/romantic") ? "romantic" :
      pathname.startsWith("/friendship") ? "friendship" :
      pathname.startsWith("/jar") ? "jar" :
      pathname.startsWith("/bonus-game") ? "bonus" : "home";
    applyPageStudioPalette(design, page);
  }, [settings.data, pathname]);
}

export function applyPageStudioPalette(
  design: StudioDesign | undefined,
  page: "home" | "romantic" | "friendship" | "jar" | "bonus",
  root: HTMLElement = document.documentElement,
) {
  if (!design) return;
  const palette = design.pagePalettes?.[page] ?? design.palette;
  applyPaletteTokens(palette, root, design.semanticColors);
  root.dataset["studioPage"] = page;
  persistThemeSnapshot(root);
}
