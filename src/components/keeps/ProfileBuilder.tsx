import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, ImagePlus, Eye, EyeOff, Save, Sparkles, Trash2, UserRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type ProfileData = Record<string, any> & { privateFields?: string[] };
type Props = { userId: string };
type Section = "profile" | "about" | "appearance" | "privacy" | "preview";
const sections: { id: Section; label: string; detail: string }[] = [
  { id: "profile", label: "Profile", detail: "Your name, picture and first impression" },
  { id: "about", label: "About me", detail: "The things that make you, you" },
  { id: "appearance", label: "Appearance", detail: "A little visual personality" },
  { id: "privacy", label: "Privacy", detail: "Choose what other people can see" },
  { id: "preview", label: "Preview", detail: "See your profile as others will" },
];
const defaults: ProfileData = { privateFields: ["preferredName", "location", "birthday", "importantDates", "age", "appearance", "bodyType", "height", "style", "personalityStyle", "lifestyle", "values", "relationshipHistory", "religion", "conversion", "abortion", "lgbtq", "children", "marriage", "politicalValues", "introduction", "hobbies", "favorites", "music", "filmsBooks", "funFacts", "photoPath", "bannerPath", "galleryPaths"] };
const privateKeys = ["displayName", "bio", "pronouns", "location", "birthday", "preferredName", "age", "interests", "hobbies", "favorites", "music", "filmsBooks", "personalityStyle", "lifestyle", "values", "photoPath", "bannerPath", "galleryPaths", "importantDates"];
const themeOptions = [
  { id: "rosewater", label: "Rosewater", color: "#f7e8ed", accent: "#a85e7a" },
  { id: "lavender", label: "Lavender", color: "#eeeafa", accent: "#8066aa" },
  { id: "antique", label: "Keepsake", color: "#f3eadb", accent: "#98754b" },
  { id: "peach", label: "Peach", color: "#fff0e7", accent: "#bd795d" },
];
const layouts = [
  { id: "floral", label: "Floral", note: "Soft and romantic", preview: "✿  ♡  ✧" },
  { id: "letter", label: "Letter", note: "A page from your journal", preview: "Dear you…" },
  { id: "scrapbook", label: "Scrapbook", note: "Collected little moments", preview: "▧  ♡  ▤" },
  { id: "minimal", label: "Simple", note: "Clean and airy", preview: "—  ·  —" },
];
function splitTags(value: unknown) { return Array.isArray(value) ? value.join(", ") : String(value ?? ""); }
function safeImage(file: File) { return file.type.startsWith("image/") && file.size <= 10 * 1024 * 1024; }

export function ProfileBuilder({ userId }: Props) {
  const qc = useQueryClient();
  const [section, setSection] = useState<Section>("profile");
  const [profile, setProfile] = useState<ProfileData>(defaults);
  const [visibility, setVisibility] = useState("private");
  const [notice, setNotice] = useState("");
  const [errorText, setErrorText] = useState("");
  const [photoPreview, setPhotoPreview] = useState("");
  const [bannerPreview, setBannerPreview] = useState("");
  const [uploading, setUploading] = useState<"photo" | "banner" | null>(null);
  const saved = useQuery({
    queryKey: ["lt-hub-profile", userId],
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc("get_little_things_profile", { p_user_id: userId });
      if (error) throw error;
      return data?.[0] ?? null;
    },
  });
  useEffect(() => {
    if (!saved.data) return;
    const row = saved.data;
    const value = row.profile ?? {};
    setProfile({ ...defaults, ...value, privateFields: Array.isArray(value.privateFields) ? value.privateFields : defaults.privateFields });
    setVisibility(row.visibility ?? "private");
  }, [saved.data]);
  const photo = useQuery({
    queryKey: ["profile-builder-photo", profile.photoPath],
    enabled: Boolean(profile.photoPath),
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("little-things-profile-media").createSignedUrl(profile.photoPath, 3600);
      if (error) throw error;
      return data.signedUrl as string;
    },
  });
  const banner = useQuery({
    queryKey: ["profile-builder-banner", profile.bannerPath],
    enabled: Boolean(profile.bannerPath),
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("little-things-profile-media").createSignedUrl(profile.bannerPath, 3600);
      if (error) throw error;
      return data.signedUrl as string;
    },
  });
  useEffect(() => { return () => { if (photoPreview.startsWith("blob:")) URL.revokeObjectURL(photoPreview); }; }, [photoPreview]);
  useEffect(() => { return () => { if (bannerPreview.startsWith("blob:")) URL.revokeObjectURL(bannerPreview); }; }, [bannerPreview]);
  const gallery = useQuery({
    queryKey: ["profile-builder-gallery", profile.galleryPaths],
    enabled: Boolean(profile.galleryPaths?.length),
    queryFn: async () => Promise.all((profile.galleryPaths as string[]).map(async path => {
      const { data, error } = await supabase.storage.from("little-things-profile-media").createSignedUrl(path, 3600);
      if (error) throw error;
      return { path, url: data.signedUrl };
    })),
  });
  const uploadGallery = async (files: File[]) => {
    setUploading("banner"); setErrorText(""); setNotice("");
    try {
      const paths: string[] = [];
      for (const file of files) {
        if (!safeImage(file)) throw new Error("Choose JPG, PNG or WebP images under 10 MB each.");
        const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
        const path = userId + "/gallery-" + crypto.randomUUID() + "." + ext;
        const { error } = await supabase.storage.from("little-things-profile-media").upload(path, file, { contentType: file.type, upsert: false });
        if (error) throw error;
        paths.push(path);
      }
      update({ galleryPaths: [...(profile.galleryPaths ?? []), ...paths] });
      setNotice("Your gallery pictures are uploaded. Save your profile to keep them. ♡");
    } catch (cause) { setErrorText(cause instanceof Error ? cause.message : "The gallery upload failed."); }
    finally { setUploading(null); }
  };
  const update = (patch: Partial<ProfileData>) => setProfile(current => ({ ...current, ...patch }));
  const upload = async (kind: "photo" | "banner", file?: File) => {
    if (!file) return;
    if (!safeImage(file)) { setErrorText("Choose a JPG, PNG or WebP image under 10 MB."); return; }
    setUploading(kind); setErrorText(""); setNotice("");
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = userId + "/" + kind + "-" + crypto.randomUUID() + "." + ext;
      const { error } = await supabase.storage.from("little-things-profile-media").upload(path, file, { contentType: file.type, upsert: false });
      if (error) throw error;
      const preview = URL.createObjectURL(file);
      if (kind === "photo") { setPhotoPreview(preview); update({ photoPath: path, photoURL: "" }); }
      else { setBannerPreview(preview); update({ bannerPath: path, bannerURL: "" }); }
      setNotice(kind === "photo" ? "Profile picture uploaded. Save to keep it. ♡" : "Banner uploaded. Save to keep it. ♡");
    } catch (cause) {
      setErrorText(cause instanceof Error ? cause.message : "The image could not be uploaded.");
    } finally { setUploading(null); }
  };
  const save = useMutation({
    mutationFn: async () => {
      const username = String(profile.username ?? "").trim().toLowerCase();
      if (visibility === "public" && !/^[a-z0-9_]{3,24}$/.test(username)) throw new Error("Public profiles need a unique username of 3–24 letters, numbers or underscores.");
      const next = { ...profile, username, interests: splitTags(profile.interests).split(",").map((x: string) => x.trim()).filter(Boolean), highlights: splitTags(profile.highlights).split(",").map((x: string) => x.trim()).filter(Boolean) };
      const { data, error } = await (supabase as any).from("little_things_profiles")
        .upsert({ user_id: userId, profile: next, visibility, updated_at: new Date().toISOString() }, { onConflict: "user_id" })
        .select("user_id").single();
      if (error) throw error;
      if (!data || data.user_id !== userId) throw new Error("The profile save could not be confirmed by the database.");
      return next;
    },
    onSuccess: async next => {
      setProfile(next); setErrorText(""); setNotice("Your profile has been saved. ♡");
      await qc.invalidateQueries({ queryKey: ["lt-hub-profile", userId] });
      await qc.invalidateQueries({ queryKey: ["public-little-things-profile"] });
      await qc.invalidateQueries({ queryKey: ["public-little-things-people"] });
    },
    onError: cause => { setNotice(""); setErrorText(cause instanceof Error ? cause.message : "Your profile could not be saved. Please try again."); },
  });
  const privateFields = profile.privateFields ?? defaults.privateFields ?? [];
  const photoSrc = photoPreview || photo.data || (profile.photoURL || "");
  const bannerSrc = bannerPreview || banner.data || (profile.bannerURL || "");
  const previewPhoto = profile.sharePortrait === false || privateFields.includes("photoPath") || privateFields.includes("photoURL") ? "" : photoSrc;
  const previewBanner = profile.sharePortrait === false || privateFields.includes("bannerPath") || privateFields.includes("bannerURL") ? "" : bannerSrc;
  const accent = themeOptions.find(item => item.id === profile.profileTheme)?.accent ?? "#a85e7a";
  const publicUrl = typeof window !== "undefined" && profile.username ? window.location.origin + "/u/" + encodeURIComponent(profile.username) : "";
  const tags = useMemo(() => splitTags(profile.interests).split(",").map((x: string) => x.trim()).filter(Boolean), [profile.interests]);
  const field = (key: string, label: string, placeholder: string, rows = 2) => <label className="profile-builder-field"><span>{label}</span><textarea rows={rows} value={String(profile[key] ?? "")} placeholder={placeholder} onChange={event => update({ [key]: event.target.value })}/></label>;
  const privacyToggle = (key: string, label: string) => <label className="profile-privacy-row" key={key}><span>{label}</span><input type="checkbox" checked={privateFields.includes(key)} onChange={event => update({ privateFields: event.target.checked ? [...privateFields, key] : privateFields.filter((item: string) => item !== key) })}/><small>{privateFields.includes(key) ? "Private" : "Visible when profile is shared"}</small></label>;
  if (saved.isLoading) return <div className="profile-builder-loading">Opening your profile studio…</div>;
  if (saved.error) return <p role="alert" className="text-destructive">Your saved profile could not be loaded: {saved.error.message}</p>;
  return <div className="profile-builder">
    <header className="profile-builder-header"><div><span className="eyebrow">YOUR LITTLE CORNER OF THE INTERNET</span><h2>Make this space yours ♡</h2><p>A profile that feels like you. Share a little, or keep it just for yourself.</p></div><label className="profile-visibility-select"><span>Who can see your profile?</span><select value={visibility} onChange={event => setVisibility(event.target.value)}><option value="private">Only me</option><option value="connected">My connected person</option><option value="public">Everyone · public profile</option></select></label></header>
    <nav className="profile-builder-tabs" aria-label="Profile editor sections">{sections.map(item => <button key={item.id} type="button" className={section === item.id ? "active" : ""} aria-current={section === item.id ? "step" : undefined} onClick={() => setSection(item.id)}><b>{item.label}</b><small>{item.detail}</small></button>)}</nav>
    <div className="profile-builder-grid">
      <main className="profile-builder-main">
        {section === "profile" && <div className="profile-builder-panel">
          <div className="profile-builder-section-title"><span>01 · IDENTITY</span><h3>The first hello</h3><p>Choose the name and images people will recognize.</p></div>
          <div className="profile-builder-banner" style={bannerSrc ? { backgroundImage: "linear-gradient(90deg,rgba(30,12,30,.12),rgba(30,12,30,.12)),url('" + bannerSrc + "')" } : undefined}>
            {!bannerSrc && <div><ImagePlus size={25}/><b>Your profile banner</b><small>A wide image makes a lovely first impression · 3:1 works best</small></div>}
            <label className="profile-upload-banner"><ImagePlus size={15}/>{uploading === "banner" ? "Uploading…" : bannerSrc ? "Replace banner" : "Add banner"}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={event => void upload("banner", event.target.files?.[0])}/></label>
            {bannerSrc && <button type="button" className="profile-remove-image" onClick={() => { update({ bannerPath: "", bannerURL: "" }); setBannerPreview(""); }}>Remove banner</button>}
          </div>
          <div className="profile-identity-row"><div className="profile-avatar-wrap"><div className="profile-avatar-large">{photoSrc ? <img src={photoSrc} alt="Profile picture preview"/> : <UserRound size={40}/>}</div><label className="profile-upload-avatar"><Camera size={15}/>{photoSrc ? "Change photo" : "Upload photo"}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={event => void upload("photo", event.target.files?.[0])}/></label>{photoSrc && <button type="button" className="profile-remove-image" onClick={() => { update({ photoPath: "", photoURL: "" }); setPhotoPreview(""); }}>Remove</button>}</div>
            <div className="profile-identity-fields"><label className="profile-builder-field"><span>Username</span><div className="profile-username-input"><b>@</b><input value={profile.username ?? ""} maxLength={24} onChange={event => update({ username: event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "") })} placeholder="yourlittleusername"/></div><small>3–24 letters, numbers or underscores for public profiles.</small></label><label className="profile-builder-field"><span>Display name</span><input value={profile.displayName ?? ""} onChange={event => update({ displayName: event.target.value })} placeholder="What should people call you?"/></label><label className="profile-builder-field"><span>Pronouns <i>optional</i></span><input value={profile.pronouns ?? ""} onChange={event => update({ pronouns: event.target.value })} placeholder="e.g. she / her"/></label><label className="profile-builder-field"><span>Location <i>optional</i></span><input value={profile.location ?? ""} onChange={event => update({ location: event.target.value })} placeholder="A city, region, or nowhere at all"/></label></div>
          </div>
          {field("bio", "A little biography", "A few lines that feel like you…", 4)}
        </div>}
        {section === "about" && <div className="profile-builder-panel"><div className="profile-builder-section-title"><span>02 · ABOUT ME</span><h3>All the little things</h3><p>Optional, roomy spaces for the details you feel like sharing.</p></div><div className="profile-builder-two-col">
          {field("introduction", "A little introduction", "Tell people what you would like them to know…", 4)}
          {field("interests", "Interests", "Music, games, art, late-night walks… separate with commas", 3)}
          {field("hobbies", "Hobbies & things I do", "The things that fill your time…", 3)}
          {field("favorites", "Favourite things", "Comfort foods, films, little joys…", 3)}
          {field("personalityStyle", "Personality", "How would your friends describe you?", 3)}
          {field("lifestyle", "Everyday life", "Your rhythms, routines, social energy…", 3)}
          {field("values", "What matters to me", "The values you try to live by…", 3)}
          {field("funFacts", "Little fun facts", "Unexpected facts, tiny obsessions, fun details…", 3)}
          {field("thingsToKnow", "Anything else?", "Anything else you would like people to know…", 4)}
          {field("preferredName", "Preferred name", "What do you like being called?")}
          {field("importantDates", "Important dates", "Dates you choose to share…")}
          <label className="profile-builder-field"><span>Birthday <i>optional</i></span><input type="date" value={profile.birthday ?? ""} onChange={event=>update({birthday:event.target.value})}/></label>
          <label className="profile-builder-field"><span>Age <i>optional</i></span><input value={profile.age ?? ""} onChange={event=>update({age:event.target.value})} placeholder="Only if you want to share"/></label>
        </div><div className="profile-builder-two-col">{field("music", "Music I love", "Artists, genres, favourite songs…")}{field("filmsBooks", "Films & books", "Stories you return to…")}</div><section className="profile-gallery-editor"><div><h4>Your little gallery</h4><p>Pictures you choose to share on your profile.</p></div><label className="profile-gallery-upload"><ImagePlus size={15}/> Add pictures<input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={event=>{const files=Array.from(event.target.files??[]);if(files.length)void uploadGallery(files);}}/></label><div className="profile-gallery-grid">{(gallery.data??[]).map(item=><figure key={item.path}><img src={item.url} alt="Profile gallery image"/><button type="button" onClick={()=>update({galleryPaths:(profile.galleryPaths??[]).filter((path:string)=>path!==item.path)})} aria-label="Remove gallery image"><Trash2 size={14}/></button></figure>)}</div></section></div>}
        {section === "appearance" && <div className="profile-builder-panel"><div className="profile-builder-section-title"><span>03 · APPEARANCE</span><h3>Your profile's atmosphere</h3><p>Choose a look and see the preview update as you go.</p></div><h4 className="profile-builder-subtitle">Profile colour</h4><div className="profile-theme-choices">{themeOptions.map(item=><button key={item.id} type="button" className={profile.profileTheme === item.id ? "selected" : ""} onClick={()=>update({profileTheme:item.id,profileAccentColor:item.accent})}><span style={{background:item.color,borderColor:item.accent}}/><b>{item.label}</b><small>Choose this palette</small></button>)}</div><h4 className="profile-builder-subtitle">Profile layout</h4><div className="profile-layout-choices">{layouts.map(item=><button key={item.id} type="button" className={profile.profileLayout === item.id ? "selected" : ""} onClick={()=>update({profileLayout:item.id})}><span>{item.preview}</span><b>{item.label}</b><small>{item.note}</small></button>)}</div><label className="profile-builder-field"><span>Accent colour</span><input type="color" value={profile.profileAccentColor ?? accent} onChange={event=>update({profileAccentColor:event.target.value})}/></label></div>}
        {section === "privacy" && <div className="profile-builder-panel"><div className="profile-builder-section-title"><span>04 · PRIVACY</span><h3>Your details, your decision</h3><p>Private is the default. Nothing here makes quiz answers or shared keepsakes public.</p></div><div className="profile-privacy-summary"><b>Profile visibility</b><p>{visibility==="public"?"Anyone can view the fields you mark as visible.":visibility==="connected"?"Only you and your accepted connection can view shared fields.":"Only you can view your profile."}</p></div><div className="profile-privacy-list">{privateKeys.map(key=>privacyToggle(key,key.replace(/([A-Z])/g," $1").replace(/^./,x=>x.toUpperCase())))}</div><label className="profile-privacy-row"><span>Share profile and gallery images</span><input type="checkbox" checked={profile.sharePortrait !== false} onChange={event=>update({sharePortrait:event.target.checked})}/><small>{profile.sharePortrait===false?"Not shared":"Allowed when profile is shared"}</small></label></div>}
        {section === "preview" && <div className="profile-builder-panel"><div className="profile-builder-section-title"><span>05 · PREVIEW</span><h3>Your profile, as it will appear</h3><p>This preview uses the same identity fields and layout as the visitor profile.</p></div><ProfilePreview profile={profile} photo={previewPhoto} banner={previewBanner} accent={profile.profileAccentColor ?? accent} tags={tags} visibility={visibility} gallery={gallery.data?.map(item=>item.url)??[]}/></div>}
        <div className="profile-builder-footer"><button type="button" className="profile-save-button" onClick={()=>save.mutate()} disabled={save.isPending}><Save size={16}/>{save.isPending?"Saving your profile…":"Save profile ♡"}</button><span>Changes stay in your account and can be edited whenever you return.</span></div>
        {(notice||errorText||save.error)&&<p role={errorText||save.error?"alert":"status"} className={errorText||save.error?"profile-builder-error":"profile-builder-success"}>{errorText || (save.error instanceof Error ? save.error.message : "") || notice}</p>}
      </main>
      <aside className="profile-builder-preview-rail"><div className="profile-preview-rail-heading"><span>LIVE PREVIEW</span><b>As people will see you</b></div><ProfilePreview profile={profile} photo={previewPhoto} banner={previewBanner} accent={profile.profileAccentColor ?? accent} tags={tags} visibility={visibility} gallery={gallery.data?.map(item=>item.url)??[]}/><p><Eye size={14}/> Only the fields you choose to share are shown to other people.</p></aside>
    </div>
  </div>;
}
function ProfilePreview({profile,photo,banner,accent,tags,visibility,gallery}:{profile:ProfileData;photo:string;banner:string;accent:string;tags:string[];visibility:string;gallery:string[]}) {
 const theme=themeOptions.find(item=>item.id===profile.profileTheme)??themeOptions[0]!;
 return <article className={"profile-preview-card layout-"+(profile.profileLayout??"floral")} style={{"--profile-accent":accent,"--profile-paper":theme.color} as CSSProperties}>
  <div className="profile-preview-banner" style={banner?{backgroundImage:"linear-gradient(90deg,rgba(25,12,30,.08),rgba(25,12,30,.08)),url('"+banner+"')"}:undefined}>{!banner&&<span>✿ a little space of my own ✿</span>}</div>
  <div className="profile-preview-content"><div className="profile-preview-avatar">{photo?<img src={photo} alt=""/>:<UserRound size={34}/>}</div><div className="profile-preview-name"><h3>{(profile.privateFields??[]).includes("displayName") ? (profile.username||"Your username") : (profile.displayName||profile.preferredName||"Your display name")}</h3><p>@{profile.username||"yourusername"}{profile.pronouns&&!((profile.privateFields??[]).includes("pronouns"))?" · "+profile.pronouns:""}</p></div>
   {profile.bio&&!((profile.privateFields??[]).includes("bio"))&&<p className="profile-preview-bio">{profile.bio}</p>}
   {profile.introduction&&!((profile.privateFields??[]).includes("introduction"))&&<p className="profile-preview-intro">{profile.introduction}</p>}
   {tags.length>0&&!((profile.privateFields??[]).includes("interests"))&&<div className="profile-preview-tags">{tags.map(tag=><span key={tag}>{tag}</span>)}</div>}
   {profile.hobbies&&!((profile.privateFields??[]).includes("hobbies"))&&<div className="profile-preview-detail"><b>Into</b><p>{profile.hobbies}</p></div>}
   {profile.favorites&&!((profile.privateFields??[]).includes("favorites"))&&<div className="profile-preview-detail"><b>Favourite things</b><p>{profile.favorites}</p></div>}
   {profile.location&&!((profile.privateFields??[]).includes("location"))&&<small>{profile.location}</small>}
   {profile.birthday&&!((profile.privateFields??[]).includes("birthday"))&&<small>Birthday · {profile.birthday}</small>}
   {gallery.length>0&&!((profile.privateFields??[]).includes("galleryPaths"))&&profile.sharePortrait!==false&&<div className="profile-preview-gallery">{gallery.slice(0,6).map(url=><img key={url} src={url} alt="Gallery preview"/>)}</div>}<div className="profile-preview-decoration">♡　✧　♡</div>{visibility!=="public"&&<div className="profile-preview-visibility">{visibility==="connected"?"Visible to your connected person":"Private · only you can see this profile"}</div>}
  </div>
 </article>;
}
