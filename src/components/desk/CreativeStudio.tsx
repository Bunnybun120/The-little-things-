import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, ChevronRight, CircleHelp, Eye, Flower2, LayoutDashboard, Mail, Monitor, Palette, PanelsTopLeft, Save, Smartphone, Sparkles, Type, WandSparkles, History, Copy, RotateCcw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { ownerBankQuery, btn, input, APP_LABEL } from "./shared";
import { repliesQuery, type StudioDesign } from "@/lib/bank";
import { applyStudioDesign } from "@/lib/theme";
import { SettingsEditor } from "./SettingsEditor";
import { QuestionsEditor } from "./QuestionsEditor";
import { ArchiveImport } from "./ArchiveImport";
import { BonusGameEditor } from "./BonusGameEditor";
import { ChaptersEditor } from "./ChaptersEditor";
import { InterstitialsEditor } from "./InterstitialsEditor";
import { Respondents } from "./Respondents";
import { StudioWorkbench, type StudioExtended } from "./StudioWorkbench";
import { SaveFeedback } from "@/components/app/SaveFeedback";
import { useUnsavedChangesWarning } from "@/components/app/save-state";
import { stableJson } from "@/lib/stable-json";

const DEFAULT_DESIGN: StudioDesign = {
  palette: { paper: "#fff8ef", ink: "#573e48", rose: "#c98d9f", berry: "#874d68", gold: "#c6a46a" },
  font: "serif", canvas: "comfortable", ornaments: "layered", motion: true,
  navigation: { home: "The Front Porch", romantic: "The Maybe-More File", friendship: "The Friend-Shaped File", jar: "The Little Question Jar", bonus: "The Bonus Game", studio: "The Creative Studio" },
  footer: "made for the lovely little moments between hello and tell me more ♡",
};

const ROOMS = [
  { id: "overview", label: "Studio overview", note: "Your whole little world", icon: LayoutDashboard, group: "THE STUDIO" },
  { id: "page", label: "Page architect", note: "Visual canvas & composition", icon: PanelsTopLeft, group: "DESIGN ROOMS" },
  { id: "palette", label: "Color atelier", note: "Color & atmosphere", icon: Palette, group: "DESIGN ROOMS" },
  { id: "themes", label: "Theme wardrobe", note: "Create and save visual identities", icon: Flower2, group: "DESIGN ROOMS" },
  { id: "type", label: "Typography room", note: "The voice on the page", icon: Type, group: "DESIGN ROOMS" },
  { id: "ornaments", label: "Decoration archive", note: "Little details & layers", icon: Flower2, group: "DESIGN ROOMS" },
  { id: "motion", label: "Animation workshop", note: "Movement & timing", icon: WandSparkles, group: "DESIGN ROOMS" },
  { id: "content", label: "Words & content", note: "Site copy & messages", icon: Sparkles, group: "CONTENT & REPLIES" },
  { id: "questions", label: "Question & reply library", note: "The application banks", icon: CircleHelp, group: "CONTENT & REPLIES" },
  { id: "archive", label: "IMPORT · Recovered replies", note: "Bring in missing answers safely", icon: BookOpen, group: "CONTENT & REPLIES" },
  { id: "bonus-game", label: "Bonus Game editor", note: "Edit all 322 rounds", icon: Sparkles, group: "CONTENT & REPLIES" },
  { id: "chapters", label: "Chapter organizer", note: "Order & structure", icon: BookOpen, group: "CONTENT & REPLIES" },
  { id: "interstitials", label: "Little interruptions", note: "Your funny asides", icon: Mail, group: "CONTENT & REPLIES" },
  { id: "respondents", label: "The guest book", note: "Respondents & answers", icon: Eye, group: "SITE CARE" },
  { id: "navigation", label: "Navigation workshop", note: "Labels & signposts", icon: PanelsTopLeft, group: "SITE CARE" },
  { id: "preview", label: "Preview & publishing", note: "Check before sharing", icon: Monitor, group: "SITE CARE" },
  { id: "history", label: "Revision library", note: "Named snapshots & restoration", icon: History, group: "SITE CARE" },
  { id: "media", label: "Media & keepsakes", note: "Uploaded papers & artwork", icon: Flower2, group: "DESIGN ROOMS" },
  { id: "responsive", label: "Responsive design", note: "Desktop, tablet & mobile", icon: Smartphone, group: "DESIGN ROOMS" },
  { id: "components", label: "Component library", note: "Reusable visual pieces", icon: PanelsTopLeft, group: "DESIGN ROOMS" },
] as const;


const paletteFields: { key: keyof StudioDesign["palette"]; label: string; hint: string }[] = [
  { key: "paper", label: "Paper", hint: "The page beneath everything" },
  { key: "ink", label: "Ink", hint: "Body text and quiet details" },
  { key: "rose", label: "Rose", hint: "Buttons and highlighted moments" },
  { key: "berry", label: "Berry", hint: "Headings and important accents" },
  { key: "gold", label: "Antique gold", hint: "Ornaments and tiny flourishes" },
];

const DEFAULT_THEME_PRESETS: ThemePreset[] = [
  { id: "rosewater", name: "Rosewater Blush", palette: { paper: "#fff8ef", ink: "#573e48", rose: "#eabcc9", berry: "#874d68", gold: "#c6a46a" }, font: "serif", canvas: "comfortable", ornaments: "layered" },
  { id: "library", name: "Antique Library", palette: { paper: "#f2e6cf", ink: "#49372d", rose: "#bd9472", berry: "#684735", gold: "#b28b45" }, font: "classic", canvas: "comfortable", ornaments: "maximal" },
  { id: "lavender", name: "Lavender Correspondence", palette: { paper: "#f8f1f8", ink: "#51445a", rose: "#c8b3d5", berry: "#715b80", gold: "#b99b72" }, font: "classic", canvas: "comfortable", ornaments: "layered" },
  { id: "peach", name: "Peach & Sage", palette: { paper: "#fff5e9", ink: "#4f5144", rose: "#edc1a9", berry: "#8b685f", gold: "#b69b69" }, font: "handwritten", canvas: "wide", ornaments: "maximal" },
];

export function CreativeStudio({ room }: { room: string }) {
  const qc = useQueryClient();
  const bank = useQuery(ownerBankQuery);
  const replies = useQuery(repliesQuery);
  const [design, setDesign] = useState<StudioDesign>(DEFAULT_DESIGN);
  const [loaded, setLoaded] = useState(false);
  const [viewport, setViewport] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [themeName, setThemeName] = useState("");
  const [themePage, setThemePage] = useState<"home" | "romantic" | "friendship" | "jar" | "bonus">("home");
  const [revisionName, setRevisionName] = useState("");
  const [draftStatus, setDraftStatus] = useState<"idle" | "unsaved" | "saving" | "saved" | "error">("idle");
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
  const [publishedAt, setPublishedAt] = useState<string | null>(null);
  const draftTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const draftSavedSnapshot = useRef<string | null>(null);
  const publishedSnapshot = useRef<string | null>(null);
  const designRef = useRef(design);
  designRef.current = design;
  const draftQueue = useRef<Promise<void>>(Promise.resolve());
  const activeRoom = ROOMS.some((r) => r.id === room) ? room : "overview";
  useUnsavedChangesWarning(draftStatus === "unsaved" || draftStatus === "saving" || draftStatus === "error");

  const designQuery = useQuery({
    queryKey: ["studio-design"],
    queryFn: async () => {
      const { data, error } = await supabase.from("site_settings").select("value,updated_at").eq("key", "studio_design").maybeSingle();
      if (error) throw error;
      return data ? { design: data.value as unknown as StudioDesign, updatedAt: data.updated_at } : null;
    },
  });

  const draftQuery = useQuery({
    queryKey: ["studio-draft"],
    queryFn: async () => {
      const { data, error } = await supabase.from("site_settings").select("value,updated_at").eq("key", "studio_draft").maybeSingle();
      if (error) throw error;
      return data ? { design: data.value as unknown as StudioDesign, updatedAt: data.updated_at } : null;
    },
  });

  useEffect(() => {
    if (loaded || designQuery.isLoading || designQuery.error || draftQuery.isLoading) return;
    const savedDesign = designQuery.data?.design;
    const savedThemePresets = savedDesign?.themePresets ?? draftQuery.data?.design.themePresets;
    const initialDesign = savedDesign
      ? { ...DEFAULT_DESIGN, ...savedDesign, ...(savedThemePresets !== undefined ? { themePresets: savedThemePresets } : {}), palette: { ...DEFAULT_DESIGN.palette, ...savedDesign.palette }, navigation: { ...DEFAULT_DESIGN.navigation, ...savedDesign.navigation } }
      : savedThemePresets !== undefined
        ? { ...DEFAULT_DESIGN, themePresets: savedThemePresets }
      : DEFAULT_DESIGN;
    setDesign(initialDesign);
    draftSavedSnapshot.current = stableJson(initialDesign);
    publishedSnapshot.current = savedDesign ? stableJson(initialDesign) : null;
    setPublishedAt(designQuery.data?.updatedAt ?? null);
    setLoaded(true);
  }, [designQuery.data, designQuery.error, designQuery.isLoading, draftQuery.data, draftQuery.isLoading, loaded]);

  useEffect(() => { applyStudioDesign(design); }, [design]);

  const revisionsQuery = useQuery({
    queryKey: ["studio-revisions"],
    queryFn: async () => {
      const { data, error } = await supabase.from("studio_revisions")
        .select("id,name,design,created_at").order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((row) => ({
        id: row.id, name: row.name, design: row.design as unknown as StudioDesign, createdAt: row.created_at,
      }));
    },
  });

  const save = useMutation({
    mutationFn: async ({ snapshot, name }: { snapshot: StudioDesign; name?: string }) => {
      const trimmedName = name?.trim();
      const { data, error } = await supabase.rpc("publish_studio_design", {
        p_design: snapshot as unknown as import("@/integrations/supabase/types").Json,
        ...(trimmedName ? { p_name: trimmedName } : {}),
      });
      if (error) throw error;
      const row = Array.isArray(data) ? data[0] : data;
      if (!row) throw new Error("The publish operation returned no revision record.");
      if (stableJson(row.design) !== stableJson(snapshot)) throw new Error("The published design did not match the current editor contents.");
      return {
        id: row.id as string,
        name: row.name as string,
        createdAt: row.created_at as string,
        design: row.design as unknown as StudioDesign,
      };
    },
    onSuccess: async (_revision, variables) => {
      setRevisionName("");
      publishedSnapshot.current = stableJson(variables.snapshot);
      setPublishedAt(new Date().toISOString());
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["studio-design"] }),
        qc.invalidateQueries({ queryKey: ["studio-revisions"] }),
        qc.invalidateQueries({ queryKey: ["settings"] }),
      ]);
    },
    onError: (cause) => console.error("[Studio] Publishing the design failed.", cause),
  });

  const saveDraft = useMutation({
    mutationFn: async (snapshot: StudioDesign) => {
      const write = draftQueue.current.catch(() => undefined).then(async () => {
        const { data, error } = await supabase.from("site_settings")
          .upsert({ key: "studio_draft", value: snapshot as unknown as NonNullable<import("@/integrations/supabase/types").Json> })
          .select("key,value,updated_at")
          .single();
        if (error) throw error;
        if (!data || data.key !== "studio_draft" || stableJson(data.value) !== stableJson(snapshot)) {
          throw new Error("Supabase did not confirm the exact Studio draft that was saved.");
        }
        return data.updated_at;
      });
      draftQueue.current = write.then(() => undefined, () => undefined);
      return write;
    },
    onSuccess: async (savedAt, snapshot) => {
      draftSavedSnapshot.current = stableJson(snapshot);
      setDraftSavedAt(savedAt);
      setDraftStatus(stableJson(designRef.current) === stableJson(snapshot) ? "saved" : "unsaved");
      await qc.invalidateQueries({ queryKey: ["studio-draft"] });
    },
    onError: (cause) => {
      console.error("[Studio] Saving the design draft failed.", cause);
      setDraftStatus("error");
    },
  });
  const mutateDraft = saveDraft.mutate;

  // Autosave only after a real edit; merely opening the Studio must not replace an older draft.
  useEffect(() => {
    if (!loaded || draftQuery.isLoading || draftQuery.error) return;
    const snapshot = stableJson(design);
    if (snapshot === draftSavedSnapshot.current) {
      setDraftStatus((status) => status === "unsaved" ? "saved" : status);
      return;
    }
    if (draftTimer.current) clearTimeout(draftTimer.current);
    setDraftStatus("unsaved");
    draftTimer.current = setTimeout(() => {
      setDraftStatus("saving");
      mutateDraft(design);
    }, 900);
    return () => { if (draftTimer.current) clearTimeout(draftTimer.current); };
  }, [design, loaded, mutateDraft, draftQuery.error, draftQuery.isLoading]);

  const restorePublished = () => {
    const savedDesign = designQuery.data?.design;
    if (savedDesign) setDesign({ ...DEFAULT_DESIGN, ...savedDesign, palette: { ...DEFAULT_DESIGN.palette, ...savedDesign.palette }, navigation: { ...DEFAULT_DESIGN.navigation, ...savedDesign.navigation } });
  };
  const loadDraft = () => {
    const savedDraft = draftQuery.data?.design;
    if (!savedDraft) return;
    const next = { ...DEFAULT_DESIGN, ...savedDraft, palette: { ...DEFAULT_DESIGN.palette, ...savedDraft.palette }, navigation: { ...DEFAULT_DESIGN.navigation, ...savedDraft.navigation } };
    draftSavedSnapshot.current = stableJson(next);
    setDesign(next);
    setDraftSavedAt(draftQuery.data?.updatedAt ?? null);
    setDraftStatus("saved");
  };

  const publishDesign = () => save.mutate({ snapshot: design, name: revisionName });
  const saveDraftNow = () => {
    if (draftQuery.isLoading || draftQuery.error) return;
    mutateDraft(design);
  };
  const publishedStatus = save.isPending
    ? "Publishing…"
    : save.isError
      ? `Publish failed · ${save.error.message}`
      : publishedSnapshot.current && publishedSnapshot.current === stableJson(design)
        ? "This design is published"
        : "Draft only · not live";

  const totals = useMemo(() => {
    if (!bank.data) return null;
    return (["romantic", "friendship", "jar"] as const).map((app) => ({ app, chapters: bank.data[app].length, questions: bank.data[app].reduce((n, c) => n + c.questions.filter((q) => !q.archived_at).length, 0) }));
  }, [bank.data]);

  const active = ROOMS.find((r) => r.id === activeRoom) ?? ROOMS[0];
  const patchPalette = (key: keyof StudioDesign["palette"], value: string) => setDesign((d) => ({ ...d, palette: { ...d.palette, [key]: value } }));

  if (designQuery.error) {
    return <p role="alert" className="text-destructive">The published Studio design could not be loaded. Editing and saving are paused to protect the current design. {designQuery.error.message}</p>;
  }

  return (
    <div className="creative-studio" style={{
      "--studio-ui-paper": design.palette.paper,
      "--studio-ui-ink": design.palette.ink,
      "--studio-ui-rose": design.palette.rose,
      "--studio-ui-berry": design.palette.berry,
      "--studio-ui-gold": design.palette.gold,
    } as CSSProperties}>
      <header className="studio-topbar">
        <div className="studio-topbar-title"><Link to="/" aria-label="Back to the site"><ArrowLeft size={17} /></Link><span className="studio-topbar-seal">✧</span><div><span className="studio-kicker">THE PRIVATE BACK ROOM</span><h1>The Creative Studio</h1></div></div>
        <div className="studio-topbar-actions">
          <div className="studio-save-feedback">
            <SaveFeedback status={draftStatus} lastSavedAt={draftSavedAt} error={saveDraft.error?.message} />
            <span className={`studio-published-state${save.isError ? " has-error" : ""}`} role={save.isError ? "alert" : "status"}>{publishedStatus}{publishedAt && publishedSnapshot.current === stableJson(design) ? ` · ${new Date(publishedAt).toLocaleDateString()}` : ""}</span>
          </div>
          <button className="studio-save-button" onClick={publishDesign} disabled={save.isPending || saveDraft.isPending || !loaded}><Save size={15} /> {save.isPending ? "Publishing…" : "Publish design"}</button>
          <Link to="/" className="studio-view-link"><Eye size={15} /> View site</Link>
        </div>
      </header>

      <div className="studio-workbench">
        <details className="studio-mobile-rooms">
          <summary><span>Open a studio room</span><b>{active.label}</b></summary>
          <div>
            {ROOMS.map((item) => {
              const Icon = item.icon;
              return <Link key={item.id} to="/studio" search={{ room: item.id }} onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")}><Icon size={16} /><span>{item.label}</span></Link>;
            })}
          </div>
        </details>
        <aside className="studio-rail">
          <div className="studio-rail-intro"><span>✿</span><b>Your rooms</b><small>A place for every little detail</small></div>
          {(["THE STUDIO", "DESIGN ROOMS", "CONTENT & REPLIES", "SITE CARE"] as const).map((group) => (
            <div className="studio-room-group" key={group}><div className="studio-room-heading">{group}</div>{ROOMS.filter((r) => r.group === group).map((r) => {
              const Icon = r.icon;
              return <Link key={r.id} to="/studio" search={{ room: r.id }} className={`studio-room-link ${activeRoom === r.id ? "active" : ""}`}><Icon size={16} /><span><b>{r.label}</b><small>{r.note}</small></span>{activeRoom === r.id && <ChevronRight size={15} />}</Link>;
            })}</div>
          ))}
          <div className="studio-rail-bottom"><span>❧</span><p>Made with patience, tiny details, and an unreasonable amount of love.</p></div>
        </aside>

        <section className="studio-canvas">
          {draftQuery.error && <p role="alert" className="studio-save-warning">The saved draft could not be read, so automatic draft writes are paused to protect it. {draftQuery.error.message}</p>}
          <div className="studio-breadcrumb"><span>THE CREATIVE STUDIO</span><span>／</span><b>{active.label.toUpperCase()}</b></div>
          <div className="studio-room-heading-block"><div><span className="studio-room-overline">A LITTLE WORKROOM</span><h2>{active.label}</h2><p>{active.note}. This is where the details get their say.</p></div><span className="studio-room-flower">❀</span></div>
          {activeRoom === "overview" && <div className="studio-overview">
            <div className="studio-welcome-note"><span className="note-pin">✦</span><div><span className="studio-room-overline">A NOTE FROM THE KEEPER</span><h3>Every little thing belongs somewhere.</h3><p>This is the private workshop for shaping the experience: its pages, atmosphere, words, questions, and all the little flourishes in between. Changes in the design rooms preview immediately; save when you're happy with them.</p></div><span className="welcome-scribble">♡</span></div>
            <div className="studio-stat-grid">{totals?.map((t) => <div className="studio-stat-card" key={t.app}><span>{APP_LABEL[t.app]}</span><b>{t.questions.toLocaleString()}</b><small>questions · {t.chapters} chapters</small></div>) ?? <div className="studio-stat-card">Counting the archive…</div>}<div className="studio-stat-card"><span>Published replies</span><b>{replies.data?.size ?? "—"}</b><small>your words, ready to reveal</small></div></div>
            <div className="studio-section-title"><h3>Choose a room</h3><span>THE WORKTABLE</span></div>
            <div className="studio-quick-rooms">{ROOMS.filter((r) => ["page", "palette", "themes", "type", "ornaments", "motion", "content", "questions", "archive", "bonus-game", "preview", "media", "responsive", "components", "history"].includes(r.id)).map((r) => { const Icon = r.icon; return <Link key={r.id} to="/studio" search={{ room: r.id }}><Icon size={19} /><b>{r.label}</b><small>{r.note}</small><span>Open room ↗</span></Link>; })}</div>
            <div className="studio-import-feature"><div><span className="studio-room-overline">NEED TO BRING YOUR ARCHIVE IN?</span><h3>Import recovered replies</h3><p>Run the safe importer for the recovered application answers. It matches original question numbers and wording, adds only missing replies, and leaves existing replies and drafts alone.</p></div><Link to="/studio" search={{ room: "archive" }}><BookOpen size={17}/> Open the import room <ChevronRight size={16}/></Link></div>
            <div className="studio-caution-note"><b>Preservation promise</b><p>The question archive and respondent records are separate from the design settings. Changing the look of the site does not rewrite the questions or erase anyone's answers.</p></div>
          </div>}

          {activeRoom === "page" && <StudioWorkbench initialTab="canvas" value={design as StudioDesign & StudioExtended} onChange={(v) => setDesign((d) => ({ ...d, ...v, motion: v.animationSettings?.enabled ?? d.motion }))} onSaveDraft={saveDraftNow} onPublish={publishDesign} onRestore={restorePublished} onLoadDraft={loadDraft} hasDraft={!!draftQuery.data} canSaveDraft={!draftQuery.isLoading && !draftQuery.error} />}
          {activeRoom === "ornaments" && <StudioWorkbench initialTab="decor" value={design as StudioDesign & StudioExtended} onChange={(v) => setDesign((d) => ({ ...d, ...v }))} onSaveDraft={saveDraftNow} onPublish={publishDesign} onRestore={restorePublished} onLoadDraft={loadDraft} hasDraft={!!draftQuery.data} canSaveDraft={!draftQuery.isLoading && !draftQuery.error} />}
          {activeRoom === "motion" && <StudioWorkbench initialTab="motion" value={design as StudioDesign & StudioExtended} onChange={(v) => setDesign((d) => ({ ...d, ...v, motion: v.animationSettings?.enabled ?? d.motion }))} onSaveDraft={saveDraftNow} onPublish={publishDesign} onRestore={restorePublished} onLoadDraft={loadDraft} hasDraft={!!draftQuery.data} canSaveDraft={!draftQuery.isLoading && !draftQuery.error} />}
          {activeRoom === "preview" && <StudioWorkbench initialTab="publish" value={design as StudioDesign & StudioExtended} onChange={(v) => setDesign((d) => ({ ...d, ...v }))} onSaveDraft={saveDraftNow} onPublish={publishDesign} onRestore={restorePublished} onLoadDraft={loadDraft} hasDraft={!!draftQuery.data} canSaveDraft={!draftQuery.isLoading && !draftQuery.error} />}
          {activeRoom === "media" && <StudioWorkbench initialTab="media" value={design as StudioDesign & StudioExtended} onChange={(v) => setDesign((d) => ({ ...d, ...v }))} onSaveDraft={saveDraftNow} onPublish={publishDesign} onRestore={restorePublished} onLoadDraft={loadDraft} hasDraft={!!draftQuery.data} canSaveDraft={!draftQuery.isLoading && !draftQuery.error} />}
          {activeRoom === "responsive" && <StudioWorkbench initialTab="responsive" value={design as StudioDesign & StudioExtended} onChange={(v) => setDesign((d) => ({ ...d, ...v }))} onSaveDraft={saveDraftNow} onPublish={publishDesign} onRestore={restorePublished} onLoadDraft={loadDraft} hasDraft={!!draftQuery.data} canSaveDraft={!draftQuery.isLoading && !draftQuery.error} />}
          {activeRoom === "components" && <StudioWorkbench initialTab="components" value={design as StudioDesign & StudioExtended} onChange={(v) => setDesign((d) => ({ ...d, ...v }))} onSaveDraft={saveDraftNow} onPublish={publishDesign} onRestore={restorePublished} onLoadDraft={loadDraft} hasDraft={!!draftQuery.data} canSaveDraft={!draftQuery.isLoading && !draftQuery.error} />}


          {activeRoom === "themes" && <ThemeWardrobe design={design} savedPresets={draftQuery.data?.design.themePresets} setDesign={setDesign} themeName={themeName} setThemeName={setThemeName} themePage={themePage} setThemePage={setThemePage} />}
          {activeRoom === "history" && <div className="studio-panel-stack"><div className="studio-panel"><h3>The revision library</h3><p>Every successful publish creates its own named, restorable database record. Revisions no longer overwrite one shared JSON array, so simultaneous saves do not silently replace one another.</p><label className="studio-revision-name">Name the next revision<input className={input} value={revisionName} onChange={e=>setRevisionName(e.target.value)} placeholder="e.g. Rosewater homepage polish" /></label><button className={btn} onClick={publishDesign} disabled={save.isPending}>Save a named revision & publish</button></div><div className="studio-panel"><h3>Saved revisions · {revisionsQuery.data?.length ?? 0}</h3>{revisionsQuery.isLoading?<p>Opening the archive…</p>:!revisionsQuery.data?.length?<p>No revisions yet. Publish a design to create the first snapshot. The revision library migration must be applied to your Supabase project.</p>:revisionsQuery.data.map((r)=><div className="studio-revision-row" key={r.id}><div><b>{r.name}</b><small>{new Date(r.createdAt).toLocaleString()}</small></div><button className="studio-quiet-action" onClick={()=>{if(window.confirm(`Restore “${r.name}” into the editor? Your current unsaved work will be replaced.`))setDesign(r.design);}}>Restore to editor</button><button className="studio-quiet-action" onClick={()=>{setDesign(r.design);setRevisionName(`Restored copy of ${r.name}`);}}>Open as copy</button></div>)}</div></div>}

          {activeRoom === "palette" && <div className="studio-panel-stack"><div className="studio-panel"><h3>The house palette</h3><p>These colors apply across the site and are saved as one design setting. Choose the little swatches or enter a precise color value.</p><div className="studio-palette-list">{paletteFields.map((f) => <label key={f.key} className="studio-color-row"><input type="color" value={design.palette[f.key]} onChange={(e) => patchPalette(f.key, e.target.value)} /><span><b>{f.label}</b><small>{f.hint}</small></span><code>{design.palette[f.key].toUpperCase()}</code></label>)}</div><div className="studio-swatch-preview">{Object.entries(design.palette).map(([k, v]) => <span key={k} style={{ background: v }} title={`${k}: ${v}`} />)}</div></div><div className="studio-panel"><h3>Palette notes</h3><p>Keep text contrast strong. Decorative gold and pale pink should be accents, never the only color carrying important information.</p><button className={btn} onClick={() => setDesign({ ...design, palette: DEFAULT_DESIGN.palette })}>Restore signature palette</button></div></div>}

          {activeRoom === "type" && <div className="studio-panel-stack"><div className="studio-panel"><h3>Type pairing</h3><p>Choose the overall voice of the site. The display headings remain expressive; body text stays readable.</p><div className="studio-choice-grid">{([{v:"serif",label:"Romantic editorial",sub:"Serif headings · clean body"},{v:"classic",label:"Old correspondence",sub:"Classic bookish serif"},{v:"handwritten",label:"Personal journal",sub:"Handwritten accents"}] as const).map((o) => <button key={o.v} className={design.font === o.v ? "selected" : ""} onClick={() => setDesign({ ...design, font: o.v })}><b>{o.label}</b><small>{o.sub}</small></button>)}</div><div className="studio-type-controls"><label>Heading font<select value={design.typography?.headingFamily ?? "'DM Serif Display', Georgia, serif"} onChange={e=>setDesign({...design,typography:{headingFamily:e.target.value,bodyFamily:design.typography?.bodyFamily??"'DM Sans', sans-serif",headingScale:design.typography?.headingScale??100,bodyScale:design.typography?.bodyScale??100,letterSpacing:design.typography?.letterSpacing??0,lineHeight:design.typography?.lineHeight??1.65}})}><option value="'DM Serif Display', Georgia, serif">Editorial serif</option><option value="Georgia, serif">Classic book serif</option><option value="'Palatino Linotype', serif">Soft literary serif</option></select></label><label>Body font<select value={design.typography?.bodyFamily ?? "'DM Sans', sans-serif"} onChange={e=>setDesign({...design,typography:{headingFamily:design.typography?.headingFamily??"'DM Serif Display', Georgia, serif",bodyFamily:e.target.value,headingScale:design.typography?.headingScale??100,bodyScale:design.typography?.bodyScale??100,letterSpacing:design.typography?.letterSpacing??0,lineHeight:design.typography?.lineHeight??1.65}})}><option value="'DM Sans', sans-serif">Clean sans-serif</option><option value="Georgia, serif">Book serif</option><option value="'Palatino Linotype', serif">Classic humanist</option></select></label><label>Heading scale <input type="range" min="75" max="140" value={design.typography?.headingScale??100} onChange={e=>setDesign({...design,typography:{headingFamily:design.typography?.headingFamily??"'DM Serif Display', Georgia, serif",bodyFamily:design.typography?.bodyFamily??"'DM Sans', sans-serif",headingScale:+e.target.value,bodyScale:design.typography?.bodyScale??100,letterSpacing:design.typography?.letterSpacing??0,lineHeight:design.typography?.lineHeight??1.65}})}/></label><label>Body scale <input type="range" min="80" max="125" value={design.typography?.bodyScale??100} onChange={e=>setDesign({...design,typography:{headingFamily:design.typography?.headingFamily??"'DM Serif Display', Georgia, serif",bodyFamily:design.typography?.bodyFamily??"'DM Sans', sans-serif",headingScale:design.typography?.headingScale??100,bodyScale:+e.target.value,letterSpacing:design.typography?.letterSpacing??0,lineHeight:design.typography?.lineHeight??1.65}})}/></label><label>Letter spacing <input type="range" min="-1" max="3" step="0.1" value={design.typography?.letterSpacing??0} onChange={e=>setDesign({...design,typography:{headingFamily:design.typography?.headingFamily??"'DM Serif Display', Georgia, serif",bodyFamily:design.typography?.bodyFamily??"'DM Sans', sans-serif",headingScale:design.typography?.headingScale??100,bodyScale:design.typography?.bodyScale??100,letterSpacing:+e.target.value,lineHeight:design.typography?.lineHeight??1.65}})}/></label><label>Line height <input type="range" min="1.2" max="2.2" step="0.05" value={design.typography?.lineHeight??1.65} onChange={e=>setDesign({...design,typography:{headingFamily:design.typography?.headingFamily??"'DM Serif Display', Georgia, serif",bodyFamily:design.typography?.bodyFamily??"'DM Sans', sans-serif",headingScale:design.typography?.headingScale??100,bodyScale:design.typography?.bodyScale??100,letterSpacing:design.typography?.letterSpacing??0,lineHeight:+e.target.value}})}/></label></div></div><div className="studio-type-specimen"><span>A LITTLE TYPE SPECIMEN</span><h3>Some things are better said slowly.</h3><p>There is room for a long answer, a little tangent, a confession, or a story that starts with “you are never going to believe this.”</p><em>— a note from the other side of the page</em></div></div>}

          {activeRoom === "content" && <div className="studio-embedded"><div className="studio-embedded-intro"><h3>Words, messages & settings</h3><p>Edit the front porch copy, disclaimer, completion letters, fallback reply, typing pace, theme and Full Nosy Mode settings.</p></div><SettingsEditor /></div>}
          {activeRoom === "questions" && <div className="studio-embedded"><div className="studio-embedded-intro"><h3>The question archive</h3><p>Manage question wording, answer types, required/optional status, hidden questions and your prerecorded replies.</p></div><QuestionsEditor /></div>}
          {activeRoom === "archive" && <div className="studio-embedded"><div className="studio-embedded-intro"><h3>The recovered archive</h3><p>Match the completed document to the existing question bank and add only missing prerecorded answers.</p></div><ArchiveImport /></div>}
          {activeRoom === "bonus-game" && <div className="studio-embedded"><div className="studio-embedded-intro"><h3>The Bonus Game editor</h3><p>Edit the title, introduction, prompts, choices, original responses, and expanded answers for all 322 rounds.</p></div><BonusGameEditor /></div>}
          {activeRoom === "chapters" && <div className="studio-embedded"><div className="studio-embedded-intro"><h3>Chapters & their order</h3><p>Organize the chapters, edit descriptions and introductory notes, and control visibility.</p></div><ChaptersEditor /></div>}
          {activeRoom === "interstitials" && <div className="studio-embedded"><div className="studio-embedded-intro"><h3>Little interruptions</h3><p>Edit the funny asides and choose when they appear between questions.</p></div><InterstitialsEditor /></div>}
          {activeRoom === "respondents" && <div className="studio-embedded"><div className="studio-embedded-intro"><h3>The guest book</h3><p>Review respondent records and their answers. Export or remove a record when needed.</p></div><Respondents /></div>}
          {activeRoom === "navigation" && <div className="studio-panel-stack"><div className="studio-panel"><h3>Navigation labels</h3><p>Rename the signposts visitors see. These labels are saved with the site's design settings and update the desktop and mobile navigation.</p><div className="studio-nav-fields">{([{key:"home",label:"Front Porch"},{key:"romantic",label:"Romantic application"},{key:"friendship",label:"Friendship application"},{key:"jar",label:"Question Jar"},{key:"bonus",label:"Bonus Game"},{key:"studio",label:"Private Studio"}] as const).map((f) => <label key={f.key}><span>{f.label}</span><input className={input} value={design.navigation[f.key]} onChange={(e) => setDesign({ ...design, navigation: { ...design.navigation, [f.key]: e.target.value } })} /></label>)}</div></div><div className="studio-panel"><h3>Footer signature</h3><p>A small sign-off at the bottom of each visitor-facing page.</p><input className={input} value={design.footer} onChange={(e) => setDesign({ ...design, footer: e.target.value })} /></div></div>}


          <div className="studio-room-bottom"><span>✧</span> A little work at a time. Nothing precious should be lost. <span>✧</span></div>
        </section>
      </div>
    </div>
  );
}


type ThemePreset = NonNullable<StudioDesign["themePresets"]>[number];
function ThemeWardrobe({ design, savedPresets, setDesign, themeName, setThemeName, themePage, setThemePage }: { design: StudioDesign; savedPresets: ThemePreset[] | undefined; setDesign: (v: StudioDesign) => void; themeName: string; setThemeName: (v: string) => void; themePage: "home" | "romantic" | "friendship" | "jar" | "bonus"; setThemePage: (v: "home" | "romantic" | "friendship" | "jar" | "bonus") => void }) {
  const presets: ThemePreset[] = savedPresets ?? design.themePresets ?? DEFAULT_THEME_PRESETS;
  const savePresets = (next: ThemePreset[]) => setDesign({ ...design, themePresets: next });
  const apply = (t: ThemePreset) => setDesign({ ...design, palette: { ...t.palette }, font: t.font, canvas: t.canvas, ornaments: t.ornaments });
  const saveCurrent = () => { const name = themeName.trim(); if (!name) return; const next = [...presets.filter(p => p.name.toLowerCase() !== name.toLowerCase()), { id: `custom-${Date.now()}`, name, palette: { ...design.palette }, font: design.font, canvas: design.canvas, ornaments: design.ornaments }]; savePresets(next); setThemeName(""); };
  return <div className="studio-panel-stack"><div className="studio-panel"><h3>The theme wardrobe</h3><p>Presets are kept in the saved Studio draft, so they return when you reopen the editor. Publishing is still a separate step and is required only to change the live site.</p><div className="studio-theme-grid">{presets.map(t=><article className="studio-theme-card" key={t.id}><div className="studio-theme-swatches">{Object.values(t.palette).map((c,i)=><span key={i} style={{background:c}} />)}</div><b>{t.name}</b><small>{t.font} · {t.ornaments} · {t.canvas}</small><button className="studio-quiet-action" onClick={()=>apply(t)}>Apply theme</button>{t.id.startsWith("custom-")&&<button className="studio-quiet-action" onClick={()=>savePresets(presets.filter(p=>p.id!==t.id))}>Delete saved theme</button>}</article>)}</div></div><div className="studio-panel"><h3>Keep this look</h3><p>Save the current palette, typography and canvas settings as a reusable theme.</p><label className="studio-revision-name">Theme name<input className="studio-input" value={themeName} onChange={e=>setThemeName(e.target.value)} placeholder="A name for this little atmosphere" /></label><button className="studio-save-button" onClick={saveCurrent} disabled={!themeName.trim()}>Save current design as theme</button></div><div className="studio-panel"><h3>Different atmosphere for each room</h3><p>Set a separate five-color palette for each visitor experience. Any page without its own palette inherits the house palette.</p><label className="studio-revision-name">Choose a page<select value={themePage} onChange={e=>setThemePage(e.target.value as typeof themePage)}><option value="home">The Front Porch</option><option value="romantic">The Maybe-More File</option><option value="friendship">The Friend-Shaped File</option><option value="jar">The Little Question Jar</option><option value="bonus">The Bonus Game</option></select></label><div className="studio-palette-list">{paletteFields.map(f=><label className="studio-color-row" key={f.key}><input type="color" value={design.pagePalettes?.[themePage]?.[f.key] ?? design.palette[f.key]} onChange={e=>setDesign({...design,pagePalettes:{...design.pagePalettes,[themePage]:{...(design.pagePalettes?.[themePage]??design.palette),[f.key]:e.target.value}}})}/><span><b>{f.label}</b><small>{f.hint}</small></span><code>{(design.pagePalettes?.[themePage]?.[f.key] ?? design.palette[f.key]).toUpperCase()}</code></label>)}</div><button className="studio-quiet-action" onClick={()=>{const pagePalettes={...design.pagePalettes};delete pagePalettes[themePage];setDesign({...design,pagePalettes});}}>Use house palette on this page</button></div></div>;
}
