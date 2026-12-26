import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { PointerEvent } from "react";
import { ImagePlus, Layers, Move, Plus, RotateCcw, Trash2, Upload, Smartphone, Tablet, Monitor, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { applyStudioElementOverrides, findStudioElement, registerStudioElements } from "@/lib/studio-elements";
import { applyPageStudioPalette, applyStudioDesign } from "@/lib/theme";
import { moveToPosition } from "@/lib/reorder";
import { ReorderHandle } from "./ReorderHandle";
import type { StudioDesign, RevealMode } from "@/lib/bank";
import { ColorStyleField } from "@/components/ui/ColorStyleField";
import { TypedReply } from "@/components/app/TypedReply";

type DecorationAnimation = "none" | "float" | "sway" | "twinkle";
type ResponsiveSettings = { width: number; padding: number; typeScale: number; hideOrnaments: boolean };
type Device = "desktop" | "tablet" | "mobile";
type Decoration = { id: string; glyph: string; label: string; x: number; y: number; size: number; rotate: number; opacity: number; page: string; visible: boolean; animation?: DecorationAnimation; positions?: Record<string, { x: number; y: number; size: number }>; assetId?: string };
type Asset = { id: string; name: string; data: string; kind: "image"; storagePath?: string };
export type StudioExtended = {
  decorations?: Decoration[];
  assets?: Asset[];
  responsive?: Partial<Record<Device, ResponsiveSettings>>;
  animationSettings?: { enabled: boolean; intensity: number; speed: number; hover: boolean; reveal: boolean };
  componentStyles?: Record<string, { radius: number; shadow: boolean; border: boolean }>;
  typography?: { headingFamily: string; bodyFamily: string; headingScale: number; bodyScale: number; letterSpacing: number; lineHeight: number };
  sectionOrder?: string[];
  hiddenSections?: string[];
  elementStyles?: Record<string, { color?: string; backgroundColor?: string; fontSize?: string; borderRadius?: string; padding?: string; textAlign?: string; borderColor?: string }>;
  elementText?: Record<string, string>;
  pageSectionOrder?: Partial<Record<"home" | "romantic" | "friendship" | "jar" | "bonus", string[]>>;
  signedInSectionOrder?: string[];
  signedInHiddenSections?: string[];
  draftRevision?: number;
};
const GLYPHS = ["♡", "❀", "✿", "✧", "❦", "୨୧", "✉", "🌷", "🕊️", "🎀", "✦", "☾"];
const PAGES = ["Logged-out front page", "Logged-in front page", "Romantic application", "Friendship application", "Question Jar", "Bonus Game"];
const DEVICES = ["desktop", "tablet", "mobile"] as const;
const TABS = [
  ["canvas", "Page canvas"],
  ["decor", "Decorations"],
  ["media", "Media library"],
  ["responsive", "Responsive"],
  ["motion", "Animation"],
  ["components", "Components"],
  ["publish", "History & publish"],
] as const;
const DEFAULT_RESPONSIVE: Record<Device, ResponsiveSettings> = {
  desktop: { width: 1180, padding: 40, typeScale: 100, hideOrnaments: false },
  tablet: { width: 960, padding: 28, typeScale: 96, hideOrnaments: false },
  mobile: { width: 390, padding: 18, typeScale: 92, hideOrnaments: false },
};

export function StudioWorkbench({ value, onChange, onSaveDraft, onPublish, onRestore, onLoadDraft, hasDraft, canSaveDraft = true, initialTab = "canvas" }: {
  value: StudioDesign & StudioExtended; onChange: (v: StudioExtended) => void;
  onSaveDraft: () => void; onPublish: () => void; onRestore: () => void; onLoadDraft: () => void; hasDraft: boolean; initialTab?: string;
  canSaveDraft?: boolean;
}) {
  const [page, setPage] = useState<string>(PAGES[0] ?? "Logged-out front page");
  const [device, setDevice] = useState<(typeof DEVICES)[number]>("desktop");
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState(initialTab);
  const [previewMode, setPreviewMode] = useState<"composition" | "visitor">("composition");
  const [replyPreviewMode, setReplyPreviewMode] = useState<RevealMode>("typing");
  const [replyPreviewKey, setReplyPreviewKey] = useState(0);
  const [selectedVisitor, setSelectedVisitor] = useState<{ id: string; tag: string; text: string } | null>(null);
  const visitorFrameRef = useRef<HTMLIFrameElement>(null);
  const [undoStack, setUndoStack] = useState<StudioExtended[]>([]);
  const [redoStack, setRedoStack] = useState<StudioExtended[]>([]);
  const commit = (next: StudioExtended) => { setUndoStack((stack) => [...stack.slice(-39), value]); setRedoStack([]); onChange(next); };
  const undo = () => { const previous = undoStack[undoStack.length - 1]; if (!previous) return; setUndoStack((stack) => stack.slice(0, -1)); setRedoStack((stack) => [...stack, value]); onChange(previous); };
  const redo = () => { const next = redoStack[redoStack.length - 1]; if (!next) return; setRedoStack((stack) => stack.slice(0, -1)); setUndoStack((stack) => [...stack, value]); onChange(next); };
  const fileRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ id: string; pointerId: number } | null>(null);
  const decorations = useMemo(() => value.decorations ?? [], [value.decorations]);
  const assets = value.assets ?? [];
  const selectedItem = decorations.find((d) => d.id === selected);
  const selectedPosition = selectedItem?.positions?.[device] ?? (selectedItem ? { x: selectedItem.x, y: selectedItem.y, size: selectedItem.size } : null);
  const responsive: Record<Device, ResponsiveSettings> = {
    desktop: value.responsive?.desktop ?? DEFAULT_RESPONSIVE.desktop,
    tablet: value.responsive?.tablet ?? DEFAULT_RESPONSIVE.tablet,
    mobile: value.responsive?.mobile ?? DEFAULT_RESPONSIVE.mobile,
  };
  const currentResponsive = responsive[device];
  const updateDecoration = (id: string, patch: Partial<Decoration>) => commit({ ...value, decorations: decorations.map((d) => d.id === id ? { ...d, ...patch } : d) });
  const updateDecorationPosition = (item: Decoration, patch: Partial<{ x: number; y: number; size: number }>) => {
    const position = item.positions?.[device] ?? { x: item.x, y: item.y, size: item.size };
    updateDecoration(item.id, {
      positions: { ...(item.positions ?? {}), [device]: { ...position, ...patch } },
    });
  };
  const duplicateDecoration = (item: Decoration) => {
    const copy: Decoration = {
      ...item,
      id: `deco-${Date.now()}`,
      label: `${item.label} copy`,
      x: Math.min(95, item.x + 5),
      y: Math.min(95, item.y + 5),
    };
    if (item.positions) {
      copy.positions = Object.fromEntries(
        Object.entries(item.positions).map(([key, position]) => [
          key,
          { ...position, x: Math.min(95, position.x + 5), y: Math.min(95, position.y + 5) },
        ]),
      );
    }
    commit({ ...value, decorations: [...decorations, copy] });
    setSelected(copy.id);
  };
  const moveDecorationLayer = (id: string, offset: -1 | 1) => {
    const index = decorations.findIndex((item) => item.id === id);
    const target = index + offset;
    const currentItem = decorations[index];
    const targetItem = decorations[target];
    if (index < 0 || !currentItem || !targetItem) return;
    const next = [...decorations];
    next[index] = targetItem;
    next[target] = currentItem;
    commit({ ...value, decorations: next });
  };
  const addDecoration = (glyph: string) => {
    const id = `deco-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    commit({ ...value, decorations: [...decorations, { id, glyph, label: glyph, x: 78, y: 22 + (decorations.length % 5) * 11, size: 38, rotate: 0, opacity: 100, page, visible: true }] });
    setSelected(id);
  };
  const removeDecoration = (id: string) => { commit({ ...value, decorations: decorations.filter((d) => d.id !== id) }); setSelected(null); };
  const addAsset = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) { alert("Please choose an image file."); return; }
    if (file.size > 12 * 1024 * 1024) { alert("Please choose an image under 12 MB."); return; }
    const id = `asset-${crypto.randomUUID()}`;
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-").slice(-100);
    const storagePath = `design/${id}-${safeName}`;
    const { error } = await supabase.storage.from("studio-media").upload(storagePath, file, { cacheControl: "3600", upsert: false, contentType: file.type });
    if (error) { alert(`The image could not be uploaded. Apply the studio-media storage migration first. Details: ${error.message}`); return; }
    const { data } = supabase.storage.from("studio-media").getPublicUrl(storagePath);
    commit({ ...value, assets: [...assets, { id, name: file.name, data: data.publicUrl, kind: "image", storagePath }] });
  };
  const placeAsset = (asset: Asset) => {
    const id = `deco-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    commit({ ...value, decorations: [...decorations, { id, glyph: "", assetId: asset.id, label: asset.name, x: 76, y: 24 + (decorations.length % 5) * 10, size: 72, rotate: 0, opacity: 100, page, visible: true }] });
    setSelected(id);
    setTab("canvas");
  };
  const updateResponsive = (patch: Partial<typeof currentResponsive>) => commit({ ...value, responsive: { ...responsive, [device]: { ...currentResponsive, ...patch } } });
  const anim = value.animationSettings ?? { enabled: true, intensity: 45, speed: 100, hover: true, reveal: true };
  const components = value.componentStyles ?? {};
  const component = components["paper-card"] ?? { radius: 20, shadow: true, border: true };
  const sectionIds = page === "Logged-in front page" ? ["welcome", "stats", "directories", "activity", "reminder", "keeper", "closing"] : ["eyebrow", "hero", "intro", "paths", "disclaimer", "jar", "closing"];
  const sectionLabels: Record<string, string> = { eyebrow: "Top eyebrow", hero: "Welcome letter", intro: "Three little notes", paths: "Application invitations", disclaimer: "The keeper disclaimer", jar: "Question jar invitation", welcome: "Welcome letter & actions", stats: "Saved-answer summary", directories: "Your little spaces", activity: "Recently, you said…", reminder: "A little reminder", keeper: "Keeper / Creative Studio", closing: "Closing quote" };
  const isSignedInFrontPage = page === "Logged-in front page";
  const sectionOrder = isSignedInFrontPage ? (value.signedInSectionOrder ?? sectionIds) : (value.sectionOrder ?? sectionIds);
  const hiddenSections = isSignedInFrontPage ? (value.signedInHiddenSections ?? []) : (value.hiddenSections ?? []);
  const reorderSection = (id: string, targetId: string, placement: "before" | "after") => {
    const order = moveToPosition(sectionOrder, id, targetId, placement);
    if (order.some((section, index) => section !== sectionOrder[index])) {
      commit(isSignedInFrontPage ? { ...value, signedInSectionOrder: order } : { ...value, sectionOrder: order });
    }
  };
  const moveSection = (id: string, delta: -1 | 1) => {
    const index = sectionOrder.indexOf(id);
    const targetId = sectionOrder[index + delta];
    if (index < 0 || !targetId) return;
    reorderSection(id, targetId, delta < 0 ? "before" : "after");
  };
  const visibleDecorations = useMemo(() => decorations.filter((d) => d.page === page && d.visible), [decorations, page]);
  const visitorStyle = selectedVisitor ? (value.elementStyles?.[selectedVisitor.id] ?? {}) : {};
  const visitorText = selectedVisitor ? (value.elementText?.[selectedVisitor.id] ?? selectedVisitor.text) : "";
  const visitorPage = page === "Romantic application" ? "romantic" : page === "Friendship application" ? "friendship" : page === "Question Jar" ? "jar" : page === "Bonus Game" ? "bonus" : "home";
  const applyVisitorDraft = useCallback(() => {
    const doc = visitorFrameRef.current?.contentDocument;
    if (!doc) return;
    applyStudioDesign(value, doc.documentElement);
    applyPageStudioPalette(value, visitorPage, doc.documentElement);
    registerStudioElements(doc);
    applyStudioElementOverrides(doc, value.elementStyles ?? {}, value.elementText ?? {});
  }, [value, visitorPage]);
  useEffect(() => {
    if (previewMode === "visitor") applyVisitorDraft();
  }, [applyVisitorDraft, previewMode]);
  const attachVisitorEditor = () => {
    const doc = visitorFrameRef.current?.contentDocument;
    if (!doc) return;
    applyVisitorDraft();
    if (!doc.getElementById("studio-selection-style")) { const style = doc.createElement("style"); style.id = "studio-selection-style"; style.textContent = "[data-studio-selected=\"true\"]{outline:2px dashed #a85f7e!important;outline-offset:3px!important;cursor:crosshair!important}"; doc.head.appendChild(style); }
    const registry = registerStudioElements(doc);
    applyStudioElementOverrides(doc, value.elementStyles ?? {}, value.elementText ?? {});
    doc.querySelectorAll("[data-studio-selected]").forEach(el => el.removeAttribute("data-studio-selected"));
    doc.addEventListener("click", (event) => {
      const target = event.target;
      if (!target || (target as Node).nodeType !== 1) return;
      const el = (target as Element).closest("h1,h2,h3,h4,p,span,a,button,article,section,label") as HTMLElement | null;
      if (!el || el.closest(".house-sidebar")) return;
      event.preventDefault(); event.stopPropagation();
      doc.querySelectorAll("[data-studio-selected]").forEach(node => node.removeAttribute("data-studio-selected"));
      const registryEntry = registry.find((entry) => entry.id === el.dataset["studioId"]);
      if (!registryEntry) return;
      el.dataset["studioSelected"] = "true";
      setSelectedVisitor({ id: registryEntry.id, tag: registryEntry.tag ?? "Element", text: registryEntry.text ?? "" });
    }, true);
  };
  const updateVisitorStyle = (key: string, next: string) => {
    if (!selectedVisitor) return;
    const style = { ...(value.elementStyles?.[selectedVisitor.id] ?? {}), [key]: next };
    commit({ ...value, elementStyles: { ...value.elementStyles, [selectedVisitor.id]: style } });
    const el = findStudioElement(visitorFrameRef.current?.contentDocument, selectedVisitor.id);
    if (el) (el.style as unknown as Record<string, string>)[key] = next;
  };
  const updateVisitorText = (next: string) => {
    if (!selectedVisitor) return;
    commit({ ...value, elementText: { ...value.elementText, [selectedVisitor.id]: next } });
    const el = findStudioElement(visitorFrameRef.current?.contentDocument, selectedVisitor.id);
    if (el && el.children.length === 0) el.textContent = next;
  };
  const dragStart = (event: PointerEvent<HTMLButtonElement>, id: string) => {
    event.preventDefault(); event.stopPropagation();
    dragRef.current = { id, pointerId: event.pointerId };
    setUndoStack((stack) => [...stack.slice(-39), value]); setRedoStack([]);
    setSelected(id); event.currentTarget.setPointerCapture(event.pointerId);
  };
  const dragMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current || dragRef.current.pointerId !== event.pointerId || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100));
    const item = decorations.find((d) => d.id === dragRef.current?.id);
    if (!item) return;
    const pos = item.positions?.[device] ?? item;
    onChange({ ...value, decorations: decorations.map((d) => d.id === item.id ? { ...d, positions: { ...d.positions, [device]: { ...pos, x: Math.round(x), y: Math.round(y) } } } : d) });
  };
  const dragEnd = () => { dragRef.current = null; };
  const exportDesign = () => {
    const blob = new Blob([JSON.stringify(value, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = "little-things-design-backup.json"; a.click(); URL.revokeObjectURL(url);
  };
  const importDesign = async (file?: File) => {
    if (!file) return;
    try { const parsed = JSON.parse(await file.text()) as StudioExtended; if (!parsed || typeof parsed !== "object") throw new Error("Invalid design"); commit({ ...value, ...parsed }); }
    catch { alert("That design backup could not be read. Nothing was changed."); }
  };

  return <div className="studio-advanced">
    <div className="studio-advanced-tabs" role="tablist" aria-label="Visual editor tools">
      {TABS.map(([id, label]) => <button key={id} className={tab===id?"active":""} onClick={()=>setTab(id)}>{label}</button>)}
    </div>
    {tab === "canvas" && <>
      <div className="studio-advanced-toolbar"><div className="studio-history-buttons"><button onClick={undo} disabled={!undoStack.length} title="Undo"><RotateCcw size={14}/> Undo</button><button onClick={redo} disabled={!redoStack.length} title="Redo">Redo ↪</button></div><div className="studio-inline-actions"><button className="studio-quiet-action" style={{marginTop:0}} onClick={()=>importRef.current?.click()}><Upload size={14}/> Import design backup</button><button className="studio-quiet-action" style={{marginTop:0}} onClick={exportDesign}>Export design backup</button><input ref={importRef} hidden type="file" accept="application/json,.json" onChange={e=>{void importDesign(e.target.files?.[0]);e.target.value="";}} /></div><button className="studio-quiet-action" style={{marginTop:0}} onClick={()=>setPreviewMode(previewMode==="composition"?"visitor":"composition")}>{previewMode==="composition"?"Preview actual visitor page":"Back to editable canvas"}</button><label>Page <select value={page} onChange={e=>{setPage(e.target.value);setSelectedVisitor(null);setSelected(null);}}>{PAGES.map(p=><option key={p}>{p}</option>)}</select></label><div className="studio-device-switch">{DEVICES.map(d=><button key={d} className={device===d?"active":""} onClick={()=>setDevice(d)} title={d}>{d==="desktop"?<Monitor size={16}/>:d==="tablet"?<Tablet size={16}/>:<Smartphone size={16}/>}</button>)}</div></div>
      {previewMode === "visitor" ? <div className={`studio-visitor-frame preview-${device}`} style={{maxWidth:currentResponsive.width}}><iframe ref={visitorFrameRef} title={`Visitor preview: ${page}`} onLoad={attachVisitorEditor} src={page === "Logged-out front page" ? "/?studioPreview=logged-out" : page === "Logged-in front page" ? "/" : page === "Romantic application" ? "/romantic?ch=0&q=0" : page === "Friendship application" ? "/friendship?ch=0&q=0" : page === "Bonus Game" ? "/bonus-game" : "/jar"} /></div> : <div className={`studio-canvas-preview preview-${device}`} style={{maxWidth:currentResponsive.width, padding:currentResponsive.padding}}>
        <div ref={canvasRef} className="studio-canvas-preview-paper" style={{fontSize:`${currentResponsive.typeScale}%`, "--studio-preview-paper": value.palette.paper, "--studio-preview-ink": value.palette.ink, "--studio-preview-rose": value.palette.rose, "--studio-preview-berry": value.palette.berry, "--studio-preview-gold": value.palette.gold} as CSSProperties}>
          <span className="studio-canvas-preview-kicker">A LIVE COMPOSITION PREVIEW · {page.toUpperCase()}</span><h3>{page === "Logged-in front page" ? "Good evening, there ♡" : page === "Logged-out front page" ? "Well, hello there." : page === "Romantic application" ? "The Maybe-More File" : page === "Friendship application" ? "The Friend-Shaped File" : page === "Bonus Game" ? "The Bonus Game" : "A question, if you please…"}</h3><p>{page === "Logged-in front page" ? "Your little world, with saved answers, personal spaces and the places you return to." : page === "Logged-out front page" ? "Come in, get comfortable. There's no such thing as an answer that's too long." : page === "Question Jar" ? "A little question, pulled just for you." : page === "Bonus Game" ? "322 little scenarios, choices, and conversations." : "A little preview of the correspondence experience."}</p><div className="studio-preview-placeholder"><span>✉</span><b>{page === "Logged-in front page" ? "Your saved little world" : page === "Logged-out front page" ? "A letter waiting to be opened" : page === "Question Jar" ? "A tiny paper question" : page === "Bonus Game" ? "A bonus round waiting to begin" : "A chapter of little conversations"}</b><small>Decorations can be dragged directly around this canvas.</small></div>
          {!currentResponsive.hideOrnaments && visibleDecorations.map(d=>{const pos=d.positions?.[device]??d;return <button key={d.id} className={`studio-canvas-deco ${selected===d.id?"selected":""}`} style={{left:`${pos.x}%`,top:`${pos.y}%`,fontSize:pos.size,width:d.assetId?pos.size:undefined,height:d.assetId?pos.size:undefined,opacity:d.opacity/100,transform:`rotate(${d.rotate}deg)`}} onClick={()=>setSelected(d.id)} onPointerDown={e=>dragStart(e,d.id)} onPointerMove={dragMove} onPointerUp={dragEnd} onPointerCancel={dragEnd} title={`Drag or select ${d.label}`}>{d.assetId ? <img src={assets.find(a=>a.id===d.assetId)?.data} alt=""/> : d.glyph}</button>;})}
        </div>
      </div>}
      {previewMode === "visitor" && <div className="studio-panel studio-canvas-inspector"><h3>✎ Edit the selected visitor-page element</h3><p>Tap a heading, paragraph, link, card or section inside the preview. Text editing is enabled for simple text-only elements; layout and appearance changes are saved as stable visual-element IDs.</p>{selectedVisitor ? <><small>{selectedVisitor.tag} · {selectedVisitor.id}</small>{selectedVisitor.text !== "" && <label className="studio-revision-name">Text<input className="studio-input" value={visitorText} onChange={e=>updateVisitorText(e.target.value)} /></label>}<div className="studio-inspector-grid"><ColorStyleField label="Text color" value={visitorStyle.color ?? "#573e48"} onChange={value=>updateVisitorStyle("color",value)} description="Solid ink or gradient lettering."/><ColorStyleField label="Background" value={visitorStyle.backgroundColor ?? "#fff8ef"} onChange={value=>updateVisitorStyle("backgroundColor",value)} description="Solid surface or custom gradient."/><label>Font size<input className="studio-input" placeholder="e.g. 1.2rem" value={visitorStyle.fontSize ?? ""} onChange={e=>updateVisitorStyle("fontSize",e.target.value)}/></label><label>Corner radius<input className="studio-input" placeholder="e.g. 18px" value={visitorStyle.borderRadius ?? ""} onChange={e=>updateVisitorStyle("borderRadius",e.target.value)}/></label><label>Padding<input className="studio-input" placeholder="e.g. 16px" value={visitorStyle.padding ?? ""} onChange={e=>updateVisitorStyle("padding",e.target.value)}/></label><label>Text alignment<select value={visitorStyle.textAlign ?? "left"} onChange={e=>updateVisitorStyle("textAlign",e.target.value)}><option>left</option><option>center</option><option>right</option></select></label><ColorStyleField label="Border color" value={visitorStyle.borderColor ?? "#e7cbd1"} onChange={value=>updateVisitorStyle("borderColor",value)} description="Solid or gradient border."/></div><button className="studio-quiet-action" onClick={()=>{const styles={...value.elementStyles};delete styles[selectedVisitor.id];const texts={...value.elementText};delete texts[selectedVisitor.id];commit({...value,elementStyles:styles,elementText:texts});setSelectedVisitor(null);}}>Clear this element's overrides</button></> : <p>Nothing selected yet. Choose an element in the preview to open its inspector.</p>}</div>}
      <div className="studio-panel studio-canvas-inspector">
        <h3><Move size={16} /> Selected element</h3>
        {selectedItem ? (
          <>
            <div className="studio-inspector-grid">
              <label>Horizontal position · {device}
                <input type="range" min="0" max="100" value={selectedPosition?.x ?? 0} onChange={e => updateDecorationPosition(selectedItem, { x: +e.target.value})} />
                <small>{selectedPosition?.x ?? 0}%</small>
              </label>
              <label>Vertical position · {device}
                <input type="range" min="0" max="100" value={selectedPosition?.y ?? 0} onChange={e => updateDecorationPosition(selectedItem, { y: +e.target.value})} />
                <small>{selectedPosition?.y ?? 0}%</small>
              </label>
              <label>Size · {device}
                <input type="range" min="12" max="100" value={selectedPosition?.size ?? 38} onChange={e => updateDecorationPosition(selectedItem, { size: +e.target.value})} />
                <small>{selectedPosition?.size ?? 38}px</small>
              </label>
              <label>Rotation
                <input type="range" min="-180" max="180" value={selectedItem.rotate} onChange={e => updateDecoration(selectedItem.id, { rotate: +e.target.value})} />
                <small>{selectedItem.rotate}°</small>
              </label>
              <label>Opacity
                <input type="range" min="10" max="100" value={selectedItem.opacity} onChange={e => updateDecoration(selectedItem.id, { opacity: +e.target.value})} />
                <small>{selectedItem.opacity}%</small>
              </label>
              <label>Visible
                <input type="checkbox" checked={selectedItem.visible} onChange={e => updateDecoration(selectedItem.id, { visible: e.target.checked})} />
              </label>
              <label>Animation
                <select value={selectedItem.animation ?? "none"} onChange={e => updateDecoration(selectedItem.id, { animation: e.target.value as DecorationAnimation})}>
                  <option value="none">Still</option><option value="float">Gentle float</option><option value="sway">Soft sway</option><option value="twinkle">Twinkle</option>
                </select>
              </label>
            </div>
            <div className="studio-inline-actions">
              <button className="studio-quiet-action" onClick={() => duplicateDecoration(selectedItem)}>Duplicate</button>
              <button className="studio-danger-action" onClick={() => removeDecoration(selectedItem.id)}><Trash2 size={14} /> Remove decoration</button>
            </div>
          </>
        ) : <p>Choose a decoration on the canvas, or add one from the Decorations room. Position, size, rotation and opacity are editable.</p>}
      </div>
    </>}
    {tab === "canvas" && <div className="studio-panel"><h3>Page section arranger</h3><p>Drag sections into place, or use the move buttons. Changes remain draft-only until you explicitly publish.</p>{sectionOrder.map((id,index)=><div className="studio-layer-row" data-reorder-id={id} key={id}><ReorderHandle id={id} label={sectionLabels[id] ?? id} onMove={reorderSection}/><span>{sectionLabels[id] ?? id}</span><button aria-label={`Move ${sectionLabels[id] ?? id} up`} onClick={()=>moveSection(id,-1)} disabled={index===0}>↑</button><button aria-label={`Move ${sectionLabels[id] ?? id} down`} onClick={()=>moveSection(id,1)} disabled={index===sectionOrder.length-1}>↓</button><label className="studio-hide-section"><input type="checkbox" checked={!hiddenSections.includes(id)} onChange={e=>commit(isSignedInFrontPage ? {...value,signedInHiddenSections:e.target.checked?hiddenSections.filter(x=>x!==id):[...hiddenSections,id]} : {...value,hiddenSections:e.target.checked?hiddenSections.filter(x=>x!==id):[...hiddenSections,id]})}/> Visible</label></div>)}</div>}
    {tab === "decor" && (
      <div className="studio-panel-stack">
        <div className="studio-panel">
          <h3>Decoration archive</h3>
          <p>Add visible, movable ornaments to each page. Select an ornament to position it on the canvas.</p>
          <label className="studio-advanced-toolbar">Page <select value={page} onChange={e => setPage(e.target.value)}>{PAGES.map(p => <option key={p}>{p}</option>)}</select></label>
          <div className="studio-glyph-library">{GLYPHS.map(g => <button key={g} onClick={() => addDecoration(g)}>{g}<small>Add</small></button>)}</div>
        </div>
        <div className="studio-panel">
          <h3>Placed decorations · {page}</h3>
          {decorations.filter(d => d.page === page).length === 0
            ? <p>No decorations on this page yet. Add a little something above.</p>
            : decorations.filter(d => d.page === page).map(d => (
              <div className="studio-layer-row" key={d.id}>
                <button onClick={() => { setSelected(d.id); setTab("canvas"); }}>{d.glyph} <span>{d.label}</span></button>
                <small>{d.x}%, {d.y}%</small>
                <button onClick={() => moveDecorationLayer(d.id, -1)} aria-label="Move layer up">↑</button>
                <button onClick={() => moveDecorationLayer(d.id, 1)} aria-label="Move layer down">↓</button>
                <button onClick={() => removeDecoration(d.id)} aria-label="Remove"><Trash2 size={14} /></button>
              </div>
            ))}
        </div>
      </div>
    )}
    {tab === "media" && <div className="studio-panel-stack"><div className="studio-panel"><h3>Media & keepsake library</h3><p>Upload artwork to the shared Supabase Storage library. Uploaded files are referenced by URL in the design record, so visitors on other devices can see the same assets.</p><input ref={fileRef} hidden type="file" accept="image/gif,image/*" onChange={e=>void addAsset(e.target.files?.[0])}/><button className="studio-upload-button" onClick={()=>fileRef.current?.click()}><Upload size={16}/> Upload image</button><div className="studio-media-grid">{assets.map(a=><div key={a.id}><img src={a.data} alt={a.name}/><span>{a.name}</span><button className="studio-media-place" onClick={()=>placeAsset(a)}>Place on page</button><button onClick={async()=>{if(a.storagePath){const {error}=await supabase.storage.from("studio-media").remove([a.storagePath]);if(error){alert(`Could not remove the stored image: ${error.message}`);return;}}commit({...value,assets:assets.filter(x=>x.id!==a.id),decorations:decorations.filter(d=>d.assetId!==a.id)});}} aria-label={`Delete ${a.name}`}><Trash2 size={13}/></button></div>)}</div>{assets.length===0&&<div className="studio-empty-media"><ImagePlus size={26}/> Your uploaded papers, stickers, flowers and illustrations will live here.</div>}</div><div className="studio-caution-note"><b>Shared media storage</b><p>Files live in the studio-media bucket. Keep your Supabase storage policies in place when moving the project to another Supabase instance.</p></div></div>}
    {tab === "responsive" && <div className="studio-panel-stack"><div className="studio-panel"><h3>Independent responsive layouts</h3><p>Each viewport has its own canvas width, page padding, type scale and ornament visibility settings.</p><div className="studio-device-switch large">{DEVICES.map(d=><button key={d} className={device===d?"active":""} onClick={()=>setDevice(d)}>{d}</button>)}</div><div className="studio-inspector-grid"><label>Canvas width <input type="range" min={device==="mobile"?320:device==="tablet"?600:900} max={device==="mobile"?480:device==="tablet"?1100:1800} value={currentResponsive.width} onChange={e=>updateResponsive({width:+e.target.value})}/><small>{currentResponsive.width}px</small></label><label>Page padding <input type="range" min="8" max="80" value={currentResponsive.padding} onChange={e=>updateResponsive({padding:+e.target.value})}/><small>{currentResponsive.padding}px</small></label><label>Typography scale <input type="range" min="75" max="125" value={currentResponsive.typeScale} onChange={e=>updateResponsive({typeScale:+e.target.value})}/><small>{currentResponsive.typeScale}%</small></label><label>Hide decorative ornaments <input type="checkbox" checked={currentResponsive.hideOrnaments} onChange={e=>updateResponsive({hideOrnaments:e.target.checked})}/></label></div></div><div className="studio-caution-note"><b>Important</b><p>These presets now drive the shared app and front-porch shells, including width, padding, type scale and ornament visibility. Complex feature components keep their own layout rules and still require device-level checks before release.</p></div></div>}
    {tab === "motion" && <div className="studio-panel-stack"><div className="studio-panel"><h3>Animation workshop</h3><p>Configure the global motion policy and interaction effects. These settings are stored with the published design and respect reduced-motion preferences.</p><label className="studio-toggle-row"><span><b>Enable ambient motion</b><small>Respect visitors' reduced-motion preference.</small></span><input type="checkbox" checked={anim.enabled} onChange={e=>commit({...value,animationSettings:{...anim,enabled:e.target.checked}})}/></label><label className="studio-toggle-row"><span><b>Hover interactions</b><small>Gentle lift and ornament response.</small></span><input type="checkbox" checked={anim.hover} onChange={e=>commit({...value,animationSettings:{...anim,hover:e.target.checked}})}/></label><label className="studio-toggle-row"><span><b>Reveal transitions</b><small>Soft entrances for cards and letters.</small></span><input type="checkbox" checked={anim.reveal} onChange={e=>commit({...value,animationSettings:{...anim,reveal:e.target.checked}})}/></label><label className="studio-range-row">Intensity <input type="range" min="0" max="100" value={anim.intensity} onChange={e=>commit({...value,animationSettings:{...anim,intensity:+e.target.value}})}/><b>{anim.intensity}%</b></label><label className="studio-range-row">Speed <input type="range" min="50" max="200" value={anim.speed} onChange={e=>commit({...value,animationSettings:{...anim,speed:+e.target.value}})}/><b>{anim.speed}%</b></label><div key={replyPreviewKey} className="studio-motion-preview" data-motion-enabled={anim.enabled} style={{"--motion-duration":`${Math.round(2600*100/Math.max(50,anim.speed))}ms`,"--motion-opacity":0.25+anim.intensity/100*0.75,"--motion-lift":`${-Math.round(12*anim.intensity/100)}px`,"--motion-sway":`${Math.round(8*anim.intensity/100)}deg`} as CSSProperties}><div className="studio-motion-orbit" aria-hidden="true"><span className="studio-motion-star one">✦</span><span className="studio-motion-star two">✧</span><span className="studio-motion-star three">✦</span><span className="studio-motion-flower">✿</span></div><div className="studio-motion-preview-copy"><small>AMBIENT MOTION PREVIEW</small><b>Little things in motion</b><span>{anim.enabled?"Watch the ornaments respond to your intensity and speed settings.":"Motion is paused. Visitors with reduced motion will see this still composition."}</span></div></div><div className="studio-reply-animation-preview"><div className="studio-reply-preview-heading"><div><b>Visitor reply preview</b><small>Try the actual reply component, not a static mock-up. Device Reduce Motion is respected.</small></div><label>Animation<select value={replyPreviewMode} onChange={e=>setReplyPreviewMode(e.target.value as RevealMode)}><option value="typing">Typewriter</option><option value="paragraph">Paragraph reveal</option><option value="indicator">Typing indicator</option><option value="fade">Soft fade</option><option value="slide">Slide in</option><option value="pop">Pop in</option><option value="instant">Instant</option></select></label></div><TypedReply key={replyPreviewKey} text={"I have a lot to say, actually. This is a little preview of how my answer will appear when someone reaches this question. ♡"} mode={anim.reveal ? replyPreviewMode : "instant"} charDelayMs={Math.max(5, 18 * 100 / Math.max(50, anim.speed))} indicatorMs={Math.round(500 * 100 / Math.max(50, anim.speed))} motionDurationMs={Math.round((replyPreviewMode === "pop" ? 620 : 720) * 100 / Math.max(50, anim.speed))} paragraphDelayMs={Math.round(900 * 100 / Math.max(50, anim.speed))} /><button type="button" className="studio-quiet-action" onClick={()=>setReplyPreviewKey(key=>key+1)}>Replay both previews ↻</button></div></div><div className="studio-caution-note"><b>Accessibility</b><p>Visitors using prefers-reduced-motion must receive a reduced or static experience regardless of this setting.</p></div></div>}
    {tab === "components" && <div className="studio-panel-stack"><div className="studio-panel"><h3>Reusable component library</h3><p>Set shared visual defaults for common paper cards. Individual components can later receive page-level overrides.</p><div className="studio-inspector-grid"><label>Paper card corner radius <input type="range" min="0" max="40" value={component.radius} onChange={e=>commit({...value,componentStyles:{...components,"paper-card":{...component,radius:+e.target.value}}})}/><small>{component.radius}px</small></label><label>Soft shadow <input type="checkbox" checked={component.shadow} onChange={e=>commit({...value,componentStyles:{...components,"paper-card":{...component,shadow:e.target.checked}}})}/></label><label>Decorative border <input type="checkbox" checked={component.border} onChange={e=>commit({...value,componentStyles:{...components,"paper-card":{...component,border:e.target.checked}}})}/></label></div><div className="studio-component-specimen" style={{borderRadius:component.radius,boxShadow:component.shadow?"0 10px 28px #704b6020":"none",border:component.border?"1px solid #d9bdc1":"none"}}>A reusable paper card <span>♡</span></div></div><div className="studio-caution-note"><b>Component coverage</b><p>These shared defaults apply to live paper cards and path cards across the site. Specialized question and response surfaces keep their own per-component styling.</p></div></div>}
    {tab === "publish" && <div className="studio-panel-stack"><div className="studio-panel"><h3>Portable design backups</h3><p>Export your complete visual configuration or import a previous backup. This is separate from publishing to the live site.</p><div className="studio-publish-actions"><button className="secondary" onClick={exportDesign}>Export design JSON</button><button className="secondary" onClick={()=>importRef.current?.click()}>Import design JSON</button><input ref={importRef} hidden type="file" accept="application/json,.json" onChange={e=>{void importDesign(e.target.files?.[0]);e.target.value="";}}/></div></div>    <div className="studio-panel"><h3>Draft, publish & restore</h3><p>Save your in-progress design separately from the currently published design. Publishing applies the saved draft to the live site.</p><div className="studio-publish-actions"><button onClick={onSaveDraft} disabled={!canSaveDraft}>Save draft</button><button onClick={onLoadDraft} disabled={!hasDraft}>Load saved draft</button><button onClick={onPublish}>Publish current design</button><button className="secondary" onClick={onRestore}><RotateCcw size={14}/> Restore published design</button></div><p className="studio-small-note">A true multi-user revision history requires a dedicated version table and database policy. This screen provides draft/published settings separation, not a full historical diff or unlimited rollback system.</p></div></div>}
  </div>;
}
