import { useMemo, useState } from "react";
import { Copy, Check, Search, Sparkles, Trash2, RotateCcw, Palette, Type, Layout, Flower2 } from "lucide-react";
import type { StudioBackground, StudioDesign } from "@/lib/bank";
import { ColorStyleField } from "@/components/ui/ColorStyleField";

type Palette = StudioDesign["palette"];
type ThemePreset = NonNullable<StudioDesign["themePresets"]>[number];
type PageKey = "home" | "romantic" | "friendship" | "jar" | "bonus";

const paletteFields: Array<{ key: keyof Palette; label: string; hint: string }> = [
  { key: "paper", label: "Paper", hint: "Main page and reading surface" },
  { key: "ink", label: "Ink", hint: "Readable text and quiet details" },
  { key: "rose", label: "Rose", hint: "Primary actions and highlights" },
  { key: "berry", label: "Berry", hint: "Headings and stronger accents" },
  { key: "gold", label: "Antique gold", hint: "Fine details and decorative accents" },
];

const pageOptions: Array<{ id: PageKey; label: string; note: string }> = [
  { id: "home", label: "Front Porch", note: "The welcome and landing page" },
  { id: "romantic", label: "Maybe-More File", note: "Romantic application" },
  { id: "friendship", label: "Friend-Shaped File", note: "Friendship application" },
  { id: "jar", label: "Question Jar", note: "Saved prompts and little answers" },
  { id: "bonus", label: "Bonus Game", note: "Rounds, choices and scenarios" },
];

const allPageBackgrounds = (background: StudioBackground): NonNullable<StudioDesign["backgrounds"]> => ({
  home: { ...background }, romantic: { ...background }, friendship: { ...background }, jar: { ...background }, bonus: { ...background },
});
const themeDecorationPages = [
  ...pageOptions.map((page) => ({ id: page.id, label: ({ home: "Front Porch", romantic: "Romantic application", friendship: "Friendship application", jar: "Question Jar", bonus: "Bonus Game" } as const)[page.id] })),
  { id: "keeps", label: "Little Things" }, { id: "login", label: "Sign-in" },
];
const themeDecorations = (prefix: string, glyphs: [string, string, string]): NonNullable<StudioDesign["decorations"]> =>
  themeDecorationPages.flatMap((page) => glyphs.map((glyph, index) => ({
    id: `${prefix}-${page.id}-${index}`, glyph, label: glyph,
    x: [8, 91, 82][index]!, y: [18, 38, 82][index]!, size: [28, 24, 34][index]!,
    rotate: [-12, 9, 18][index]!, opacity: [58, 48, 42][index]!,
    page: page.label, visible: true, animation: index === 1 ? "float" as const : "none" as const,
  })));
const background = (mode: StudioBackground["mode"], color: string, gradientStart: string, gradientEnd: string, texture: StudioBackground["texture"]): StudioBackground => ({
  mode, color, gradientStart, gradientEnd, angle: 135, texture, overlay: 12, overlayColor: color,
});

const builtInThemes: ThemePreset[] = [
  { id: "rosewater", name: "Rosewater Blush", palette: { paper: "#fff8ef", ink: "#573e48", rose: "#eabcc9", berry: "#874d68", gold: "#c6a46a" }, backgrounds: allPageBackgrounds(background("gradient", "#fff8ef", "#fff8ef", "#f6e5ed", "paper")), decorations: themeDecorations("rosewater", ["♡", "✿", "✧"]), font: "serif", canvas: "comfortable", ornaments: "layered" },
  { id: "library", name: "Antique Library", palette: { paper: "#f2e6cf", ink: "#49372d", rose: "#bd9472", berry: "#684735", gold: "#b28b45" }, backgrounds: allPageBackgrounds(background("solid", "#f2e6cf", "#f2e6cf", "#e8d6b9", "grain")), decorations: themeDecorations("library", ["❦", "✒", "✧"]), font: "classic", canvas: "comfortable", ornaments: "maximal" },
  { id: "lavender", name: "Lavender Correspondence", palette: { paper: "#f8f1f8", ink: "#51445a", rose: "#c8b3d5", berry: "#715b80", gold: "#b99b72" }, backgrounds: allPageBackgrounds(background("gradient", "#f8f1f8", "#f8f1f8", "#ebe4f4", "linen")), decorations: themeDecorations("lavender", ["☾", "✦", "❀"]), font: "classic", canvas: "comfortable", ornaments: "layered" },
  { id: "peach", name: "Peach & Sage", palette: { paper: "#fff5e9", ink: "#4f5144", rose: "#edc1a9", berry: "#8b685f", gold: "#b69b69" }, backgrounds: allPageBackgrounds(background("gradient", "#fff5e9", "#fff5e9", "#e7eee3", "dots")), decorations: themeDecorations("peach", ["❀", "☘", "✽"]), font: "handwritten", canvas: "wide", ornaments: "maximal" },
];

const semanticColorFields: Array<{ key: keyof NonNullable<StudioDesign["semanticColors"]>; label: string; hint: string }> = [
  { key: "surface", label: "Card & popover surface", hint: "Cards, dialogs and floating panels" },
  { key: "surfaceText", label: "Surface text", hint: "Text inside cards and dialogs" },
  { key: "secondary", label: "Secondary surface", hint: "Quiet buttons and secondary areas" },
  { key: "secondaryText", label: "Secondary text", hint: "Labels on secondary surfaces" },
  { key: "muted", label: "Muted surface", hint: "Subtle fields and inactive areas" },
  { key: "mutedText", label: "Muted text", hint: "Hints, captions and helper copy" },
  { key: "accent", label: "Accent surface", hint: "Highlights and selected states" },
  { key: "accentText", label: "Accent text", hint: "Text on highlighted areas" },
  { key: "border", label: "Borders", hint: "Dividers, outlines and card edges" },
  { key: "input", label: "Input borders", hint: "Text fields and form controls" },
  { key: "focusRing", label: "Focus ring", hint: "Keyboard and accessibility focus" },
];

const pageName = (page: PageKey) => pageOptions.find((item) => item.id === page)?.label ?? page;
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

function makePreset(name: string, design: StudioDesign): ThemePreset {
  return {
    id: `custom-${Date.now()}`,
    name,
    palette: { ...design.palette },
    ...(design.semanticColors ? { semanticColors: clone(design.semanticColors) } : {}),
    ...(design.backgrounds ? { backgrounds: clone(design.backgrounds) } : {}),
    ...(design.decorations ? { decorations: clone(design.decorations) } : {}),
    font: design.font,
    canvas: design.canvas,
    ornaments: design.ornaments,
    ...(design.pagePalettes ? { pagePalettes: clone(design.pagePalettes) } : {}),
    ...(design.typography ? { typography: clone(design.typography) } : {}),
    ...(design.animationSettings ? { animationSettings: clone(design.animationSettings) } : {}),
  };
}

function applyPreset(design: StudioDesign, preset: ThemePreset): StudioDesign {
  const next: StudioDesign = {
    ...design,
    palette: { ...preset.palette },
    ...(preset.semanticColors ? { semanticColors: clone(preset.semanticColors) } : {}),
    ...(preset.backgrounds ? { backgrounds: clone(preset.backgrounds) } : {}),
    ...(preset.decorations ? { decorations: clone(preset.decorations) } : {}),
    font: preset.font,
    canvas: preset.canvas,
    ornaments: preset.ornaments,
    ...(preset.pagePalettes ? { pagePalettes: clone(preset.pagePalettes) } : {}),
    ...(preset.typography ? { typography: clone(preset.typography) } : {}),
    ...(preset.animationSettings ? { animationSettings: clone(preset.animationSettings), motion: preset.animationSettings.enabled } : {}),
  };
  if (!preset.semanticColors) delete next.semanticColors;
  if (!preset.pagePalettes) delete next.pagePalettes;
  if (!preset.typography) delete next.typography;
  return next;
}

function presetPreviewBackground(preset: ThemePreset, design: StudioDesign): string {
  const background = preset.backgrounds?.home;
  if (!background) return preset.palette.paper;
  if (background.mode === "gradient") return background.gradientValue || `linear-gradient(${background.angle}deg, ${background.gradientStart}, ${background.gradientEnd})`;
  if (background.mode === "image") {
    const asset = background.assetId ? design.assets?.find((item) => item.id === background.assetId) : undefined;
    if (asset?.data && (/^https:\/\//i.test(asset.data) || /^data:image\//i.test(asset.data))) {
      return `linear-gradient(color-mix(in srgb, ${background.overlayColor} ${background.overlay}%, transparent), color-mix(in srgb, ${background.overlayColor} ${background.overlay}%, transparent)), url(${JSON.stringify(asset.data)})`;
    }
  }
  return background.color;
}

export function ThemeWardrobe({ design, setDesign }: { design: StudioDesign; setDesign: (value: StudioDesign) => void }) {
  const presets = design.themePresets ?? builtInThemes;
  const [search, setSearch] = useState("");
  const [scope, setScope] = useState<"all" | "built-in" | "custom">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [renameName, setRenameName] = useState("");
  const [notice, setNotice] = useState("");
  const [sort, setSort] = useState<"featured" | "name">("featured");
  const selected = presets.find((preset) => preset.id === selectedId) ?? presets[0] ?? null;
  const visible = useMemo(() => presets
    .filter((preset) => scope === "all" || (scope === "custom" ? preset.id.startsWith("custom-") : !preset.id.startsWith("custom-")))
    .filter((preset) => preset.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))
    .slice()
    .sort((a, b) => sort === "name" ? a.name.localeCompare(b.name) : Number(a.id.startsWith("custom-")) - Number(b.id.startsWith("custom-"))), [presets, scope, search, sort]);

  const save = (next: ThemePreset[]) => setDesign({ ...design, themePresets: next });
  const apply = (preset: ThemePreset) => {
    setDesign(applyPreset(design, preset));
    setSelectedId(preset.id);
    setNotice(`“${preset.name}” is now applied to your working design. Publish when you're ready to make it live.`);
  };
  const saveCurrent = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const existing = presets.find((preset) => preset.name.toLocaleLowerCase() === trimmed.toLocaleLowerCase());
    const next = existing?.id.startsWith("custom-")
      ? presets.map((preset) => preset.id === existing.id ? { ...makePreset(trimmed, design), id: existing.id } : preset)
      : [...presets, makePreset(trimmed, design)];
    save(next);
    setSelectedId(existing?.id ?? next[next.length - 1]?.id ?? null);
    setName("");
    setNotice(existing ? `Updated your saved “${trimmed}” theme.` : `Saved “${trimmed}” to your wardrobe.`);
  };
  const duplicate = (preset: ThemePreset) => {
    const copyName = `${preset.name} copy`;
    const next = [...presets, { ...clone(preset), id: `custom-${Date.now()}`, name: copyName }];
    save(next);
    setSelectedId(next[next.length - 1]?.id ?? null);
    setNotice(`Created “${copyName}”. You can now customize it in Theme Atelier.`);
  };
  const rename = (preset: ThemePreset) => {
    const trimmed = renameName.trim();
    if (!preset.id.startsWith("custom-") || !trimmed) return;
    save(presets.map((item) => item.id === preset.id ? { ...item, name: trimmed } : item));
    setRenameName("");
    setNotice("Renamed your theme to “" + trimmed + "”.");
  };
  const exportTheme = (preset: ThemePreset) => {
    const blob = new Blob([JSON.stringify(preset, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = preset.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".json";
    link.click();
    URL.revokeObjectURL(url);
  };
  const importTheme = async (file?: File) => {
    if (!file) return;
    try {
      const parsed: unknown = JSON.parse(await file.text());
      if (!parsed || typeof parsed !== "object") throw new Error("That file is not a theme.");
      const value = parsed as Partial<ThemePreset>;
      if (!value.name || !value.palette || !value.font || !value.canvas || !value.ornaments) throw new Error("This file is missing required theme details.");
      const imported = { ...clone(value as ThemePreset), id: "custom-" + Date.now() };
      save([...presets, imported]);
      setSelectedId(imported.id);
      setNotice("Imported “" + imported.name + "” into your wardrobe.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Couldn't import that theme file.");
    }
  };
  const remove = (preset: ThemePreset) => {
    if (!preset.id.startsWith("custom-")) return;
    save(presets.filter((item) => item.id !== preset.id));
    if (selectedId === preset.id) setSelectedId(null);
    setNotice(`Removed “${preset.name}” from your wardrobe. The currently applied design was not changed.`);
  };

  return <div className="studio-theme-suite">
    <section className="studio-theme-hero">
      <div><span className="studio-room-overline">THE LITTLE COLLECTION OF ATMOSPHERES</span><h3>Pick the feeling before the details.</h3><p>Browse the house's signature looks, make a copy to call your own, or save the exact design you're working on. Applying a look changes your draft, never the live site until you publish.</p></div>
      <div className="studio-theme-hero-mark" aria-hidden="true">✿</div>
    </section>
    <section className="studio-theme-toolbar" aria-label="Theme filters">
      <label className="studio-theme-search"><Search size={16}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a theme…" aria-label="Find a theme"/></label>
      <div className="studio-theme-tabs">
        {(["all", "built-in", "custom"] as const).map((value) => <button key={value} type="button" className={scope === value ? "active" : ""} onClick={() => setScope(value)}>{value === "all" ? "All themes" : value === "built-in" ? "Signature" : "My themes"}</button>)}
      </div>
      <label className="studio-theme-sort">Sort <select value={sort} onChange={(event) => setSort(event.target.value as typeof sort)}><option value="featured">Featured first</option><option value="name">Name A–Z</option></select></label>
    </section>
    <section className="studio-wardrobe-layout">
      <div className="studio-wardrobe-grid">
        {visible.map((preset) => <article className={`studio-wardrobe-card ${selectedId === preset.id ? "is-selected" : ""}`} key={preset.id}>
          <button type="button" className="studio-wardrobe-preview" onClick={() => setSelectedId(preset.id)} aria-label={`Preview ${preset.name}`}>
            <div className="studio-wardrobe-paper" style={{ background: presetPreviewBackground(preset, design), backgroundSize: "cover", color: preset.palette.ink }}>
              <span style={{ color: preset.palette.gold }}>{preset.decorations?.[0]?.glyph ?? "✧"} A LITTLE NOTE {preset.decorations?.[1]?.glyph ?? "✧"}</span><strong style={{ color: preset.palette.berry }}>Some things are better said slowly.</strong><i style={{ background: preset.palette.rose }}/>
              <small>with a little room for everything in between</small>
              <b style={{ background: preset.palette.rose, color: preset.palette.ink }}>Come on in ♡</b>
            </div>
            <div className="studio-wardrobe-swatches">{paletteFields.map((field) => <span key={field.key} style={{ background: preset.palette[field.key] }} title={field.label}/>)}</div>
          </button>
          <div className="studio-wardrobe-card-copy"><div><b>{preset.name}</b><small>{preset.id.startsWith("custom-") ? "YOUR SAVED DESIGN" : "SIGNATURE COLLECTION"}</small></div><span className="studio-wardrobe-tag">{preset.ornaments}</span></div>
          <div className="studio-wardrobe-actions"><button type="button" onClick={() => apply(preset)}><Check size={14}/> Apply</button><button type="button" onClick={() => duplicate(preset)}><Copy size={14}/> Duplicate</button>{preset.id.startsWith("custom-") && <button type="button" className="danger" onClick={() => remove(preset)}><Trash2 size={14}/> Delete</button>}</div>
        </article>)}
        {visible.length === 0 && <div className="studio-wardrobe-empty"><Flower2 size={24}/><b>No themes found</b><span>Try another name or switch the collection filter.</span></div>}
      </div>
      <aside className="studio-wardrobe-inspector">
        <span className="studio-room-overline">THE SELECTED LOOK</span>
        {selected ? <><div className="studio-wardrobe-inspector-swatch" style={{ background: selected.palette.paper, color: selected.palette.ink }}><span style={{ color: selected.palette.gold }}>✧</span><b style={{ color: selected.palette.berry }}>{selected.name}</b><small>A little preview of the atmosphere</small><button style={{ background: selected.palette.rose, color: selected.palette.ink }}>A button, in its Sunday best</button></div><h4>{selected.name}</h4><p>{selected.font} typography · {selected.canvas} canvas · {selected.ornaments} ornaments</p><button className="studio-save-button" type="button" onClick={() => apply(selected)}>Apply this theme</button>
          {selected.id.startsWith("custom-") && <div className="studio-theme-save-controls">
            <input className="studio-input" value={renameName} onChange={(event) => setRenameName(event.target.value)} placeholder="Rename this theme" aria-label="Rename this theme"/>
            <button className="studio-save-button" type="button" disabled={!renameName.trim()} onClick={() => rename(selected)}>Rename</button>
          </div>}
          <div className="studio-wardrobe-actions">
            <button type="button" onClick={() => exportTheme(selected)}>Export JSON</button>
            <button type="button" onClick={() => { void navigator.clipboard.writeText(JSON.stringify(selected, null, 2)); setNotice("Theme JSON copied. Share it with someone you trust."); }}>Copy to share</button>
          </div></> : <div className="studio-wardrobe-empty compact"><Sparkles size={22}/><b>Choose a swatch to inspect it</b><span>Its colors, type mood and paper treatment will appear here.</span></div>}
      </aside>
    </section>
    <section className="studio-theme-save-row">
      <div><span className="studio-room-overline">BRING IN A LITTLE ATMOSPHERE</span><h4>Import a shared theme</h4><p>Load a theme JSON file from another device or a friend. It is added to your saved wardrobe, not published automatically.</p></div>
      <label className="studio-save-button">Import theme JSON<input type="file" accept="application/json,.json" hidden onChange={(event) => { void importTheme(event.target.files?.[0]); event.currentTarget.value = ""; }}/></label>
    </section>
    <section className="studio-theme-save-row">
      <div><span className="studio-room-overline">MAKE IT YOURS</span><h4>Save the current look</h4><p>Stores your palette, semantic surfaces, page backgrounds, decorations, typography and motion as a reusable theme.</p></div>
      <div className="studio-theme-save-controls"><input className="studio-input" value={name} onChange={(event) => setName(event.target.value)} placeholder="Name this atmosphere" aria-label="Theme name"/><button className="studio-save-button" type="button" disabled={!name.trim()} onClick={saveCurrent}>Save to wardrobe</button></div>
    </section>
    {notice && <p className="studio-theme-notice" role="status">{notice}</p>}
  </div>;
}

export function ThemeAtelier({ design, setDesign }: { design: StudioDesign; setDesign: (value: StudioDesign) => void }) {
  const [page, setPage] = useState<PageKey>("home");
  const [activeTab, setActiveTab] = useState<"color" | "type" | "layout" | "motion">("color");
  const pagePalette = page === "home" ? design.palette : design.pagePalettes?.[page] ?? design.palette;
  const currentBackground: StudioBackground = design.backgrounds?.[page] ?? { mode: "solid", color: pagePalette.paper, gradientStart: pagePalette.paper, gradientEnd: pagePalette.rose, angle: 135, texture: "paper", overlay: 12, overlayColor: pagePalette.paper };
  const updateBackground = (patch: Partial<StudioBackground>) => setDesign({ ...design, backgrounds: { ...design.backgrounds, [page]: { ...currentBackground, ...patch } } });
  const setBackgroundAsset = (assetId: string) => { const next = { ...currentBackground }; if (assetId) next.assetId = assetId; else delete next.assetId; setDesign({ ...design, backgrounds: { ...design.backgrounds, [page]: next } }); };
  const typography = design.typography ?? { headingFamily: "'DM Serif Display', Georgia, serif", bodyFamily: "'DM Sans', sans-serif", headingScale: 100, bodyScale: 100, letterSpacing: 0, lineHeight: 1.65 };
  const motion = design.animationSettings ?? { enabled: design.motion, intensity: 55, speed: 100, hover: true, reveal: true };
  const updateSemanticColor = (key: keyof NonNullable<StudioDesign["semanticColors"]>, value: string) => setDesign({ ...design, semanticColors: { ...design.semanticColors, [key]: value } });
  const updatePalette = (key: keyof Palette, value: string) => {
    const pagePalettes = { ...design.pagePalettes };
    delete pagePalettes.home;
    setDesign({ ...design, palette: { ...design.palette, [key]: value }, pagePalettes });
  };
  const updatePagePalette = (key: keyof Palette, value: string) => setDesign({ ...design, pagePalettes: { ...design.pagePalettes, [page]: { ...pagePalette, [key]: value } } });
  const updatePaletteStyle = (key: keyof Palette, value: string) => {
    const isGradient = /^(?:linear|radial|conic)-gradient\\(/i.test(value.trim());
    if (page === "home") {
      const gradients = { ...design.paletteGradients };
      if (isGradient) gradients[key] = value; else delete gradients[key];
      setDesign({ ...design, paletteGradients: gradients, ...(isGradient ? {} : { palette: { ...design.palette, [key]: value } }) });
      return;
    }
    const pageGradients = { ...design.pagePaletteGradients };
    const gradients = { ...(pageGradients[page] ?? {}) };
    if (isGradient) gradients[key] = value; else delete gradients[key];
    if (Object.keys(gradients).length) pageGradients[page] = gradients; else delete pageGradients[page];
    setDesign({ ...design, pagePalettes: { ...design.pagePalettes, [page]: { ...pagePalette, ...(isGradient ? {} : { [key]: value }) } }, pagePaletteGradients: pageGradients });
  };
  const contrast = (foreground: string, background: string) => {
    const channel = (hex: string) => {
      const value = Number.parseInt(hex.replace("#", ""), 16);
      return [value >> 16, (value >> 8) & 255, value & 255].map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
    };
    if (!/^#[0-9a-f]{6}$/i.test(foreground) || !/^#[0-9a-f]{6}$/i.test(background)) return null;
    const [r1, g1, b1] = channel(foreground), [r2, g2, b2] = channel(background);
    const l1 = 0.2126 * r1! + 0.7152 * g1! + 0.0722 * b1!;
    const l2 = 0.2126 * r2! + 0.7152 * g2! + 0.0722 * b2!;
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };
  const backgroundAsset = currentBackground.assetId ? design.assets?.find((asset) => asset.id === currentBackground.assetId) : undefined;
  const previewBackground = currentBackground.mode === "gradient" ? (currentBackground.gradientValue || `linear-gradient(${currentBackground.angle}deg, ${currentBackground.gradientStart}, ${currentBackground.gradientEnd})`) : currentBackground.mode === "image" && backgroundAsset ? `linear-gradient(color-mix(in srgb, ${currentBackground.overlayColor} ${currentBackground.overlay}%, transparent), color-mix(in srgb, ${currentBackground.overlayColor} ${currentBackground.overlay}%, transparent)), url(${JSON.stringify(backgroundAsset.data)})` : currentBackground.color;
  const ratio = contrast(pagePalette.ink, pagePalette.paper);
  const setTypography = (patch: Partial<typeof typography>) => setDesign({ ...design, typography: { ...typography, ...patch } });
  const setMotion = (patch: Partial<typeof motion>) => setDesign({ ...design, animationSettings: { ...motion, ...patch }, motion: patch.enabled ?? motion.enabled });
  const resetPage = () => {
    const next = { ...design.pagePalettes };
    const backgrounds = { ...design.backgrounds };
    delete next[page];
    delete backgrounds[page];
    setDesign({ ...design, pagePalettes: next, backgrounds });
  };

  return <div className="studio-theme-suite">
    <section className="studio-theme-hero atelier">
      <div><span className="studio-room-overline">THE THEME ATELIER · YOUR DESIGN TABLE</span><h3>Build the atmosphere, down to the last detail.</h3><p>Work on the house palette or give individual visitor experiences their own visual identity. Every change updates the working preview and autosaves as a draft.</p></div><div className="studio-theme-hero-mark" aria-hidden="true">✎</div>
    </section>
    <div className="studio-atelier-pagebar"><label>Editing page <select value={page} onChange={(event) => setPage(event.target.value as PageKey)}>{pageOptions.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label><span>{pageOptions.find((item) => item.id === page)?.note}</span><button type="button" className="studio-quiet-action" onClick={resetPage}><RotateCcw size={14}/> Inherit house palette</button></div>
    <div className="studio-atelier-tabs">{([{id:"color",label:"Color & surfaces",icon:Palette},{id:"type",label:"Typography",icon:Type},{id:"layout",label:"Page shape",icon:Layout},{id:"motion",label:"Motion",icon:Sparkles}] as const).map((tab) => { const Icon = tab.icon; return <button type="button" key={tab.id} className={activeTab === tab.id ? "active" : ""} onClick={() => setActiveTab(tab.id)}><Icon size={16}/>{tab.label}</button>; })}</div>
    <div className="studio-atelier-layout">
      <div className="studio-atelier-controls">
        {activeTab === "color" && <section className="studio-atelier-panel"><span className="studio-room-overline">THE PALETTE</span><h4>{page === "home" ? "House-wide colors" : `${pageName(page)} colors`}</h4><p>{page === "home" ? "These five anchors feed the semantic color system across the site." : "This page inherits the house palette until you change a color below. Only this visitor experience receives these overrides."}</p><div className="studio-atelier-colors">{paletteFields.map((field) => { const gradient = page === "home" ? design.paletteGradients?.[field.key] : design.pagePaletteGradients?.[page]?.[field.key]; const value = gradient ?? pagePalette[field.key]; return <ColorStyleField key={field.key} label={field.label} value={value} onChange={(next) => updatePaletteStyle(field.key, next)} description={field.hint + " · gradient options apply across this page."}/>; })}</div><div className="studio-atelier-semantic"><span className="studio-room-overline">THE UNIVERSAL SURFACE SYSTEM</span><h4>Fine-tune every shared component</h4><p>These colors control cards, popovers, secondary buttons, quiet text, borders, fields and focus states throughout the entire site.</p><div className="studio-atelier-colors">{semanticColorFields.map((field) => { const value = design.semanticColors?.[field.key] ?? ""; const fallback = field.key === "surface" ? pagePalette.paper : field.key === "surfaceText" ? pagePalette.ink : field.key === "secondary" ? pagePalette.rose : field.key === "secondaryText" || field.key === "accentText" ? pagePalette.berry : field.key === "muted" ? pagePalette.paper : field.key === "mutedText" ? pagePalette.ink : field.key === "accent" ? pagePalette.gold : field.key === "border" || field.key === "input" ? pagePalette.gold : pagePalette.rose; const color = value || fallback; return <div key={field.key} className="studio-atelier-color"><ColorStyleField label={field.label} value={color} onChange={(next) => updateSemanticColor(field.key, next)} description={field.hint}/><button type="button" className="studio-quiet-action" onClick={() => { const next = { ...design.semanticColors }; delete next[field.key]; setDesign({ ...design, semanticColors: next }); }}>Inherit</button></div>; })}</div></div><div className="studio-atelier-background"><span className="studio-room-overline">THE PAPER ITSELF</span><h4>Background & texture</h4><p>Give each page its own paper, gradient, artwork and surface texture. Uploaded artwork is shared through the Media library.</p><div className="studio-atelier-field-grid"><label>Background treatment<select value={currentBackground.mode} onChange={(event) => updateBackground({ mode: event.target.value as StudioBackground["mode"] })}><option value="solid">Solid paper</option><option value="gradient">Soft gradient</option><option value="image">Uploaded artwork</option></select></label><label>Texture<select value={currentBackground.texture} onChange={(event) => updateBackground({ texture: event.target.value as StudioBackground["texture"] })}><option value="none">No texture</option><option value="paper">Fine paper grain</option><option value="grain">Vintage grain</option><option value="dots">Tiny dot pattern</option><option value="linen">Woven linen</option></select></label></div>{currentBackground.mode === "solid" && <ColorStyleField label="Paper color" value={currentBackground.color} onChange={(next) => updateBackground({ color: next })} description="Choose a solid color or gradient for this page background."/>}{currentBackground.mode === "gradient" && <ColorStyleField label="Page background gradient" value={currentBackground.gradientValue || `linear-gradient(${currentBackground.angle}deg, ${currentBackground.gradientStart} 0%, ${currentBackground.gradientEnd} 100%)`} onChange={(next) => updateBackground({ gradientValue: next, mode: "gradient" })} description="Build a three-color linear or radial gradient with custom HEX values and direction."/>}{currentBackground.mode === "image" && <div className="studio-atelier-field-grid"><label>Artwork from Media library<select value={currentBackground.assetId ?? ""} onChange={(event) => setBackgroundAsset(event.target.value)}><option value="">Choose an uploaded image</option>{(design.assets ?? []).map((asset) => <option key={asset.id} value={asset.id}>{asset.name}</option>)}</select></label><label>Overlay tint<input type="color" value={currentBackground.overlayColor} onChange={(event) => updateBackground({ overlayColor: event.target.value })}/></label><label className="studio-atelier-range">Overlay strength <b>{currentBackground.overlay}%</b><input type="range" min="0" max="85" value={currentBackground.overlay} onChange={(event) => updateBackground({ overlay: Number(event.target.value) })}/></label>{!(design.assets?.length) && <small>Upload an image in Media & keepsakes first, then select it here.</small>}</div>}</div>{ratio !== null && <div className={ratio >= 4.5 ? "studio-contrast-pass" : "studio-contrast-warn"}><b>{ratio >= 4.5 ? "Readable text contrast" : "Contrast needs attention"}</b><span>Ink on paper: {ratio.toFixed(2)}:1 · WCAG AA target 4.5:1 for normal text.</span></div>}</section>}
        {activeTab === "type" && <section className="studio-atelier-panel"><span className="studio-room-overline">THE VOICE OF THE PAGE</span><h4>Typography & rhythm</h4><div className="studio-atelier-field-grid"><label>Heading family<select value={typography.headingFamily} onChange={(event) => setTypography({ headingFamily: event.target.value })}><option value="'DM Serif Display', Georgia, serif">Editorial display serif</option><option value="Georgia, serif">Classic book serif</option><option value="'Palatino Linotype', serif">Literary humanist</option><option value="system-ui, sans-serif">Modern sans-serif</option></select></label><label>Body family<select value={typography.bodyFamily} onChange={(event) => setTypography({ bodyFamily: event.target.value })}><option value="'DM Sans', sans-serif">Clean sans-serif</option><option value="Georgia, serif">Book serif</option><option value="'Palatino Linotype', serif">Humanist serif</option><option value="system-ui, sans-serif">System sans-serif</option></select></label><label>Heading scale <b>{typography.headingScale}%</b><input type="range" min="75" max="150" value={typography.headingScale} onChange={(event) => setTypography({ headingScale: Number(event.target.value) })}/></label><label>Body scale <b>{typography.bodyScale}%</b><input type="range" min="80" max="135" value={typography.bodyScale} onChange={(event) => setTypography({ bodyScale: Number(event.target.value) })}/></label><label>Letter spacing <b>{typography.letterSpacing.toFixed(1)}px</b><input type="range" min="-1" max="3" step="0.1" value={typography.letterSpacing} onChange={(event) => setTypography({ letterSpacing: Number(event.target.value) })}/></label><label>Line height <b>{typography.lineHeight.toFixed(2)}</b><input type="range" min="1.2" max="2.2" step="0.05" value={typography.lineHeight} onChange={(event) => setTypography({ lineHeight: Number(event.target.value) })}/></label></div></section>}
        {activeTab === "layout" && <section className="studio-atelier-panel"><span className="studio-room-overline">THE PAPER & ITS MARGINS</span><h4>Canvas and decoration</h4><div className="studio-atelier-field-grid"><label>Canvas width<select value={design.canvas} onChange={(event) => setDesign({ ...design, canvas: event.target.value as StudioDesign["canvas"] })}><option value="narrow">Narrow · intimate</option><option value="comfortable">Comfortable · balanced</option><option value="wide">Wide · expansive</option></select></label><label>Ornament density<select value={design.ornaments} onChange={(event) => setDesign({ ...design, ornaments: event.target.value as StudioDesign["ornaments"] })}><option value="light">Light touch</option><option value="layered">Layered details</option><option value="maximal">Maximalist keepsake</option></select></label><label>Legacy font mood<select value={design.font} onChange={(event) => setDesign({ ...design, font: event.target.value as StudioDesign["font"] })}><option value="serif">Romantic editorial</option><option value="classic">Old correspondence</option><option value="handwritten">Personal journal</option></select></label></div></section>}
        {activeTab === "motion" && <section className="studio-atelier-panel"><span className="studio-room-overline">A LITTLE MOVEMENT</span><h4>Atmosphere in motion</h4><label className="studio-atelier-toggle"><span><b>Enable motion</b><small>Still respects visitor reduced-motion settings.</small></span><input type="checkbox" checked={motion.enabled} onChange={(event) => setMotion({ enabled: event.target.checked })}/></label><label className="studio-atelier-toggle"><span><b>Hover response</b><small>Small lifts and visual reactions.</small></span><input type="checkbox" checked={motion.hover} onChange={(event) => setMotion({ hover: event.target.checked })}/></label><label className="studio-atelier-toggle"><span><b>Reveal transitions</b><small>Entrance effects for visitor content.</small></span><input type="checkbox" checked={motion.reveal} onChange={(event) => setMotion({ reveal: event.target.checked })}/></label><label className="studio-atelier-range">Intensity <b>{motion.intensity}%</b><input type="range" min="0" max="100" value={motion.intensity} onChange={(event) => setMotion({ intensity: Number(event.target.value) })}/></label><label className="studio-atelier-range">Speed <b>{motion.speed}%</b><input type="range" min="50" max="200" value={motion.speed} onChange={(event) => setMotion({ speed: Number(event.target.value) })}/></label></section>}
      </div>
      <aside className="studio-atelier-preview"><span className="studio-room-overline">LIVE SPECIMEN · {pageName(page).toUpperCase()}</span><div className="studio-atelier-paper" style={{ background: (page === "home" ? design.paletteGradients?.paper : design.pagePaletteGradients?.[page]?.paper) ?? previewBackground, backgroundSize: "cover", color: pagePalette.ink, fontFamily: typography.bodyFamily, lineHeight: typography.lineHeight, letterSpacing: `${typography.letterSpacing}px` }}><span style={{ color: pagePalette.gold }}>A LITTLE CORRESPONDENCE</span><h3 style={{ color: pagePalette.berry, fontFamily: typography.headingFamily, fontSize: `${1.8 * typography.headingScale / 100}rem` }}>Some things are better said slowly.</h3><p>A little room for a long answer, an unexpected tangent, or a story that starts with “you are never going to believe this.”</p><button type="button" style={{ background: pagePalette.rose, color: pagePalette.ink }}>Come on in ♡</button><div className="studio-atelier-preview-footer" style={{ borderColor: pagePalette.gold }}>a note from the other side of the page</div></div><div className="studio-atelier-preview-swatches">{paletteFields.map((field) => <span key={field.key} style={{ background: pagePalette[field.key] }} title={`${field.label}: ${pagePalette[field.key]}`}/>)}</div><small>Preview specimen · your actual visitor pages inherit these tokens where connected.</small></aside>
    </div>
  </div>;
}
