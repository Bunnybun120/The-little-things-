import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { BookHeart, ChevronLeft, ChevronRight, Compass, Gamepad2, Heart, LayoutDashboard, Mail, MessageCircle, Palette, Search, Sparkles, Users, UserRound, WandSparkles } from "lucide-react";

const areas = [
 {group:"START HERE",items:[["overview","The whole little world","Explore the redesigned visitor experience.",LayoutDashboard,"/preview"],["directory","Feature directory","Browse every visitor feature by collection.",Compass,"/features"],["discover","Discover people","Public profiles and community discovery.",Users,"/people"]]},
 {group:"CONVERSATIONS",items:[["romantic","Romantic conversations","The romantic question-and-reply experience.",Heart,"/romantic"],["friendship","Friendship conversations","Get to know one another as friends.",MessageCircle,"/friendship"],["messages","Messages & DMs","Explore the inbox, conversations, attachments and voice messages.",Mail,"/messages-preview"]]},
 {group:"TOGETHER",items:[["shared","Our shared space","Keepsakes, letters, secrets and shared memories.",BookHeart,"/keeps"],["games","Play together","Games, question jar and bonus rounds.",Gamepad2,"/play"],["jar","Question jar","A prompt whenever you need one.",Sparkles,"/jar"],["bonus","Bonus game","Explore the extended game collection.",Gamepad2,"/bonus-game"]]},
 {group:"MAKE IT YOURS",items:[["profile","Public profile example","See how a public profile is presented.",UserRound,"/preview"],["customize","Themes and customization","Explore theme and customization concepts.",Palette,"/preview"]]},
 {group:"CREATIVE STUDIO",items:[["studio","Studio overview","A preview of the owner creative workspace.",WandSparkles,"/studio?preview=true"],["rooms","All editor rooms","Explore every planned editor workroom.",LayoutDashboard,"/studio?preview=true"]]}
] as const;

export const Route = createFileRoute("/showcase" as never)({head:()=>({meta:[{title:"Explore the redesign · The Little Things Between Us"},{name:"description",content:"Explore the complete visitor experience and Creative Studio previews without signing in."},{name:"robots",content:"noindex"}]}),component:Showcase});
function Showcase(){
 const [collapsed,setCollapsed]=useState(false); const [query,setQuery]=useState("");
 const visible=useMemo(()=>areas.map(g=>({...g,items:g.items.filter(x=>!query||x[1].toLowerCase().includes(query.toLowerCase())||x[2].toLowerCase().includes(query.toLowerCase()))})).filter(g=>g.items.length),[query]);
 return <main className={`showcase ${collapsed?"showcase-collapsed":""}`}>
  <header className="showcase-top"><Link to="/" className="showcase-brand">♡ The Little Things Between Us</Link><span className="showcase-label">COMPLETE GUEST TOUR · NO SIGN-IN</span><Link to="/login" className="showcase-signin">Sign in</Link></header>
  <div className="showcase-layout">
   <aside className="showcase-sidebar">
    <div className="showcase-side-title"><div><b>Explore the app</b><small>Visitor spaces & editor rooms</small></div><button onClick={()=>setCollapsed(v=>!v)} aria-label={collapsed?"Expand directory":"Collapse directory"}>{collapsed?<ChevronRight/>:<ChevronLeft/>}</button></div>
    {!collapsed&&<label className="showcase-search"><Search size={15}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find a space…"/></label>}
    {visible.map(group=><section className="showcase-group" key={group.group}><h2>{group.group}</h2>{group.items.map(([id,title,desc,Icon,to])=><Link key={id} to={to.split("?")[0] as any} search={to.includes("?")?{preview:true,room:"overview"} as any:undefined} className="showcase-nav-item" title={title}><Icon size={17}/>{!collapsed&&<span>{title}</span>}</Link>)}</section>)}
    {!collapsed&&<p className="showcase-side-note">Sample content only. Private account data is never shown here.</p>}
   </aside>
   <section className="showcase-main">
    <div className="showcase-hero"><span>✧ YOUR INVITATION TO EXPLORE ✧</span><h1>Take a look around.</h1><p>Every visitor space, every shared experience, and every Creative Studio workroom should be visible before you decide whether this is your place.</p><div className="showcase-chips"><span>♡ No account needed</span><span>✧ Sample data</span><span>▣ Phone · iPad · Desktop</span></div></div>
    <div className="showcase-section-heading"><div><span>THE DIRECTORY</span><h2>Choose where to wander</h2></div><span>{areas.reduce((n,g)=>n+g.items.length,0)} destinations</span></div>
    {visible.map(group=><section className="showcase-card-group" key={group.group}><h3>{group.group}</h3><div className="showcase-card-grid">{group.items.map(([id,title,desc,Icon,to])=><Link key={id} to={to.split("?")[0] as any} search={to.includes("?")?{preview:true,room:"overview"} as any:undefined} className="showcase-destination"><span className="showcase-destination-icon"><Icon size={20}/></span><b>{title}</b><p>{desc}</p><span className="showcase-open">Explore space ↗</span></Link>)}</div></section>)}
    <footer className="showcase-footer"><WandSparkles size={17}/> The Creative Studio previews are demonstrations; visitor features may include interactive sample experiences. Nothing here changes live account data.</footer>
   </section>
  </div>
 </main>
}