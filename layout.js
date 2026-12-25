/* Menu: the long single row stays. Two groups are merged so there are fewer buttons:
   "Today's stories" also holds Google Trends; "Planning tools" holds Story planner, Competitor gap, Angles, Coming events and AI guide.
   The pages themselves are unchanged. A small second row picks the page inside a group. */
(function(){
const nav=document.querySelector("nav.views");if(!nav)return;
const $=id=>document.getElementById(id);
const GROUPS=[
 {main:"v-top",label:"Top News",subs:[["v-top","Top news"],["v-all","Recent News"]]},
 {main:"v-today",label:"Today's stories",subs:[["v-today","Story & video ideas"],["v-trends","Google Trends"]]},
 {main:"v-planning",label:"Planning tools",make:true,before:"v-plan",subs:[["v-plan","Story planner"],["v-gap","Competitor gap"],["v-angles","Angles"],["v-events","Coming events"],["v-guide","AI guide"]]}
];
const css=document.createElement("style");css.textContent=`
.subnav[hidden]{display:none!important}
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
    const sel=g.subs.find(s=>{const x=$(s[0]);return x&&x.getAttribute("aria-selected")==="true"&&!x.dataset.forced;});
    const m=$(g.main),v=sel?"true":"false";
    if(m){
      if(g.make){if(m.getAttribute("aria-selected")!==v)m.setAttribute("aria-selected",v);}
      else if(sel&&sel[0]!==g.main){if(m.getAttribute("aria-selected")!=="true"||!m.dataset.forced){m.dataset.forced="1";m.setAttribute("aria-selected","true");}}
      else if(m.dataset.forced){delete m.dataset.forced;if(!sel&&m.getAttribute("aria-selected")!=="false")m.setAttribute("aria-selected","false");}
    }
    if(sel){last[g.main]=sel[0];shown=true;
      const key=g.main+"|"+sel[0];if(bar.dataset.k===key){bar.hidden=false;return;}bar.dataset.k=key;bar.innerHTML="";
      g.subs.forEach(s=>{const x=$(s[0]);if(!x)return;const b=document.createElement("button");b.type="button";b.textContent=s[1];b.setAttribute("aria-pressed",String(s[0]===sel[0]));b.onclick=()=>x.click();bar.append(b);});
    }
  });
  bar.hidden=!shown;if(!shown)bar.dataset.k="";
}
new MutationObserver(sync).observe(nav,{attributes:true,subtree:true,attributeFilter:["aria-selected"]});
sync();
})();
