/* Discover tab: story picks ranked for Google Discover, an AI headline helper, and an audit of our own articles. */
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
function vlen(s){try{return [...new Intl.Segmenter("gu",{granularity:"grapheme"}).segment(s)].length;}catch(e){return [...s.replace(/\p{M}/gu,"")].length;}}
function renderPicks(root){
  const p=dData.picks||[];
  root.append(el("h2",null,"Discover Picks"),el("p","dsc-sub","Today's stories ranked by how well they suit Google Discover: human angle, answers a question, everyday interest, trending, local. Grim crime and pure politics rank lower. Score is a guide, not a promise. The \"standard prompt\" and \"image tip\" on each card are the same fixed text for every story of that type, not written for the story itself. For a real angle for a story, use the AI button above."));
  if(!p.length){root.append(el("div","dsc-note","No picks yet. They appear after the next update."));return;}
  if(window.AIBAR){
    const cand=p.slice(0,18);
    const pk=()=>"You are a senior news editor at a Gujarati digital newsroom. Below are today's candidate stories (from many outlets) for Google Discover. Choose the 8 best for OUR audience in Gujarat and write what we should do with each.\n\nOur readers: city traders and investors (gold and silver rates, markets, tax, budget), farmers (weather, માવઠું, crop and APMC prices, schemes), the Gujarati diaspora (visa, immigration), students and job seekers (exams, recruitment), and families (health, prices, fact-checks). Prefer stories that serve one of these groups.\n\nWhat Discover rewards: a human angle, a clear answer or explainer, everyday interest, local relevance, a strong original image. Grim crime, routine politics and press-note stories do poorly.\n\nFor each of your 8 picks, in order of strength, give: title = the original headline exactly as listed; text = three lines starting with '- ': 'Why:' (one line), 'Our headline:' (35 to 85 characters, same language as the original), 'Image:' (what photo to use or shoot).\n\nRules: use only facts in the listed headline. Do not invent details. If a story needs checking before we run it, say so in Why.\n\nCandidates (score = our rule score, outlets = how many covered it):\n"+cand.map((x,i)=>(i+1)+". "+x.title.slice(0,120)+" ["+(KIND[x.kind]||x.kind)+", "+x.outlets+" outlet"+(x.outlets>1?"s":"")+", score "+x.score+"]").join("\n");
    const bx=el("div","dsc-box");bx.append(AIBAR.make(pk,"AI picks",{key:"picks",plan:true,allLabel:"Copy all picks",btn:"⭐ Pick for me"}));root.append(bx);
  }
  const g=el("div","dsc-grid");
  p.forEach(x=>{
    const c=el("article","dsc-card");c.style.setProperty("--dc",col(x.score));
    const top=el("div","dsc-top"),ring=el("div","dsc-ring");ring.style.setProperty("--p",x.score);ring.append(el("span",null,String(x.score)));
    const h=el("h3");const a=el("a",null,x.title);a.href=x.link;a.target="_blank";a.rel="noopener noreferrer";h.append(a);
    const w=el("div");w.append(h,el("div","dsc-meta",KIND[x.kind]+" · "+x.outlets+" outlet"+(x.outlets>1?"s":"")+" · "+ago(x.published)));
    top.append(ring,w);c.append(top);
    const why=el("div","dsc-why");(x.priority||[]).forEach(q=>why.append(el("span",null,"★ "+q)));x.why.forEach(q=>why.append(el("span",null,q)));c.append(why);
    const d1=el("div","dsc-do");d1.append(el("b",null,"Standard prompt for this type of story: "),x.angle);c.append(d1);
    const d2=el("div","dsc-do");d2.append(el("b",null,"Standard image tip: "),x.image_tip);c.append(d2);
    g.append(c);});
  root.append(g);
}
function renderChecker(root){
  root.append(el("h2",null,"Headline helper"),el("p","dsc-sub","Paste a BBC story link, or a headline, or the article text or key facts, in Gujarati or English. Press Improve my headline. AI writes 10 headlines across 5 angles (impact, curiosity, data, conflict, question), 55 to 85 characters each."));
  const box=el("div","dsc-box"),ta=document.createElement("textarea");ta.className="dsc-in";ta.placeholder="Paste your headline, or the article text or key facts...";ta.value=dText;
  const cnt=el("div","small");
  const aiPrompt=()=>{const t=ta.value.trim().slice(0,4500);if(!t)return"";
    return "You are a senior sub-editor at a Gujarati digital newsroom and an expert in Google Discover optimisation. Your goal is to write headlines that earn high click-through from passive mobile scrollers while strictly following Google's anti-clickbait policies.\n\nRead the headline, article text or key facts below and write 10 headline options across 5 angles (2 options per angle).\n\nSTRICT RULES:\n1. State the main fact. A reader who sees only the headline must understand what happened. Never hold the answer back: curiosity must come from a real, specific detail, not from missing information. Specific beats mysterious.\n2. No clickbait or exaggeration: every headline must be 100% supported by the text. Never use tropes like 'You won't believe', 'Shocking' or 'Here's why'.\n3. Use active, specific verbs (warns, reveals, halts, reshapes, challenges) instead of weak ones (says, shares, announces).\n4. Every headline must be between 55 and 85 characters so it reads cleanly on a mobile feed.\n5. Clarity over cleverness: simple everyday language. Avoid vague pronouns such as 'this' or 'it'.\n6. Use local, concrete anchors: numbers, timelines, places and key people when the text has them.\n7. Write in the same language as the original (Gujarati stays Gujarati). Use only facts in the text. Do not invent names, numbers or quotes.\n8. Put the main subject people would search for (place, person or topic) in the first 3 to 4 words.\n9. Where the text names a district or city, keep it (Ahmedabad, Surat, Rajkot, Vadodara, Kutch, Banaskantha, Jamnagar, Bhavnagar and so on) rather than a vague 'Gujarat'.\n10. Keep common English words in Gujarati script (વિઝા, બજેટ, હાઈકોર્ટ, સુપ્રીમ કોર્ટ, રિપોર્ટ, ડિજિટલ) instead of hard translations.\n\nThe 5 angles, each as one section (title = the angle name). The 10 headlines must lead with different facts and have different sentence shapes, not be rewordings of each other:\n- Angle 1: Reader Impact (who is affected and how, in plain words)\n- Angle 2: The Specific Detail (the single most concrete or human detail, stated plainly)\n- Angle 3: Number or Timeline (lead with the figure, date or deadline)\n- Angle 4: Contrast or Conflict (before and after, or claim and response)\n- Angle 5: Plain Explainer (a statement of what the news means; use a question in at most one headline in the whole set)\n\nIn each section, put the 2 headlines on separate lines, each starting with '- '. Do not count characters yourself.\n\nARTICLE DETAILS:\n"+t;};
  if(window.AIBAR&&AIBAR.linkRow)box.append(AIBAR.linkRow(ta));box.append(ta,cnt,window.AIBAR?AIBAR.make(aiPrompt,"AI headline rewrite",{key:"head",btn:"✍ Improve my headline",plan:true,count:true,temp:0.75,check:()=>ta.value,allLabel:"Copy all headlines"}):el("p",null,"The AI bar did not load. Refresh the page."));root.append(box);
  const draw=()=>{dText=ta.value;const n=vlen(ta.value.trim());cnt.textContent=n?n+" characters":"";};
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
  if(window.AIBAR){
    const arts=a.articles.slice(0,12);
    const pk=()=>"You are a senior news editor at a Gujarati digital newsroom. Review our own recent article headlines for Google Discover. For each headline give an honest verdict and a better version.\n\nFor each headline: title = the original headline exactly; text = three lines starting with '- ': 'Verdict:' (Strong, OK or Weak, with one reason), 'Better headline:' (35 to 85 characters, same language, key fact first, no clickbait), 'Image idea:' (what lead image would suit it).\n\nRules: use only facts in the headline. Do not invent details. The technical checks (image size, dates, structured data) are done separately, so judge only the headline and image idea.\n\nHeadlines:\n"+arts.map((x,i)=>(i+1)+". "+String(x.title||x.url).slice(0,140)).join("\n");
    const bx=el("div","dsc-box");bx.append(AIBAR.make(pk,"AI headline review",{key:"audit",plan:true,allLabel:"Copy all",btn:"🔎 Check and suggest"}));root.append(bx);
  }
  const sum=el("div","dsc-box");sum.append(el("b",null,"Average score "+a.avg+" across "+a.checked+" latest articles"));
  if(a.same_scores)sum.append(el("div","small","All articles have the same score because most of these checks look at the site's page template (image rule, robots tag, https), which is the same on every article. Only the headline and image checks differ from article to article."));
  if((a.common||[]).length){const ul=el("ul","dsc-ck");a.common.forEach(f=>{const li=el("li");li.append(el("span","no","✗"),el("span",null,f.label+" — failing on "+f.count+" of "+a.checked));li.append(el("span","small",f.fix));ul.append(li);});sum.append(el("div","small","Fix these first:"),ul);}
  root.append(sum);
  a.articles.forEach(x=>{
    const d=el("details","dsc-art"),s=document.createElement("summary"),ring=el("div","dsc-ring");ring.style.setProperty("--p",x.score);ring.style.setProperty("--dc",col(x.score));ring.append(el("span",null,String(x.score)));
    const t=el("div");const ln=el("a",null,x.title||x.url);ln.href=x.url;ln.target="_blank";ln.rel="noopener noreferrer";t.append(ln);if(x.error)t.append(el("div","small",x.error));
    if(x.total)t.append(el("div","small",x.passed+" of "+x.total+" checks passed"));
    if(x.title_matches===false)t.append(el("div","small","⚠ The page we opened has a different headline ("+(x.page_title||"").slice(0,70)+"). The headline checks below describe that page, so check the link."));
    s.append(ring,t);d.append(s);
    const ul=el("ul","dsc-ck");(x.checks||[]).forEach(c=>{const li=el("li");li.append(el("span",c.ok?"yes":"no",c.ok?"✓":"✗"),el("span",null,c.label+(c.detail?" ("+c.detail+")":"")));if(!c.ok&&c.fix)li.append(el("span","small",c.fix));ul.append(li);});d.append(ul);root.append(d);});
}
function renderDiscover(){
  const page=$("page");page.innerHTML="";
  $("hint").textContent="Tools for Google Discover: which stories to push, better headline versions, and whether our articles are set up right.";
  if(dErr){page.append(el("p",null,dErr));return;}
  if(!dData){page.append(el("p",null,"Loading..."));return;}
  const root=el("div","dsc"),tabs=el("div","dsc-tabs");
  [["picks","⭐ Discover Picks"],["head","✍ Headline helper"],["audit","🔎 Site audit"]].forEach(([k,t])=>{const b=el("button",null,t);b.type="button";b.setAttribute("aria-pressed",String(dTab===k));b.onclick=()=>{dTab=k;render();};tabs.append(b);});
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
