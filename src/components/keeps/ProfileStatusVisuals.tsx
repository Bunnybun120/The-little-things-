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
  const tail = style==="speech" || style==="talking";
  const shell: Record<string,string> = {
    speech:"rounded-2xl", talking:"rounded-2xl", whispering:"rounded-[1.35rem] border-dashed",
    thinking:"rounded-[1.35rem]", excited:"rounded-[1.15rem]", shouting:"rounded-[.45rem]",
    pill:"rounded-full", soft:"rounded-[1.1rem]", outline:"rounded-[1.1rem]",
    glass:"rounded-[1.1rem] backdrop-blur-md", minimal:"rounded-none border-0 border-b-2 bg-transparent px-1.5 py-1 shadow-none",
  };
  const styleOverrides: CSSProperties = {
    ...colorPaintStyle(background), ...colorPaintStyle(borderColor,"border"),
    ...(style==="outline"||style==="minimal"?{background:"transparent",boxShadow:"none"}:{}),
    ...(style==="glass"?{background:/^(?:linear|radial|conic)-gradient\(/i.test(background)?background:`color-mix(in srgb, ${background} 68%, transparent)`,boxShadow:"0 8px 24px rgba(20,10,30,.12)"}:{}),
    ...(style==="whispering"?{borderWidth:"1.5px",borderStyle:"dashed"}:{}),
    ...(style==="thinking"?{borderRadius:"46% 54% 49% 51% / 58% 48% 52% 42%",padding:"0.8rem 1.35rem"}:{}),
    ...(style==="excited"?{clipPath:"polygon(5% 12%, 18% 5%, 28% 0%, 40% 6%, 54% 0%, 66% 7%, 82% 3%, 96% 16%, 100% 38%, 94% 55%, 99% 76%, 82% 94%, 62% 100%, 47% 94%, 29% 100%, 10% 88%, 0% 66%, 5% 46%)",padding:"0.8rem 1.2rem"}:{}),
    ...(style==="shouting"?{clipPath:"polygon(7% 0%, 93% 0%, 100% 25%, 94% 50%, 100% 76%, 92% 100%, 8% 100%, 0% 75%, 6% 50%, 0% 24%)"}:{}),
  };
  return <div className={"relative inline-flex min-w-0 max-w-full items-center gap-2 border px-4 py-2.5 text-sm font-medium shadow-sm "+(shell[style]??shell["speech"])+" "+className} style={styleOverrides}>
    {tail&&<span aria-hidden="true" className={"absolute rotate-45 border-b border-r "+(style==="talking"?"-bottom-2 left-8 h-4 w-4":"-bottom-[7px] left-5 h-3 w-3")} style={{...colorPaintStyle(background),...colorPaintStyle(borderColor,"border"),borderWidth:"0 1px 1px 0"}}/>}
    {style==="thinking"&&<span aria-hidden="true" className="absolute -bottom-[1.05rem] left-5 flex items-center gap-1"><i className="h-3 w-3 rounded-full border" style={{...colorPaintStyle(background),...colorPaintStyle(borderColor,"border")}}/><i className="h-2 w-2 rounded-full border" style={{backgroundColor:background,borderColor}}/><i className="h-1 w-1 rounded-full border" style={{backgroundColor:background,borderColor}}/></span>}
    {style==="excited"&&<span aria-hidden="true" className="absolute -top-2 -right-2 text-lg" style={colorPaintStyle(borderColor,"text")}>✦</span>}
    <span className="min-w-0 whitespace-pre-wrap break-words" style={colorPaintStyle(textColor,"text")}>{emoji?emoji+" ":""}{text}</span>
  </div>;
}
