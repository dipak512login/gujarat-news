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
.ep-tip{background:var(--panel);border:1px solid var(--line);border-left:5px solid var(--gold);border-radius:8px;padding:9px 14px;margin:16px 0 0;font-size:14.5px;color:var(--muted)}
.ep-tip b{color:var(--ink)}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
let epData=null,epLoading=false,epErr="";
const COL={Gujarati:"#e8590c",English:"#1c7ed6"};
function todayKey(){return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata"}).format(new Date());}
function getDone(){try{const j=JSON.parse(localStorage.getItem("gn.ep.done")||"{}");return j.d===todayKey()?j.l:[];}catch(e){return[];}}
function setDone(l){try{localStorage.setItem("gn.ep.done",JSON.stringify({d:todayKey(),l}));}catch(e){}}
function renderEp(){
  const page=$("page");page.innerHTML="";
  $("hint").textContent="One-click links to today's print editions, so the desk can compare what the papers lead with.";
  const dt=new Intl.DateTimeFormat("en-IN",{weekday:"long",day:"numeric",month:"long",year:"numeric",timeZone:"Asia/Kolkata"}).format(new Date());
  const top=el("div","ep-top");top.append(el("h2",null,"E-papers"),el("span","small",dt));page.append(top);
  page.append(el("p","ep-sub","Tick a paper once you have checked it. The ticks reset every morning. Papers open on the publisher's own site in a new tab; some ask for a free sign-in or a subscription."));
  if(epErr){page.append(el("p",null,epErr));return;}
  if(!epData){page.append(el("p",null,"Loading..."));return;}
  const done=getDone(),g=el("div","ep-grid");
  epData.papers.filter(p=>p.enabled!==false).forEach(p=>{
    const c=el("article","ep-card"+(done.includes(p.name)?" done":""));c.style.setProperty("--ec",COL[p.lang]||"#555");
    c.append(el("span","ep-lang",p.lang),el("h3",null,p.name),el("div","ep-note",p.note||""));
    const a=el("a","ep-go","Open today's edition");a.href=p.url;a.target="_blank";a.rel="noopener noreferrer";c.append(a);
    const lb=el("label","ep-chk");const cb=document.createElement("input");cb.type="checkbox";cb.checked=done.includes(p.name);
    cb.onchange=()=>{const cur=getDone().filter(x=>x!==p.name);if(cb.checked)cur.push(p.name);setDone(cur);c.classList.toggle("done",cb.checked);};
    lb.append(cb,"Checked today");c.append(lb);g.append(c);
  });
  page.append(g);
  const tip=el("div","ep-tip");tip.innerHTML="<b>Why links and not the page itself?</b> Newspapers do not allow their e-paper to be shown inside other websites, and the pages are copyrighted. A link keeps you on the real, up-to-date edition. To fix or add a paper, edit <b>epapers.json</b> in GitHub.";page.append(tip);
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
