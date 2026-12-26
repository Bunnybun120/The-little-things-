import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type AppKind = "romantic" | "friendship" | "jar";
export type Chapter = Tables<"chapters">;
export type Question = Tables<"questions">;
export type Reply = Tables<"published_replies">;
export type Interstitial = Tables<"interstitials">;
export type ChapterWithQs = Chapter & { questions: Question[] };

export type RevealMode = "instant" | "indicator" | "typing" | "paragraph" | "fade" | "slide" | "pop";
export type RevealSettings = { mode: RevealMode; charDelayMs: number; indicatorMs: number };
export type AppsSettings = Record<"romantic" | "friendship", { title: string; intro: string }>;
export type StudioDecoration = { id: string; glyph: string; label: string; x: number; y: number; size: number; rotate: number; opacity: number; page: string; visible: boolean; animation?: "none" | "float" | "sway" | "twinkle"; positions?: Record<string, { x: number; y: number; size: number }>; assetId?: string };
export type StudioAsset = { id: string; name: string; data: string; kind: "image"; storagePath?: string };
export type ReplyBubbleStyle = { imageUrl?: string; storagePath?: string; backgroundColor?: string; borderColor?: string; overlay?: number; overlayColor?: string; fit?: "cover" | "contain"; position?: string; textColor?: string; radius?: number };
export type StudioSemanticColors = Partial<Record<"surface" | "surfaceText" | "secondary" | "secondaryText" | "muted" | "mutedText" | "accent" | "accentText" | "border" | "input" | "focusRing", string>>;
export type StudioBackground = { mode: "solid" | "gradient" | "image"; color: string; gradientStart: string; gradientEnd: string; gradientValue?: string; angle: number; texture: "none" | "paper" | "grain" | "dots" | "linen"; assetId?: string; overlay: number; overlayColor: string };
export type StudioDesign = {
  semanticColors?: StudioSemanticColors;
  paletteGradients?: Partial<Record<"paper" | "ink" | "rose" | "berry" | "gold", string>>;
  pagePaletteGradients?: Partial<Record<"home" | "romantic" | "friendship" | "jar" | "bonus", Partial<Record<"paper" | "ink" | "rose" | "berry" | "gold", string>>>>;
  backgrounds?: Partial<Record<"home" | "romantic" | "friendship" | "jar" | "bonus", StudioBackground>>;
  replyBubbles?: Partial<Record<"romantic" | "friendship", ReplyBubbleStyle>>;
  voiceMessageStyle?: { bubbleColor: string; accentColor: string; playerStyle: "waveform" | "bars" | "minimal"; maxWidth: number };
  pagePalettes?: Partial<Record<"home" | "romantic" | "friendship" | "jar" | "bonus", { paper: string; ink: string; rose: string; berry: string; gold: string }>>;
  themePresets?: Array<{ id: string; name: string; semanticColors?: StudioSemanticColors; backgrounds?: Partial<Record<"home" | "romantic" | "friendship" | "jar" | "bonus", StudioBackground>>; decorations?: StudioDecoration[]; palette: { paper: string; ink: string; rose: string; berry: string; gold: string }; font: "serif" | "classic" | "handwritten"; canvas: "narrow" | "comfortable" | "wide"; ornaments: "light" | "layered" | "maximal"; pagePalettes?: Partial<Record<"home" | "romantic" | "friendship" | "jar" | "bonus", { paper: string; ink: string; rose: string; berry: string; gold: string }>>; typography?: { headingFamily: string; bodyFamily: string; headingScale: number; bodyScale: number; letterSpacing: number; lineHeight: number }; animationSettings?: { enabled: boolean; intensity: number; speed: number; hover: boolean; reveal: boolean } }>;
  decorations?: StudioDecoration[];
  assets?: StudioAsset[];
  responsive?: Record<string, { width: number; padding: number; typeScale: number; hideOrnaments: boolean }>;
  animationSettings?: { enabled: boolean; intensity: number; speed: number; hover: boolean; reveal: boolean };
  componentStyles?: Record<string, { radius: number; shadow: boolean; border: boolean }>;
  typography?: { headingFamily: string; bodyFamily: string; headingScale: number; bodyScale: number; letterSpacing: number; lineHeight: number };
  sectionOrder?: string[];
  hiddenSections?: string[];
  elementStyles?: Record<string, { color?: string; backgroundColor?: string; background?: string; fontSize?: string; borderRadius?: string; padding?: string; textAlign?: string; borderColor?: string }>;
  elementText?: Record<string, string>;
  pageSectionOrder?: Partial<Record<"home" | "romantic" | "friendship" | "jar" | "bonus", string[]>>;
  signedInSectionOrder?: string[];
  signedInHiddenSections?: string[];
  studioRoomLabels?: Record<string, string>;
  studioRoomDescriptions?: Record<string, string>;
  studioRoomGroups?: Record<string, string>;
  studioRoomTargets?: Record<string, string>;

  palette: { paper: string; ink: string; rose: string; berry: string; gold: string };
  font: "serif" | "classic" | "handwritten";
  canvas: "narrow" | "comfortable" | "wide";
  ornaments: "light" | "layered" | "maximal";
  motion: boolean;
  navigation: { home: string; romantic: string; friendship: string; jar: string; bonus: string; studio: string; inbox?: string; together?: string; play?: string; discover?: string; profile?: string };
  footer: string;
};
export type SiteCopy = {
  eyebrow: string; heroScript: string; heroTitle: string; heroEmphasis: string; heroDescription: string;
  recipient: string; letterSignoff: string; stripOneTitle: string; stripOneBody: string;
  stripTwoTitle: string; stripTwoBody: string; stripThreeTitle: string; stripThreeBody: string;
  pathsEyebrow: string; pathsTitle: string; pathsDescription: string;
  romanticTag: string; romanticDescription: string; friendshipTag: string; friendshipDescription: string;
  disclaimerEyebrow: string; disclaimerTitle: string; disclaimerAside: string; disclaimerSignoff: string;
  jarEyebrow: string; jarTitle: string; jarDescription: string; finalQuote: string;
};
export type ModeDescriptions = Record<"romantic" | "friendship", Record<"standard" | "nosy", string>>;
export const DEFAULT_MODE_DESCRIPTIONS: ModeDescriptions = {
  romantic: { standard: "A comfortable introduction to the important things, with the more personal chapters tucked away.", nosy: "The full, extra-curious version: includes the more personal questions so we can get to know each other properly. You can switch back whenever you like." },
  friendship: { standard: "A relaxed getting-to-know-you conversation, with the more personal chapters tucked away.", nosy: "The full, extra-curious friendship edition, including the more personal questions. Skip anything you do not want to answer." },
};

export type Settings = {
  mode_descriptions?: ModeDescriptions;
  disclaimer: string;
  missing_reply: string;
  reveal: RevealSettings;
  nosy_mode: Record<"romantic" | "friendship", boolean>;
  apps: AppsSettings;
  theme?: string;
  studio_design?: StudioDesign;
  site_copy?: SiteCopy;
};

export function normalizeAmericanEnglish(text: string): string {
  return text
    .replace(/\bcolours\b/gi, (match) => /^[A-Z]+$/.test(match) ? "COLORS" : match.charAt(0) === match.charAt(0).toUpperCase() ? "Colors" : "colors")
    .replace(/\bcolour\b/gi, (match) => /^[A-Z]+$/.test(match) ? "COLOR" : match.charAt(0) === match.charAt(0).toUpperCase() ? "Color" : "color")
    .replace(/\bfavourites\b/gi, (match) => /^[A-Z]+$/.test(match) ? "FAVORITES" : match.charAt(0) === match.charAt(0).toUpperCase() ? "Favorites" : "favorites")
    .replace(/\bfavourite\b/gi, (match) => /^[A-Z]+$/.test(match) ? "FAVORITE" : match.charAt(0) === match.charAt(0).toUpperCase() ? "Favorite" : "favorite")
    .replace(/\bhonours\b/gi, "honors")
    .replace(/\bhonour\b/gi, "honor")
    .replace(/\blabour\b/gi, "labor")
    .replace(/\bbehaviour\b/gi, "behavior")
    .replace(/\bneighbours\b/gi, "neighbors")
    .replace(/\bneighbour\b/gi, "neighbor")
    .replace(/\borganisations\b/gi, "organizations")
    .replace(/\borganisation\b/gi, "organization")
    .replace(/\borganised\b/gi, "organized")
    .replace(/\borganising\b/gi, "organizing")
    .replace(/\borganise\b/gi, "organize")
    .replace(/\brealise\b/gi, "realize")
    .replace(/\brealised\b/gi, "realized")
    .replace(/\brealising\b/gi, "realizing")
    .replace(/\brealises\b/gi, "realizes")
    .replace(/\brecognise\b/gi, "recognize")
    .replace(/\brecognised\b/gi, "recognized")
    .replace(/\brecognising\b/gi, "recognizing")
    .replace(/\brecognises\b/gi, "recognizes")
    .replace(/\bcentres\b/gi, "centers")
    .replace(/\bcentre\b/gi, "center")
    .replace(/\btheatres\b/gi, "theaters")
    .replace(/\btheatre\b/gi, "theater")
    .replace(/\btravellers\b/gi, "travelers")
    .replace(/\btraveller\b/gi, "traveler")
    .replace(/\btravelling\b/gi, "traveling")
    .replace(/\btravelled\b/gi, "traveled")
    .replace(/\bcancelled\b/gi, "canceled")
    .replace(/\bgreys\b/gi, "grays")
    .replace(/\bgrey\b/gi, "gray")
    .replace(/\bcatalogues\b/gi, "catalogs")
    .replace(/\bcatalogue\b/gi, "catalog")
    .replace(/\blicences\b/gi, "licenses")
    .replace(/\blicence\b/gi, "license")
    .replace(/\bpractised\b/gi, "practiced")
    .replace(/\bpractising\b/gi, "practicing")
    .replace(/\bpractise\b/gi, "practice")
    .replace(/\bnormalised\b/gi, "normalized")
    .replace(/\bnormalise\b/gi, "normalize");
}

function normalizeTextFields<T extends object>(value: T, fields: string[]): T {
  const out = { ...value } as T & Record<string, unknown>;
  const mutable = out as Record<string, unknown>;
  for (const field of fields) {
    const current = mutable[field];
    if (typeof current === "string") mutable[field] = normalizeAmericanEnglish(current);
  }
  return out;
}

export const QUESTION_TYPES: Record<string, string> = {
  long: "Long written answer",
  short: "Short written answer",
  multiple: "Multiple choice",
  multiple_explain: "Multiple choice + explanation",
  yesno: "Yes / no + optional explanation",
  rating: "Rating scale (1–10)",
  this_or_that: "This or that",
  select_all: "Select all that apply",
  date: "Date or age",
  social: "Social profile link",
  hypothetical: "Hypothetical scenario",
  private: "Private response",
};

/** Loads every chapter of an app with its questions in order (paged past the 1000-row limit). */
export async function fetchBank(app: AppKind): Promise<ChapterWithQs[]> {
  const { data: chapters, error } = await supabase.from("chapters").select("*").eq("app", app).order("position");
  if (error) throw error;
  const ids = chapters.map((c) => c.id);
  const qs: Question[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error: e2 } = await supabase
      .from("questions")
      .select("*")
      .in("chapter_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"])
      .is("archived_at", null)
      .order("position")
      .range(from, from + 999);
    if (e2) throw e2;
    qs.push(...data);
    if (data.length < 1000) break;
  }
  return chapters.map((c) => ({
    ...normalizeTextFields(c, ["title", "description", "intro"]),
    questions: qs
      .filter((q) => q.chapter_id === c.id)
      .map((q) => normalizeTextFields(q, ["text", "original_text", "subsection"])),
  }));
}

export const bankQuery = (app: AppKind, who: string) =>
  queryOptions({ queryKey: ["bank", app, who], queryFn: () => fetchBank(app) });

export const settingsQuery = queryOptions({
  queryKey: ["settings"],
  queryFn: async (): Promise<Settings> => {
    const { data, error } = await supabase.from("site_settings").select("key,value");
    if (error) throw error;
    const m = Object.fromEntries(data.map((r) => [r.key, r.value])) as Record<string, unknown>;
    const studioDesign = m["studio_design"] as StudioDesign | undefined;
    const siteCopy = m["site_copy"] as SiteCopy | undefined;
    const settings = {
      disclaimer: normalizeAmericanEnglish(String(m["disclaimer"] ?? "")),
      missing_reply: normalizeAmericanEnglish(String(m["missing_reply"] ?? "")),
      reveal: (m["reveal"] as RevealSettings) ?? { mode: "typing", charDelayMs: 22, indicatorMs: 1200 },
      nosy_mode: (m["nosy_mode"] as Settings["nosy_mode"]) ?? { romantic: true, friendship: true },
      mode_descriptions: (m["mode_descriptions"] as ModeDescriptions) ?? DEFAULT_MODE_DESCRIPTIONS,
      apps: m["apps"] as AppsSettings,
      theme: typeof m["theme"] === "string" ? m["theme"] : "rosewater",
      ...(studioDesign ? { studio_design: studioDesign } : {}),
      ...(siteCopy ? { site_copy: siteCopy } : {}),
    };
    if (settings.apps) {
      settings.apps = normalizeTextFields(settings.apps, []) as AppsSettings;
      for (const app of ["romantic", "friendship"] as const) {
        if (settings.apps[app]) {
          settings.apps[app].title = normalizeAmericanEnglish(settings.apps[app].title);
          settings.apps[app].intro = normalizeAmericanEnglish(settings.apps[app].intro);
        }
      }
    }
    if (settings.studio_design?.elementText) {
      for (const [key, value] of Object.entries(settings.studio_design.elementText)) {
        settings.studio_design.elementText[key] = normalizeAmericanEnglish(value);
      }
    }
    if (settings.site_copy) {
      for (const [key, value] of Object.entries(settings.site_copy)) {
        if (typeof value === "string") (settings.site_copy as Record<string, string>)[key] = normalizeAmericanEnglish(value);
      }
    }
    return settings;
  },
});

export const repliesQuery = queryOptions({
  queryKey: ["published_replies"],
  queryFn: async () => {
    const out: Reply[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await supabase.from("published_replies").select("*").range(from, from + 999);
      if (error) throw error;
      out.push(...data.map((r) => normalizeTextFields(r, ["body", "follow_up_prompt"])));
      if (data.length < 1000) break;
    }
    return new Map(out.map((r) => [r.question_id, r]));
  },
});

export const interstitialsQuery = (who: string) =>
  queryOptions({
    queryKey: ["interstitials", who],
    queryFn: async () => {
      const { data, error } = await supabase.from("interstitials").select("*").order("position");
      if (error) throw error;
      return data.map((i) => normalizeTextFields(i, ["body", "title"]));
    },
  });

/** Picks the interstitial to show after answering a question, or null. */
export function pickInterstitial(
  list: Interstitial[],
  ctx: { app: string; chapterId: string; questionId: string; answeredCount: number; chapterDone: boolean },
): Interstitial | null {
  const live = list.filter((i) => i.published && (!i.app || i.app === ctx.app) && (!i.chapter_id || i.chapter_id === ctx.chapterId));
  const specific = live.find((i) => i.trigger_type === "after_question" && i.question_id === ctx.questionId);
  if (specific) return specific;
  if (ctx.chapterDone) {
    const end = live.find((i) => i.trigger_type === "chapter_end");
    if (end) return end;
  }
  const milestone = live.find((i) => i.trigger_type === "milestone" && i.every_n === ctx.answeredCount);
  if (milestone) return milestone;
  const pool = live.filter((i) => i.trigger_type === "random");
  const n = pool[0]?.every_n ?? 7;
  if (pool.length && n > 0 && ctx.answeredCount > 0 && ctx.answeredCount % n === 0) {
    return pool[ctx.answeredCount % pool.length] ?? null;
  }
  return null;
}

/** Normalized wording used for duplicate detection. */
export const normalize = (t: string) => t.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ]/g, "").replace(/\s+/g, " ").trim();
