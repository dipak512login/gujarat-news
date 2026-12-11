/* Discover tab: story picks ranked for Google Discover, a headline checker, and an audit of our own articles. */
(function(){
const css=`
.dsc a{color:inherit;text-decoration:none}
.dsc-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}
.dsc-tabs button{font:inherit;font-size:15px;font-weight:600;padding:7px 16px;border:1px solid var(--line);border-radius:999px;background:var(--panel);cursor:pointer;color:var(--ink)}
.dsc-tabs button[aria-pressed="true"]{background:#1a73e8;color:#fff;border-color:#1a73e8}
.dsc h2{margin:4px 0 2px;font-family:var(--serif);font-size:23px}
.dsc-sub{color:var(--muted);font-size:14.5px;margin:0 0 14px}
.dsc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:14px}
.dsc-card{background:var(--panel);border:1px solid var(--line);border-left:6px solid var(--dc,#888);border-radius:14px;padding:13px 16px 14px}
.dsc-top{display:flex;align-items:center;gap:12px}
.dsc-ring{flex:none;width:54px;height:54px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:17px;color:var(--dc,#888);background:conic-gradient(var(--dc,#888) calc(var(--p)*1%),color-mix(in srgb,var(--ink) 10%,transparent) 0)}
.dsc-ring span{background:var(--panel);width:42px;height:42px;border-radius:50%;display:flex;align-items:center;justify-content:center}
.dsc-card h3{margin:0;font-family:var(--serif);font-size:18px;line-height:1.3}
.dsc-card h3 a:hover{text-decoration:underline}
.dsc-meta{color:var(--muted);font-size:13.5px;margin-top:2px}
.dsc-why{display:flex;flex-wrap:wrap;gap:5px;margin:9px 0 6px}
.dsc-why span{font-size:12.5px;border:1px solid var(--line);border-radius:999px;padding:1px 9px;color:var(--muted)}
.dsc-do{font-size:14.5px;margin:6px 0 0}.dsc-do b{color:var(--ink)}
.dsc-box{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin-bottom:14px}
.dsc-in{width:100%;box-sizing:border-box;font:inherit;font-size:18px;padding:10px 12px;border:1.5px solid var(--line);border-radius:10px;background:var(--bg,#fff);color:var(--ink);resize:vertical;min-height:70px}
.dsc-meter{display:flex;align-items:center;gap:12px;margin:12px 0 8px}
.dsc-meter .bar{flex:1;height:12px;background:color-mix(in srgb,var(--ink) 10%,transparent);border-radius:6px;overflow:hidden}
.dsc-meter .bar i{display:block;height:100%;border-radius:6px;transition:width .2s}
.dsc-meter b{font-size:26px;min-width:60px}
.dsc-ck{list-style:none;margin:6px 0 0;padding:0}
.dsc-ck li{padding:6px 0;border-bottom:1px solid var(--line);font-size:15px;display:grid;grid-template-columns:24px 1fr;gap:6px}
.dsc-ck li:last-child{border:0}
.dsc-ck .no{color:#c4302b}.dsc-ck .yes{color:#2f9e44}.dsc-ck .small{grid-column:2}
.dsc-tpl{margin:6px 0 0;padding-left:20px;font-size:15.5px}.dsc-tpl li{margin:4px 0}
.dsc-rules summary{cursor:pointer;font-weight:700}
.dsc-rules ul{margin:8px 0 0;padding-left:20px;font-size:14.5px}
.dsc-art{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:12px 16px;margin-bottom:10px}
.dsc-art summary{cursor:pointer;display:flex;align-items:center;gap:12px;list-style:none}
.dsc-art summary::-webkit-details-marker{display:none}
.dsc-note{background:var(--panel);border:1px solid var(--line);border-left:5px solid var(--gold);border-radius:8px;padding:10px 14px;margin:0 0 14px;font-size:14.5px;color:var(--muted)}
.dsc-note b{color:var(--ink)}
.dsc code{background:color-mix(in srgb,var(--ink) 8%,transparent);padding:1px 5px;border-radius:4px;font-size:13px}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
let dData=null,dLoading=false,dErr="",dTab="picks",dText="";
const KIND={human:"Human story",explain:"Explainer",life:"Everyday interest",news:"News"};
const col=s=>s>=60?"#2f9e44":s>=40?"#f08c00":"#c4302b";
const GU_PLACES=["અમદાવાદ","સુરત","વડોદરા","રાજકોટ","ગાંધીનગર","ભાવનગર","જામનગર","કચ્છ","ભુજ","ગીર","દ્વારકા","સોમનાથ","અંબાજી","મહેસાણા","નવસારી","વલસાડ","ગુજરાત","પાટણ","આણંદ","નડિયાદ","જૂનાગઢ","પોરબંદર","મોરબી","બનાસકાંઠા","સાબરકાંઠા","અરવલ્લી"];
const EN_PLACES=["Gujarat","Ahmedabad","Surat","Vadodara","Rajkot","Gandhinagar","Bhavnagar","Jamnagar","Kutch","Bhuj","Gir","Dwarka","Somnath","Ambaji","Mehsana","Navsari","Valsad","Patan","Anand","Nadiad","Junagadh","Porbandar","Morbi","Banaskantha","Sabarkantha"];
const CB=/won'?t believe|shocking|shocked|jaw[- ]?dropping|unbelievable|must[- ]watch|goes viral|went viral|this is why|what happened next|secret|miracle|you need to see|ચોંકાવનારુ|ચોંકાવનારું|ચોંકી|ચમત્કાર|હચમચાવી|વાયરલ|જુઓ વીડિયો|જુઓ વિડિયો/i;

function vlen(s){try{return [...new Intl.Segmenter("gu",{granularity:"grapheme"}).segment(s)].length;}catch(e){return [...s.replace(/\p{M}/gu,"")].length;}}
function checkHeadline(h){
  const t=h.trim(),n=vlen(t),gu=/[઀-૿]/.test(t),r=[];
  const add=(ok,label,tip,w)=>r.push({ok,label,tip,w});
  add(n>=35&&n<=85,"Length is 35 to 85 characters ("+n+")",n<35?"Too short: add the place, the person or the number.":"Too long: Discover cuts it off. Move the main point to the front.",2);
  add(!CB.test(t),"No clickbait wording","Remove words like shocking, viral, you won't believe, must watch. Say what the story is. Google lowers reach for sensational headlines.",3);
  add(!/[!?]{2,}|!.*!/.test(t)&&!(/[A-Z]{4,}/.test(t)&&!gu&&t===t.toUpperCase()),"No shouting (CAPITALS, !!, ?!)","Use normal capitals and at most one exclamation mark.",1);
  const places=(gu?GU_PLACES:EN_PLACES).some(p=>t.toLowerCase().includes(p.toLowerCase()));
  const STOP=/^(You|This|That|These|Those|Here|Why|How|What|Who|When|Where|Watch|See|Look|Breaking|Live|The|And|But|His|Her|Our|Your|They|There|It)$/;
  const named=places||(!gu&&t.replace(/^\S+\s/,"").split(/[^A-Za-z']+/).some(w=>/^[A-Z][a-z]{2,}$/.test(w)&&!STOP.test(w)));
  add(named,"Names a place or a person","Discover likes clear local subjects. Add the town, district or the person's name.",2);
  add(/\d/.test(t)||/[:?]/.test(t)||/\b(why|how|what|who)\b|કેમ|કેવી રીતે|શું|કોણ|જાણો|સમજો/i.test(t),"Gives a reason to read (number, question or explainer)","Add a number (\"5 reasons\"), a question, or start with Why or How.",2);
  add(!/^(this|these|here'?s|watch|see|look|breaking|live)\b/i.test(t)&&!/^(જુઓ|લાઈવ|બ્રેકિંગ)/.test(t),"Does not start with Watch, This, Breaking or Live","Start with the subject of the story instead.",1);
  add(!/\b(says|said)\b.*\b(says|said)\b/i.test(t)&&t.split(/[,:|-]/).length<=3,"Simple structure","Keep to one main idea. Too many commas and dashes make it hard to read on a phone.",1);
  const tot=r.reduce((a,x)=>a+x.w,0),got=r.filter(x=>x.ok).reduce((a,x)=>a+x.w,0);
  return {score:Math.round(100*got/tot),checks:r,gu};
}
function templates(h,gu){
  const b=h.trim().replace(/[.!?\s]+$/,"");if(!b)return[];
  return gu?[b+": જાણો શું છે આખો મામલો",b+" - 3 મહત્વની વાતો","સમજો: "+b]:["Explained: "+b+" - what it means for Gujarat","Why "+b.charAt(0).toLowerCase()+b.slice(1)+": 3 things to know","Ground report: "+b];
}

function renderPicks(root){
  const p=dData.picks||[];
  root.append(el("h2",null,"Discover Picks"),el("p","dsc-sub","Today's stories ranked by how well they suit Google Discover: human angle, answers a question, everyday interest, trending, local. Grim crime and pure politics rank lower. Score is a guide, not a promise."));
  if(!p.length){root.append(el("div","dsc-note","No picks yet. They appear after the next update."));return;}
  const g=el("div","dsc-grid");
  p.forEach(x=>{
    const c=el("article","dsc-card");c.style.setProperty("--dc",col(x.score));
    const top=el("div","dsc-top"),ring=el("div","dsc-ring");ring.style.setProperty("--p",x.score);ring.append(el("span",null,String(x.score)));
    const h=el("h3");const a=el("a",null,x.title);a.href=x.link;a.target="_blank";a.rel="noopener noreferrer";h.append(a);
    const w=el("div");w.append(h,el("div","dsc-meta",KIND[x.kind]+" · "+x.outlets+" outlet"+(x.outlets>1?"s":"")+" · "+ago(x.published)));
    top.append(ring,w);c.append(top);
    const why=el("div","dsc-why");(x.priority||[]).forEach(q=>why.append(el("span",null,"★ "+q)));x.why.forEach(q=>why.append(el("span",null,q)));c.append(why);
    const d1=el("div","dsc-do");d1.append(el("b",null,"Our angle: "),x.angle);c.append(d1);
    const d2=el("div","dsc-do");d2.append(el("b",null,"Image: "),x.image_tip);c.append(d2);
    g.append(c);});
  root.append(g);
}
function renderChecker(root){
  root.append(el("h2",null,"Headline checker"),el("p","dsc-sub","Type or paste a headline in Gujarati or English. The score shows how well it fits Discover rules. The rewrites are starting points built from patterns, not AI."));
  const box=el("div","dsc-box"),ta=document.createElement("textarea");ta.className="dsc-in";ta.placeholder="Paste your headline here...";ta.value=dText;
  const out=el("div");
  const aiPrompt=()=>{const t=ta.value.trim();if(!t)return"";const r=checkHeadline(t);const fails=r.checks.filter(c=>!c.ok).map(c=>"- "+c.label+": "+c.tip).join("\n");
    return "You are a senior sub-editor at a Gujarati digital newsroom. Rewrite the headline below for Google Discover.\n\nRules:\n- Write in the same language as the headline (Gujarati stays Gujarati).\n- 35 to 85 characters, plain and specific, the key fact first.\n- No clickbait, no ALL CAPS, no hype words, no question that hides the answer.\n- Use only facts that are in the original. Do not invent names, numbers or quotes.\n\nGive 5 versions, each with a one-line reason. Then say which one you would pick.\n\nOriginal headline: "+t+(fails?"\n\nProblems found by our checker:\n"+fails:"");};
  box.append(ta,window.AIBAR?AIBAR.make(aiPrompt,"Rewrite with Copilot (opens a new tab)"):el("span"),out);root.append(box);
  const draw=()=>{
    out.innerHTML="";dText=ta.value;if(!ta.value.trim())return;
    const r=checkHeadline(ta.value),m=el("div","dsc-meter"),bar=el("div","bar"),i=document.createElement("i");i.style.width=r.score+"%";i.style.background=col(r.score);bar.append(i);
    const b=el("b",null,String(r.score));b.style.color=col(r.score);m.append(b,bar,el("span","small",r.score>=75?"Good for Discover":r.score>=50?"Needs work":"Weak"));out.append(m);
    const ul=el("ul","dsc-ck");r.checks.forEach(c=>{const li=el("li");li.append(el("span",c.ok?"yes":"no",c.ok?"✓":"✗"),el("span",null,c.label));if(!c.ok)li.append(el("span","small",c.tip));ul.append(li);});out.append(ul);
    out.append(el("h3",null,"Starting points to rewrite from"));const ol=el("ul","dsc-tpl");templates(ta.value,r.gu).forEach(t=>ol.append(el("li",null,t)));out.append(ol);
  };
  ta.addEventListener("input",draw);draw();
  const d=el("details","dsc-box dsc-rules");d.append(el("summary",null,"Discover rules in one minute"));
  const ul=el("ul");["Large photo at least 1200 px wide, and the tag max-image-preview:large on every article page.",
    "Headline says what the story is. No clickbait, no hiding the key fact.",
    "Fresh and timely, with a clear publish date and a named author.",
    "Original reporting and a human angle do best. Explain why people should care.",
    "Mobile-friendly, fast page with few pop-ups.",
    "Discover is personal and not searched for. Stories need a strong image and an interest to match."].forEach(t=>ul.append(el("li",null,t)));d.append(ul);root.append(d);
}
function renderAudit(root){
  const a=dData.audit||{};
  root.append(el("h2",null,"Site audit"),el("p","dsc-sub","Checks our own latest articles for the technical things Google Discover needs: large image, image size, headline, dates, structured data."));
  if(!a.configured){const n=el("div","dsc-note");n.innerHTML="<b>Not set up yet.</b> Open <code>discover_site.json</code> in GitHub, paste your website's feed link (for example <code>https://yoursite.com/feed/</code>) and save. The audit appears after the next update.";root.append(n);return;}
  if(a.note)root.append(el("div","dsc-note",a.note));
  if(!(a.articles||[]).length)return;
  const sum=el("div","dsc-box");sum.append(el("b",null,"Average score "+a.avg+" across "+a.checked+" latest articles"));
  if((a.common||[]).length){const ul=el("ul","dsc-ck");a.common.forEach(f=>{const li=el("li");li.append(el("span","no","✗"),el("span",null,f.label+" — failing on "+f.count+" of "+a.checked));li.append(el("span","small",f.fix));ul.append(li);});sum.append(el("div","small","Fix these first:"),ul);}
  root.append(sum);
  a.articles.forEach(x=>{
    const d=el("details","dsc-art"),s=document.createElement("summary"),ring=el("div","dsc-ring");ring.style.setProperty("--p",x.score);ring.style.setProperty("--dc",col(x.score));ring.append(el("span",null,String(x.score)));
    const t=el("div");const ln=el("a",null,x.title||x.url);ln.href=x.url;ln.target="_blank";ln.rel="noopener noreferrer";t.append(ln);if(x.error)t.append(el("div","small",x.error));
    s.append(ring,t);d.append(s);
    const ul=el("ul","dsc-ck");(x.checks||[]).forEach(c=>{const li=el("li");li.append(el("span",c.ok?"yes":"no",c.ok?"✓":"✗"),el("span",null,c.label+(c.detail?" ("+c.detail+")":"")));if(!c.ok&&c.fix)li.append(el("span","small",c.fix));ul.append(li);});d.append(ul);root.append(d);});
}
function renderDiscover(){
  const page=$("page");page.innerHTML="";
  $("hint").textContent="Tools for Google Discover: which stories to push, how strong a headline is, and whether our articles are set up right.";
  if(dErr){page.append(el("p",null,dErr));return;}
  if(!dData){page.append(el("p",null,"Loading..."));return;}
  const root=el("div","dsc"),tabs=el("div","dsc-tabs");
  [["picks","⭐ Discover Picks"],["head","✍ Headline checker"],["audit","🔎 Site audit"]].forEach(([k,t])=>{const b=el("button",null,t);b.type="button";b.setAttribute("aria-pressed",String(dTab===k));b.onclick=()=>{dTab=k;render();};tabs.append(b);});
  root.append(tabs);
  if(dTab==="picks")renderPicks(root);else if(dTab==="head")renderChecker(root);else renderAudit(root);
  page.append(root);
}
function loadD(){
  if(dData||dLoading)return;dLoading=true;
  fetch("discover.json?t="+Date.now(),{cache:"no-store"}).then(r=>{if(!r.ok)throw new Error("HTTP "+r.status);return r.json();})
    .then(j=>{dData=j;dLoading=false;if(state.view==="discover")render();})
    .catch(e=>{dLoading=false;dErr="Could not load Discover data ("+e.message+"). It appears after the next update run.";if(state.view==="discover")render();});
}
const nav=document.querySelector("nav.views"),btn=document.createElement("button");
btn.className="view";btn.setAttribute("role","tab");btn.id="v-discover";btn.setAttribute("aria-selected","false");btn.textContent="Discover";
nav.insertBefore(btn,document.getElementById("v-all"));
viewBtns.discover=btn;btn.onclick=()=>{state.view="discover";dData=null;render();};
const baseRender=window.render;
window.render=function(){
  baseRender();
  if(state.view!=="discover")return;
  ["secs","controls","windows","mins","ages","types","themes","regions","cities","langs","allage","rsec","prio","boostrow","geos","sportsrow","qrow"].forEach(i=>{const e=$(i);if(e)e.hidden=true;});
  $("src").hidden=true;setNote("");$("count").textContent="";setMsg("");
  $("app").style.setProperty("--sec","#1a73e8");
  loadD();renderDiscover();
};
})();
