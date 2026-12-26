import { useEffect, useMemo, useState } from "react";

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  description?: string;
  className?: string;
};

const DEFAULT_STOPS = ["#f6cbd9", "#c9b8ee", "#f5dfb5"] as const;
const isHex = (value: string) => /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value);

function readGradient(value: string) {
  const isRadial = /^radial-gradient/i.test(value);
  const colors = value.match(/#[0-9a-f]{3,8}\b/gi) ?? [];
  const angle = Number(value.match(/(-?\d+(?:\.\d+)?)deg/i)?.[1] ?? 135);
  return {
    mode: /gradient\(/i.test(value) ? "gradient" as const : "solid" as const,
    type: isRadial ? "radial" as const : "linear" as const,
    angle: Number.isFinite(angle) ? angle : 135,
    stops: [0, 1, 2].map((index) => colors[index] ?? DEFAULT_STOPS[index] ?? "#ffffff"),
  };
}

export function ColorStyleField({ label, value, onChange, description, className = "" }: Props) {
  const parsed = useMemo(() => readGradient(value), [value]);
  const [gradientType, setGradientType] = useState<"linear" | "radial">(parsed.type);
  const [angle, setAngle] = useState(parsed.angle);
  const [stops, setStops] = useState<string[]>(parsed.stops);
  const [solidHex, setSolidHex] = useState(value);
  const [stopHex, setStopHex] = useState<string[]>(parsed.stops);
  useEffect(() => { setStops(parsed.stops); setStopHex(parsed.stops); setSolidHex(value); setAngle(parsed.angle); setGradientType(parsed.type); }, [parsed, value]);
  const gradient = parsed.mode === "gradient";
  const updateStop = (index: number, next: string) => {
    const updated = stops.map((stop, i) => i === index ? next : stop);
    setStops(updated);
    const positions = ["0%", "50%", "100%"];
    onChange(gradientType === "radial"
      ? `radial-gradient(circle, ${updated[0] ?? DEFAULT_STOPS[0]} ${positions[0]}, ${updated[1] ?? DEFAULT_STOPS[1]} ${positions[1]}, ${updated[2] ?? DEFAULT_STOPS[2]} ${positions[2]})`
      : `linear-gradient(${angle}deg, ${updated[0]} ${positions[0]}, ${updated[1]} ${positions[1]}, ${updated[2]} ${positions[2]})`);
  };
  const updateAngle = (next: number) => {
    setAngle(next);
    onChange(`linear-gradient(${next}deg, ${stops[0] ?? DEFAULT_STOPS[0]} 0%, ${stops[1] ?? DEFAULT_STOPS[1]} 50%, ${stops[2] ?? DEFAULT_STOPS[2]} 100%)`);
  };
  const enableGradient = () => {
    setStops(parsed.mode === "solid" && isHex(value) ? [value, DEFAULT_STOPS[1], DEFAULT_STOPS[2]] : parsed.stops);
    setGradientType("linear");
    setAngle(135);
    const colors = parsed.mode === "solid" && isHex(value) ? [value, DEFAULT_STOPS[1], DEFAULT_STOPS[2]] : parsed.stops;
    onChange(`linear-gradient(135deg, ${colors[0]} 0%, ${colors[1]} 50%, ${colors[2]} 100%)`);
  };
  const toggleGradientType = (next: "linear" | "radial") => {
    setGradientType(next);
    onChange(next === "radial"
      ? `radial-gradient(circle, ${stops[0]} 0%, ${stops[1]} 50%, ${stops[2]} 100%)`
      : `linear-gradient(${angle}deg, ${stops[0]} 0%, ${stops[1]} 50%, ${stops[2]} 100%)`);
  };

  return <fieldset className={`min-w-0 rounded-xl border p-3 ${className}`}>
    <legend className="px-1 text-sm font-semibold">{label}</legend>
    {description && <p className="mb-3 text-xs text-muted-foreground">{description}</p>}
    <div className="mb-3 flex items-center gap-2">
      <div aria-label={label + " preview"} className="h-9 min-w-0 flex-1 rounded-lg border" style={{ background: value || "#ffffff" }} />
      <button type="button" aria-pressed={!gradient} onClick={() => onChange(isHex(value) ? value : parsed.stops[0] ?? DEFAULT_STOPS[0])} className={`rounded-lg border px-3 py-2 text-xs font-semibold ${!gradient ? "bg-muted" : ""}`}>Solid</button>
      <button type="button" aria-pressed={gradient} onClick={enableGradient} className={`rounded-lg border px-3 py-2 text-xs font-semibold ${gradient ? "bg-muted" : ""}`}>Gradient</button>
    </div>
    {!gradient ? <div className="grid grid-cols-[48px_minmax(0,1fr)] items-center gap-3">
      <input aria-label={label + " color picker"} type="color" value={isHex(value) ? value : "#ffffff"} onChange={(event) => onChange(event.target.value)} className="h-10 w-12 cursor-pointer rounded-lg border-0 bg-transparent p-0"/>
      <input aria-label={label + " HEX value"} value={solidHex} onChange={(event) => { setSolidHex(event.target.value); if (isHex(event.target.value)) onChange(event.target.value); }} placeholder="#RRGGBB" className="min-w-0 rounded-lg border bg-background px-3 py-2 font-mono text-xs uppercase"/>
    </div> : <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs font-medium">Gradient type<select aria-label={label + " gradient type"} value={gradientType} onChange={(event) => toggleGradientType(event.target.value as "linear" | "radial")} className="mt-1 w-full rounded-lg border bg-background px-2 py-2"><option value="linear">Linear</option><option value="radial">Radial</option></select></label>
        {gradientType === "linear" && <label className="text-xs font-medium">Direction · {angle}°<input aria-label={label + " gradient angle"} type="range" min="0" max="360" value={angle} onChange={(event) => updateAngle(Number(event.target.value))} className="mt-2 w-full"/></label>}
      </div>
      <div className="grid grid-cols-3 gap-2">{stops.map((stop, index) => <label key={index} className="min-w-0 text-[11px] font-medium">Color {index + 1}<input aria-label={label + " gradient color " + (index + 1)} type="color" value={isHex(stop) ? stop : (DEFAULT_STOPS[index] ?? "#ffffff")} onChange={(event) => updateStop(index, event.target.value)} className="mt-1 h-9 w-full cursor-pointer rounded-md border-0 bg-transparent p-0"/><input aria-label={label + " gradient HEX " + (index + 1)} value={stopHex[index] ?? stop} onChange={(event) => { const next = stopHex.map((item, i) => i === index ? event.target.value : item); setStopHex(next); if (isHex(event.target.value)) updateStop(index, event.target.value); }} className="mt-1 w-full min-w-0 rounded-md border bg-background px-1.5 py-1 font-mono text-[10px] uppercase"/></label>)}</div>
    </div>}
  </fieldset>;
}
