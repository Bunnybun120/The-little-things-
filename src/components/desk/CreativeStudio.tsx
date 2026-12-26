import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import "./creative-studio-directory.css";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, ChevronRight, CircleHelp, Eye, Flower2, LayoutDashboard, Mail, Monitor, Palette, PanelsTopLeft, Save, Smartphone, Sparkles, Type, WandSparkles, History, Search, AudioLines } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { ColorStyleField } from "@/components/ui/ColorStyleField";
import { colorPaintStyle } from "@/lib/color-style";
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
import { ThemeAtelier, ThemeWardrobe } from "./ThemeRooms";
import { ReplyBubbleEditor } from "./ReplyBubbleEditor";
import { RelationshipHub } from "@/components/keeps/RelationshipHub";
import { SharedKeepsakes } from "@/components/keeps/SharedKeepsakes";
import { SecretsAccessRoom } from "./SecretsAccessRoom";
import { AccessibilityInspector } from "./AccessibilityInspector";
import { OnboardingEditor } from "./OnboardingEditor";

const DEFAULT_DESIGN: StudioDesign = {
  palette: { paper: "#fff8ef", ink: "#573e48", rose: "#c98d9f", berry: "#874d68", gold: "#c6a46a" },
  font: "serif", canvas: "comfortable", ornaments: "layered", motion: true,
  navigation: { home: "The Front Porch", romantic: "The Maybe-More File", friendship: "The Friend-Shaped File", jar: "The Little Question Jar", bonus: "The Bonus Game", studio: "The Creative Studio" },
  footer: "made for the lovely little moments between hello and tell me more ♡",
};

const ROOMS = [
  { id: "overview", label: "Studio overview", note: "Your whole little world", icon: LayoutDashboard, group: "THE STUDIO" },
  { id: "page", label: "Page architect", note: "Visual canvas & composition", icon: PanelsTopLeft, group: "DESIGN ROOMS" },
  { id: "palette", label: "Theme Atelier", note: "Build every detail of the atmosphere", icon: Palette, group: "DESIGN ROOMS" },
  { id: "reply-bubbles", label: "Reply bubble atelier", note: "Upload chat backgrounds & style replies", icon: Mail, group: "DESIGN ROOMS" },
  { id: "themes", label: "Theme wardrobe", note: "Create and save visual identities", icon: Flower2, group: "DESIGN ROOMS" },
  { id: "type", label: "Typography room", note: "The voice on the page", icon: Type, group: "DESIGN ROOMS" },
  { id: "ornaments", label: "Decoration archive", note: "Little details & layers", icon: Flower2, group: "DESIGN ROOMS" },
  { id: "motion", label: "Animation workshop", note: "Movement & timing", icon: WandSparkles, group: "DESIGN ROOMS" },
  { id: "content", label: "Words & content", note: "Site copy & messages", icon: Sparkles, group: "CONTENT & REPLIES" },
  { id: "questions", label: "Question & reply library", note: "The application banks", icon: CircleHelp, group: "CONTENT & REPLIES" },
  { id: "integrity", label: "Question integrity auditor", note: "Exact duplicates, intentional overlaps & archived copies", icon: Search, group: "CONTENT & REPLIES" },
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
  { id: "voice", label: "Voice message studio", note: "Player, waveform & transcript styling", icon: AudioLines, group: "SOCIAL APP" },
  { id: "profile", label: "Profile & identity studio", note: "Public profile presentation and identity settings", icon: Eye, group: "SOCIAL APP" },
  { id: "messages", label: "Messages & voice studio", note: "Conversation surfaces, voice notes and reply styling", icon: Mail, group: "SOCIAL APP" },
  { id: "together", label: "Together space builder", note: "Shared spaces, relationship stages and keepsake access", icon: Flower2, group: "SOCIAL APP" },
  { id: "play", label: "Play & game lab", note: "Game rounds, prompts and play experiences", icon: Sparkles, group: "SOCIAL APP" },
  { id: "discover", label: "Discover navigation labels", note: "Update the labels used for public pathways and destinations", icon: Search, group: "SOCIAL APP" },
  { id: "privacy", label: "Privacy & notification studio", note: "Visibility, access and visitor-facing privacy copy", icon: Eye, group: "SITE CARE" },
  { id: "onboarding", label: "Onboarding & account flow", note: "Welcome steps, sign-in copy and first-run guidance", icon: BookOpen, group: "SITE CARE" },
  { id: "letters", label: "Letters & keepsakes editor", note: "Letter copy, interstitials and keepsake presentation", icon: Mail, group: "CONTENT & REPLIES" },
  { id: "secrets", label: "Secrets & access editor", note: "Private content guidance and reveal language", icon: Eye, group: "CONTENT & REPLIES" },
  { id: "jar", label: "Question jar editor", note: "Prompt wording, categories and question bank", icon: CircleHelp, group: "CONTENT & REPLIES" },
  { id: "museum", label: "Memory museum editor", note: "Decorative collections and visual keepsake assets", icon: Flower2, group: "DESIGN ROOMS" },
  { id: "directory", label: "Studio directory editor", note: "Rename every workroom while keeping its link stable", icon: PanelsTopLeft, group: "SITE CARE" },
  { id: "accessibility", label: "Accessibility inspector", note: "Typography, responsive layout and reduced-motion settings", icon: Smartphone, group: "SITE CARE" },
] as const;

const WORKROOMS = ROOMS.filter((item) => item.id !== "overview");

export function CreativeStudio({ room, userId }: { room: string; userId: string }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const bank = useQuery(ownerBankQuery);
  const replies = useQuery(repliesQuery);
  const [design, setDesign] = useState<StudioDesign>(DEFAULT_DESIGN);
  const [loaded, setLoaded] = useState(false);
  const [viewport, setViewport] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [revisionName, setRevisionName] = useState("");
  const [roomSearch, setRoomSearch] = useState("");
  const [roomCategory, setRoomCategory] = useState("ALL");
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
  const normalizedRoomSearch = roomSearch.trim().toLocaleLowerCase();
  const roomLabels = design.studioRoomLabels ?? {};
  const roomDescriptions = design.studioRoomDescriptions ?? {};
  const roomGroups = design.studioRoomGroups ?? {};
  const roomTargets = design.studioRoomTargets ?? {};
  const labelledRooms = WORKROOMS.map((item) => ({ ...item, label: roomLabels[item.id]?.trim() || item.label, note: roomDescriptions[item.id]?.trim() || item.note, group: roomGroups[item.id] || item.group }));
  const visibleRooms = labelledRooms.filter((item) => (roomCategory === "ALL" || item.group === roomCategory) && (!normalizedRoomSearch || [item.label, item.note, item.group, item.id].join(" ").toLocaleLowerCase().includes(normalizedRoomSearch)));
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

  const archiveCountsQuery = useQuery({
    queryKey: ["studio-archive-counts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("questions")
        .select("source_number, archived_at, chapter:chapters!inner(app)");
      if (error) throw error;
      const counts = {
        romantic: { questions: 0, active: 0, archived: 0, supplemental: 0 },
        friendship: { questions: 0, active: 0, archived: 0, supplemental: 0 },
        jar: { questions: 0, active: 0, archived: 0, supplemental: 0 },
      };
      for (const row of data ?? []) {
        const app = row.chapter?.app;
        if (app !== "romantic" && app !== "friendship" && app !== "jar") continue;
        const count = counts[app];
        if (row.source_number === null) {
          count.supplemental += 1;
          continue;
        }
        count.questions += 1;
        if (row.archived_at) count.archived += 1;
        else count.active += 1;
      }
      return counts;
    },
  });

  const totals = useMemo(() => {
    if (!bank.data || !archiveCountsQuery.data) return null;
    return (["romantic", "friendship", "jar"] as const).map((app) => ({
      app,
      chapters: bank.data[app].length,
      ...archiveCountsQuery.data[app],
    }));
  }, [archiveCountsQuery.data, bank.data]);

  const active = activeRoom === "overview" ? ROOMS[0]! : labelledRooms.find((r) => r.id === activeRoom) ?? labelledRooms[0]!;
  const patchPalette = (key: keyof StudioDesign["palette"], value: string) => setDesign((d) => ({ ...d, palette: { ...d.palette, [key]: value } }));

  if (designQuery.error) {
    return <p role="alert" className="text-destructive">The published Studio design could not be loaded. Editing and saving are paused to protect the current design. {designQuery.error.message}</p>;
  }

  return (
    <div className="creative-studio" data-studio-active-room={activeRoom} style={{
      "--studio-ui-paper": design.palette.paper,
      "--studio-ui-ink": design.palette.ink,
      "--studio-ui-rose": design.palette.rose,
      "--studio-ui-berry": design.palette.berry,
      "--studio-ui-gold": design.palette.gold,
    } as CSSProperties}>
      <header className="studio-topbar">
        <div className="studio-topbar-title"><Link to="/" aria-label="Go to Home" className="studio-home-link"><ArrowLeft size={17} /><span>Home</span></Link><span className="studio-topbar-seal">✧</span><div><span className="studio-kicker">THE PRIVATE BACK ROOM</span><h1>The Creative Studio</h1></div></div>
        <div className="studio-topbar-actions">
          <div className="studio-save-feedback">
            <SaveFeedback status={draftStatus} lastSavedAt={draftSavedAt} error={saveDraft.error?.message} />
            <span className={`studio-published-state${save.isError ? " has-error" : ""}`} role={save.isError ? "alert" : "status"}>{publishedStatus}{publishedAt && publishedSnapshot.current === stableJson(design) ? ` · ${new Date(publishedAt).toLocaleDateString()}` : ""}</span>
          </div>
          <button className="studio-save-button" onClick={publishDesign} disabled={save.isPending || saveDraft.isPending || !loaded}><Save size={15} /> {save.isPending ? "Publishing…" : "Publish design"}</button>
          <Link to="/" className="studio-view-link"><Eye size={15} /> View site</Link>
        </div>
      </header>

      <div className={"studio-workbench " + (activeRoom === "overview" ? "is-directory" : "is-room-open")}>
        <section className="studio-canvas">
          {draftQuery.error && <p role="alert" className="studio-save-warning">The saved draft could not be read, so automatic draft writes are paused to protect it. {draftQuery.error.message}</p>}
          <div className="studio-breadcrumb"><span>THE CREATIVE STUDIO</span><span>／</span><b>{active.label.toUpperCase()}</b></div>
          <div className="studio-room-heading-block"><div><span className="studio-room-overline">A LITTLE WORKROOM</span><h2>{active.label}</h2><p>{active.note}. This is where the details get their say.</p></div><span className="studio-room-flower">❀</span></div>
          {(activeRoom as string) !== "overview" && <div className="studio-open-room-toolbar"><Link to="/studio" search={{ room: "overview" }} className="studio-back-directory">← All workrooms</Link><label>Switch workroom<select value={activeRoom} onChange={(event) => { void navigate({ to: "/studio", search: { room: event.target.value } }); }}>{labelledRooms.map((item) => <option key={item.id} value={item.id}>{item.group} · {item.label}</option>)}</select></label></div>}
          {activeRoom === "overview" && <div className="studio-overview">
            <div className="studio-welcome-note"><span className="note-pin">✦</span><div><span className="studio-room-overline">A NOTE FROM THE KEEPER</span><h3>Every little thing belongs somewhere.</h3><p>This is the private workshop for shaping the experience: its pages, atmosphere, words, questions, and all the little flourishes in between. Changes in the design rooms preview immediately; save when you're happy with them.</p></div><span className="welcome-scribble">♡</span></div>
            <div className="studio-stat-grid">{totals?.map((t) => <div className="studio-stat-card" key={t.app}><span>{APP_LABEL[t.app]} archive</span><b>{t.questions.toLocaleString()}</b><small>{t.active.toLocaleString()} active · {t.archived.toLocaleString()} archived{t.supplemental > 0 ? ` · ${t.supplemental} supplemental` : ""} · {t.chapters} chapters</small></div>) ?? <div className="studio-stat-card">{archiveCountsQuery.error ? `Archive counts unavailable · ${archiveCountsQuery.error.message}` : "Counting the archive…"}</div>}<div className="studio-stat-card"><span>Published replies</span><b>{replies.data?.size ?? "—"}</b><small>your words, ready to reveal</small></div></div>
            <div className="studio-directory-tools"><div className="studio-section-title"><h3>Every room, ready to open</h3><span>{WORKROOMS.length} WORKROOMS</span></div><p>Choose a dedicated workspace. Search by name or browse the collections.</p><label className="studio-directory-search"><Search size={17}/><input value={roomSearch} onChange={(event)=>setRoomSearch(event.target.value)} placeholder={`Search all ${WORKROOMS.length} workrooms…`} aria-label="Search all workrooms"/>{roomSearch&&<button type="button" onClick={()=>setRoomSearch("")}>Clear</button>}</label><div className="studio-directory-filters">{["ALL","DESIGN ROOMS","CONTENT & REPLIES","SOCIAL APP","SITE CARE"].map(group=><button key={group} type="button" aria-pressed={roomCategory===group} onClick={()=>setRoomCategory(group)}>{group==="ALL"?"All rooms":group==="DESIGN ROOMS"?"Design":group==="CONTENT & REPLIES"?"Content":group==="SOCIAL APP"?"Social":"Site care"}</button>)}</div><div className="studio-directory-count">Showing {visibleRooms.length} of {WORKROOMS.length} workrooms</div></div>{(["THE STUDIO","DESIGN ROOMS","CONTENT & REPLIES","SOCIAL APP","SITE CARE"] as const).filter(group=>visibleRooms.some(item=>item.group===group)).map(group=><section className="studio-directory-group" key={group}><h4>{group}</h4><div className="studio-quick-rooms">{visibleRooms.filter(item=>item.group===group).map(item=>{const Icon=item.icon;return <Link key={item.id} className="studio-quick-room-card" to="/studio" search={{room:WORKROOMS.some((room)=>room.id===roomTargets[item.id])?roomTargets[item.id]!:item.id}}><Icon size={20}/><b>{item.label}</b><small>{item.note}</small><span>Open workroom ↗</span></Link>;})}</div></section>)}{visibleRooms.length===0&&<div className="studio-panel"><p>No workrooms match that search. Try another phrase or category.</p></div>}
            <div className="studio-import-feature"><div><span className="studio-room-overline">NEED TO BRING YOUR ARCHIVE IN?</span><h3>Import recovered replies</h3><p>Import recovered answers once, then return to review only the unmatched entries. Matching sessions read your saved progress without importing the archive again.</p></div><Link to="/studio" search={{ room: "archive" }}><BookOpen size={17}/> Open the import room <ChevronRight size={16}/></Link></div>
            <div className="studio-caution-note"><b>Preservation promise</b><p>The question archive and respondent records are separate from the design settings. Changing the look of the site does not rewrite the questions or erase anyone's answers.</p></div>
          </div>}

          {activeRoom === "page" && <StudioWorkbench initialTab="canvas" value={design as StudioDesign & StudioExtended} onChange={(v) => setDesign((d) => ({ ...d, ...v, motion: v.animationSettings?.enabled ?? d.motion }))} onSaveDraft={saveDraftNow} onPublish={publishDesign} onRestore={restorePublished} onLoadDraft={loadDraft} hasDraft={!!draftQuery.data} canSaveDraft={!draftQuery.isLoading && !draftQuery.error} />}
          {activeRoom === "ornaments" && <StudioWorkbench initialTab="decor" value={design as StudioDesign & StudioExtended} onChange={(v) => setDesign((d) => ({ ...d, ...v }))} onSaveDraft={saveDraftNow} onPublish={publishDesign} onRestore={restorePublished} onLoadDraft={loadDraft} hasDraft={!!draftQuery.data} canSaveDraft={!draftQuery.isLoading && !draftQuery.error} />}
          {activeRoom === "motion" && <StudioWorkbench initialTab="motion" value={design as StudioDesign & StudioExtended} onChange={(v) => setDesign((d) => ({ ...d, ...v, motion: v.animationSettings?.enabled ?? d.motion }))} onSaveDraft={saveDraftNow} onPublish={publishDesign} onRestore={restorePublished} onLoadDraft={loadDraft} hasDraft={!!draftQuery.data} canSaveDraft={!draftQuery.isLoading && !draftQuery.error} />}
          {activeRoom === "preview" && <StudioWorkbench initialTab="publish" value={design as StudioDesign & StudioExtended} onChange={(v) => setDesign((d) => ({ ...d, ...v }))} onSaveDraft={saveDraftNow} onPublish={publishDesign} onRestore={restorePublished} onLoadDraft={loadDraft} hasDraft={!!draftQuery.data} canSaveDraft={!draftQuery.isLoading && !draftQuery.error} />}
          {activeRoom === "media" && <StudioWorkbench initialTab="media" value={design as StudioDesign & StudioExtended} onChange={(v) => setDesign((d) => ({ ...d, ...v }))} onSaveDraft={saveDraftNow} onPublish={publishDesign} onRestore={restorePublished} onLoadDraft={loadDraft} hasDraft={!!draftQuery.data} canSaveDraft={!draftQuery.isLoading && !draftQuery.error} />}
          {activeRoom === "responsive" && <StudioWorkbench initialTab="responsive" value={design as StudioDesign & StudioExtended} onChange={(v) => setDesign((d) => ({ ...d, ...v }))} onSaveDraft={saveDraftNow} onPublish={publishDesign} onRestore={restorePublished} onLoadDraft={loadDraft} hasDraft={!!draftQuery.data} canSaveDraft={!draftQuery.isLoading && !draftQuery.error} />}
          {activeRoom === "components" && <StudioWorkbench initialTab="components" value={design as StudioDesign & StudioExtended} onChange={(v) => setDesign((d) => ({ ...d, ...v }))} onSaveDraft={saveDraftNow} onPublish={publishDesign} onRestore={restorePublished} onLoadDraft={loadDraft} hasDraft={!!draftQuery.data} canSaveDraft={!draftQuery.isLoading && !draftQuery.error} />}


          {activeRoom === "themes" && <ThemeWardrobe design={design} setDesign={setDesign} />}
          {activeRoom === "palette" && <ThemeAtelier design={design} setDesign={setDesign} />}
          {activeRoom === "reply-bubbles" && <ReplyBubbleEditor design={design} setDesign={setDesign} />}
          {activeRoom === "history" && <div className="studio-panel-stack"><div className="studio-panel"><h3>The revision library</h3><p>Every successful publish creates its own named, restorable database record. Revisions no longer overwrite one shared JSON array, so simultaneous saves do not silently replace one another.</p><label className="studio-revision-name">Name the next revision<input className={input} value={revisionName} onChange={e=>setRevisionName(e.target.value)} placeholder="e.g. Rosewater homepage polish" /></label><button className={btn} onClick={publishDesign} disabled={save.isPending}>Save a named revision & publish</button></div><div className="studio-panel"><h3>Saved revisions · {revisionsQuery.data?.length ?? 0}</h3>{revisionsQuery.isLoading?<p>Opening the archive…</p>:!revisionsQuery.data?.length?<p>No revisions yet. Publish a design to create the first snapshot.</p>:revisionsQuery.data.map((r)=><div className="studio-revision-row" key={r.id}><div><b>{r.name}</b><small>{new Date(r.createdAt).toLocaleString()}</small></div><button className="studio-quiet-action" onClick={()=>{if(window.confirm(`Restore “${r.name}” into the editor? Your current unsaved work will be replaced.`))setDesign(r.design);}}>Restore to editor</button><button className="studio-quiet-action" onClick={()=>{setDesign(r.design);setRevisionName(`Restored copy of ${r.name}`);}}>Open as copy</button></div>)}</div></div>}


          {activeRoom === "profile" && <div className="studio-embedded"><div className="studio-embedded-intro"><h3>Your profile & identity</h3><p>Edit the real profile, public identity, visibility, favorites and personal details stored in your account.</p></div><RelationshipHub userId={userId} initialTab="profile" /></div>}
          {activeRoom === "messages" && <div className="studio-panel-stack"><div className="studio-embedded-intro"><h3>Conversation appearance</h3><p>Control the shared visual language for reply bubbles and voice-message playback.</p></div><ReplyBubbleEditor design={design} setDesign={setDesign} /><div className="studio-voice-editor"><div className="studio-voice-editor-copy"><h3>Voice note presentation</h3><p>Fine-tune the player in the dedicated Voice Message Studio.</p></div><div className="flex flex-wrap gap-2"><button className={btn} onClick={() => { void navigate({ to: "/studio", search: { room: "voice" } }); }}>Open Voice Message Studio</button><Link to="/messages" className={btn}>Open private inbox ↗</Link></div></div></div>}
          {activeRoom === "together" && <div className="studio-embedded"><div className="studio-embedded-intro"><h3>Your shared space</h3><p>Manage the real connection, relationship stages, shared keepsakes, letters, reactions and memory garden for your account.</p></div><SharedKeepsakes userId={userId} /></div>}
          {activeRoom === "play" && <div className="studio-panel-stack"><div className="studio-embedded-intro"><h3>Play & game lab</h3><p>Edit the 322-round Bonus Game and open the real shared games for two.</p></div><BonusGameEditor /><div className="studio-panel"><h3>Games for two</h3><p>Build and play shared rounds with the person connected to your account.</p><RelationshipHub userId={userId} initialTab="games" /></div></div>}
          {activeRoom === "discover" && <div className="studio-panel-stack"><div className="studio-embedded-intro"><h3>Discover & public directories</h3><p>Open the actual visitor-facing directories and jump to the correct workroom to edit their content. These are live destinations, not sample pages.</p></div><div className="studio-panel"><h3>Discover navigation labels</h3><p>Change the labels visitors see for Discover, public profiles and the friendship path. These save with your Studio design draft.</p><div className="studio-nav-fields"><label><span>Discover</span><input className={input} value={design.navigation.discover??"Discover"} onChange={e=>setDesign(current=>({...current,navigation:{...current.navigation,discover:e.target.value}}))}/></label><label><span>Public profiles</span><input className={input} value={design.navigation.profile??"Profile"} onChange={e=>setDesign(current=>({...current,navigation:{...current.navigation,profile:e.target.value}}))}/></label><label><span>Friendship path</span><input className={input} value={design.navigation.friendship??"Friendship"} onChange={e=>setDesign(current=>({...current,navigation:{...current.navigation,friendship:e.target.value}}))}/></label></div><Link to="/studio" search={{room:"navigation"}} className="mt-3 inline-flex text-sm font-semibold text-primary underline">Open all navigation labels ↗</Link></div><div className="grid gap-3 md:grid-cols-2"><article className="studio-panel"><h3>Feature directory</h3><p>Review the real onboarding guide, feature groups and working destinations visitors can explore.</p><a href="/features" className="mt-3 inline-flex font-semibold text-primary underline">Open live Discover ↗</a><Link to="/studio" search={{room:"onboarding"}} className="mt-2 block text-sm font-semibold underline">Edit welcome guide</Link></article><article className="studio-panel"><h3>People directory</h3><p>Review the opt-in public profile directory and its search experience.</p><a href="/people" className="mt-3 inline-flex font-semibold text-primary underline">Open public profiles ↗</a></article><article className="studio-panel"><h3>Navigation labels</h3><p>Change the labels used across desktop, mobile and contextual navigation.</p><Link to="/studio" search={{room:"navigation"}} className="mt-3 inline-flex font-semibold text-primary underline">Open navigation editor ↗</Link></article></div><div className="studio-embedded"><div className="studio-embedded-intro"><h3>Discover cards & pathway content</h3><p>Edit the actual public Discover onboarding cards and their working destinations.</p></div><OnboardingEditor /></div></div>}
          {activeRoom === "privacy" && <div className="studio-embedded"><div className="studio-embedded-intro"><h3>Privacy & sharing preferences</h3><p>Manage profile visibility, field-level privacy and connected-person sharing. Notification controls remain available in the same account hub.</p></div><RelationshipHub userId={userId} initialTab="privacy" /></div>}
          {activeRoom === "onboarding" && <div className="studio-embedded"><div className="studio-embedded-intro"><h3>Welcome & first steps</h3><p>Edit the real visitor guide shown on the Discover page. Each card stays connected to its working destination.</p></div><OnboardingEditor /></div>}
          {activeRoom === "letters" && <div className="studio-embedded"><div className="studio-embedded-intro"><h3>Letters & shared keepsakes</h3><p>Write, schedule and manage real letters and keepsakes in your connected space.</p></div><SharedKeepsakes userId={userId} /></div>}
          {activeRoom === "secrets" && <div className="studio-embedded"><div className="studio-embedded-intro"><h3>Secrets & access controls</h3><p>Create private notes and schedule their reveal for the person connected to your account. Supabase policies enforce access.</p></div><SecretsAccessRoom userId={userId} /></div>}
          {activeRoom === "jar" && <div className="studio-embedded"><div className="studio-embedded-intro"><h3>Question jar prompts</h3><p>Manage the jar’s own prompt wording, categories and reply content without opening on the romantic bank.</p></div><QuestionsEditor initialApp="jar" /></div>}
          {activeRoom === "museum" && <div className="studio-embedded"><div className="studio-embedded-intro"><h3>Your memory museum</h3><p>Curate the real shared scrapbook, captions, photos, drawings and saved moments for your connected space.</p></div><RelationshipHub userId={userId} initialTab="scrapbook" /></div>}
          {activeRoom === "directory" && <div className="studio-panel-stack"><div className="studio-embedded-intro"><h3>Directory index</h3><p>Manage the actual Creative Studio directory: every room name, description, category and destination. Room IDs remain stable so existing bookmarks keep working.</p></div><div className="studio-panel"><div className="flex flex-wrap items-center justify-between gap-3"><h3>All {WORKROOMS.length} workroom entries</h3><button type="button" className="studio-quiet-action" onClick={()=>setDesign(current=>({...current,studioRoomLabels:{},studioRoomDescriptions:{},studioRoomGroups:{},studioRoomTargets:{}}))}>Restore original directory</button></div><div className="studio-panel-stack">{WORKROOMS.map((room)=>{const current=labelledRooms.find(item=>item.id===room.id)??room;const target=WORKROOMS.some(item=>item.id===roomTargets[room.id])?roomTargets[room.id]!:room.id;return <article key={room.id} className="rounded-2xl border bg-background p-4"><div className="grid gap-3 md:grid-cols-2"><label className="space-y-1 text-sm font-semibold">Workroom name<input className={input} value={current.label} maxLength={48} onChange={e=>setDesign(value=>({...value,studioRoomLabels:{...value.studioRoomLabels,[room.id]:e.target.value}}))}/></label><label className="space-y-1 text-sm font-semibold">Category<select className={input} value={current.group} onChange={e=>setDesign(value=>({...value,studioRoomGroups:{...value.studioRoomGroups,[room.id]:e.target.value}}))}>{["DESIGN ROOMS","CONTENT & REPLIES","SOCIAL APP","SITE CARE"].map(group=><option key={group} value={group}>{group}</option>)}</select></label></div><label className="mt-3 block space-y-1 text-sm font-semibold">Description<textarea className={input} rows={2} maxLength={180} value={current.note} onChange={e=>setDesign(value=>({...value,studioRoomDescriptions:{...value.studioRoomDescriptions,[room.id]:e.target.value}}))}/></label><div className="mt-3 flex flex-wrap items-center justify-between gap-3"><label className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-sm font-semibold">Navigation destination<select className={input+" min-w-[220px] flex-1"} value={target} onChange={e=>setDesign(value=>({...value,studioRoomTargets:{...value.studioRoomTargets,[room.id]:e.target.value}}))}>{labelledRooms.map(option=><option key={option.id} value={option.id}>{option.label}</option>)}</select></label><Link to="/studio" search={{room:target}} className="text-sm font-semibold text-primary underline">Open destination ↗</Link></div><p className="mt-2 text-[11px] text-muted-foreground">Stable room ID: <code>{room.id}</code> · route: <code>/studio?room={target}</code></p></article>;})}</div></div></div>}
          {activeRoom === "accessibility" && <AccessibilityInspector design={design} setDesign={setDesign} />}
          {activeRoom === "voice" && (() => {
            const voice = design.voiceMessageStyle ?? { bubbleColor: "#f7e9ee", accentColor: "#95647d", playerStyle: "waveform" as const, maxWidth: 560 };
            const patchVoice = (patch: Partial<typeof voice>) => setDesign((current) => ({ ...current, voiceMessageStyle: { ...voice, ...patch } }));
            return <div className="studio-voice-editor">
              <div className="studio-voice-editor-copy">
                <span className="studio-kicker">SOCIAL APP / VOICE EXPERIENCE</span>
                <h3>Voice message appearance</h3>
                <p>These controls style the actual voice messages attached to answers and conversations. Changes save as a Studio draft and take effect when the design is published.</p>
              </div>
              <section className="studio-voice-preview-card" style={{ maxWidth: `min(100%, ${voice.maxWidth + 100}px)` }} aria-label="Live voice message appearance preview">
                <div className="studio-voice-preview-head">
                  <span className="studio-voice-avatar">♡</span>
                  <div><b>A little voice note</b><small>Sample conversation · appearance preview</small></div>
                </div>
                <div className="studio-voice-preview-player" style={colorPaintStyle(voice.bubbleColor)}>
                  <span aria-hidden="true" style={colorPaintStyle(voice.accentColor,"text")}>▶</span>
                  {voice.playerStyle === "minimal"
                    ? <div className="studio-voice-minimal-track"><i style={colorPaintStyle(voice.accentColor)}/></div>
                    : <div className={`studio-voice-wave ${voice.playerStyle === "bars" ? "bars" : ""}`} aria-hidden="true">
                        {Array.from({ length: 34 }, (_, index) => <i key={index} style={{ height: `${8 + ((index * 17 + 11) % 29)}px`, ...colorPaintStyle(voice.accentColor) }} />)}
                      </div>}
                  <span style={colorPaintStyle(voice.accentColor,"text")}>0:18</span>
                </div>
                <p className="studio-voice-transcript">“I just wanted to leave you a little something to listen to whenever you have a quiet moment.”</p>
                <div className="studio-voice-preview-caption">LIVE APPEARANCE PREVIEW · SAMPLE CONTENT</div>
              </section>
              <section className="studio-panel studio-voice-controls" style={{ width: "min(100%, 680px)", marginInline: "auto" }}>
                <ColorStyleField label="Message bubble color" value={voice.bubbleColor} onChange={value=>patchVoice({bubbleColor:value})} description="Solid or gradient voice-message surface."/>
                <ColorStyleField label="Player accent" value={voice.accentColor} onChange={value=>patchVoice({accentColor:value})} description="Solid or gradient controls and waveform."/>
                <label>Player presentation<select value={voice.playerStyle} onChange={e=>patchVoice({playerStyle:e.target.value as typeof voice.playerStyle})}><option value="waveform">Waveform</option><option value="bars">Soft audio bars</option><option value="minimal">Minimal progress line</option></select></label>
                <label>Maximum player width <output>{voice.maxWidth}px</output><input type="range" min="300" max="720" step="10" value={voice.maxWidth} onChange={e=>patchVoice({maxWidth:Number(e.target.value)})}/></label>
                
              </section>
            </div>;
          })()}

          {activeRoom === "type" && <div className="studio-panel-stack"><div className="studio-panel"><h3>Type pairing</h3><p>Choose the overall voice of the site. The display headings remain expressive; body text stays readable.</p><div className="studio-choice-grid">{([{v:"serif",label:"Romantic editorial",sub:"Serif headings · clean body"},{v:"classic",label:"Old correspondence",sub:"Classic bookish serif"},{v:"handwritten",label:"Personal journal",sub:"Handwritten accents"}] as const).map((o) => <button key={o.v} className={design.font === o.v ? "selected" : ""} onClick={() => setDesign({ ...design, font: o.v })}><b>{o.label}</b><small>{o.sub}</small></button>)}</div><div className="studio-type-controls"><label>Heading font<select value={design.typography?.headingFamily ?? "'DM Serif Display', Georgia, serif"} onChange={e=>setDesign({...design,typography:{headingFamily:e.target.value,bodyFamily:design.typography?.bodyFamily??"'DM Sans', sans-serif",headingScale:design.typography?.headingScale??100,bodyScale:design.typography?.bodyScale??100,letterSpacing:design.typography?.letterSpacing??0,lineHeight:design.typography?.lineHeight??1.65}})}><option value="'DM Serif Display', Georgia, serif">Editorial serif</option><option value="Georgia, serif">Classic book serif</option><option value="'Palatino Linotype', serif">Soft literary serif</option></select></label><label>Body font<select value={design.typography?.bodyFamily ?? "'DM Sans', sans-serif"} onChange={e=>setDesign({...design,typography:{headingFamily:design.typography?.headingFamily??"'DM Serif Display', Georgia, serif",bodyFamily:e.target.value,headingScale:design.typography?.headingScale??100,bodyScale:design.typography?.bodyScale??100,letterSpacing:design.typography?.letterSpacing??0,lineHeight:design.typography?.lineHeight??1.65}})}><option value="'DM Sans', sans-serif">Clean sans-serif</option><option value="Georgia, serif">Book serif</option><option value="'Palatino Linotype', serif">Classic humanist</option></select></label><label>Heading scale <input type="range" min="75" max="140" value={design.typography?.headingScale??100} onChange={e=>setDesign({...design,typography:{headingFamily:design.typography?.headingFamily??"'DM Serif Display', Georgia, serif",bodyFamily:design.typography?.bodyFamily??"'DM Sans', sans-serif",headingScale:+e.target.value,bodyScale:design.typography?.bodyScale??100,letterSpacing:design.typography?.letterSpacing??0,lineHeight:design.typography?.lineHeight??1.65}})}/></label><label>Body scale <input type="range" min="80" max="125" value={design.typography?.bodyScale??100} onChange={e=>setDesign({...design,typography:{headingFamily:design.typography?.headingFamily??"'DM Serif Display', Georgia, serif",bodyFamily:design.typography?.bodyFamily??"'DM Sans', sans-serif",headingScale:design.typography?.headingScale??100,bodyScale:+e.target.value,letterSpacing:design.typography?.letterSpacing??0,lineHeight:design.typography?.lineHeight??1.65}})}/></label><label>Letter spacing <input type="range" min="-1" max="3" step="0.1" value={design.typography?.letterSpacing??0} onChange={e=>setDesign({...design,typography:{headingFamily:design.typography?.headingFamily??"'DM Serif Display', Georgia, serif",bodyFamily:design.typography?.bodyFamily??"'DM Sans', sans-serif",headingScale:design.typography?.headingScale??100,bodyScale:design.typography?.bodyScale??100,letterSpacing:+e.target.value,lineHeight:design.typography?.lineHeight??1.65}})}/></label><label>Line height <input type="range" min="1.2" max="2.2" step="0.05" value={design.typography?.lineHeight??1.65} onChange={e=>setDesign({...design,typography:{headingFamily:design.typography?.headingFamily??"'DM Serif Display', Georgia, serif",bodyFamily:design.typography?.bodyFamily??"'DM Sans', sans-serif",headingScale:design.typography?.headingScale??100,bodyScale:design.typography?.bodyScale??100,letterSpacing:design.typography?.letterSpacing??0,lineHeight:+e.target.value}})}/></label></div></div><div className="studio-type-specimen"><span>A LITTLE TYPE SPECIMEN</span><h3 style={{fontFamily:design.typography?.headingFamily??"'DM Serif Display', Georgia, serif",fontSize:`calc(1.8rem * ${(design.typography?.headingScale??100)/100})`,letterSpacing:`${design.typography?.letterSpacing??0}px`}}>Some things are better said slowly.</h3><p style={{fontFamily:design.typography?.bodyFamily??"'DM Sans', sans-serif",fontSize:`${design.typography?.bodyScale??100}%`,lineHeight:design.typography?.lineHeight??1.65,letterSpacing:`${design.typography?.letterSpacing??0}px`}}>There is room for a long answer, a little tangent, a confession, or a story that starts with “you are never going to believe this.”</p><em>— a note from the other side of the page</em></div></div>}

          {activeRoom === "content" && <div className="studio-embedded"><div className="studio-embedded-intro"><h3>Words, messages & settings</h3><p>Edit the front porch copy, disclaimer, completion letters, fallback reply, typing pace, theme and Full Nosy Mode settings.</p></div><SettingsEditor /></div>}
          {activeRoom === "questions" && <div className="studio-embedded"><div className="studio-embedded-intro"><h3>The question archive</h3><p>Manage romantic, friendship and question-jar wording, answer types, required/optional status, hidden questions and prerecorded replies.</p></div><QuestionsEditor /></div>}
          {activeRoom === "integrity" && <div className="studio-embedded"><div className="studio-embedded-intro"><h3>Question integrity audit</h3><p>Check the live Romantic, Friendship and Question Jar banks. Same-app repeats and Question Jar overlaps are flagged; matching questions across Romantic and Friendship are shown as intentional context-specific pairs.</p></div><QuestionIntegrityAuditor /></div>}
          {activeRoom === "archive" && <div className="studio-embedded"><div className="studio-embedded-intro"><h3>The recovered archive</h3><p>Import the recovered archive once, then work through any remaining matches without repeating the import.</p></div><ArchiveImport /></div>}
          {activeRoom === "bonus-game" && <div className="studio-embedded"><div className="studio-embedded-intro"><h3>The Bonus Game editor</h3><p>Edit the title, introduction, prompts, choices, original responses, and expanded answers for all 322 rounds.</p></div><BonusGameEditor /></div>}
          {activeRoom === "chapters" && <div className="studio-embedded"><div className="studio-embedded-intro"><h3>Chapters & their order</h3><p>Organize the chapters, edit descriptions and introductory notes, and control visibility.</p></div><ChaptersEditor /></div>}
          {activeRoom === "interstitials" && <div className="studio-embedded"><div className="studio-embedded-intro"><h3>Little interruptions</h3><p>Edit the funny asides and choose when they appear between questions.</p></div><InterstitialsEditor /></div>}
          {activeRoom === "respondents" && <div className="studio-embedded"><div className="studio-embedded-intro"><h3>The guest book</h3><p>Review respondent records and their answers. Export or remove a record when needed.</p></div><Respondents /></div>}
          {activeRoom === "navigation" && <div className="studio-panel-stack"><div className="studio-panel"><h3>Navigation labels</h3><p>Rename the primary navigation and each contextual destination. Leave a field blank to use its standard label; changes apply to desktop, mobile and room directories.</p><div className="studio-nav-fields">{([{key:"home",label:"Home"},{key:"romantic",label:"Conversations"},{key:"inbox",label:"Private inbox"},{key:"together",label:"Together"},{key:"play",label:"Play"},{key:"discover",label:"Discover"},{key:"profile",label:"Profile"},{key:"friendship",label:"Friendship path"},{key:"jar",label:"Question Jar"},{key:"bonus",label:"Bonus Game"},{key:"studio",label:"Creative Studio"}] as const).map((f) => <label key={f.key}><span>{f.label}</span><input className={input} value={design.navigation[f.key] ?? ""} placeholder={f.label} onChange={(e) => setDesign({ ...design, navigation: { ...design.navigation, [f.key]: e.target.value } })} /></label>)}</div></div><div className="studio-panel"><h3>Footer signature</h3><p>A small sign-off at the bottom of each visitor-facing page.</p><input className={input} value={design.footer} onChange={(e) => setDesign({ ...design, footer: e.target.value })} /></div></div>}


          <div className="studio-room-bottom"><span>✧</span> A little work at a time. Nothing precious should be lost. <span>✧</span></div>
        </section>
      </div>
    </div>
  );
}

const AUDITED_ARCHIVED_QUESTIONS = [
  "What does commitment mean to you?",
  "Are you close with your family?",
  "Do you have pets?",
  "Have you ever felt replaced by a friend?",
  "Would you relocate for a relationship?",
  "How would you handle a partner who didn’t get along with your family?",
  "Do you want children?",
  "What are your views on contraception?",
  "How important is career ambition?",
];

function QuestionIntegrityAuditor() {
  const bank = useQuery(ownerBankQuery);
  const archived = useQuery({
    queryKey: ["studio-duplicate-audit-archived"],
    queryFn: async () => {
      const { data, error } = await supabase.from("questions")
        .select("id,text,chapter_id,source_number,position")
        .in("text", AUDITED_ARCHIVED_QUESTIONS)
        .not("archived_at", "is", null);
      if (error) throw error;
      const ids = [...new Set((data ?? []).map(item => item.chapter_id))];
      if (!ids.length) return [];
      const { data: chapters, error: chapterError } = await supabase.from("chapters").select("id,title,app").in("id", ids);
      if (chapterError) throw chapterError;
      const chapterMap = new Map((chapters ?? []).map(chapter => [chapter.id, chapter]));
      return (data ?? []).map(item => ({ ...item, chapter: chapterMap.get(item.chapter_id) }));
    },
  });
  const audit = useMemo(() => {
    if (!bank.data) return { sameApp: [], jarOverlaps: [], intentionalPairs: [], retainedCopies: [], questionCount: 0 };
    const groups = new Map<string, Array<{ app: string; chapter: string; number: number; text: string }>>();
    const retainedCopies: Array<{ app: string; chapter: string; number: number; text: string }> = [];
    let questionCount = 0;
    for (const app of ["romantic", "friendship", "jar"] as const) {
      for (const chapter of bank.data[app] ?? []) {
        for (const question of chapter.questions ?? []) {
          questionCount++;
          const text = String(question.text ?? "").trim();
          if (AUDITED_ARCHIVED_QUESTIONS.includes(text)) retainedCopies.push({ app, chapter: chapter.title, number: Number(question.source_number ?? question.position ?? 0), text });
          const normalized = text.normalize("NFKC").toLocaleLowerCase().replace(/\s+/g, " ").trim();
          if (!normalized) continue;
          const locations = groups.get(normalized) ?? [];
          locations.push({ app, chapter: chapter.title, number: Number(question.source_number ?? question.position ?? 0), text });
          groups.set(normalized, locations);
        }
      }
    }
    const repeated = [...groups.values()].filter(locations => locations.length > 1);
    const sameApp = repeated.filter(locations => locations.some((location,index) => locations.slice(index+1).some(other => other.app === location.app)));
    const jarOverlaps = repeated.filter(locations => !sameApp.includes(locations) && locations.some(location => location.app === "jar") && locations.some(location => location.app !== "jar"));
    const intentionalPairs = repeated.filter(locations => !sameApp.includes(locations) && !jarOverlaps.includes(locations) && locations.some(location => location.app === "romantic") && locations.some(location => location.app === "friendship"));
    return { sameApp, jarOverlaps, intentionalPairs, retainedCopies, questionCount };
  }, [bank.data]);
  const loading = bank.isLoading || archived.isLoading;
  const error = bank.error ?? archived.error;
  const rerun = () => { void bank.refetch(); void archived.refetch(); };
  const locationLabel = (location: { app: string; chapter: string; number: number }) => `${location.app === "jar" ? "Question Jar" : location.app === "romantic" ? "Romantic" : "Friendship"} · ${location.chapter} · #${location.number || "—"}`;
  return <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4">
      <div><p className="font-semibold">Live bank audit</p><p className="text-xs text-muted-foreground">{loading ? "Checking active questions…" : `${audit.questionCount} active questions checked`}</p></div>
      <button type="button" className={btn} onClick={rerun} disabled={loading}>Re-run audit</button>
    </div>
    {error && <p role="alert" className="rounded-xl border border-destructive/30 p-3 text-sm text-destructive">The duplicate audit could not finish: {error.message}</p>}
    {!loading && !error && <div className="grid gap-3 sm:grid-cols-3">
      <div className="rounded-2xl border bg-card p-4"><p className="text-2xl font-semibold tabular-nums">{audit.sameApp.length}</p><p className="text-xs text-muted-foreground">Same-app duplicate groups</p></div>
      <div className="rounded-2xl border bg-card p-4"><p className="text-2xl font-semibold tabular-nums">{audit.jarOverlaps.length}</p><p className="text-xs text-muted-foreground">Question Jar overlaps</p></div>
      <div className="rounded-2xl border bg-card p-4"><p className="text-2xl font-semibold tabular-nums">{audit.intentionalPairs.length}</p><p className="text-xs text-muted-foreground">Intentional Romantic/Friendship pairs</p></div>
    </div>}
    {!loading && !error && <>
      <section className="rounded-2xl border bg-card p-4"><h4 className="font-semibold">Same-application repeats</h4>{audit.sameApp.length ? audit.sameApp.map((group,index)=><article key={index} className="mt-3 border-t pt-3"><p className="font-medium">{group[0]?.text ?? "Repeated question"}</p><ul className="mt-1 space-y-1 text-xs text-muted-foreground">{group.map((location,i)=><li key={i}>{locationLabel(location)}</li>)}</ul></article>) : <p className="mt-2 text-sm text-emerald-800">No exact repeated questions remain inside the same application.</p>}</section>
      <section className="rounded-2xl border bg-card p-4"><h4 className="font-semibold">Question Jar overlaps</h4>{audit.jarOverlaps.length ? audit.jarOverlaps.map((group,index)=><article key={index} className="mt-3 border-t pt-3"><p className="font-medium">{group[0]?.text ?? "Repeated question"}</p><ul className="mt-1 space-y-1 text-xs text-muted-foreground">{group.map((location,i)=><li key={i}>{locationLabel(location)}</li>)}</ul></article>) : <p className="mt-2 text-sm text-emerald-800">No active Question Jar copies duplicate another application's question.</p>}</section>
      <section className="rounded-2xl border bg-card p-4"><h4 className="font-semibold">Intentional Romantic/Friendship pairs</h4>{audit.intentionalPairs.length ? <p className="mt-2 text-sm text-muted-foreground">{audit.intentionalPairs.length} matching question groups remain across the two separate applications. They are retained as requested because each belongs to its own audience and context.</p> : <p className="mt-2 text-sm text-muted-foreground">No cross-application pairs detected.</p>}</section>
    </>}
    <section className="rounded-2xl border bg-card p-4"><h4 className="font-semibold">First copies retained</h4>{audit.retainedCopies.length ? <ul className="mt-3 space-y-2">{audit.retainedCopies.map((item,index)=><li key={index} className="rounded-xl bg-muted p-3"><p className="text-sm font-medium">{item.text}</p><p className="mt-1 text-xs text-muted-foreground">{locationLabel(item)}</p></li>)}</ul> : <p className="mt-2 text-sm text-muted-foreground">The original audited questions could not be found in the active bank.</p>}</section>
    <section className="rounded-2xl border bg-card p-4"><div className="flex flex-wrap items-center justify-between gap-3"><h4 className="font-semibold">Archived redundant copies</h4><span className="text-xs text-muted-foreground">{archived.data?.length ?? 0} audited copies</span></div>{archived.error ? <p role="alert" className="mt-2 text-sm text-destructive">{archived.error.message}</p> : archived.data?.length ? <ul className="mt-3 space-y-2">{archived.data.map((item)=><li key={item.id} className="rounded-xl bg-muted p-3"><p className="text-sm font-medium">{item.text}</p><p className="mt-1 text-xs text-muted-foreground">{item.chapter?.app} · {item.chapter?.title} · #{item.source_number ?? item.position}</p></li>)}</ul> : <p className="mt-2 text-sm text-muted-foreground">The audited archive copies have not been found or are not yet loaded.</p>}</section>
    <p className="text-xs text-muted-foreground">This audit is read-only. Archiving never deletes answers or chapters; the first intended copy remains in its original application.</p>
  </div>;
}
