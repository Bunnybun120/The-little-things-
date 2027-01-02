import type { CSSProperties } from "react";
import { colorPaintStyle } from "@/lib/color-style";

type PresenceProps = { presence?: string; shape?: string; color?: string; visible?: boolean; className?: string };
const presenceColors: Record<string,string> = { online:"#43b581", idle:"#faa61a", dnd:"#f04747", invisible:"#747f8d" };
const presenceGlyph: Record<string,string> = { moon:"☾", star:"★", heart:"♥", diamond:"◆", sparkle:"✦" };

export function PresenceIndicator({ presence="online", shape="dot", color, visible=true, className="" }: PresenceProps) {
  if (!visible) return null;
  const paint = color ?? presenceColors[presence] ?? presenceColors["online"]!;
  return <span role="img" aria-label={presence+" presence"} title={presence} className={"absolute bottom-0 right-0 z-20 grid place-items-center shadow-sm "+(shape==="dot"?"h-6 w-6 rounded-full border-[3px] border-white":"h-7 w-7 bg-transparent text-2xl font-black leading-none ")+className} style={shape==="dot"?{backgroundColor:paint}:{color:paint,textShadow:"0 1px 2px rgba(0,0,0,.35)"}}>{shape==="dot"?"":presenceGlyph[shape]??"✦"}</span>;
}

type BubbleProps = { text?: string; emoji?: string | undefined; style?: string; background?: string; textColor?: string; borderColor?: string; className?: string };
export function StatusBubble({ text, emoji, style="speech", background="#a94d70", textColor="#35283a", borderColor="#a94d70", className="" }: BubbleProps) {
  if (!text) return null;
  const shell: Record<string,string> = {
    speech:"rounded-[1.15rem]", talking:"rounded-[1.15rem]", whispering:"rounded-[1.35rem] border-dashed",
    thinking:"rounded-[1.5rem]", excited:"rounded-[.8rem]", shouting:"rounded-[.35rem]",
    pill:"rounded-full", soft:"rounded-[1.1rem]", outline:"rounded-[1.1rem]",
    glass:"rounded-[1.1rem] backdrop-blur-md", minimal:"rounded-none border-0 border-b-2 bg-transparent px-1.5 py-1 shadow-none",
  };
  const styleOverrides: CSSProperties = {
    ...colorPaintStyle(background), ...colorPaintStyle(borderColor,"border"),
    ...(style==="outline"||style==="minimal"?{background:"transparent",boxShadow:"none"}:{}),
    ...(style==="glass"?{background:/^(?:linear|radial|conic)-gradient\\(/i.test(background)?background:`color-mix(in srgb, ${background} 68%, transparent)`,boxShadow:"0 8px 24px rgba(20,10,30,.12)"}:{}),
    ...(style==="whispering"?{borderWidth:"1.5px",borderStyle:"dashed"}:{}),
    ...(style==="thinking"?{borderRadius:"48% 52% 46% 54% / 54% 48% 52% 46%",padding:"0.8rem 1.35rem",boxShadow:`0 0 0 3px ${background}, 0 0 0 4px ${borderColor}`}:{}),
    ...(style==="excited"?{clipPath:"polygon(7% 8%, 19% 3%, 28% 9%, 39% 0%, 51% 8%, 64% 1%, 73% 9%, 91% 5%, 96% 22%, 100% 36%, 93% 49%, 100% 65%, 91% 79%, 94% 94%, 75% 91%, 63% 100%, 49% 92%, 35% 100%, 23% 91%, 8% 95%, 10% 76%, 0% 63%, 7% 48%, 0% 33%)",padding:"0.85rem 1.3rem"}:{}),
    ...(style==="shouting"?{clipPath:"polygon(8% 0%, 22% 8%, 34% 0%, 50% 8%, 66% 0%, 78% 8%, 92% 0%, 96% 20%, 100% 34%, 93% 50%, 100% 66%, 94% 80%, 92% 100%, 75% 92%, 61% 100%, 48% 92%, 34% 100%, 20% 92%, 6% 100%, 8% 80%, 0% 65%, 7% 50%, 0% 34%, 7% 20%)"}:{}),
  };
  const directionalTail = style==="speech" || style==="talking";
  return <div className={"relative isolate inline-flex min-w-0 max-w-full items-center gap-2 border px-4 py-2.5 text-sm font-medium shadow-sm "+(shell[style]??shell["speech"])+" "+className} style={styleOverrides}>
    {directionalTail&&<span aria-hidden="true" className={"absolute -left-[7px] top-1/2 z-[-1] h-3.5 w-3.5 -translate-y-1/2 rotate-45 border-b border-l "+(style==="talking"?"-left-[9px] h-4 w-4":"")} style={{...colorPaintStyle(background),...colorPaintStyle(borderColor,"border"),borderWidth:"0 0 1px 1px"}}/>}
    {style==="whispering"&&<span aria-hidden="true" className="absolute -left-1.5 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full border" style={{...colorPaintStyle(background),...colorPaintStyle(borderColor,"border")}}/>}
    {style==="thinking"&&<span aria-hidden="true" className="pointer-events-none absolute -bottom-[11px] left-5 flex items-end gap-1"><i className="h-3 w-3 rounded-full border shadow-sm" style={{...colorPaintStyle(background),...colorPaintStyle(borderColor,"border")}}/><i className="mb-[-5px] h-2 w-2 rounded-full border shadow-sm" style={{...colorPaintStyle(background),...colorPaintStyle(borderColor,"border")}}/><i className="mb-[-9px] h-1.5 w-1.5 rounded-full border shadow-sm" style={{...colorPaintStyle(background),...colorPaintStyle(borderColor,"border")}}/></span>}
    {style==="excited"&&<span aria-hidden="true" className="absolute -top-2 -right-2 text-lg" style={colorPaintStyle(borderColor,"text")}>✦</span>}
    <span className="min-w-0 whitespace-pre-wrap break-words" style={colorPaintStyle(textColor,"text")}>{emoji?emoji+" ":""}{text}</span>
  </div>;
}
