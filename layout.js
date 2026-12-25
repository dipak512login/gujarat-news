/* Simpler top menu: 5 areas, each with a few tabs. Same tabs, same pages, only grouped and renamed.
   "જૂનું લેઆઉટ" switches back to the long single row (remembered in this browser). */
(function(){
const nav=document.querySelector("nav.views");if(!nav)return;
const AREAS=[
 {id:"today",lab:"🗓 આજે",tabs:["v-today","v-plan","v-events"]},
 {id:"news",lab:"📰 સમાચાર",tabs:["v-top","v-all","v-checker","v-morning","v-evening","v-epaper"]},
 {id:"video",lab:"▶ વીડિયો",tabs:["v-youtube","v-social"]},
 {id:"disc",lab:"🔎 Discover અને ટ્રેન્ડ",tabs:["v-discover","v-trends","v-gap","v-angles"]},
 {id:"tools",lab:"🧰 ટૂલ્સ",tabs:["v-language","v-guide"]}
];
const NAMES={"v-today":"આજની યાદી","v-plan":"સ્ટોરી પ્લાનર","v-events":"આવતા કાર્યક્રમો","v-top":"ટૉપ ન્યૂઝ","v-all":"તાજા સમાચાર","v-checker":"ચેકર ડેસ્ક","v-morning":"સવારની કૅપ્સ્યૂલ","v-evening":"સાંજની કૅપ્સ્યૂલ","v-youtube":"YouTube લૅબ","v-social":"સોશિયલ","v-discover":"Discover","v-trends":"Google ટ્રેન્ડ્સ","v-gap":"કોમ્પિટિટર ગૅપ","v-angles":"એંગલ","v-language":"ભાષા તપાસ","v-guide":"AI માર્ગદર્શિકા"};
const btns=[...nav.querySelectorAll("button")];
const area={};AREAS.forEach(a=>a.tabs.forEach(t=>area[t]=a.id));
btns.forEach(b=>{if(!area[b.id])area[b.id]="tools";});
let on=true;try{on=localStorage.getItem("gn.layout")!=="old";}catch(e){}
const orig={};btns.forEach(b=>{orig[b.id]=b.textContent;});
const css=document.createElement("style");css.textContent=`
.areas{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 0;align-items:center}
.areas button{font:inherit;font-weight:800;font-size:16px;border:1px solid var(--line);background:var(--panel);color:var(--ink);border-radius:14px;padding:9px 16px;cursor:pointer}
.areas button[aria-pressed=true]{background:var(--ink);color:var(--panel);border-color:var(--ink)}
.areas .sw{margin-left:auto;font-size:13px;font-weight:600;color:var(--muted);background:none;border:0;text-decoration:underline;padding:4px 6px}
body.newnav .views{border-bottom:0;margin-top:8px}
@media(max-width:640px){.areas button{padding:8px 12px;font-size:15px}.areas .sw{margin-left:0}}`;document.head.append(css);
const bar=document.createElement("div");bar.className="areas";bar.setAttribute("role","group");bar.setAttribute("aria-label","Areas");
nav.before(bar);
let cur=null;
function activeId(){const b=btns.find(x=>x.getAttribute("aria-selected")==="true");return b?area[b.id]:"today";}
function paint(){
  document.body.classList.toggle("newnav",on);
  bar.innerHTML="";
  if(!on){btns.forEach(b=>{b.style.display="";b.textContent=orig[b.id];b.title="";});
    const sw=document.createElement("button");sw.type="button";sw.className="sw";sw.textContent="⇄ નવું સરળ લેઆઉટ";sw.onclick=()=>{on=true;try{localStorage.setItem("gn.layout","new");}catch(e){}paint();};bar.append(sw);return;}
  cur=cur||activeId();
  AREAS.forEach(a=>{const b=document.createElement("button");b.type="button";b.textContent=a.lab;b.setAttribute("aria-pressed",String(cur===a.id));
    b.onclick=()=>{cur=a.id;const first=btns.find(x=>area[x.id]===a.id&&x.getAttribute("aria-selected")==="true")||btns.find(x=>area[x.id]===a.id);paint();if(first&&first.getAttribute("aria-selected")!=="true")first.click();};bar.append(b);});
  btns.forEach(b=>{b.style.display=area[b.id]===cur?"":"none";if(NAMES[b.id]){b.textContent=NAMES[b.id];b.title=orig[b.id];}});
  const sw=document.createElement("button");sw.type="button";sw.className="sw";sw.textContent="⇄ જૂનું લેઆઉટ";sw.onclick=()=>{on=false;try{localStorage.setItem("gn.layout","old");}catch(e){}paint();};bar.append(sw);
}
new MutationObserver(()=>{if(!on)return;const a=activeId();if(a!==cur){cur=a;paint();}}).observe(nav,{attributes:true,subtree:true,attributeFilter:["aria-selected"]});
paint();
})();
