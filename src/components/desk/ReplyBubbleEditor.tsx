import { useState, type CSSProperties } from "react";
import { Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { StudioDesign } from "@/lib/bank";
import { ColorStyleField } from "@/components/ui/ColorStyleField";
import { colorPaintStyle } from "@/lib/color-style";

type App = "romantic" | "friendship";
type BubbleStyle = NonNullable<NonNullable<StudioDesign["replyBubbles"]>[App]>;

const defaults: BubbleStyle = {
  backgroundColor: "#f8e9e9",
  borderColor: "#e7cbd1",
  overlay: 18,
  overlayColor: "#ffffff",
  fit: "cover",
  position: "center",
  textColor: "#573e48",
  radius: 22,
};

export function ReplyBubbleEditor({ design, setDesign }: {
  design: StudioDesign;
  setDesign: (next: StudioDesign) => void;
}) {
  const [app, setApp] = useState<App>("romantic");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const style = { ...defaults, ...(design.replyBubbles?.[app] ?? {}) };
  const patch = (changes: Partial<BubbleStyle>) => setDesign({
    ...design,
    replyBubbles: {
      ...design.replyBubbles,
      [app]: { ...style, ...changes },
    },
  });

  const upload = async (file?: File) => {
    if (!file) return;
    setError(null);
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      setError("Please choose a JPG, PNG, WebP, or GIF image.");
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setError("Please choose an image smaller than 12 MB.");
      return;
    }
    setUploading(true);
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-").slice(-90);
      const path = `reply-bubbles/${app}/${crypto.randomUUID()}-${safeName}`;
      const { error: uploadError } = await supabase.storage.from("studio-media").upload(path, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type,
      });
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from("studio-media").getPublicUrl(path);
      patch({ imageUrl: data.publicUrl, storagePath: path });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The image could not be uploaded.");
    } finally {
      setUploading(false);
    }
  };

  const overlay = Math.max(0, Math.min(90, style.overlay ?? 18));
  const previewStyle = {
    borderRadius: `${style.radius}px`,
    ...colorPaintStyle(style.backgroundColor ?? "#f8e9e9"),
    backgroundImage: style.imageUrl
      ? `linear-gradient(${style.overlayColor ?? "#ffffff"}${Math.round(overlay * 2.55).toString(16).padStart(2, "0")}, ${style.overlayColor ?? "#ffffff"}${Math.round(overlay * 2.55).toString(16).padStart(2, "0")}), url("${style.imageUrl}")`
      : undefined,
    backgroundSize: style.fit === "contain" ? "contain" : "cover",
    backgroundPosition: style.position ?? "center",
    backgroundRepeat: "no-repeat",
    border: "1px solid transparent",
    ...colorPaintStyle(style.borderColor ?? "#e7cbd1", "border"),
  } as CSSProperties;

  return <div className="studio-panel-stack">
    <div className="studio-panel">
      <h3>Give the replies their own little world</h3>
      <p>Upload a picture to sit inside the prerecorded reply bubble, just like a chat wallpaper. Romantic and friendship replies can have different looks. The image is stored in your existing Studio media library; it does not alter anyone's saved answers.</p>
      <div className="studio-choice-grid">
        <button className={app === "romantic" ? "selected" : ""} onClick={() => setApp("romantic")}><b>♡ Romantic replies</b><small>The Maybe-More File</small></button>
        <button className={app === "friendship" ? "selected" : ""} onClick={() => setApp("friendship")}><b>✿ Friendship replies</b><small>The Friend-Shaped File</small></button>
      </div>
      <div className="mt-5 grid gap-4 md:grid-cols-[1fr_1fr]">
        <div className="space-y-3">
          <label className="block text-sm font-semibold">Background image</label>
          <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" disabled={uploading} onChange={event => { void upload(event.target.files?.[0]); event.currentTarget.value = ""; }} />
          <p className="text-xs text-muted-foreground">JPG, PNG, WebP, or GIF · up to 12 MB.</p>
          {style.imageUrl && <button className="studio-quiet-action inline-flex items-center gap-2" onClick={() => { const next = { ...style }; delete next.imageUrl; delete next.storagePath; patch(next); }}><Trash2 size={15}/> Remove background from this reply style</button>}
          <label className="block text-sm font-semibold">Image fit
            <select className="mt-1 block w-full rounded-lg border bg-background p-2" value={style.fit ?? "cover"} onChange={e => patch({ fit: e.target.value as "cover" | "contain" })}>
              <option value="cover">Fill the bubble</option><option value="contain">Show the whole image</option>
            </select>
          </label>
          <label className="block text-sm font-semibold">Image position
            <select className="mt-1 block w-full rounded-lg border bg-background p-2" value={style.position ?? "center"} onChange={e => patch({ position: e.target.value })}>
              <option value="center">Center</option><option value="top">Top</option><option value="bottom">Bottom</option><option value="left">Left</option><option value="right">Right</option>
            </select>
          </label>
        </div>
        <div className="space-y-3">
          <ColorStyleField label="Bubble color" value={style.backgroundColor ?? "#f8e9e9"} onChange={value => patch({ backgroundColor: value })} description="Solid color or a three-stop linear/radial gradient."/>
          <ColorStyleField label="Bubble border color" value={style.borderColor ?? "#e7cbd1"} onChange={value => patch({ borderColor: value })} description="Gradient borders are supported too."/>
          <label className="block text-sm font-semibold">Soft overlay · {overlay}%
            <input className="mt-1 block w-full" type="range" min="0" max="90" value={overlay} onChange={e => patch({ overlay: Number(e.target.value) })}/>
          </label>
          <label className="block text-sm font-semibold">Overlay tint
            <input className="mt-1 block h-10 w-full" type="color" value={style.overlayColor ?? "#ffffff"} onChange={e => patch({ overlayColor: e.target.value })}/>
          </label>
          <ColorStyleField label="Reply text color" value={style.textColor ?? "#573e48"} onChange={value => patch({ textColor: value })} description="Use a solid ink color or gradient lettering."/>
          <label className="block text-sm font-semibold">Bubble corner roundness · {style.radius ?? 22}px
            <input className="mt-1 block w-full" type="range" min="8" max="36" value={style.radius ?? 22} onChange={e => patch({ radius: Number(e.target.value) })}/>
          </label>
        </div>
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      {uploading && <p className="mt-3 text-sm text-muted-foreground">Uploading your picture…</p>}
    </div>
    <div className="studio-panel">
      <div className="mb-3 flex items-center justify-between"><h3>Live little preview</h3><span className="text-xs text-muted-foreground">This is how a reply bubble will feel</span></div>
      <div className="rounded-2xl bg-[var(--studio-ui-paper)] p-5">
        <div className="max-w-md p-4 shadow-sm" style={previewStyle}>
          <span className="mb-2 block text-xs font-semibold opacity-75" style={colorPaintStyle(style.textColor,"text")}>My turn ♡</span>
          <p className="font-serif text-lg" style={colorPaintStyle(style.textColor,"text")}>I like the little things. The way someone remembers what makes you laugh, or sends you a song because it made them think of you.</p>
        </div>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Your changes are saved as a Studio draft automatically. Use “Publish design” when you're ready for visitors to see them.</p>
    </div>
  </div>;
}
