import { useMemo, useState } from "react";
import { Copy, Check, Search, Sparkles, Trash2, RotateCcw, Palette, Type, Layout, Flower2 } from "lucide-react";
import type { StudioDesign } from "@/lib/bank";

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

const semanticTokenFields: Array<{ key: string; label: string; hint: string; fallback: string }> = [
  { key: "surface", label: "Raised surface", hint: "Cards, panels and reading sheets", fallback: "#fffdf9" },
  { key: "surfaceAlt", label: "Soft surface", hint: "Secondary panels and quiet sections", fallback: "#f7edf0" },
  { key: "surfaceRaised", label: "Floating surface", hint: "Menus, popovers and overlays", fallback: "#ffffff" },
  { key: "border", label: "Borders", hint: "Dividers, outlines and separators", fallback: "#e8dce0" },
  { key: "muted", label: "Muted surface", hint: "Disabled and subtle backgrounds", fallback: "#f1e9eb" },
  { key: "mutedInk", label: "Muted text", hint: "Hints, captions and helper text", fallback: "#806f77" },
  { key: "accent", label: "Accent surface", hint: "Selected states and highlighted areas", fallback: "#f4dfe7" },
  { key: "accentInk", label: "Accent text", hint: "Text on accent surfaces", fallback: "#70465a" },
  { key: "button", label: "Button fill", hint: "Primary action backgrounds", fallback: "#c98d9f" },
  { key: "buttonInk", label: "Button text", hint: "Text and icons on primary actions", fallback: "#fff8ef" },
  { key: "link", label: "Links", hint: "Interactive text and navigation accents", fallback: "#874d68" },
  { key: "input", label: "Input fill", hint: "Text fields, selects and text areas", fallback: "#fffdfb" },
  { key: "inputInk", label: "Input text", hint: "Text entered into fields", fallback: "#573e48" },
  { key: "romanticBubble", label: "Romantic question bubble", hint: "Question and prompt conversation bubbles", fallback: "#f5e1e8" },
  { key: "friendshipBubble", label: "Friendship question bubble", hint: "Friendship conversation bubbles", fallback: "#e5eee4" },
  { key: "replyBubble", label: "Reply bubble", hint: "Pre-recorded answer bubbles", fallback: "#eee7f4" },
  { key: "decorative", label: "Decorative details", hint: "Ornaments, flourishes and accents", fallback: "#c6a46a" },
  { key: "overlay", label: "Overlay tint", hint: "Scrims and translucent layers", fallback: "#573e48" },
  { key: "shadow", label: "Shadow tint", hint: "Depth and elevation color", fallback: "#874d68" },
];

const pageOptions: Array<{ id: PageKey; label: string; note: string }> = [
  { id: "home", label: "Front Porch", note: "The welcome and landing page" },
  { id: "romantic", label: "Maybe-More File", note: "Romantic application" },
  { id: "friendship", label: "Friend-Shaped File", note: "Friendship application" },
  { id: "jar", label: "Question Jar", note: "Saved prompts and little answers" },
  { id: "bonus", label: "Bonus Game", note: "Rounds, choices and scenarios" },
];

const builtInThemes: ThemePreset[] = [
  { id: "rosewater", name: "Rosewater Blush", palette: { paper: "#fff8ef", ink: "#573e48", rose: "#eabcc9", berry: "#874d68", gold: "#c6a46a" }, font: "serif", canvas: "comfortable", ornaments: "layered" },
  { id: "library", name: "Antique Library", palette: { paper: "#f2e6cf", ink: "#49372d", rose: "#bd9472", berry: "#684735", gold: "#b28b45" }, font: "classic", canvas: "comfortable", ornaments: "maximal" },
  { id: "lavender", name: "Lavender Correspondence", palette: { paper: "#f8f1f8", ink: "#51445a", rose: "#c8b3d5", berry: "#715b80", gold: "#b99b72" }, font: "classic", canvas: "comfortable", ornaments: "layered" },
  { id: "peach", name: "Peach & Sage", palette: { paper: "#fff5e9", ink: "#4f5144", rose: "#edc1a9", berry: "#8b685f", gold: "#b69b69" }, font: "handwritten", canvas: "wide", ornaments: "maximal" },
];

const pageName = (page: PageKey) => pageOptions.find((item) => item.id === page)?.label ?? page;
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

function makePreset(name: string, design: StudioDesign): ThemePreset {
  return {
    id: `custom-${Date.now()}`,
    name,
    palette: { ...design.palette },
    font: design.font,
    canvas: design.canvas,
    ornaments: design.ornaments,
    ...(design.pagePalettes ? { pagePalettes: clone(design.pagePalettes) } : {}),
    ...(design.themeTokens ? { themeTokens: clone(design.themeTokens) } : {}),
    ...(design.decorations ? { decorations: clone(design.decorations) } : {}),
    ...(design.assets ? { assets: clone(design.assets) } : {}),
    ...(design.responsive ? { responsive: clone(design.responsive) } : {}),
    ...(design.componentStyles ? { componentStyles: clone(design.componentStyles) } : {}),
    ...(design.replyBubbles ? { replyBubbles: clone(design.replyBubbles) } : {}),
    ...(design.elementStyles ? { elementStyles: clone(design.elementStyles) } : {}),
    ...(design.elementText ? { elementText: clone(design.elementText) } : {}),
    ...(design.sectionOrder ? { sectionOrder: clone(design.sectionOrder) } : {}),
    ...(design.hiddenSections ? { hiddenSections: clone(design.hiddenSections) } : {}),
    ...(design.typography ? { typography: clone(design.typography) } : {}),
    ...(design.animationSettings ? { animationSettings: clone(design.animationSettings) } : {}),
  };
}

function applyPreset(design: StudioDesign, preset: ThemePreset): StudioDesign {
  const next: StudioDesign = {
    ...design,
    palette: { ...preset.palette },
    font: preset.font,
    canvas: preset.canvas,
    ornaments: preset.ornaments,
    ...(preset.pagePalettes ? { pagePalettes: clone(preset.pagePalettes) } : {}),
    ...(preset.themeTokens ? { themeTokens: clone(preset.themeTokens) } : {}),
    ...(preset.decorations ? { decorations: clone(preset.decorations) } : {}),
    ...(preset.assets ? { assets: clone(preset.assets) } : {}),
    ...(preset.responsive ? { responsive: clone(preset.responsive) } : {}),
    ...(preset.componentStyles ? { componentStyles: clone(preset.componentStyles) } : {}),
    ...(preset.replyBubbles ? { replyBubbles: clone(preset.replyBubbles) } : {}),
    ...(preset.elementStyles ? { elementStyles: clone(preset.elementStyles) } : {}),
    ...(preset.elementText ? { elementText: clone(preset.elementText) } : {}),
    ...(preset.sectionOrder ? { sectionOrder: clone(preset.sectionOrder) } : {}),
    ...(preset.hiddenSections ? { hiddenSections: clone(preset.hiddenSections) } : {}),
    ...(preset.typography ? { typography: clone(preset.typography) } : {}),
    ...(preset.animationSettings ? { animationSettings: clone(preset.animationSettings), motion: preset.animationSettings.enabled } : {}),
  };
  if (!preset.pagePalettes) delete next.pagePalettes;
  if (!preset.typography) delete next.typography;\n  if (!preset.themeTokens) delete next.themeTokens;\n  if (!preset.decorations) delete next.decorations;\n  if (!preset.assets) delete next.assets;\n  if (!preset.responsive) delete next.responsive;\n  if (!preset.componentStyles) delete next.componentStyles;\n  if (!preset.replyBubbles) delete next.replyBubbles;\n  if (!preset.elementStyles) delete next.elementStyles;\n  if (!preset.elementText) delete next.elementText;\n  if (!preset.sectionOrder) delete next.sectionOrder;\n  if (!preset.hiddenSections) delete next.hiddenSections;
  return next;
}

export function ThemeWardrobe({ design, setDesign }: { design: StudioDesign; setDesign: (value: StudioDesign) => void }) {
  const presets = design.themePresets ?? builtInThemes;
  const [search, setSearch] = useState("");
  const [scope, setScope] = useState<"all" | "built-in" | "custom">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [notice, setNotice] = useState("");
  const [sort, setSort] = useState<"featured" | "name">("featured");
  const selected = presets.find((preset) => preset.id === selectedId) ?? null;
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
            <div className="studio-wardrobe-paper" style={{ background: preset.palette.paper, color: preset.palette.ink }}>
              <span style={{ color: preset.palette.gold }}>✧ A LITTLE NOTE ✧</span><strong style={{ color: preset.palette.berry }}>Some things are better said slowly.</strong><i style={{ background: preset.palette.rose }}/>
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
        {selected ? <><div className="studio-wardrobe-inspector-swatch" style={{ background: selected.palette.paper, color: selected.palette.ink }}><span style={{ color: selected.palette.gold }}>✧</span><b style={{ color: selected.palette.berry }}>{selected.name}</b><small>A little preview of the atmosphere</small><button style={{ background: selected.palette.rose, color: selected.palette.ink }}>A button, in its Sunday best</button></div><h4>{selected.name}</h4><p>{selected.font} typography · {selected.canvas} canvas · {selected.ornaments} ornaments</p><button className="studio-save-button" type="button" onClick={() => apply(selected)}>Apply this theme</button></> : <div className="studio-wardrobe-empty compact"><Sparkles size={22}/><b>Choose a swatch to inspect it</b><span>Its colors, type mood and paper treatment will appear here.</span></div>}
      </aside>
    </section>
    <section className="studio-theme-save-row">
      <div><span className="studio-room-overline">MAKE IT YOURS</span><h4>Save the current look</h4><p>Stores your current palette, typography, page palettes and motion settings as a reusable theme.</p></div>
      <div className="studio-theme-save-controls"><input className="studio-input" value={name} onChange={(event) => setName(event.target.value)} placeholder="Name this atmosphere" aria-label="Theme name"/><button className="studio-save-button" type="button" disabled={!name.trim()} onClick={saveCurrent}>Save to wardrobe</button></div>
    </section>
    {notice && <p className="studio-theme-notice" role="status">{notice}</p>}
  </div>;
}

export function ThemeAtelier({ design, setDesign }: { design: StudioDesign; setDesign: (value: StudioDesign) => void }) {
  const [page, setPage] = useState<PageKey>("home");
  const [activeTab, setActiveTab] = useState<"color" | "type" | "layout" | "motion">("color");
  const pagePalette = page === "home" ? design.palette : design.pagePalettes?.[page] ?? design.palette;
  const typography = design.typography ?? { headingFamily: "'DM Serif Display', Georgia, serif", bodyFamily: "'DM Sans', sans-serif", headingScale: 100, bodyScale: 100, letterSpacing: 0, lineHeight: 1.65 };
  const motion = design.animationSettings ?? { enabled: design.motion, intensity: 55, speed: 100, hover: true, reveal: true };
  const updatePalette = (key: keyof Palette, value: string) => {
    const pagePalettes = { ...design.pagePalettes };
    delete pagePalettes.home;
    setDesign({ ...design, palette: { ...design.palette, [key]: value }, pagePalettes });
  };
  const updatePagePalette = (key: keyof Palette, value: string) => setDesign({ ...design, pagePalettes: { ...design.pagePalettes, [page]: { ...pagePalette, [key]: value } } });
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
  const ratio = contrast(pagePalette.ink, pagePalette.paper);
  const setTypography = (patch: Partial<typeof typography>) => setDesign({ ...design, typography: { ...typography, ...patch } });
  const setMotion = (patch: Partial<typeof motion>) => setDesign({ ...design, animationSettings: { ...motion, ...patch }, motion: patch.enabled ?? motion.enabled });
  const resetPage = () => {
    const next = { ...design.pagePalettes };
    delete next[page];
    setDesign({ ...design, pagePalettes: next });
  };

  return <div className="studio-theme-suite">
    <section className="studio-theme-hero atelier">
      <div><span className="studio-room-overline">THE THEME ATELIER · YOUR DESIGN TABLE</span><h3>Build the atmosphere, down to the last detail.</h3><p>Work on the house palette or give individual visitor experiences their own visual identity. Every change updates the working preview and autosaves as a draft.</p></div><div className="studio-theme-hero-mark" aria-hidden="true">✎</div>
    </section>
    <div className="studio-atelier-pagebar"><label>Editing page <select value={page} onChange={(event) => setPage(event.target.value as PageKey)}>{pageOptions.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label><span>{pageOptions.find((item) => item.id === page)?.note}</span><button type="button" className="studio-quiet-action" onClick={resetPage}><RotateCcw size={14}/> Inherit house palette</button></div>
    <div className="studio-atelier-tabs">{([{id:"color",label:"Color & surfaces",icon:Palette},{id:"type",label:"Typography",icon:Type},{id:"layout",label:"Page shape",icon:Layout},{id:"motion",label:"Motion",icon:Sparkles}] as const).map((tab) => { const Icon = tab.icon; return <button type="button" key={tab.id} className={activeTab === tab.id ? "active" : ""} onClick={() => setActiveTab(tab.id)}><Icon size={16}/>{tab.label}</button>; })}</div>
    <div className="studio-atelier-layout">
      <div className="studio-atelier-controls">
        {activeTab === "color" && <section className="studio-atelier-panel"><span className="studio-room-overline">THE PALETTE</span><h4>{page === "home" ? "House-wide colors" : `${pageName(page)} colors`}</h4><p>{page === "home" ? "These five anchors feed the semantic color system across the site." : "This page inherits the house palette until you change a color below. Only this visitor experience receives these overrides."}</p><div className="studio-atelier-colors">{paletteFields.map((field) => { const value = pagePalette[field.key]; return <label className="studio-atelier-color" key={field.key}><input type="color" value={value} onChange={(event) => page === "home" ? updatePalette(field.key, event.target.value) : updatePagePalette(field.key, event.target.value)}/><span><b>{field.label}</b><small>{field.hint}</small></span><input className="studio-hex-input" value={value.toUpperCase()} maxLength={7} aria-label={`${field.label} hex value`} onChange={(event) => { const next = event.target.value; if (/^#[0-9a-f]{6}$/i.test(next)) { if (page === "home") updatePalette(field.key, next); else updatePagePalette(field.key, next); } }}/></label>; })}</div><div className="studio-token-editor"><div><span className="studio-room-overline">THE UNIVERSAL COLOR SYSTEM</span><h5>Every other color, too.</h5><p>These semantic colors feed shared cards, fields, buttons, links, conversation bubbles, overlays and decorative details. They travel with saved themes and apply everywhere the shared component system is used.</p></div><div className="studio-token-grid">{semanticTokenFields.map((field) => { const value = design.themeTokens?.[field.key] ?? field.fallback; return <label className="studio-token-control" key={field.key}><input type="color" value={value} onChange={(event) => setDesign({ ...design, themeTokens: { ...design.themeTokens, [field.key]: event.target.value } })}/><span><b>{field.label}</b><small>{field.hint}</small></span><input className="studio-hex-input" value={value.toUpperCase()} maxLength={7} aria-label={`${field.label} color`} onChange={(event) => { if (/^#[0-9a-f]{6}$/i.test(event.target.value)) setDesign({ ...design, themeTokens: { ...design.themeTokens, [field.key]: event.target.value } }); }}/></label>; })}</div></div>{ratio !== null && <div className={ratio >= 4.5 ? "studio-contrast-pass" : "studio-contrast-warn"}><b>{ratio >= 4.5 ? "Readable text contrast" : "Contrast needs attention"}</b><span>Ink on paper: {ratio.toFixed(2)}:1 · WCAG AA target 4.5:1 for normal text.</span></div>}</section>}
        {activeTab === "type" && <section className="studio-atelier-panel"><span className="studio-room-overline">THE VOICE OF THE PAGE</span><h4>Typography & rhythm</h4><div className="studio-atelier-field-grid"><label>Heading family<select value={typography.headingFamily} onChange={(event) => setTypography({ headingFamily: event.target.value })}><option value="'DM Serif Display', Georgia, serif">Editorial display serif</option><option value="Georgia, serif">Classic book serif</option><option value="'Palatino Linotype', serif">Literary humanist</option><option value="system-ui, sans-serif">Modern sans-serif</option></select></label><label>Body family<select value={typography.bodyFamily} onChange={(event) => setTypography({ bodyFamily: event.target.value })}><option value="'DM Sans', sans-serif">Clean sans-serif</option><option value="Georgia, serif">Book serif</option><option value="'Palatino Linotype', serif">Humanist serif</option><option value="system-ui, sans-serif">System sans-serif</option></select></label><label>Heading scale <b>{typography.headingScale}%</b><input type="range" min="75" max="150" value={typography.headingScale} onChange={(event) => setTypography({ headingScale: Number(event.target.value) })}/></label><label>Body scale <b>{typography.bodyScale}%</b><input type="range" min="80" max="135" value={typography.bodyScale} onChange={(event) => setTypography({ bodyScale: Number(event.target.value) })}/></label><label>Letter spacing <b>{typography.letterSpacing.toFixed(1)}px</b><input type="range" min="-1" max="3" step="0.1" value={typography.letterSpacing} onChange={(event) => setTypography({ letterSpacing: Number(event.target.value) })}/></label><label>Line height <b>{typography.lineHeight.toFixed(2)}</b><input type="range" min="1.2" max="2.2" step="0.05" value={typography.lineHeight} onChange={(event) => setTypography({ lineHeight: Number(event.target.value) })}/></label></div></section>}
        {activeTab === "layout" && <section className="studio-atelier-panel"><span className="studio-room-overline">THE PAPER & ITS MARGINS</span><h4>Canvas and decoration</h4><div className="studio-atelier-field-grid"><label>Canvas width<select value={design.canvas} onChange={(event) => setDesign({ ...design, canvas: event.target.value as StudioDesign["canvas"] })}><option value="narrow">Narrow · intimate</option><option value="comfortable">Comfortable · balanced</option><option value="wide">Wide · expansive</option></select></label><label>Ornament density<select value={design.ornaments} onChange={(event) => setDesign({ ...design, ornaments: event.target.value as StudioDesign["ornaments"] })}><option value="light">Light touch</option><option value="layered">Layered details</option><option value="maximal">Maximalist keepsake</option></select></label><label>Legacy font mood<select value={design.font} onChange={(event) => setDesign({ ...design, font: event.target.value as StudioDesign["font"] })}><option value="serif">Romantic editorial</option><option value="classic">Old correspondence</option><option value="handwritten">Personal journal</option></select></label></div></section>}
        {activeTab === "motion" && <section className="studio-atelier-panel"><span className="studio-room-overline">A LITTLE MOVEMENT</span><h4>Atmosphere in motion</h4><label className="studio-atelier-toggle"><span><b>Enable motion</b><small>Still respects visitor reduced-motion settings.</small></span><input type="checkbox" checked={motion.enabled} onChange={(event) => setMotion({ enabled: event.target.checked })}/></label><label className="studio-atelier-toggle"><span><b>Hover response</b><small>Small lifts and visual reactions.</small></span><input type="checkbox" checked={motion.hover} onChange={(event) => setMotion({ hover: event.target.checked })}/></label><label className="studio-atelier-toggle"><span><b>Reveal transitions</b><small>Entrance effects for visitor content.</small></span><input type="checkbox" checked={motion.reveal} onChange={(event) => setMotion({ reveal: event.target.checked })}/></label><label className="studio-atelier-range">Intensity <b>{motion.intensity}%</b><input type="range" min="0" max="100" value={motion.intensity} onChange={(event) => setMotion({ intensity: Number(event.target.value) })}/></label><label className="studio-atelier-range">Speed <b>{motion.speed}%</b><input type="range" min="50" max="200" value={motion.speed} onChange={(event) => setMotion({ speed: Number(event.target.value) })}/></label></section>}
      </div>
      <aside className="studio-atelier-preview"><span className="studio-room-overline">LIVE SPECIMEN · {pageName(page).toUpperCase()}</span><div className="studio-atelier-paper" style={{ background: design.themeTokens?.surface ?? pagePalette.paper, color: pagePalette.ink, fontFamily: typography.bodyFamily, lineHeight: typography.lineHeight, letterSpacing: `${typography.letterSpacing}px`, borderColor: design.themeTokens?.border }}><span style={{ color: pagePalette.gold }}>A LITTLE CORRESPONDENCE</span><h3 style={{ color: pagePalette.berry, fontFamily: typography.headingFamily, fontSize: `${1.8 * typography.headingScale / 100}rem` }}>Some things are better said slowly.</h3><p>A little room for a long answer, an unexpected tangent, or a story that starts with “you are never going to believe this.”</p><button type="button" style={{ background: design.themeTokens?.button ?? pagePalette.rose, color: design.themeTokens?.buttonInk ?? pagePalette.ink }}>Come on in ♡</button><div className="studio-atelier-preview-footer" style={{ borderColor: pagePalette.gold }}>a note from the other side of the page</div></div><div className="studio-atelier-preview-swatches">{paletteFields.map((field) => <span key={field.key} style={{ background: pagePalette[field.key] }} title={`${field.label}: ${pagePalette[field.key]}`}/>)}</div><small>Preview specimen · your actual visitor pages inherit these tokens where connected.</small></aside>
    </div>
  </div>;
}
