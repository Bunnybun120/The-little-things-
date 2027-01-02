import type { CSSProperties } from "react";
import { colorPaintStyle } from "@/lib/color-style";

type PresenceProps = {
  presence?: "online" | "idle" | "dnd" | "invisible" | string;
  shape?: "dot" | "moon" | "heart" | "star" | "sparkle" | "diamond" | string;
  color?: string;
  visible?: boolean;
  className?: string;
};

const presenceColors: Record<string, string> = {
  online: "#43b581",
  idle: "#faa61a",
  dnd: "#f04747",
  invisible: "#747f8d",
};

const shapeGlyph: Record<string, string> = {
  moon: "☾",
  heart: "♥",
  star: "★",
  sparkle: "✦",
  diamond: "◆",
};

export function PresenceIndicator({
  presence = "online",
  shape = "dot",
  color,
  visible = true,
  className = "",
}: PresenceProps) {
  if (!visible) return null;

  const state = presenceColors[presence] ? presence : "online";
  const paint = color ?? presenceColors[state]!;
  const decorative = shape !== "dot";
  const glyph = shapeGlyph[shape] ?? shapeGlyph["sparkle"]!;
  const invisible = state === "invisible";

  return (
    <span
      className={"profile-presence-anchor " + className}
      data-presence={state}
      data-shape={decorative ? shape : "dot"}
      title={state === "dnd" ? "Do not disturb" : state === "invisible" ? "Invisible" : state === "idle" ? "Idle" : "Online"}
      aria-label={state + " presence"}
      role="img"
    >
      {decorative ? (
        <span aria-hidden="true" className="profile-presence-decoration" style={{ color: paint }}>
          {glyph}
        </span>
      ) : (
        <span
          aria-hidden="true"
          className={"profile-presence-dot" + (invisible ? " is-invisible" : "")}
          style={{ "--presence-color": paint } as CSSProperties}
        />
      )}
      {decorative && (
        <span
          aria-hidden="true"
          className={"profile-presence-core" + (invisible ? " is-invisible" : "")}
          style={{ "--presence-color": paint } as CSSProperties}
        />
      )}
    </span>
  );
}

type BubbleProps = {
  text?: string;
  emoji?: string | undefined;
  style?: string;
  background?: string;
  textColor?: string;
  borderColor?: string;
  className?: string;
};

const bubbleStyles: Record<string, string> = {
  speech: "speech",
  classic: "speech",
  talking: "talking",
  whispering: "whispering",
  thinking: "thinking",
  excited: "excited",
  shouting: "shouting",
  pill: "pill",
  soft: "soft",
  outline: "outline",
  glass: "glass",
  minimal: "minimal",
};

export function StatusBubble({
  text,
  emoji,
  style = "speech",
  background = "#a94d70",
  textColor = "#ffffff",
  borderColor = "#a94d70",
  className = "",
}: BubbleProps) {
  if (!text?.trim()) return null;

  const variant = bubbleStyles[style] ?? "speech";
  const transparent = variant === "outline" || variant === "minimal";
  const paint: CSSProperties = {
    ...colorPaintStyle(background),
    ...colorPaintStyle(borderColor, "border"),
    ...(transparent ? { background: "transparent", boxShadow: "none" } : {}),
    ...(variant === "glass"
      ? {
          background: /^(?:linear|radial|conic)-gradient\(/i.test(background)
            ? background
            : `color-mix(in srgb, ${background} 70%, transparent)`,
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
        }
      : {}),
    ...(variant === "whispering" ? { borderStyle: "dashed" } : {}),
    ...(variant === "thinking"
      ? { borderRadius: "48% 52% 48% 52% / 56% 48% 52% 44%" }
      : {}),
    ...(variant === "excited"
      ? { clipPath: "polygon(7% 8%, 19% 3%, 28% 9%, 39% 0%, 51% 8%, 64% 1%, 73% 9%, 91% 5%, 96% 22%, 100% 36%, 93% 49%, 100% 65%, 91% 79%, 94% 94%, 75% 91%, 63% 100%, 49% 92%, 35% 100%, 23% 91%, 8% 95%, 10% 76%, 0% 63%, 7% 48%, 0% 33%)" }
      : {}),
    ...(variant === "shouting"
      ? { clipPath: "polygon(8% 0%, 22% 8%, 34% 0%, 50% 8%, 66% 0%, 78% 8%, 92% 0%, 96% 20%, 100% 34%, 93% 50%, 100% 66%, 94% 80%, 92% 100%, 75% 92%, 61% 100%, 48% 92%, 34% 100%, 20% 92%, 6% 100%, 8% 80%, 0% 65%, 7% 50%, 0% 34%, 7% 20%)" }
      : {}),
  };

  const hasTail = variant === "speech" || variant === "talking" || variant === "whispering" || variant === "thinking";

  return (
    <div
      className={"profile-status-bubble " + `is-${variant} ` + className}
      style={paint}
      data-bubble-style={variant}
    >
      {hasTail && <span aria-hidden="true" className="profile-status-tail" style={{ color: borderColor }} />}
      <span className="profile-status-copy" style={colorPaintStyle(textColor, "text")}>
        {emoji && <span className="profile-status-emoji" aria-hidden="true">{emoji}</span>}
        <span>{text}</span>
      </span>
      {variant === "excited" && <span aria-hidden="true" className="profile-status-accent">✦</span>}
      {variant === "thinking" && <span aria-hidden="true" className="profile-status-thought" style={{ color: borderColor, background }}><i /><i /><i /></span>}
    </div>
  );
}
