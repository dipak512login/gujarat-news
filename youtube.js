/* YouTube tab for Gujarat News Live. Loaded by index.html; it adds its own button and screen. */
(function(){
const css=`
.yt{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(280px,1fr);gap:20px;align-items:start}
@media (max-width:860px){.yt{grid-template-columns:1fr}}
.yt-note{background:var(--panel);border:1px solid var(--line);border-left:5px solid var(--gold);border-radius:6px;padding:10px 14px;margin:0 0 14px;font-size:15px;color:var(--muted)}
.yt-note b{color:var(--ink)}
.vid{display:grid;grid-template-columns:44px minmax(0,1fr);gap:10px;background:var(--panel);border:1px solid var(--line);border-left:5px solid #c4302b;border-radius:6px;padding:11px 14px;margin-bottom:10px}
.vid .rk{font-family:"Playfair Display",Georgia,serif;font-weight:800;font-size:30px;color:#c4302b;line-height:1}
.vid h3{margin:0 0 4px;font-family:var(--serif);font-size:19px;line-height:1.3}
.vid h3 a{text-decoration:none}.vid h3 a:hover{text-decoration:underline}
.vid .by{color:var(--muted);font-size:14px;margin-bottom:6px}
.stats{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:14.5px}
.stats b{font-weight:700}
.tags{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px}
.tag{border:1px solid var(--line);border-radius:999px;padding:0 9px;font-size:12.5px;color:var(--muted)}
.tag.short{background:#c4302b;color:#fff;border-color:#c4302b}
.side{position:sticky;top:8px;display:flex;flex-direction:column;gap:12px}
@media (max-width:860px){.side{position:static}}
.card{background:var(--panel);border:1px solid var(--line);border-top:5px solid var(--c-ang);border-radius:6px;padding:12px 16px 14px}
.card h3{margin:0 0 8px;font-family:var(--serif);font-size:19px}
.card ul{list-style:none;margin:0;padding:0}
.card li{padding:6px 0;border-bottom:1px solid var(--line);font-size:15px}
.card li:last-child{border-bottom:0}
.card .small,.small{color:var(--muted);font-size:13.5px}
.card a{text-decoration:none}.card a:hover{text-decoration:underline}
.card.gap{border-top-color:var(--gold)}.card.ideas{border-top-color:var(--c-biz)}
.chst{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:13.5px;color:var(--muted);margin-top:10px}
.chst .bad{color:var(--c-crime)}

.secs[hidden]{display:none}
.vid{grid-template-columns:34px 128px minmax(0,1fr)}
.vid .th{width:128px;height:72px;object-fit:cover;border-radius:4px;background:#ddd;display:block}
.vid .th.none{visibility:hidden}
.vid .rk{font-size:26px}
@media (max-width:560px){.vid{grid-template-columns:28px 96px minmax(0,1fr)}.vid .th{width:96px;height:54px}}
.toggle{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}
.toggle button{font:inherit;font-size:15px;padding:5px 16px;border:1px solid var(--line);border-radius:999px;background:var(--panel);cursor:pointer;color:var(--ink)}
.toggle button[aria-pressed="true"]{background:#c4302b;color:#fff;border-color:#c4302b}
.idea-bar{margin-top:8px;border:1px dashed var(--gold);border-radius:6px;padding:7px 11px;font-size:14.5px;background:var(--panel)}
.idea-bar b{color:var(--ink)}.idea-bar .small{display:block}
.card.learn{border-top-color:#c4302b}
.mini{display:grid;grid-template-columns:64px minmax(0,1fr);gap:8px;align-items:start}
.mini img{width:64px;height:36px;object-fit:cover;border-radius:3px;background:#ddd}
.lab{display:inline-block;border:1px solid var(--line);border-radius:999px;padding:0 8px;font-size:12px;color:var(--muted);margin:2px 4px 0 0}

`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);

let ytKind="videos",ytWin=24,ytSort="score";
const YT_WINS=[[6,"Last 6 hours"],[24,"Last 24 hours"],[48,"Last 2 days"],[72,"Last 3 days"]];
function nfmt(n){if(n==null)return"n/a";if(n>=1e7)return(n/1e7).toFixed(1)+" Cr";if(n>=1e5)return(n/1e5).toFixed(1)+" L";if(n>=1e3)return(n/1e3).toFixed(1)+"K";return String(n);}
function ytLink(t,u){const a=el("a",null,t);a.href=u;a.target="_blank";a.rel="noopener noreferrer";return a;}
function sideCard(cls,title,hint){const c=el("section","card "+cls);c.append(el("h3",null,title));if(hint)c.append(el("div","small",hint));return c;}
function thumb(v,cls){const i=document.createElement("img");i.className=cls;i.loading="lazy";i.alt="";i.src=v.thumb||("https://i.ytimg.com/vi/"+v.id+"/mqdefault.jpg");i.onerror=()=>i.classList.add("none");return i;}
function labels(arr){const s=el("div");(arr||[]).forEach(l=>s.append(el("span","lab",l)));return s;}

function videoCard(v,n,api){
  const c=el("article","vid");
  c.append(el("div","rk",String(n+1)));
  const a=document.createElement("a");a.href=v.url;a.target="_blank";a.rel="noopener noreferrer";a.append(thumb(v,"th"));c.append(a);
  const b=el("div");
  const h=el("h3");h.append(ytLink(v.title,v.url));b.append(h);
  b.append(el("div","by",v.channel+" · "+ago(v.published)));
  const s=el("div","stats");
  if(api){const s1=el("span");s1.innerHTML="<b>"+nfmt(v.score)+"</b> engagement";s.append(s1);}
  const s2=el("span");s2.innerHTML="<b>"+nfmt(v.views)+"</b> views";s.append(s2);
  if(api){const s3=el("span");s3.innerHTML="<b>"+nfmt(v.likes)+"</b> likes";s.append(s3);const s4=el("span");s4.innerHTML="<b>"+nfmt(v.comments)+"</b> comments";s.append(s4);}
  const s5=el("span");s5.innerHTML="<b>"+nfmt(v.per_hour)+"</b> views/hour";s.append(s5);
  b.append(s);
  const tg=el("div","tags");
  (v.priority||[]).forEach(p=>tg.append(el("span","badge prio","★ "+p)));
  (v.topics||[]).forEach(t=>tg.append(el("span","tag",t)));
  if(tg.children.length)b.append(tg);
  c.append(b);return c;
}

function renderYouTube(d){
  const y=d.youtube;
  $("hint").textContent="The best-performing videos and Shorts from Gujarati news channels, and explainer videos your team could make next.";
  if(!y||!y.ok&&!(y.videos||[]).length&&!(y.shorts||[]).length){
    setMsg((y&&y.note)||"YouTube videos are not available yet. They appear after the next update.");
    if(y&&(y.channels||[]).length)$("page").append(channelStatus(y));
    return;
  }
  setMsg("");
  const api=y.mode==="api";
  const all=(ytKind==="shorts"?(y.shorts||[]):(y.videos||[])).filter(v=>Date.now()-new Date(v.published).getTime()<=ytWin*3600000);
  all.sort((a,b)=>ytSort==="fast"?(b.per_hour-a.per_hour):((b.score-a.score)||(b.views-a.views)));
  const list=[],per={};
  all.forEach(v=>{if(list.length<10&&(per[v.channel]||0)<4){per[v.channel]=(per[v.channel]||0)+1;list.push(v);}});
  $("count").textContent="Top "+list.length+(ytKind==="shorts"?" Shorts":" videos")+" · "+(YT_WINS.find(w=>w[0]===ytWin)||[0,""])[1].toLowerCase()+" · updated "+ago(y.updated);
  const note=el("div","yt-note");
  if(api)note.innerHTML="<b>How the ranking works:</b> Score = likes + 5 × comments. YouTube keeps true “engaged views” private to each channel owner, so this is the best public measure of how strongly people reacted. Views per hour shows how fast a video is growing.";
  else note.innerHTML="<b>Ranked by views for now.</b> Without a YouTube API key only views are public, so likes and comments are not shown.";
  const wrap=el("div","yt"),main=el("div"),side=el("aside","side");
  const tg=el("div","toggle");
  [["videos","Top 10 videos"],["shorts","Top 10 Shorts"]].forEach(([k,t])=>{const b=el("button",null,t);b.type="button";b.setAttribute("aria-pressed",String(ytKind===k));b.onclick=()=>{ytKind=k;render();};tg.append(b);});
  const fl=el("div","toggle");
  YT_WINS.forEach(([h,t])=>{const b=el("button",null,t);b.type="button";b.setAttribute("aria-pressed",String(ytWin===h));b.onclick=()=>{ytWin=h;render();};fl.append(b);});
  [["score",api?"Most engaged":"Most viewed"],["fast","Fastest growing"]].forEach(([k,t])=>{const b=el("button",null,t);b.type="button";b.setAttribute("aria-pressed",String(ytSort===k));b.onclick=()=>{ytSort=k;render();};fl.append(b);});
  main.append(tg,fl,note);
  if(y.note)main.append(el("div","yt-note",y.note));
  if(!list.length)main.append(el("div","yt-note","No "+(ytKind==="shorts"?"Shorts":"videos")+" found in this time window. Try a longer window above."));
  list.forEach((v,n)=>main.append(videoCard(v,n,api)));
  main.append(channelStatus(y));
  const ins=y.insights||{};

  const ideas=ins.ideas||[];
  const ic=sideCard("ideas","Explainer video ideas","Built from big news, Google Trends and what other channels are doing. Check the facts before you shoot.");
  if(ideas.length){const ul=el("ul");ideas.forEach(i=>{
    const li=el("li");if((i.priority||[]).length)li.append(el("span","badge prio","★ "+i.priority[0])," ");
    li.append(ytLink(i.title,i.link));if(i.format)li.append(el("span","small"," · "+i.format));
    li.append(labels(i.labels),el("div","small",i.why));
    if(i.ref){const m=el("div","mini");m.append(thumb(i.ref,""));const t=el("div","small");t.append("Seen on "+i.ref.channel+": ",ytLink(i.ref.title,i.ref.url));m.append(t);li.append(m);}
    ul.append(li);});ic.append(ul);}
  else ic.append(el("p","small","No ideas yet. They appear when big stories or trends are found."));
  side.append(ic);

  if((ins.learn||[]).length){
    const c=sideCard("learn","Working well on other channels","Recent videos from trusted national channels (Hindi and English). Use them for ideas, not to copy.");const ul=el("ul");
    ins.learn.forEach(v=>{const li=el("li");const m=el("div","mini");m.append(thumb(v,""));const t=el("div");t.append(ytLink(v.title,v.url),el("div","small",v.channel+" · "+nfmt(v.views)+" views"));m.append(t);li.append(m);ul.append(li);});
    c.append(ul);side.append(c);
  }
  const h1=sideCard("","What viewers are watching","Topics in the last "+(ins.window_hours||48)+" hours on Gujarati channels, by total "+(api?"engagement":"views")+".");
  if((ins.topics||[]).length){const ul=el("ul");ins.topics.forEach(t=>{const li=el("li");li.append(el("b",null,t.topic)," ",el("span","small","· "+t.videos+" video"+(t.videos>1?"s":"")+" · "+nfmt(t.score)));li.append(el("br"),ytLink(t.example.title,t.example.url),el("span","small"," · "+t.example.channel));ul.append(li);});h1.append(ul);}
  else h1.append(el("p","small","Not enough videos to find a pattern yet."));
  side.append(h1);
  if((ins.priority||[]).length){
    const c=sideCard("","Priority topics on YouTube");const ul=el("ul");
    ins.priority.forEach(p=>{const li=el("li");li.append(el("b",null,"★ "+p.topic)," ");
      if(p.videos){li.append(el("span","small","· "+p.videos+" video"+(p.videos>1?"s":"")+" on "+p.channels.length+" channel"+(p.channels.length>1?"s":"")+" · "+nfmt(p.views)+" views"));li.append(el("br"),ytLink(p.best.title,p.best.url),el("span","small"," · "+p.best.channel));}
      else li.append(el("span","small","· no video yet. Open for us."));ul.append(li);});
    c.append(ul);side.append(c);
  }
  if((ins.hot||[]).length){
    const c=sideCard("","Everyone is covering this","Same story on two or more channels. Find a new angle, not a copy.");const ul=el("ul");
    ins.hot.forEach(h=>{const li=el("li");li.append(ytLink(h.title,h.url));li.append(el("div","small",h.channels.join(", ")+" · "+nfmt(h.views)+" views"));ul.append(li);});
    c.append(ul);side.append(c);
  }
  const f=ins.format||{};
  if(f.n_short||f.n_long){
    const c=sideCard("","Format and timing");const ul=el("ul");
    if(f.avg_short!=null&&f.avg_long!=null){const li=el("li");li.textContent="Average "+(api?"engagement":"views")+": Shorts "+nfmt(f.avg_short)+" ("+f.n_short+") vs long videos "+nfmt(f.avg_long)+" ("+f.n_long+").";ul.append(li);}
    if((f.best_hours||[]).length){const li=el("li");li.textContent="Most top videos were published around "+f.best_hours.map(h=>{const t=h%12||12;return t+(h<12?" am":" pm");}).join(", ")+" IST.";ul.append(li);}
    c.append(ul);side.append(c);
  }
  wrap.append(main,side);$("page").append(wrap);
}
function channelStatus(y){
  const box=el("div","chst");
  (y.channels||[]).forEach(c=>{const s=el("span",c.ok?"":"bad",c.ok?c.name+" ("+c.count+")":c.name+": "+c.error);box.append(s);});
  return box;
}

/* ---- explainer idea bar under a news story ---- */
const baseStory=window.story;
window.story=function(r,cfg,extra){
  const a=baseStory(r,cfg,extra);
  try{
    const y=state.data&&state.data.youtube,m=(y&&y.news_ideas)||[];
    const idea=m.find(x=>x.title===r.c.title);
    if(idea){const bar=el("div","idea-bar");bar.append(el("b",null,"🎬 Explainer idea: "),idea.text);bar.append(labels(idea.labels),el("span","small",idea.why));a.append(bar);}
  }catch(e){}
  return a;
};

/* ---- capsule stories: why it matters, what to watch, explainer idea ---- */
const baseCap=window.capStory;
window.capStory=function(st,n,lead,color){
  const a=baseCap(st,n,lead,color);
  try{
    if(st.why||st.watch){const b=el("div","idea-bar");if(st.why){b.append(el("b",null,"Why it matters: "),st.why);}if(st.watch){const w=el("span","small");w.append(el("b",null,"Watch next: "),st.watch);b.append(w);}a.append(b);}
    if(st.idea){const b=el("div","idea-bar");b.append(el("b",null,"🎬 Explainer idea: "),st.idea.text);b.append(labels(st.idea.labels),el("span","small",st.idea.why));a.append(b);}
  }catch(e){}
  return a;
};

/* ---- the explainer panel stays closed once you close it ---- */
const basePanel=window.explainerPanel;
window.explainerPanel=function(e){
  const box=basePanel(e),key="gn.expl."+e.topic;
  let saved=null;try{saved=localStorage.getItem(key);}catch(x){}
  box.open=saved!=="0";
  setTimeout(()=>box.addEventListener("toggle",()=>{try{localStorage.setItem(key,box.open?"1":"0");}catch(x){}}),0);
  return box;
};

const nav=document.querySelector("nav.views"),btn=document.createElement("button");
btn.className="view";btn.setAttribute("role","tab");btn.id="v-youtube";btn.setAttribute("aria-selected","false");btn.textContent="YouTube";
const allBtn=document.getElementById("v-all");nav.insertBefore(btn,allBtn);
viewBtns.youtube=btn;btn.onclick=()=>{state.view="youtube";render();};
const baseRender=window.render;
window.render=function(){
  baseRender();
  const d=state.data;
  if(state.view!=="youtube"||!d)return;
  ["secs","controls","windows","mins","ages","types","themes","regions","cities","langs","allage","rsec","prio","boostrow","geos","sportsrow","qrow"].forEach(i=>{const e=$(i);if(e)e.hidden=true;});
  $("src").hidden=true;$("page").innerHTML="";setNote("");$("count").textContent="";setMsg("");
  $("app").style.setProperty("--sec","#c4302b");
  renderYouTube(d);
};
})();
