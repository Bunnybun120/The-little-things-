import { useEffect, useState, type CSSProperties } from "react";
import type { ReplyBubbleStyle } from "@/lib/bank";
import type { RevealMode } from "@/lib/bank";

/** Presentation-only reveal of an already-written reply. */
export function TypedReply({ text, mode, charDelayMs, indicatorMs, motionDurationMs, paragraphDelayMs = 900, label = "My turn ♡", background }: { text: string; mode: RevealMode; charDelayMs: number; indicatorMs: number; motionDurationMs?: number; paragraphDelayMs?: number; label?: string; background?: ReplyBubbleStyle }) {
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const effective: RevealMode = reduced ? "instant" : mode;
  const [phase, setPhase] = useState<"typing" | "writing" | "done">(effective === "instant" ? "done" : "typing");
  const [shown, setShown] = useState(effective === "instant" ? text.length : 0);
  const paragraphs = text.split(/\n\s*\n/);
  const animationDuration = motionDurationMs ?? (effective === "pop" ? 620 : 720);
  const [paras, setParas] = useState(effective === "instant" ? paragraphs.length : 0);

  useEffect(() => {
    setPhase(effective === "instant" ? "done" : "typing");
    setShown(effective === "instant" ? text.length : 0);
    setParas(effective === "instant" ? paragraphs.length : 0);
  }, [text, effective, paragraphs.length]);

  useEffect(() => {
    if (effective === "instant") return;
    const t = setTimeout(() => setPhase(effective === "indicator" ? "done" : "writing"), indicatorMs);
    return () => clearTimeout(t);
  }, [effective, indicatorMs]);

  useEffect(() => {
    if (phase !== "writing") return;
    if (effective === "typing") {
      if (shown >= text.length) { setPhase("done"); return; }
      const t = setTimeout(() => setShown((s) => Math.min(text.length, s + 2)), charDelayMs * 2);
      return () => clearTimeout(t);
    }
    if (effective === "paragraph") {
      if (paras >= paragraphs.length) { setPhase("done"); return; }
      const t = setTimeout(() => setParas((p) => p + 1), paras === 0 ? 0 : paragraphDelayMs);
      return () => clearTimeout(t);
    }
    if (effective === "fade" || effective === "slide" || effective === "pop") {
      const t = setTimeout(() => setPhase("done"), animationDuration);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [phase, shown, paras, effective, text.length, paragraphs.length, charDelayMs, animationDuration, paragraphDelayMs]);

  const skip = () => { setShown(text.length); setParas(paragraphs.length); setPhase("done"); };
  const visible = phase === "done" || effective === "fade" || effective === "slide" || effective === "pop" ? text : effective === "paragraph" ? paragraphs.slice(0, paras).join("\n\n") : text.slice(0, shown);

  const bubbleStyle: CSSProperties = background ? {
    color: background.textColor ?? undefined,
    borderRadius: background.radius ? `${background.radius}px` : undefined,
    backgroundColor: background.backgroundColor ?? "#f8e9e9",
    backgroundImage: background.imageUrl
      ? `linear-gradient(${background.overlayColor ?? "#ffffff"}${Math.round(Math.max(0, Math.min(90, background.overlay ?? 18)) * 2.55).toString(16).padStart(2, "0")}, ${background.overlayColor ?? "#ffffff"}${Math.round(Math.max(0, Math.min(90, background.overlay ?? 18)) * 2.55).toString(16).padStart(2, "0")}), url("${background.imageUrl}")`
      : undefined,
    backgroundSize: background.fit === "contain" ? "contain" : "cover",
    backgroundPosition: background.position ?? "center",
    backgroundRepeat: "no-repeat",
    border: background.borderColor ? `1px solid ${background.borderColor}` : undefined,
  } : {};

  const revealClass = phase === "writing" && (effective === "fade" || effective === "slide" || effective === "pop")
    ? ` reply-reveal-${effective}`
    : "";

  return (
    <div className="mr-auto max-w-[88%] fade-in" aria-live="polite">
      {phase === "typing" ? (
        <div className="bubble-reply inline-flex items-center gap-2" style={bubbleStyle} aria-label="typing">
          <span className="typing-dots"><span /><span /><span /></span>
          <span className="font-hand text-sm">typing…</span>
        </div>
      ) : (
        <div className={`bubble-reply${revealClass}`} style={bubbleStyle}><span className="bubble-label">{label}</span>{visible}</div>
      )}
      {phase !== "done" && (
        <button type="button" onClick={skip} className="mt-1 ml-2 font-hand text-sm text-muted-foreground underline">skip the dramatic typing →</button>
      )}
    </div>
  );
}
