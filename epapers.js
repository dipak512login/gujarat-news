/* E-paper tab: one-click links to today's print editions, with a "checked today" tick for the desk. */
(function(){
const css=`
.ep-top{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 14px;margin:0 0 4px}
.ep-top h2{margin:0;font-family:var(--serif);font-size:23px}
.ep-sub{color:var(--muted);font-size:14.5px;margin:0 0 14px}
.ep-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:14px}
.ep-card{background:var(--panel);border:1px solid var(--line);border-top:5px solid var(--ec,#888);border-radius:14px;padding:14px 16px;display:flex;flex-direction:column;gap:6px}
.ep-card h3{margin:0;font-family:var(--serif);font-size:20px}
.ep-lang{font-size:12.5px;font-weight:700;color:#fff;background:var(--ec,#888);border-radius:999px;padding:1px 10px;align-self:flex-start}
.ep-note{color:var(--muted);font-size:14px;flex:1}
.ep-go{display:inline-block;text-align:center;text-decoration:none;font-weight:700;font-size:15px;color:#fff;background:var(--ec,#888);border-radius:999px;padding:8px 16px}
.ep-go:hover{filter:brightness(1.1)}
.ep-chk{display:flex;align-items:center;gap:8px;font-size:14px;color:var(--muted);cursor:pointer}
.ep-chk input{width:18px;height:18px}
.ep-card.done{opacity:.65}
.ep-bar{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 12px}
.ep-chipb{font:inherit;font-size:15px;font-weight:600;padding:7px 16px;border:2px solid var(--ec);border-radius:999px;background:var(--panel);color:var(--ink);cursor:pointer}
.ep-chipb[aria-pressed="true"]{background:var(--ec);color:#fff}
.ep-act{display:flex;flex-wrap:wrap;align-items:center;gap:14px;margin:0 0 12px}
.ep-frame{width:100%;height:78vh;border:1px solid var(--line);border-radius:12px;background:#fff}
.ep-tip{background:var(--panel);border:1px solid var(--line);border-left:5px solid var(--gold);border-radius:8px;padding:9px 14px;margin:16px 0 0;font-size:14.5px;color:var(--muted)}
.ep-tip b{color:var(--ink)}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
let epData=null,epLoading=false,epErr="",epSel=null;
const COL={Gujarati:"#e8590c",English:"#1c7ed6"};
const isMobile=()=>window.matchMedia("(max-width:760px)").matches;
function todayKey(){return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata"}).format(new Date());}
function getDone(){try{const j=JSON.parse(localStorage.getItem("gn.ep.done")||"{}");return j.d===todayKey()?j.l:[];}catch(e){return[];}}
function setDone(l){try{localStorage.setItem("gn.ep.done",JSON.stringify({d:todayKey(),l}));}catch(e){}}
function renderEp(){
  const page=$("page");page.innerHTML="";
  $("hint").textContent="Read today's print editions here, and tick each one when the desk has checked it.";
  if(epErr){page.append(el("p",null,epErr));return;}
  if(!epData){page.append(el("p",null,"Loading..."));return;}
  const papers=epData.papers.filter(p=>p.enabled!==false);
  if(!epSel){try{epSel=localStorage.getItem("gn.ep.sel");}catch(e){}}
  let cur=papers.find(p=>p.name===epSel)||papers[0];
  const dt=new Intl.DateTimeFormat("en-IN",{weekday:"long",day:"numeric",month:"long",year:"numeric",timeZone:"Asia/Kolkata"}).format(new Date());
  const top=el("div","ep-top");top.append(el("h2",null,"E-papers"),el("span","small",dt));page.append(top);
  const done=getDone(),bar=el("div","ep-bar");
  papers.forEach(p=>{
    const b=el("button","ep-chipb",(done.includes(p.name)?"✓ ":"")+p.name);b.type="button";b.style.setProperty("--ec",COL[p.lang]||"#555");
    b.setAttribute("aria-pressed",String(!isMobile()&&cur&&p.name===cur.name));
    b.onclick=()=>{
      if(isMobile()){window.open(p.url,"_blank","noopener");return;}   // phones: open the paper (or its app) directly
      epSel=p.name;try{localStorage.setItem("gn.ep.sel",p.name);}catch(e){}render();};
    bar.append(b);});
  page.append(bar);
  if(isMobile()){page.append(el("p","ep-sub","Tap a paper to open it. If the paper has an app on your phone, your phone may offer to open it there."));return;}
  if(!cur)return;
  const act=el("div","ep-act");act.style.setProperty("--ec",COL[cur.lang]||"#555");
  const open=el("a","ep-go","Open "+cur.name+" in a new tab");open.href=cur.url;open.target="_blank";open.rel="noopener noreferrer";act.append(open);
  const lb=el("label","ep-chk");const cb=document.createElement("input");cb.type="checkbox";cb.checked=done.includes(cur.name);
  cb.onchange=()=>{const l=getDone().filter(x=>x!==cur.name);if(cb.checked)l.push(cur.name);setDone(l);render();};
  lb.append(cb,"Checked today");act.append(lb);page.append(act);
  if(cur.embed===false){
    const n=el("div","ep-tip");n.innerHTML="<b>"+cur.name+" does not allow its e-paper to be shown inside other websites.</b> Use the button above to open it in a new tab. The ticks still work here.";page.append(n);
  }else{
    if(cur.embed==null)page.append(el("p","ep-sub","We could not test this paper yet. If the box below stays blank, use the button above."));
    const f=document.createElement("iframe");f.className="ep-frame";f.src=cur.url;f.title=cur.name+" e-paper";f.referrerPolicy="no-referrer";f.allow="fullscreen";page.append(f);
  }
}
function loadEp(){
  if(epData||epLoading)return;epLoading=true;
  fetch("epapers.json?t="+Date.now(),{cache:"no-store"}).then(r=>{if(!r.ok)throw new Error("HTTP "+r.status);return r.json();})
    .then(j=>{epData=j;epLoading=false;if(state.view==="epaper")render();})
    .catch(e=>{epLoading=false;epErr="Could not load the e-paper list ("+e.message+"). It appears after the next update run.";if(state.view==="epaper")render();});
}
const nav=document.querySelector("nav.views"),btn=document.createElement("button");
btn.className="view";btn.setAttribute("role","tab");btn.id="v-epaper";btn.setAttribute("aria-selected","false");btn.textContent="E-paper";
nav.insertBefore(btn,document.getElementById("v-all"));
viewBtns.epaper=btn;btn.onclick=()=>{state.view="epaper";render();};
const baseRender=window.render;
window.render=function(){
  baseRender();
  if(state.view!=="epaper")return;
  ["secs","controls","windows","mins","ages","types","themes","regions","cities","langs","allage","rsec","prio","boostrow","geos","sportsrow","qrow"].forEach(i=>{const e=$(i);if(e)e.hidden=true;});
  $("src").hidden=true;setNote("");$("count").textContent="";setMsg("");
  $("app").style.setProperty("--sec","#6b4eff");
  loadEp();renderEp();
};
})();
