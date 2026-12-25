/* Menu: the long single row stays. Two groups are merged so there are fewer buttons:
   "Today's stories" also holds Google Trends; "Planning tools" holds Story planner, Competitor gap, Angles, Coming events and AI guide.
   The pages themselves are unchanged. A small second row picks the page inside a group. */
(function(){
const nav=document.querySelector("nav.views");if(!nav)return;
const $=id=>document.getElementById(id);
const GROUPS=[
 {main:"v-top",label:"Top News",nobar:true,subs:[["v-top","Top news"],["v-all","Recent News"]]},
 {main:"v-today",label:"Today's stories",subs:[["v-today","Story & video ideas"],["v-trends","Google Trends"]]},
 {main:"v-planning",label:"Planning tools",make:true,before:"v-plan",subs:[["v-plan","Story planner"],["v-gap","Competitor gap"],["v-angles","Angles"],["v-events","Coming events"],["v-guide","AI guide"]]}
];
const css=document.createElement("style");css.textContent=`
.subnav[hidden]{display:none!important}
button.view.grp-on{color:var(--ink);border-bottom-color:var(--sec)}
.subnav{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 2px}
.subnav button{font:inherit;font-weight:700;font-size:14.5px;border:1px solid var(--line);background:var(--panel);color:var(--ink);border-radius:999px;padding:6px 16px;cursor:pointer}
.subnav button[aria-pressed=true]{background:var(--ink);color:var(--panel);border-color:var(--ink)}`;document.head.append(css);
const bar=document.createElement("div");bar.className="subnav";bar.setAttribute("role","group");bar.setAttribute("aria-label","Pages in this group");bar.hidden=true;
nav.after(bar);
const last={};
const ORDER=["v-top","v-youtube","v-today","v-discover","v-social","v-language","v-planning","v-morning","v-evening","v-epaper","v-checker"];
GROUPS.forEach(g=>{
  g.subs.forEach(s=>{const b=$(s[0]);if(b)b.setAttribute("data-grp",g.main);});
  if(g.make){
    const b=document.createElement("button");b.className="view";b.setAttribute("role","tab");b.id=g.main;b.setAttribute("aria-selected","false");b.textContent=g.label;
    const ref=$(g.before);if(ref)nav.insertBefore(b,ref);else nav.append(b);
    b.onclick=()=>{const t=$(last[g.main]||g.subs[0][0]);if(t)t.click();};
    g.subs.forEach(s=>{const x=$(s[0]);if(x)x.style.display="none";});
  }else{
    const m=$(g.main);if(m)m.textContent=g.label;
    g.subs.slice(1).forEach(s=>{const x=$(s[0]);if(x)x.style.display="none";});
  }
});
function reorder(){ORDER.forEach(id=>{const b=$(id);if(b)nav.appendChild(b);});}
reorder();
function sync(){
  let shown=false;
  GROUPS.forEach(g=>{
    const sel=g.subs.find(s=>{const x=$(s[0]);return x&&x.getAttribute("aria-selected")==="true";});
    const m=$(g.main),v=sel?"true":"false";
    if(m){
      if(g.make){if(m.getAttribute("aria-selected")!==v)m.setAttribute("aria-selected",v);}
      else m.classList.toggle("grp-on",!!sel&&sel[0]!==g.main);
    }
    if(sel){last[g.main]=sel[0];if(!g.nobar)shown=true;
      if(g.nobar)return;
      const key=g.main+"|"+sel[0];if(bar.dataset.k===key){bar.hidden=false;return;}bar.dataset.k=key;bar.innerHTML="";
      g.subs.forEach(s=>{const x=$(s[0]);if(!x)return;const b=document.createElement("button");b.type="button";b.textContent=s[1];b.setAttribute("aria-pressed",String(s[0]===sel[0]));b.onclick=()=>x.click();bar.append(b);});
    }
  });
  bar.hidden=!shown;if(!shown)bar.dataset.k="";
}
/* Recent News is one more pill after the Top News sections (Gujarat, National, ... Business & Wealth) */
(function(){
  const secs=$("secs"),all=$("v-all");if(!secs||!all)return;
  const pill=document.createElement("button");pill.type="button";pill.className="pill";pill.textContent="Recent News";pill.style.setProperty("--pc","var(--c-nat)");
  pill.onclick=()=>all.click();secs.appendChild(pill);
  [...secs.querySelectorAll("button.pill")].forEach(b=>{if(b!==pill)b.addEventListener("click",()=>{try{state.view="top";}catch(e){}},true);});
  const paint=()=>{const on=all.getAttribute("aria-selected")==="true";pill.setAttribute("aria-pressed",String(on));if(on){secs.hidden=false;secs.style.display="";[...secs.querySelectorAll("button.pill")].forEach(b=>{if(b!==pill)b.setAttribute("aria-pressed","false");});}};
  const r0=window.render;window.render=function(){r0.apply(this,arguments);paint();};
  new MutationObserver(paint).observe(all,{attributes:true,attributeFilter:["aria-selected"]});paint();
})();
new MutationObserver(sync).observe(nav,{attributes:true,subtree:true,attributeFilter:["aria-selected"]});
sync();
})();
