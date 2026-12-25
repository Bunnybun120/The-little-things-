import type { CSSProperties } from "react";
import type { StudioDesign } from "@/lib/bank";

function channel(value: number) {
  const normalized = value / 255;
  return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
}
function luminance(hex: string) {
  const value = hex.replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(value)) return 0;
  const red = channel(parseInt(value.slice(0, 2), 16));
  const green = channel(parseInt(value.slice(2, 4), 16));
  const blue = channel(parseInt(value.slice(4, 6), 16));
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}
function contrast(foreground: string, background: string) {
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0]! + 0.05) / (values[1]! + 0.05);
}

export function AccessibilityInspector({ design, setDesign }: {
  design: StudioDesign;
  setDesign: (next: StudioDesign | ((current: StudioDesign) => StudioDesign)) => void;
}) {
  const pairs = [
    { label: "Body text on page", foreground: design.palette.ink, background: design.palette.paper, required: 4.5 },
    { label: "Headings on page", foreground: design.palette.berry, background: design.palette.paper, required: 3 },
    { label: "Accent text on page", foreground: design.palette.rose, background: design.palette.paper, required: 4.5 },
  ];
  const typography = design.typography ?? {
    headingFamily: "'DM Serif Display', Georgia, serif",
    bodyFamily: "'DM Sans', sans-serif",
    headingScale: 100,
    bodyScale: 100,
    letterSpacing: 0,
    lineHeight: 1.65,
  };
  const patchTypography = (patch: Partial<typeof typography>) => setDesign(current => ({
    ...current,
    typography: { ...(current.typography ?? typography), ...patch },
  }));
  return <div className="studio-panel-stack">
    <section className="studio-panel">
      <h3>Colour contrast review</h3>
      <p>These checks use the current published-draft palette. Normal text should reach 4.5:1; large text should reach at least 3:1.</p>
      <div className="space-y-3">
        {pairs.map(pair => {
          const ratio = contrast(pair.foreground, pair.background);
          const passes = ratio >= pair.required;
          return <div key={pair.label} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3">
            <div className="min-w-0 flex-1">
              <b className="text-sm">{pair.label}</b>
              <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                <span className="inline-block h-4 w-4 rounded border" style={{ backgroundColor: pair.foreground }} />
                <span>{pair.foreground}</span><span>on</span>
                <span className="inline-block h-4 w-4 rounded border" style={{ backgroundColor: pair.background }} />
                <span>{pair.background}</span>
              </div>
            </div>
            <div className="text-right">
              <b className="tabular-nums">{ratio.toFixed(2)}:1</b>
              <small className={`block text-xs font-semibold ${passes ? "text-emerald-700" : "text-destructive"}`}>{passes ? "Pass" : "Needs adjustment"} · {pair.required}:1</small>
            </div>
          </div>;
        })}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {(["paper","ink","berry","rose"] as const).map(key=><label key={key} className="flex items-center justify-between gap-3 rounded-xl border p-3 text-sm font-semibold capitalize">{key}<input type="color" value={design.palette[key]} onChange={e=>setDesign(current=>({...current,palette:{...current.palette,[key]:e.target.value}}))}/></label>)}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">This is a palette contrast check, not a full automated WCAG audit of every page, image or interaction.</p>
    </section>
    <section className="studio-panel">
      <h3>Readable type settings</h3>
      <div className="studio-inspector-grid">
        <label>Body text scale · {typography.bodyScale}%<input type="range" min="90" max="140" step="5" value={typography.bodyScale} onChange={e=>patchTypography({bodyScale:Number(e.target.value)})}/></label>
        <label>Heading scale · {typography.headingScale}%<input type="range" min="85" max="150" step="5" value={typography.headingScale} onChange={e=>patchTypography({headingScale:Number(e.target.value)})}/></label>
        <label>Line height · {typography.lineHeight.toFixed(2)}<input type="range" min="1.35" max="2.1" step="0.05" value={typography.lineHeight} onChange={e=>patchTypography({lineHeight:Number(e.target.value)})}/></label>
        <label>Letter spacing · {typography.letterSpacing.toFixed(1)}px<input type="range" min="0" max="1.5" step="0.1" value={typography.letterSpacing} onChange={e=>patchTypography({letterSpacing:Number(e.target.value)})}/></label>
      </div>
      <div className="mt-4 rounded-xl border p-4" style={{ fontFamily: typography.bodyFamily, fontSize: `${typography.bodyScale}%`, lineHeight: typography.lineHeight, letterSpacing: `${typography.letterSpacing}px`, color: design.palette.ink, backgroundColor: design.palette.paper } as CSSProperties}>
        <h4 style={{ fontFamily: typography.headingFamily, fontSize: `${typography.headingScale}%`, color: design.palette.berry }}>A little easier to read</h4>
        <p className="mt-2">Long answers, thoughtful questions and little details should remain comfortable to read across the whole experience.</p>
      </div>
    </section>
    <section className="studio-panel">
      <h3>Motion preferences</h3>
      <label className="studio-toggle-row"><span><b>Enable decorative motion</b><small>Turn this off to use still transitions and decorations throughout the site.</small></span><input type="checkbox" checked={design.motion && (design.animationSettings?.enabled ?? true)} onChange={e=>setDesign(current=>({...current,motion:e.target.checked,animationSettings:{enabled:e.target.checked,intensity:current.animationSettings?.intensity??50,speed:current.animationSettings?.speed??100,hover:e.target.checked,reveal:e.target.checked}}))}/></label>
    </section>
  </div>;
}
