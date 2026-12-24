import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronDown, ChevronRight, Eye, LockKeyhole, Monitor, Search, Smartphone, Tablet } from "lucide-react";

const rooms = [
["overview","Studio overview","A dashboard for the entire creative suite."],
["page","Page Architect","Arrange sections, layers, layouts and responsive page composition."],
["palette","Theme Atelier","Edit semantic colours, gradients, surfaces and backgrounds."],
["themes","Theme Wardrobe","Create, compare, duplicate and organize complete themes."],
["reply-bubbles","Reply Bubble Atelier","Customize message bubbles, backgrounds, reactions and voice-player appearance."],
["type","Typography Room","Tune font pairings, scale, spacing and readability."],
["ornaments","Decoration Archive","Browse stickers, ornaments, image assets and layered decorations."],
["motion","Animation Workshop","Explore timelines, keyframes, easing, playback and motion presets."],
["content","Words & Content","Edit welcome copy, introductions, interstitials and announcements."],
["questions","Question & Reply Library","Browse question types, choices, replies, chapters and publishing states."],
["archive","Recovered Archive Importer","Review source entries, duplicate candidates, matches and import history."],
["bonus-game","Bonus Game Editor","Edit rounds, prompts, choices, scoring and reveal content."],
["chapters","Chapter Organizer","Arrange chapters, introductions, visibility and question assignments."],
["interstitials","Little Interruptions","Compose funny asides and configure when they appear."],
["respondents","Guest Book Manager","Review respondent records, answer histories and privacy actions."],
["navigation","Navigation Workshop","Arrange desktop sidebar and mobile destinations."],
["preview","Preview & Publishing","Inspect visitor views, validation results and release status."],
["history","Revision Library","Compare named snapshots and restore earlier versions."],
["media","Media & Keepsakes","Manage uploads, collections, crops, alt text and asset usage."],
["responsive","Responsive Design Lab","Preview phone, tablet, laptop and desktop layouts."],
["components","Component Library","Configure reusable cards, buttons, bubbles and form controls."],
["profile","Profile & Identity Studio","Design profile headers, banners, sections, highlights and visibility."],
["messages","Messages & Voice Studio","Customize chat presentation, attachments, reactions and voice states."],
["together","Together Space Builder","Arrange shared sections, memory spaces and access rules."],
["play","Play & Game Lab","Configure game catalogues, rules, turns, scoring and session states."],
["discover","Discover & Directory Editor","Configure public profile discovery, cards, categories and search facets."],
["privacy","Privacy & Notification Studio","Review visibility defaults, notification preferences and permissions."],
["onboarding","Onboarding & Account Flow","Preview signup, first-run profile creation and welcome steps."],
["letters","Letters & Keepsakes Editor","Arrange letters, memory notes, delivery states and reactions."],
["secrets","Secrets & Access Editor","Preview gated shared-space sections and participant permissions."],
["jar","Question Jar Editor","Organize prompts, categories, random draws and reveal states."],
["museum","Memory Museum Editor","Arrange collections, exhibits, captions and featured memories."],
["voice","Voice Message Studio","Preview recording, upload, playback and error-state presentation."],
["directory","Directory Index Editor","Arrange directory navigation, filters, categories and compact mode."],
["accessibility","Accessibility Inspector","Review contrast, focus order, labels, touch targets and reduced motion."]
] as const;
const groups = ["THE STUDIO","DESIGN ROOMS","CONTENT & REPLIES","SOCIAL APP","SITE CARE"] as const;
const groupFor=(id:string)=> id==="overview"?"THE STUDIO":["page","palette","themes","reply-bubbles","type","ornaments","motion","media","responsive","components"].includes(id)?"DESIGN ROOMS":["content","questions","archive","bonus-game","chapters","interstitials","letters","secrets","jar","museum"].includes(id)?"CONTENT & REPLIES":["profile","messages","together","play","discover","voice","directory"].includes(id)?"SOCIAL APP":"SITE CARE";
export function StudioGuestPreview({room="overview"}:{room?:string}) {
 const [active,setActive]=useState(room); const [search,setSearch]=useState(""); const [collapsed,setCollapsed]=useState(false); const [device,setDevice]=useState("desktop");
 const visible=useMemo(()=>rooms.filter(r=>!search||r[1].toLowerCase().includes(search.toLowerCase())||r[2].toLowerCase().includes(search.toLowerCase())),[search]);
 const current=rooms.find(r=>r[0]===active)??rooms[0];
 return <main className="guest-studio">
  <header className="guest-studio-top"><Link to="/" className="guest-studio-brand">♡ The Little Things Between Us</Link><span className="guest-preview-pill"><Eye size={14}/> Guest preview · read-only</span><Link to="/login" className="guest-studio-signin">Sign in</Link></header>
  <div className={`guest-studio-layout ${collapsed?"is-collapsed":""}`}>
   <aside className="guest-studio-rail">
    <div className="guest-rail-head"><div><b>Creative Studio</b><small>Explore every workroom</small></div><button onClick={()=>setCollapsed(!collapsed)} aria-label={collapsed?"Expand editor directory":"Collapse editor directory"}>{collapsed?<ChevronRight/>:<ChevronDown/>}</button></div>
    {!collapsed&&<label className="guest-room-search"><Search size={15}/><input placeholder="Find an editor…" value={search} onChange={e=>setSearch(e.target.value)}/></label>}
    {groups.map(group=>{const items=visible.filter(r=>groupFor(r[0])===group);return items.length?<section className="guest-room-group" key={group}><h3>{group}</h3>{items.map(r=><button key={r[0]} className={active===r[0]?"active":""} title={r[1]} onClick={()=>setActive(r[0])}><span>✧</span>{!collapsed&&r[1]}</button>)}</section>:null})}
    {!collapsed&&<small className="guest-room-count">{visible.length} of {rooms.length} editor rooms</small>}
   </aside>
   <section className="guest-studio-main">
    <div className="guest-room-title"><div><span>CREATIVE WORKSPACE / {groupFor(current[0])}</span><h1>{current[1]}</h1><p>{current[2]}</p></div><div className="guest-device-switch"><button onClick={()=>setDevice("desktop")} aria-label="Desktop preview" className={device==="desktop"?"selected":""}><Monitor/></button><button onClick={()=>setDevice("tablet")} aria-label="Tablet preview" className={device==="tablet"?"selected":""}><Tablet/></button><button onClick={()=>setDevice("mobile")} aria-label="Mobile preview" className={device==="mobile"?"selected":""}><Smartphone/></button></div></div>
    <div className={`guest-canvas device-${device}`}><div className="guest-canvas-toolbar"><span>✿ LIVE WORKROOM PREVIEW</span><span>DEMO CONTENT · NO CHANGES SAVED</span></div>
     <div className="guest-canvas-content"><div className="guest-demo-eyebrow">A LITTLE SPACE TO MAKE IT YOURS</div><h2>{current[1]}</h2><p>{current[2]} This is a visual walkthrough using sample content, so you can explore the intended layout before approving implementation.</p>
      <div className="guest-demo-stats"><article><b>04</b><small>Sample presets</small></article><article><b>12</b><small>Demo items</small></article><article><b>Live</b><small>Preview state</small></article></div>
      <div className="guest-demo-editor"><aside><b>Layers & sections</b>{["Main layout","Content area","Appearance","Interactions","Accessibility"].map(x=><span key={x}>◇ {x}</span>)}</aside><section><b>Canvas preview</b><div className="guest-demo-card"><span>✧ YOUR LITTLE DETAILS</span><h3>Made with care, just for you.</h3><p>Sample content shows how this editor's work will appear in the application.</p><button>Example control</button></div><div className="guest-demo-card muted"><b>More settings and preview states</b><p>Controls shown here are illustrative and cannot change live site data.</p></div></section><aside><b>Inspector</b>{["Content","Appearance","Layout","Behavior","Advanced"].map(x=><span key={x}>{x}　＋</span>)}</aside></div>
      <div className="guest-readonly-note"><LockKeyhole size={16}/> Demonstration only. No private records, publishing, or real editor mutations are accessible in this preview.</div>
     </div>
    </div>
   </section>
  </div>
 </main>;
}