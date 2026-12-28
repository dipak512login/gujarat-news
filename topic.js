/* Topic tracker tab: follows one developing world story for a few days.
   Shows what BBC English and other world outlets have published, and what Gujarati/Indian outlets in our feeds carry.
   Data: topic.json (made by topic_tracker.py). If the file is missing or the story has expired, the button hides itself. */
(function(){
const css=`
.tp h2{margin:4px 0 2px;font-family:var(--serif);font-size:23px}
.tp-sub{color:var(--muted);font-size:14.5px;margin:0 0 14px}
.tp-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:0 0 14px}
.tp-tile{background:var(--panel);border:1px solid var(--line);border-left:5px solid var(--tc);border-radius:14px;padding:10px 14px}
.tp-tile .k{font-size:12.5px;letter-spacing:.05em;text-transform:uppercase;color:var(--muted);font-weight:600}
.tp-tile .n{font-size:28px;font-weight:800;line-height:1.15}
.tp-note{background:var(--panel);border:1px solid var(--line);border-left:5px solid var(--gold);border-radius:8px;padding:10px 14px;margin:0 0 14px;font-size:14.5px;color:var(--muted)}
.tp-col{margin:0 0 18px}
.tp-col h3{margin:0 0 8px;font-size:17px;border-bottom:2px solid var(--tc);padding-bottom:4px}
.tp-it{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:9px 13px;margin:0 0 8px}
.tp-it a{color:inherit;text-decoration:none;font-weight:700;line-height:1.45}.tp-it a:hover{text-decoration:underline}
.tp-meta{font-size:12.5px;color:var(--muted);margin-top:2px}
.tp-meta b{color:var(--ink)}
.tp-sum{font-size:14px;color:var(--muted);margin:3px 0 0}
.tp-feeds{margin:14px 0 0;background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:12px 16px}
.tp-feeds summary{cursor:pointer;font-weight:700}.tp-feeds ul{margin:8px 0 0;padding-left:20px;font-size:14px}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
let tData=null,tLoading=false,tErr="",tGone=false;
const COLS=[["bbc","BBC English","#bb1919"],["world","Other world outlets","#1c7ed6"],["india","Indian English outlets (our feeds)","#e8590c"],["gujarati","Gujarati outlets (our feeds)","#2f9e44"]];
function ist(iso){try{return new Intl.DateTimeFormat("en-GB",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit",hour12:false,timeZone:"Asia/Kolkata"}).format(new Date(iso))+" IST";}catch(e){return "";}}
function safe(u){return /^https?:\/\//i.test(u||"")?u:"";}
function item(x){
  const c=el("div","tp-it"),a=el("a",null,x.title),u=safe(x.link);if(u){a.href=u;a.target="_blank";a.rel="noopener noreferrer";}c.append(a);
  const m=el("div","tp-meta");m.append(el("b",null,x.source||"Unknown"),document.createTextNode(" · "+ist(x.published)));c.append(m);
  if(x.summary)c.append(el("div","tp-sum",x.summary));return c;
}
function topic(){return tData&&(tData.topics||[])[0];}
function aiPrompt(t){
  const by=g=>t.items.filter(i=>i.group===g).slice(0,12).map(i=>"- "+i.source+": "+i.title).join("\n")||"(none yet)";
  return "You are a senior news editor at a Gujarati digital newsroom. Story being followed: "+t.title+". Below are only public headlines collected so far.\n\nBBC English:\n"+by("bbc")+"\n\nOther world outlets:\n"+by("world")+"\n\nIndian English outlets:\n"+by("india")+"\n\nGujarati outlets:\n"+by("gujarati")+"\n\nWrite in Gujarati. Give 4 short items: (1) what BBC English is stressing that others are not, (2) what Gujarati outlets have not covered yet, (3) one explainer angle for Gujarati readers (India, Gujarati diaspora in the US, oil or trade impact) only if the headlines support it, (4) what to verify before we publish. Use only the headlines above; never invent facts, numbers or quotes. Mark anything unconfirmed as unconfirmed.";
}
function renderT(){
  const page=$("page");page.innerHTML="";
  $("hint").textContent="A developing world story: what BBC English and other world outlets publish, and how Gujarati and Indian outlets in our feeds cover it.";
  if(tErr){page.append(el("p",null,tErr));return;}
  if(!tData){page.append(el("p",null,"Loading..."));return;}
  const t=topic();if(!t){page.append(el("p",null,"No story is being followed right now."));return;}
  const root=el("div","tp"),by={};COLS.forEach(c=>by[c[0]]=t.items.filter(i=>i.group===c[0]));
  root.append(el("h2",null,"🌎 "+(t.title_gu||t.title)),el("p","tp-sub",t.title+" · followed until "+ist(t.end)+(t.active?"":" (tracking finished, showing what was saved)")+" · updated "+ist(tData.generated)));
  const tiles=el("div","tp-tiles");COLS.forEach(c=>{const d=el("div","tp-tile");d.style.setProperty("--tc",c[2]);d.append(el("div","k",c[1]),el("div","n",String(by[c[0]].length)));tiles.append(d);});root.append(tiles);
  const bad=(t.feeds||[]).filter(f=>!f.ok);
  if(!t.items.length)root.append(el("div","tp-note","Nothing matched yet. Some outlets may not have published, or their feeds may be down. See the feed list at the bottom."));
  else if(!by.bbc.length)root.append(el("div","tp-note","BBC English has no story on this in the feeds we read so far. That can be real, or the BBC feed may be missing it. Check the BBC site before you decide."));
  if(by.bbc.length&&!by.gujarati.length)root.append(el("div","tp-note","BBC English has this, but none of our Gujarati outlets do yet: an open lane for a Gujarati version."));
  const ai=window.AIBAR&&t.items.length?AIBAR.make(()=>aiPrompt(t),"Cuba angles",{key:"tp:"+t.id,plan:true,btn:"✨ Gujarati angles and gaps",compact:true}):null;
  if(ai)root.append(ai);
  COLS.forEach(c=>{const col=el("section","tp-col");col.style.setProperty("--tc",c[2]);col.append(el("h3",null,c[1]+" ("+by[c[0]].length+")"));
    if(!by[c[0]].length)col.append(el("div","small","Nothing yet."));by[c[0]].forEach(x=>col.append(item(x)));root.append(col);});
  const d=el("details","tp-feeds");d.append(el("summary",null,"Which feeds were read"+(bad.length?" ("+bad.length+" not working)":"")));
  const ul=el("ul");(t.feeds||[]).forEach(f=>ul.append(el("li",null,f.name+": "+(f.ok?"read, "+f.matched+" matching":"could not be read"))));
  ul.append(el("li",null,"Only headlines and short summaries from public feeds are shown. A story appears when its headline or summary contains the story keywords, so very new or oddly worded stories can be missed."));
  d.append(ul);root.append(d);page.append(root);
}
const nav=document.querySelector("nav.views"),btn=document.createElement("button");
btn.className="view";btn.setAttribute("role","tab");btn.id="v-topic";btn.setAttribute("aria-selected","false");btn.textContent="🌎 Cuba tracker";btn.hidden=true;
nav.appendChild(btn);viewBtns.topic=btn;btn.onclick=()=>{state.view="topic";tData=null;render();};
fetch("topic.json?t="+Date.now(),{cache:"no-store"}).then(r=>{if(!r.ok)throw 0;return r.json();}).then(j=>{
  const t=(j.topics||[])[0];if(t){btn.hidden=false;btn.textContent="🌎 "+(t.title_gu||t.title);}
}).catch(()=>{tGone=true;});
function load(){
  if(tData||tLoading)return;tLoading=true;
  fetch("topic.json?t="+Date.now(),{cache:"no-store"}).then(r=>{if(!r.ok)throw new Error("HTTP "+r.status);return r.json();})
    .then(j=>{tData=j;tLoading=false;if(state.view==="topic")render();})
    .catch(e=>{tLoading=false;tErr="Could not load the story tracker ("+e.message+"). It appears after the next update run.";if(state.view==="topic")render();});
}
const baseRender=window.render;
window.render=function(){
  baseRender();
  if(state.view!=="topic")return;
  ["secs","controls","windows","mins","ages","types","themes","regions","cities","langs","allage","rsec","prio","boostrow","geos","sportsrow","qrow"].forEach(i=>{const e=$(i);if(e)e.hidden=true;});
  $("src").hidden=true;setNote("");$("count").textContent="";setMsg("");
  $("app").style.setProperty("--sec","#bb1919");
  load();renderT();
};
})();
