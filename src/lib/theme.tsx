import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { settingsQuery } from "@/lib/bank";

export const THEMES = [
  { slug: "rosewater", label: "Rosewater Blush" },
  { slug: "champagne", label: "Champagne & Espresso" },
  { slug: "scrapbook", label: "Vintage Scrapbook" },
  { slug: "evening", label: "Evening Paper" },
] as const;
export type ThemeSlug = (typeof THEMES)[number]["slug"];

/** Applies the slug as data-theme on <html>; rosewater (default) removes the attribute. */
export function applyTheme(slug: string) {
  const root = document.documentElement;
  if (slug === "rosewater" || !THEMES.some((t) => t.slug === slug)) root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", slug);
}

/** Reads the owner's saved theme from site settings and applies it site-wide. */
export function applyStudioDesign(
  design: import("@/lib/bank").StudioDesign | undefined,
  root: HTMLElement = document.documentElement,
) {
  if (!design) return;
  root.style.setProperty("--background", design.palette.paper);
  root.style.setProperty("--foreground", design.palette.ink);
  root.style.setProperty("--primary", design.palette.rose);
  root.style.setProperty("--rose", design.palette.rose);
  root.style.setProperty("--berry", design.palette.berry);
  root.style.setProperty("--gold", design.palette.gold);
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
}

export function useSiteTheme() {
  const settings = useQuery(settingsQuery);
  useEffect(() => {
    if (!settings.data) return;
    const m = settings.data as unknown as Record<string, unknown>;
    applyTheme(typeof m["theme"] === "string" ? m["theme"] : "rosewater");
    applyStudioDesign(settings.data.studio_design);
  }, [settings.data]);
}


export function applyPageStudioPalette(
  design: import("@/lib/bank").StudioDesign | undefined,
  page: "home" | "romantic" | "friendship" | "jar" | "bonus",
  root: HTMLElement = document.documentElement,
) {
  if (!design) return;
  const palette = design.pagePalettes?.[page] ?? design.palette;
  root.style.setProperty("--background", palette.paper);
  root.style.setProperty("--foreground", palette.ink);
  root.style.setProperty("--primary", palette.rose);
  root.style.setProperty("--rose", palette.rose);
  root.style.setProperty("--berry", palette.berry);
  root.style.setProperty("--gold", palette.gold);
}
