import type { CSSProperties } from "react";

export type PaintTarget = "background" | "text" | "border";

export function colorPaintStyle(value: string | undefined, target: PaintTarget = "background"): CSSProperties {
  if (!value) return {};
  const isGradient = /^(?:linear|radial|conic)-gradient\(/i.test(value.trim());
  if (target === "text") return isGradient
    ? { backgroundImage: value, backgroundClip: "text", WebkitBackgroundClip: "text", color: "transparent", WebkitTextFillColor: "transparent" }
    : { color: value };
  if (target === "border") return isGradient
    ? { borderColor: "transparent", borderImageSource: value, borderImageSlice: 1 }
    : { borderColor: value };
  return isGradient ? { background: value } : { backgroundColor: value };
}
