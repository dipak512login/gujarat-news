/* Coming events tab for the newsroom dashboard. Loaded by index.html; it adds its own button and screen. */
(function(){
const css=`
.ev-top{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}
.ev-top button{font:inherit;font-size:15px;padding:5px 16px;border:1px solid var(--line);border-radius:999px;background:var(--panel);cursor:pointer;color:var(--ink)}
.ev-top button[aria-pressed="true"]{background:#2b4a8c;color:#fff;border-color:#2b4a8c}
.ev-note{background:var(--panel);border:1px solid var(--line);border-left:5px solid var(--gold);border-radius:6px;padding:10px 14px;margin:0 0 14px;font-size:15px;color:var(--muted)}
.ev-grp{font-family:var(--serif);font-size:21px;margin:20px 0 8px;display:flex;align-items:baseline;gap:10px}
.ev-grp .small{font-family:inherit;font-size:13.5px;color:var(--muted)}
.ev{display:grid;grid-template-columns:70px minmax(0,1fr);gap:14px;background:var(--panel);border:1px solid var(--line);border-left:5px solid var(--evc,#2b4a8c);border-radius:6px;padding:11px 14px;margin-bottom:10px}
.ev .dt{text-align:center;line-height:1.05}
.ev .dt b{display:block;font-family:var(--serif);font-size:30px;font-weight:800;color:var(--evc,#2b4a8c)}
.ev .dt span{display:block;font-size:13px;color:var(--muted);text-transform:uppercase;letter-spacing:.04em}
.ev .dt span.to{text-transform:none;margin-top:3px;font-size:12.5px}
.ev h3{margin:0 0 2px;font-family:var(--serif);font-size:19px;line-height:1.3}
.ev h3 a{text-decoration:none}.ev h3 a:hover{text-decoration:underline}
.ev .gu{color:var(--muted);font-size:15px;margin-bottom:4px}
.ev .meta{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:14px;color:var(--muted);margin-bottom:6px}
.ev .meta b{color:var(--ink)}
.ev .plan{font-size:14.5px;border:1px dashed var(--gold);border-radius:6px;padding:6px 10px;background:var(--panel)}
.ev .plan b{color:var(--ink)}
.ev .chip{display:inline-block;border-radius:999px;padding:0 9px;font-size:12.5px;border:1px solid var(--line);color:var(--muted)}
.ev .chip.now{background:#c0392b;color:#fff;border-color:#c0392b}
.ev .chip.cat{background:var(--evc,#2b4a8c);color:#fff;border-color:var(--evc,#2b4a8c)}
.ev .chip.soon{background:#e8a317;color:#222;border-color:#e8a317}
@media (max-width:560px){.ev{grid-template-columns:54px minmax(0,1fr)}}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);

const CATS=[["all","All events"],["visit","VIP visits"],["govt","Govt programmes"],["politics","Politics"],["news","News makers"],["sports","Sports"],["culture","Culture"],["festival","Festivals"],["day","Important days"]];
const COL={visit:"#b8236b",govt:"#1f6f8b",politics:"#7b2d8e",news:"#d35400",sports:"#2e8b57",culture:"#c46a1a",festival:"#c0392b",day:"#555"};
const MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
let evData=null,evCat="all",evLoading=false,evErr="";

function parts(iso){const d=new Date(iso+"T00:00:00");return{d:d.getDate(),m:MON[d.getMonth()],y:d.getFullYear()};}
function fmt(iso){const p=parts(iso);return p.d+" "+p.m+" "+p.y;}
function when(e){
  if(e.tbc)return "Date to confirm";
  if(e.ongoing)return "On now, ends "+fmt(e.end);
  if(e.days===0)return "Today";
  if(e.days===1)return "Tomorrow";
  if(e.days<60)return "In "+e.days+" days";
  const mo=Math.round(e.days/30.4);
  if(mo<24)return "In about "+mo+" months";
  return "In about "+Math.round(mo/12)+" years";
}
function bucket(e){
  if(e.tbc)return 4;
  if(e.ongoing)return 0;
  if(e.days<=7)return 1;
  if(e.days<=14)return 2;
  return 3;
}
const BUCKETS=["On now","This week (next 7 days)","Next week (8 to 14 days)","Later (up to 2 months)","Announced in the news, date to confirm"];

function card(e){
  const a=el("article","ev");a.style.setProperty("--evc",COL[e.cat]||"#2b4a8c");
  const p=parts(e.start),dt=el("div","dt");if(e.tbc){dt.append(el("b",null,"?"),el("span",null,"TBC"));}else{dt.append(el("b",null,String(p.d)),el("span",null,p.m));}
  if(!e.tbc&&e.end&&e.end!==e.start){const q=parts(e.end);dt.append(el("span","to","to "+q.d+" "+q.m+(q.y!==p.y?" "+q.y:"")));}
  const body=el("div");
  const h=el("h3");
  if(e.url){const l=el("a",null,e.title);l.href=e.url;l.target="_blank";l.rel="noopener noreferrer";h.append(l);}else h.append(e.title);
  body.append(h);
  if(e.gu)body.append(el("div","gu",e.gu));
  const meta=el("div","meta");
  const cat=(CATS.find(c=>c[0]===e.cat)||[0,e.cat])[1];
  meta.append(el("span","chip cat",cat));
  meta.append(el("span","chip"+(e.ongoing?" now":""),when(e)));
  if(e.auto)meta.append(el("span","chip","From live news"));
  if(!e.sure&&!e.tbc)meta.append(el("span","chip","Date expected, not confirmed"));
  if(e.plan_now&&!e.ongoing)meta.append(el("span","chip soon","Start planning now"));
  if(e.place){const s=el("span");s.append(el("b",null,"Where: "),e.place);meta.append(s);}
  body.append(meta);
  if(e.note){const n=el("div","plan");n.append(el("b",null,"Plan: "),e.note);
    if(!e.ongoing&&!e.auto){const s=el("div","small");s.textContent="Start planning from "+fmt(e.plan_by)+(e.plan_now?" (already due)":"");n.append(s);}
    body.append(n);}
  a.append(dt,body);return a;
}

function renderEvents(){
  const page=$("page");page.innerHTML="";
  const top=el("div","ev-top");
  CATS.forEach(([k,t])=>{const b=el("button",null,t);b.setAttribute("aria-pressed",String(evCat===k));b.onclick=()=>{evCat=k;render();};top.append(b);});
  page.append(top);
  page.append(el("div","ev-note","Events and programmes in Gujarat over the next two months that can make news: PM, Home Minister, CM and Deputy CM visits, government programmes, politics, things that will make news, sports, culture, festivals and important days. Visits and programmes are also picked up from live news. Concerts, singing shows, stage shows, comedy and theatre are not included. To add or change an event, edit events.json in the repository."));
  if(evLoading){page.append(el("p",null,"Loading events..."));return;}
  if(evErr){page.append(el("p",null,evErr));return;}
  if(!evData)return;
  const list=evData.events.filter(e=>evCat==="all"||e.cat===evCat);
  if(!list.length){page.append(el("p",null,"No coming events in this group."));return;}
  const groups={};list.forEach(e=>{(groups[bucket(e)]=groups[bucket(e)]||[]).push(e);});
  Object.keys(groups).sort((a,b)=>a-b).forEach(k=>{
    const g=el("h2","ev-grp",BUCKETS[k]);g.append(el("span","small",groups[k].length+" event"+(groups[k].length>1?"s":"")));
    page.append(g);groups[k].forEach(e=>page.append(card(e)));
  });
}
function loadEvents(){
  if(evData||evLoading)return;
  evLoading=true;
  fetch("events.json?t="+Date.now(),{cache:"no-store"}).then(r=>{if(!r.ok)throw new Error("HTTP "+r.status);return r.json();})
    .then(j=>{evData=j;evLoading=false;if(state.view==="events")render();})
    .catch(e=>{evLoading=false;evErr="Could not load events ("+e.message+"). It appears after the next update run.";if(state.view==="events")render();});
}

const nav=document.querySelector("nav.views"),btn=document.createElement("button");
btn.className="view";btn.setAttribute("role","tab");btn.id="v-events";btn.setAttribute("aria-selected","false");btn.textContent="Coming events";
const allBtn=document.getElementById("v-all");nav.insertBefore(btn,allBtn);
viewBtns.events=btn;btn.onclick=()=>{state.view="events";render();};
const baseRender=window.render;
window.render=function(){
  baseRender();
  if(state.view!=="events")return;
  ["secs","controls","windows","mins","ages","types","themes","regions","cities","langs","allage","rsec","prio","boostrow","geos","sportsrow","qrow"].forEach(i=>{const e=$(i);if(e)e.hidden=true;});
  $("src").hidden=true;setNote("");$("count").textContent="";setMsg("");
  $("app").style.setProperty("--sec","#2b4a8c");
  loadEvents();renderEvents();
};
})();
