import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { settingsQuery, type StudioBackground, type StudioDesign } from "@/lib/bank";

export const THEMES = [
  { slug: "rosewater", label: "Rosewater Blush" },
  { slug: "champagne", label: "Champagne & Espresso" },
  { slug: "scrapbook", label: "Vintage Scrapbook" },
  { slug: "evening", label: "Evening Paper" },
] as const;
export type ThemeSlug = (typeof THEMES)[number]["slug"];

const THEME_CACHE_KEY = "ltbu:theme-snapshot:v1";


function persistThemeSnapshot(root: HTMLElement = document.documentElement) {
  try {
    const styles: Record<string, string> = {};
    for (let index = 0; index < root.style.length; index += 1) {
      const name = root.style.item(index);
      if (!name.startsWith("--")) continue;
      const value = root.style.getPropertyValue(name);
      if (value) styles[name] = value;
    }
    const data: Record<string, string> = {};
    for (const name of [
      "ornaments", "motion", "studioFont", "studioAnimations", "studioHover", "studioReveal",
      "studioCardShadow", "studioCardBorder", "studioPage", "hideOrnamentsDesktop", "hideOrnamentsTablet", "hideOrnamentsMobile",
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

/** Restore the last published theme before React paints, then refresh from Supabase. */
function restoreThemeSnapshot(root: HTMLElement = document.documentElement) {
  try {
    if (typeof window === "undefined") return;
    const raw = window.localStorage.getItem(THEME_CACHE_KEY);
    if (!raw) return;
    const snapshot = JSON.parse(raw) as { version?: number; theme?: string; styles?: Record<string, unknown>; data?: Record<string, unknown> };
    if (snapshot.version !== 1) return;
    const theme = snapshot.theme;
    if (theme === "rosewater" || !THEMES.some(item => item.slug === theme)) root.removeAttribute("data-theme");
    else if (theme) root.setAttribute("data-theme", theme);
    for (const [name, value] of Object.entries(snapshot.styles ?? {})) {
      if (name.startsWith("--") && typeof value === "string" && value.length <= 12000) root.style.setProperty(name, value);
    }
    const allowedData = new Set([
      "ornaments", "motion", "studioFont", "studioAnimations", "studioHover", "studioReveal",
      "studioCardShadow", "studioCardBorder", "studioPage", "hideOrnamentsDesktop", "hideOrnamentsTablet", "hideOrnamentsMobile",
    ]);
    for (const [name, value] of Object.entries(snapshot.data ?? {})) {
      if (allowedData.has(name) && typeof value === "string") root.dataset[name] = value;
    }
  } catch {
    // A stale or unavailable cache should never prevent the app from starting.
  }
}

if (typeof document !== "undefined") restoreThemeSnapshot();

/** Keep every semantic surface token in step with the active palette. */
function applyPaletteTokens(
  palette: StudioDesign["palette"],
  root: HTMLElement,
  semantic?: StudioDesign["semanticColors"],
  paletteGradients?: StudioDesign["paletteGradients"],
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
      const gradient = typeof value === "string" && /^(?:linear|radial|conic)-gradient\(/i.test(value.trim());
      const datasetKey = `studioGradient${key.charAt(0).toUpperCase()}${key.slice(1)}`;
      const variableKey = `--studio-gradient-${key}`;
      if (gradient) {
        set(variableKey, value);
        root.dataset[datasetKey] = "on";
      } else {
        root.style.removeProperty(variableKey);
        delete root.dataset[datasetKey];
        if (value) set(token, value);
      }
    }
    if (semantic.surface && !/^(?:linear|radial|conic)-gradient\(/i.test(semantic.surface.trim())) set("--popover", semantic.surface);
    if (semantic.surfaceText && !/^(?:linear|radial|conic)-gradient\(/i.test(semantic.surfaceText.trim())) set("--popover-foreground", semantic.surfaceText);
  }

  for (const key of ["paper", "ink", "rose", "berry", "gold"] as const) {
    const value = paletteGradients?.[key];
    const datasetKey = `studioPaletteGradient${key.charAt(0).toUpperCase()}${key.slice(1)}`;
    if (value && /^(?:linear|radial|conic)-gradient\(/i.test(value.trim())) {
      set(`--studio-palette-gradient-${key}`, value);
      root.dataset[datasetKey] = "on";
    } else {
      root.style.removeProperty(`--studio-palette-gradient-${key}`);
      delete root.dataset[datasetKey];
    }
  }

  // Shared component tokens: every surface derives from the active palette, including
  // dark palettes. Components consume these semantic roles rather than fixed pink/cream values.
  set("--surface-raised", "var(--card)");
  set("--surface-sunken", "var(--secondary)");
  set("--surface-soft", "var(--muted)");
  set("--surface-overlay", "var(--popover)");
  set("--surface-navigation", "var(--sidebar)");
  set("--text-primary", "var(--foreground)");
  set("--text-secondary", "var(--muted-foreground)");
  set("--text-on-primary", "var(--primary-foreground)");
  set("--text-on-accent", "var(--accent-foreground)");
  set("--border-subtle", "color-mix(in srgb, var(--border) 68%, transparent)");
  set("--border-emphasis", "color-mix(in srgb, var(--border) 72%, var(--foreground))");
  set("--ribbon-background", "var(--primary)");
  set("--ribbon-foreground", "var(--primary-foreground)");
  set("--ornament-ink", "var(--gold)");
  set("--control-background", "var(--card)");
  set("--control-foreground", "var(--card-foreground)");
  set("--card-shadow", "var(--shadow-soft)");
}

function applyPageStudioBackground(
  design: StudioDesign,
  page: "home" | "romantic" | "friendship" | "jar" | "bonus",
  root: HTMLElement,
) {
  const background = design.backgrounds?.[page];
  const properties = [
    "--site-background-color", "--site-background-image", "--site-background-size", "--site-background-repeat",
    "--site-background-texture", "--site-background-texture-size", "--site-background-texture-repeat",
    "--site-background-dot", "--site-background-dot-size", "--site-background-dot-repeat",
  ];
  if (!background) {
    for (const property of properties) root.style.removeProperty(property);
    return;
  }

  const pagePalette = design.pagePalettes?.[page] ?? design.palette;
  const textureColor = pagePalette.ink;
  const textures: Record<StudioBackground["texture"], string> = {
    none: "none",
    paper: `repeating-linear-gradient(0deg, color-mix(in srgb, ${textureColor} 2%, transparent) 0 1px, transparent 1px 5px)`,
    grain: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .5 0 0 0 0 .35 0 0 0 0 .3 0 0 0 .05 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
    dots: "none",
    linen: `repeating-linear-gradient(0deg, transparent 0 3px, color-mix(in srgb, ${textureColor} 4%, transparent) 3px 4px), repeating-linear-gradient(90deg, transparent 0 3px, color-mix(in srgb, ${textureColor} 3%, transparent) 3px 4px)`,
  };
  const dot = background.texture === "dots"
    ? `radial-gradient(color-mix(in srgb, ${pagePalette.rose} 28%, transparent) 1px, transparent 1px)`
    : "none";
  root.style.setProperty("--site-background-color", background.color);
  root.style.setProperty("--site-background-texture", textures[background.texture]);
  root.style.setProperty("--site-background-texture-size", background.texture === "grain" ? "160px 160px" : background.texture === "linen" ? "8px 8px" : "100% 100%");
  root.style.setProperty("--site-background-texture-repeat", background.texture === "grain" || background.texture === "paper" || background.texture === "linen" ? "repeat" : "no-repeat");
  root.style.setProperty("--site-background-dot", dot);
  root.style.setProperty("--site-background-dot-size", background.texture === "dots" ? "22px 22px" : "0 0");
  root.style.setProperty("--site-background-dot-repeat", "repeat");

  if (background.mode === "gradient") {
    root.style.setProperty("--site-background-image", background.gradientValue || `linear-gradient(${background.angle}deg, ${background.gradientStart}, ${background.gradientEnd})`);
    root.style.setProperty("--site-background-size", "cover");
    root.style.setProperty("--site-background-repeat", "no-repeat");
  } else if (background.mode === "image") {
    const asset = background.assetId ? design.assets?.find((item) => item.id === background.assetId) : undefined;
    const url = asset?.data;
    if (url && (/^https:\/\//i.test(url) || /^data:image\//i.test(url))) {
      const overlay = Math.min(100, Math.max(0, background.overlay));
      root.style.setProperty("--site-background-image", `linear-gradient(color-mix(in srgb, ${background.overlayColor} ${overlay}%, transparent), color-mix(in srgb, ${background.overlayColor} ${overlay}%, transparent)), url(${JSON.stringify(url)})`);
      root.style.setProperty("--site-background-size", "cover");
      root.style.setProperty("--site-background-repeat", "no-repeat");
    } else {
      root.style.setProperty("--site-background-image", "none");
    }
  } else {
    root.style.setProperty("--site-background-image", "none");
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
  applyPaletteTokens(design.palette, root, design.semanticColors, design.paletteGradients);
  applyPageStudioBackground(design, "home", root);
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
      root.style.setProperty(`--site-font-size-${device}`, `${item.typeScale}%`);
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
  applyPaletteTokens(palette, root, design.semanticColors, { ...design.paletteGradients, ...design.pagePaletteGradients?.[page] });
  applyPageStudioBackground(design, page, root);
  root.dataset["studioPage"] = page;
  persistThemeSnapshot(root);
}
