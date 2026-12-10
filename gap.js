/* Competitor gap tab: for each big story, who has covered it, and have we? */
(function(){
const css=`
.gp a{color:inherit;text-decoration:none}.gp a:hover{text-decoration:underline}
.gp h2{margin:4px 0 2px;font-family:var(--serif);font-size:23px}
.gp-sub{color:var(--muted);font-size:14.5px;margin:0 0 14px}
.gp-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin:0 0 14px}
.gp-tile{background:var(--panel);border:1px solid var(--line);border-left:5px solid var(--tc);border-radius:14px;padding:11px 14px;cursor:pointer;text-align:left;font:inherit;color:var(--ink)}
.gp-tile[aria-pressed="true"]{outline:2px solid var(--tc)}
.gp-tile .k{font-size:12.5px;letter-spacing:.05em;text-transform:uppercase;color:var(--muted);font-weight:600}
.gp-tile .n{font-size:30px;font-weight:800;line-height:1.15}
.gp-tile .s{font-size:13px;color:var(--muted)}
.gp-card{background:var(--panel);border:1px solid var(--line);border-left:6px solid var(--sc);border-radius:14px;padding:13px 16px 14px;margin-bottom:12px}
.gp-head{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:4px}
.gp-badge{font-size:12.5px;font-weight:700;color:#fff;background:var(--sc);border-radius:999px;padding:1px 11px}
.gp-card h3{margin:2px 0 4px;font-family:var(--serif);font-size:19px;line-height:1.3}
.gp-act{font-size:15px;margin:4px 0 8px}.gp-act b{color:var(--ink)}
.gp-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:5px 0}
.gp-row .lb{font-size:12.5px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;min-width:78px}
.gp-chip{font-size:13px;border:1px solid var(--line);border-radius:999px;padding:1px 10px;background:var(--panel)}
.gp-chip.us{background:#e6f4ea;border-color:#2f9e44;color:#1b6b30;font-weight:700}
.gp-chip.yt{border-color:#e5262b;color:#a31a1e}
.gp-note{background:var(--panel);border:1px solid var(--line);border-left:5px solid var(--gold);border-radius:8px;padding:10px 14px;margin:0 0 14px;font-size:14.5px;color:var(--muted)}
.gp-how{margin:16px 0 0;background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:12px 16px}
.gp-how summary{cursor:pointer;font-weight:700}.gp-how ul{margin:8px 0 0;padding-left:20px;font-size:14.5px}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
let gData=null,gLoading=false,gErr="",gFilter="gap";
const ST={gap:["Missing on our site","#c4302b"],lead:["We were first","#2f9e44"],covered:["We have it","#1c7ed6"],unknown:["Can't tell","#888"]};
function mins(m){if(m==null)return"";const a=Math.abs(m);return a<60?a+" min":(a/60).toFixed(a>=600?0:1)+" hr";}
function action(r){
  const a=el("div","gp-act"),f=r.first,t=ago(f.published);
  if(r.status==="gap"){
    a.append(el("b",null,"Not on our site yet. "),r.n+" outlets have it; "+f.source+" was first, "+t+".");
    if(r.no_video)a.append(" ",el("b",null,"No Gujarati YouTube video either: a double gap."));
    else a.append(" Gujarati videos exist, so add a different angle.");
    if(r.english_only)a.append(" Only English coverage so far, so a Gujarati version may be an open lane.");
  }else if(r.status==="lead"){
    a.append(el("b",null,"We were first. "),"Our story went up "+(r.lag_min<0?mins(r.lag_min)+" before":"with")+" the first other outlet.");
    if(r.no_video)a.append(" ",el("b",null,"Next: no Gujarati video yet. Make one."));
  }else if(r.status==="covered"){
    a.append(el("b",null,"We have it, "+mins(r.lag_min)+" after "+f.source+". "));
    if(r.no_video)a.append(el("b",null,"No Gujarati video yet. Make one."));
  }else a.append("We could not read our own site feed, so we can't tell if we covered this.");
  return a;
}
function card(r){
  const [lab,colr]=ST[r.status]||ST.unknown,c=el("article","gp-card");c.style.setProperty("--sc",colr);
  const h=el("div","gp-head");h.append(el("span","gp-badge",lab),el("span","small",(r.section==="gujarat"?"Gujarat":"National")+" · "+(r.lang==="gu"?"Gujarati":"English")+" · "+r.n+" outlets · latest "+ago(r.latest)));
  (r.priority||[]).forEach(p=>h.append(el("span","gp-chip","★ "+p)));c.append(h);
  const t=el("h3"),a=el("a",null,r.title);a.href=r.link;a.target="_blank";a.rel="noopener noreferrer";t.append(a);c.append(t,action(r));
  const o=el("div","gp-row");o.append(el("span","lb","Outlets"));
  r.outlets.forEach(x=>{const k=el("a","gp-chip",x.source+" · "+ago(x.published));k.href=x.link;k.target="_blank";k.rel="noopener noreferrer";o.append(k);});c.append(o);
  if(r.ours.length){const u=el("div","gp-row");u.append(el("span","lb","Ours"));r.ours.forEach(x=>{const k=el("a","gp-chip us","✓ "+x.title.slice(0,70));k.href=x.link;k.target="_blank";k.rel="noopener noreferrer";u.append(k);});c.append(u);}
  const y=el("div","gp-row");y.append(el("span","lb","YouTube"));
  if(r.videos.length)r.videos.forEach(v=>{const k=el("a","gp-chip yt",v.channel+" · "+nf(v.views)+" views");k.href=v.url;k.target="_blank";k.rel="noopener noreferrer";y.append(k);});
  else y.append(el("span","small","No Gujarati channel video found yet"));
  c.append(y);return c;
}
function nf(n){if(n>=1e5)return(n/1e5).toFixed(1)+" L";if(n>=1e3)return(n/1e3).toFixed(1)+"K";return String(n);}
function renderGap(){
  const page=$("page");page.innerHTML="";
  $("hint").textContent="Which big stories others have covered that we haven't, and where nobody has made a Gujarati video yet.";
  if(gErr){page.append(el("p",null,gErr));return;}
  if(!gData){page.append(el("p",null,"Loading..."));return;}
  const root=el("div","gp"),s=gData.summary||{};
  root.append(el("h2",null,"Competitor gap"),el("p","gp-sub","Stories from the last 24 hours that two or more outlets are running, checked against our own site and Gujarati news channels on YouTube."));
  if(gData.note)root.append(el("div","gp-note",gData.note+" Until this works, \"missing on our site\" cannot be trusted."));
  const tiles=el("div","gp-tiles");
  [["gap","Missing on our site",s.gap,"Others have it, we don't"],["video","No Gujarati video",s.no_video,"No channel has made one"],["lead","We were first",s.lead,"Stories where we led"],["covered","We have it",s.covered,s.avg_lag_min!=null?"Average "+mins(s.avg_lag_min)+" behind first":"Already on our site"]].forEach(([k,t,n,sub])=>{
    const b=el("button","gp-tile");b.type="button";b.style.setProperty("--tc",k==="video"?"#e5262b":(ST[k]||ST.gap)[1]);b.setAttribute("aria-pressed",String(gFilter===k));
    b.append(el("div","k",t),el("div","n",String(n??0)),el("div","s",sub));b.onclick=()=>{gFilter=gFilter===k?"all":k;render();};tiles.append(b);});
  root.append(tiles);
  let rows=gData.rows||[];
  if(gFilter==="video")rows=rows.filter(r=>r.no_video);else if(gFilter!=="all")rows=rows.filter(r=>r.status===gFilter);
  if(!rows.length)root.append(el("div","gp-note","Nothing in this group right now."));
  rows.forEach(r=>root.append(card(r)));
  const d=el("details","gp-how");d.append(el("summary",null,"How this works and how far to trust it"));
  const ul=el("ul");["Stories come from the same news feeds as Top News. Only stories with 2 or more outlets, or a priority topic, in the last 24 hours are listed.",
    "\"We\" means articles in our own site feed. A story counts as ours when its headline shares key words with the story.",
    "Matching is by headline words. A story written in Gujarati and the same story in English are separate here, so an English-only story may already exist on our site in Gujarati. Check before you commission.",
    "YouTube shows only the Gujarati news channels we track, in the last 3 days.",
    "Order: more outlets, missing on our site, no video, priority topic and freshness push a story up."].forEach(t=>ul.append(el("li",null,t)));d.append(ul);root.append(d);
  page.append(root);
}
function loadG(){
  if(gData||gLoading)return;gLoading=true;
  fetch("gap.json?t="+Date.now(),{cache:"no-store"}).then(r=>{if(!r.ok)throw new Error("HTTP "+r.status);return r.json();})
    .then(j=>{gData=j;gLoading=false;if(state.view==="gap")render();})
    .catch(e=>{gLoading=false;gErr="Could not load the gap list ("+e.message+"). It appears after the next update run.";if(state.view==="gap")render();});
}
const nav=document.querySelector("nav.views"),btn=document.createElement("button");
btn.className="view";btn.setAttribute("role","tab");btn.id="v-gap";btn.setAttribute("aria-selected","false");btn.textContent="Competitor gap";
nav.insertBefore(btn,document.getElementById("v-all"));
viewBtns.gap=btn;btn.onclick=()=>{state.view="gap";gData=null;render();};
const baseRender=window.render;
window.render=function(){
  baseRender();
  if(state.view!=="gap")return;
  ["secs","controls","windows","mins","ages","types","themes","regions","cities","langs","allage","rsec","prio","boostrow","geos","sportsrow","qrow"].forEach(i=>{const e=$(i);if(e)e.hidden=true;});
  $("src").hidden=true;setNote("");$("count").textContent="";setMsg("");
  $("app").style.setProperty("--sec","#e5262b");
  loadG();renderGap();
};
})();
