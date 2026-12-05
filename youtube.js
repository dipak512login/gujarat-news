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
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);

function nfmt(n){if(n==null)return"n/a";if(n>=1e7)return(n/1e7).toFixed(1)+" Cr";if(n>=1e5)return(n/1e5).toFixed(1)+" L";if(n>=1e3)return(n/1e3).toFixed(1)+"K";return String(n);}
function ytLink(t,u){const a=el("a",null,t);a.href=u;a.target="_blank";a.rel="noopener noreferrer";return a;}
function sideCard(cls,title,hint){const c=el("section","card "+cls);c.append(el("h3",null,title));if(hint)c.append(el("div","small",hint));return c;}

function renderYouTube(d){
  const y=d.youtube;
  $("hint").textContent="The best-performing videos from Gujarati news channels in the last 3 days, and what your team could make next.";
  if(!y||!y.ok&&!(y.videos||[]).length){
    setMsg((y&&y.note)||"YouTube videos are not available yet. They appear after the next update.");
    if(y&&(y.channels||[]).length)$("page").append(channelStatus(y));
    return;
  }
  setMsg("");
  const api=y.mode==="api";
  $("count").textContent="Top "+y.videos.length+" of "+y.considered+" videos from the last "+Math.round(y.window_hours/24)+" days";
  const note=el("div","yt-note");
  if(api)note.innerHTML="<b>How the ranking works:</b> Score = likes + 5 × comments. YouTube keeps true “engaged views” private to each channel owner, so this is the best public measure of how strongly people reacted. Views per hour shows how fast a video is growing.";
  else note.innerHTML="<b>Ranked by views for now.</b> Without a YouTube API key only views are public, so likes and comments are not shown. Add the free key to rank by engagement (see the setup steps).";
  const wrap=el("div","yt"),main=el("div"),side=el("aside","side");
  main.append(note);
  if(y.note)main.append(el("div","yt-note",y.note));
  y.videos.forEach((v,n)=>{
    const c=el("article","vid");
    c.append(el("div","rk",String(n+1)));
    const b=el("div");
    const h=el("h3");h.append(ytLink(v.title,v.url));b.append(h);
    b.append(el("div","by",v.channel+" · "+ago(v.published)));
    const st=el("div","stats");
    if(api){const s1=el("span");s1.innerHTML="<b>"+nfmt(v.score)+"</b> engagement";st.append(s1);}
    const s2=el("span");s2.innerHTML="<b>"+nfmt(v.views)+"</b> views";st.append(s2);
    if(api){const s3=el("span");s3.innerHTML="<b>"+nfmt(v.likes)+"</b> likes";st.append(s3);const s4=el("span");s4.innerHTML="<b>"+nfmt(v.comments)+"</b> comments";st.append(s4);}
    const s5=el("span");s5.innerHTML="<b>"+nfmt(v.per_hour)+"</b> views/hour";st.append(s5);
    b.append(st);
    const tg=el("div","tags");
    if(v.short)tg.append(el("span","tag short","Short"));
    (v.priority||[]).forEach(p=>tg.append(el("span","badge prio","★ "+p)));
    (v.topics||[]).forEach(t=>tg.append(el("span","tag",t)));
    if(tg.children.length)b.append(tg);
    c.append(b);main.append(c);
  });
  main.append(channelStatus(y));
  const ins=y.insights||{};
  const h1=sideCard("","What viewers are watching","Topics in the last "+(ins.window_hours||48)+" hours, by total "+(api?"engagement":"views")+".");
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
  const g=sideCard("gap","News with no video yet","Stories from trusted outlets that no channel above has covered. A title in a different script can be missed, so check before you commit.");
  if((ins.gaps||[]).length){const ul=el("ul");ins.gaps.forEach(x=>{const li=el("li");if((x.priority||[]).length)li.append(el("span","badge prio","★ "+x.priority[0])," ");li.append(ytLink(x.title,x.link));li.append(el("div","small",x.outlets+" outlet"+(x.outlets>1?"s":"")+" · "+ago(x.latest)));ul.append(li);});g.append(ul);}
  else g.append(el("p","small","Every big story already has a video."));
  side.append(g);
  const f=ins.format||{};
  if(f.n_short||f.n_long){
    const c=sideCard("","Format and timing");const ul=el("ul");
    if(f.avg_short!=null&&f.avg_long!=null){const li=el("li");li.textContent="Average "+(api?"engagement":"views")+": Shorts "+nfmt(f.avg_short)+" ("+f.n_short+") vs long videos "+nfmt(f.avg_long)+" ("+f.n_long+"). "+f.short_share_top10+" of the top 10 are Shorts.";ul.append(li);}
    if((f.best_hours||[]).length){const li=el("li");li.textContent="Most top videos were published around "+f.best_hours.map(h=>{const t=h%12||12;return t+(h<12?" am":" pm");}).join(", ")+" IST.";ul.append(li);}
    c.append(ul);side.append(c);
  }
  const ideas=(ins.ideas_ai||[]).length?ins.ideas_ai:ins.ideas_auto||[];
  const ic=sideCard("ideas","Video ideas for the team",(ins.ideas_ai||[]).length?"Suggested by AI from the data above. Check the facts before you shoot.":"Picked automatically from the data above.");
  if(ideas.length){const ul=el("ul");ideas.forEach(i=>{const li=el("li");li.append(el("b",null,i.title));if(i.format)li.append(el("span","small"," · "+i.format));li.append(el("div","small",i.why));ul.append(li);});ic.append(ul);}
  else ic.append(el("p","small","No ideas yet."));
  side.append(ic);
  wrap.append(main,side);$("page").append(wrap);
}
function channelStatus(y){
  const box=el("div","chst");
  (y.channels||[]).forEach(c=>{const s=el("span",c.ok?"":"bad",c.ok?c.name+" ("+c.count+")":c.name+": "+c.error);box.append(s);});
  return box;
}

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
