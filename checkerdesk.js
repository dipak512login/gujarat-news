/* Checker Desk tab: shows the Editor's Checker Desk inside the dashboard.
   To change the link later, change ONLY this one line. */
const CHECKER_DESK_URL="https://muse.ai/s/editor-s-checker-desk-ke70dxayyxkmu/3iwiwsszHRWDXzoxcbgxcOGu4HVlirhma3KYD9GhYho";
(function(){
const css=`
.cd .cd-bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:2px 0 8px}
.cd .cd-bar h2{margin:0;font-family:var(--serif);font-size:22px;flex:1;min-width:140px}
.cd .cd-open{font-size:14px;font-weight:700;color:var(--ink);border:1px solid var(--line);border-radius:999px;padding:6px 12px;text-decoration:none;background:var(--card,#fff)}
.cd iframe{width:100%;height:calc(100vh - 230px);min-height:560px;border:1px solid var(--line);border-radius:12px;background:#fff}
.cd .cd-note{font-size:13px;color:var(--muted);margin:8px 0}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
function render_(){
  const page=$("page");page.innerHTML="";
  $("hint").textContent="Editor's Checker Desk: અહીં જ ખૂલે છે, નવી ટૅબ ખોલવાની જરૂર નથી.";
  const root=el("div","cd"),bar=el("div","cd-bar");
  const a=document.createElement("a");a.className="cd-open";a.href=CHECKER_DESK_URL;a.target="_blank";a.rel="noopener noreferrer";a.textContent="↗ નવી ટૅબમાં ખોલો";
  bar.append(el("h2",null,"Checker Desk"),a);
  const f=document.createElement("iframe");f.src=CHECKER_DESK_URL;f.title="Editor's Checker Desk";f.loading="lazy";f.referrerPolicy="no-referrer";
  f.setAttribute("allow","clipboard-write; fullscreen");f.setAttribute("sandbox","allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads");
  root.append(bar,f,el("div","cd-note","જો ઉપર ખાલી પેજ દેખાય, તો તે સાઇટ અહીં ખૂલવા દેતી નથી. ત્યારે ઉપરનું “નવી ટૅબમાં ખોલો” બટન વાપરો."));
  page.append(root);
}
const nav=document.querySelector("nav.views"),btn=document.createElement("button");
btn.className="view";btn.setAttribute("role","tab");btn.id="v-checker";btn.setAttribute("aria-selected","false");btn.textContent="Checker Desk";
nav.insertBefore(btn,document.getElementById("v-all"));
viewBtns.checker=btn;btn.onclick=()=>{state.view="checker";render();};
const baseRender=window.render;
window.render=function(){
  baseRender();
  if(state.view!=="checker")return;
  ["secs","controls","windows","mins","ages","types","themes","regions","cities","langs","allage","rsec","prio","boostrow","geos","sportsrow","qrow"].forEach(i=>{const e=$(i);if(e)e.hidden=true;});
  $("src").hidden=true;setNote("");$("count").textContent="";setMsg("");
  $("app").style.setProperty("--sec","#1e2a78");
  render_();
};
})();
