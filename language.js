/* ભાષા તપાસ tab: language mentor + BBC guidelines check. It points out problems and suggests fixes; it never rewrites or translates. */
(function(){
const css=`
.lg h2{margin:4px 0 2px;font-family:var(--serif);font-size:23px}
.lg .sp-sub{color:var(--muted);font-size:14.5px;margin:0 0 14px}
.lg-it{border-top:1px dashed var(--line);padding:8px 0}
.lg-it .bad{background:#fde8e8;color:#8a1f1f;border-radius:5px;padding:1px 5px;text-decoration:line-through}
.lg-it .fix{background:#e3f6e8;color:#14532d;border-radius:5px;padding:1px 5px;font-weight:700}
.lg-it .why{display:block;color:var(--muted);font-size:14px;margin-top:3px}
.lg-it.miss{opacity:.6}
.lg-sec{font-size:12.5px;font-weight:800;color:var(--muted);text-transform:uppercase;letter-spacing:.05em;margin:12px 0 2px}
.lg-ok{font-weight:700;margin:8px 0}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
let lText="",lOut=null,lQ="",lAns="",lBusy=false,lMsg="",lRules=null;
const norm=s=>String(s||"").replace(/[“”"‘’'`]/g,"").replace(/\s+/g," ").trim();
function vlen(s){try{return [...new Intl.Segmenter("gu",{granularity:"grapheme"}).segment(s)].length;}catch(e){return [...s.replace(/\p{M}/gu,"")].length;}}
function loadRules(cb){if(lRules!==null)return cb();fetch("language_rules.txt?"+Date.now()).then(r=>r.ok?r.text():"").catch(()=>"").then(t=>{lRules=(t||"").trim().slice(0,3500);cb();});}

const BASE="You are a senior news editor at a Gujarati digital newsroom, working as editorial quality-assurance reviewer and Gujarati language mentor for the BBC News Gujarati team.\n\nSTRICT RULES:\n1. Never rewrite the story, never write a headline or an intro, never translate. Only point out problems in the COPY below and say how to fix each one.\n2. Every item is ONE line: the exact words from the copy (copied character for character, in quotes), then ' → ' and the suggested fix, then ' | ' and a short reason in Gujarati that names the rule. For BBC and fact items, where no fix is possible, write: the exact words, then ' | ' and the reason.\n3. The spelling standard is the Sarth Gujarati Jodani Kosh. If you are not sure of the standard spelling or rule, write 'ચકાસો' as the fix and say you are not sure. Never invent a rule and never claim a spelling you are not sure of.\n4. Write reasons in Gujarati. Maximum 12 items per section. Skip a section that has nothing wrong. Do not pad.\n5. Do not flag a word just because it is rare. Do not flag names of people or places as spelling errors unless the same name is written two different ways in the copy.\n\nReturn these sections (title = the exact name), each line starting with '- ':\n- 'જોડણી અને અનુસ્વાર' (short/long vowels, anusvar, conjuncts)\n- 'વ્યાકરણ અને વાક્યરચના' (gender and number agreement, tense, punctuation, sentences that are too long or unclear)\n- 'શબ્દપસંદગી' (hard, wrong or unnatural words and idioms; suggest the simpler standard word)\n- 'લિપ્યંતરણ' (names and foreign words written in Gujarati script)\n- 'BBC માર્ગદર્શિકા' (privacy, victim anonymity, minors, sub judice and court reporting, impartiality, allegations without attribution, user-generated content, loaded or sensational words; name the principle)\n- 'તથ્ય ચકાસો' (names, numbers, dates and legal details to check against a record; say WHAT to check; never say whether it is true)\n";
function checkPrompt(t){return BASE+(lRules?"\nTEAM LANGUAGE RULES (follow these first):\n"+lRules+"\n":"")+"\nCOPY:\n"+t.slice(0,5500);}
function askPrompt(q){return "You are a senior news editor at a Gujarati digital newsroom, acting as Gujarati language mentor for the BBC News Gujarati team. Answer the question below about Gujarati spelling, grammar, usage, idioms or transliteration of a name, in simple Gujarati, in at most 6 lines, naming the rule. Give the correct form with one example. If you are not sure, say so plainly and tell them to check the Sarth Jodani Kosh. Do not translate any text and do not write any story or headline.\n"+(lRules?"\nTEAM LANGUAGE RULES:\n"+lRules+"\n":"")+"\nQUESTION:\n"+q.slice(0,1500);}

function parseLine(l){l=l.replace(/^\s*[-•*]\s*/,"").trim();let quote=l,fix="",why="";
  const a=l.indexOf("→");let rest="";
  if(a>=0){quote=l.slice(0,a);rest=l.slice(a+1);const p=rest.indexOf("|");if(p>=0){fix=rest.slice(0,p);why=rest.slice(p+1);}else fix=rest;}
  else{const p=l.indexOf("|");if(p>=0){quote=l.slice(0,p);why=l.slice(p+1);}}
  return {quote:quote.trim().replace(/^[“"'‘]+|[”"'’]+$/g,""),fix:fix.trim().replace(/^[“"'‘]+|[”"'’]+$/g,""),why:why.trim()};}

function draw(res){res.innerHTML="";if(!lOut)return;
  const src=norm(lOut.src);let n=0,miss=0;
  lOut.items.forEach(it=>{const lines=String(it.text||"").split("\n").map(x=>x.trim()).filter(Boolean);if(!lines.length)return;
    const sec=el("div","lg-sec",it.title||"");res.append(sec);
    lines.forEach(l=>{const p=parseLine(l);if(!p.quote)return;n++;
      const found=src.indexOf(norm(p.quote))>=0;if(!found)miss++;
      const d=el("div","lg-it"+(found?"":" miss"));
      const row=el("div");row.append(el("span","bad",p.quote));
      if(p.fix){row.append(document.createTextNode("  →  "));row.append(el("span","fix",p.fix));}
      d.append(row);if(p.why)d.append(el("span","why",p.why));
      if(!found)d.append(el("div","aiflag","⚠ આ શબ્દો તમારા લખાણમાં મળ્યા નહીં. AI ની ભૂલ હોઈ શકે, અવગણો."));
      if(p.fix&&p.fix!=="ચકાસો"){const b=el("button",null,"📋 કૉપી સુધારો");b.type="button";b.onclick=()=>AIBAR.copyText(p.fix).then(()=>{b.textContent="✓ કૉપી થયું";setTimeout(()=>b.textContent="📋 કૉપી સુધારો",1500);});d.append(b);}
      res.append(d);});});
  if(!n)res.append(el("div","lg-ok","✓ AI ને કોઈ મુદ્દો મળ્યો નહીં. છતાં અંતિમ ચકાસણી તમારે જ કરવી."));}

function render_(){
  const page=$("page");page.innerHTML="";
  $("hint").textContent="લખાણ મૂકો, ભૂલો અને BBC નિયમોની ચિંતાઓ મળશે. AI લખાણ ફરી લખતું નથી અને અનુવાદ કરતું નથી.";
  const root=el("div","lg sp");
  root.append(el("h2",null,"ભાષા તપાસ"),el("p","sp-sub","BBC લિંક કે તમારું લખાણ મૂકો. AI જોડણી, વ્યાકરણ, લિપ્યંતરણ, BBC માર્ગદર્શિકા અને ચકાસવાના તથ્યો બતાવે છે અને સુધારો સૂચવે છે. તે આખી સ્ટોરી ફરી લખતું નથી, અનુવાદ કરતું નથી."));
  const c1=AIBAR.card("lang:check"),inf=AIBAR.INFO["lang:check"],box=el("div");
  const ta=document.createElement("textarea");ta.className="sp-in";ta.placeholder="અહીં તમારું લખાણ કે સ્ટોરી પેસ્ટ કરો...";ta.value=lText;
  const cnt=el("div","sp-cnt"),row=el("div","row"),go=el("button","go",inf.btn),msg=el("div","msg"),res=el("div","res");go.type="button";row.append(go);
  const upd=()=>{lText=ta.value;const t=ta.value.trim();cnt.textContent=t?vlen(t)+" અક્ષર"+(t.length>5500?" · ફક્ત પહેલા 5500 અક્ષર તપાસાશે":""):"";};ta.addEventListener("input",upd);upd();
  c1.append(AIBAR.linkRow(ta,null,()=>go.click()),ta,cnt,row,AIBAR.sensRow(),msg,res);root.append(c1);
  if(lOut)draw(res);if(lMsg)msg.textContent=lMsg;
  let tm=null;
  go.onclick=()=>{if(lBusy)return;const t=ta.value.trim();if(t.length<20){msg.textContent="પહેલાં લખાણ મૂકો.";return;}
    lBusy=true;go.disabled=true;go.textContent="AI તપાસી રહ્યું છે…";const t0=Date.now();
    tm=setInterval(()=>{if(!document.body.contains(msg)){clearInterval(tm);return;}msg.textContent="તપાસી રહ્યા છે… "+Math.round((Date.now()-t0)/1000)+" સેકન્ડ. પેજ બંધ ન કરશો.";},1000);
    loadRules(()=>AIBAR.ask(checkPrompt(t),r=>{clearInterval(tm);lBusy=false;go.disabled=false;go.textContent=inf.btn;
      if(r.error){lMsg=r.error;msg.textContent=lMsg;return;}
      lOut={items:r.items,src:t.slice(0,5500)};lMsg="આ AI ની સલાહ છે, અંતિમ નિર્ણય તમારો. ખાસ કરીને જોડણીમાં 'ચકાસો' હોય ત્યાં જોડણીકોશ જુઓ."+(r.model?" [AI: "+r.model+"]":"")+(typeof r.left==="number"?" · આજે Google ની બાકી વિનંતી: "+r.left:"");
      if(document.body.contains(res)){msg.textContent=lMsg;draw(res);}},{plan:true,temp:0.2,timeout:100}));};
  /* quick question */
  const c2=AIBAR.card("lang:ask"),inf2=AIBAR.INFO["lang:ask"],qi=document.createElement("textarea");qi.className="sp-in";qi.style.minHeight="70px";qi.placeholder="દા.ત. 'ઉપલબ્ધ' કે 'ઉપલબ્ધ્ય'? Benjamin Netanyahu ગુજરાતીમાં કેવી રીતે લખાય?";qi.value=lQ;qi.addEventListener("input",()=>{lQ=qi.value;});
  const r2=el("div","row"),g2=el("button","go",inf2.btn),m2=el("div","msg"),a2=el("div","res");g2.type="button";r2.append(g2);c2.append(qi,r2,m2,a2);root.append(c2);
  if(lAns)a2.append(el("div","opt",lAns));
  g2.onclick=()=>{const q=qi.value.trim();if(q.length<3){m2.textContent="પહેલાં સવાલ લખો.";return;}g2.disabled=true;g2.textContent="AI વિચારી રહ્યું છે…";m2.textContent="";
    loadRules(()=>AIBAR.ask(askPrompt(q),r=>{g2.disabled=false;g2.textContent=inf2.btn;if(r.error){m2.textContent=r.error;return;}
      const t=(r.items||[]).map(x=>x.text+(x.why?"\n"+x.why:"")).join("\n\n");lAns=t;a2.innerHTML="";a2.append(el("div","opt",t));
      m2.textContent="આ AI ની સલાહ છે. જોડણી માટે સાર્થ જોડણીકોશ જુઓ."+(r.model?" [AI: "+r.model+"]":"");},{temp:0.2,timeout:100}));};
  root.append(el("div","sp-note","અપ્રકાશિત સ્ટોરી અને પીડિત કે સગીરની વિગતો માટે ન્યૂઝરૂમ નીતિ પાળો. ચાલુ કરેલું 🔒 હોય ત્યારે લખાણ Google ને મોકલાતું નથી. AI જોડણીકોશ જોઈને નથી તપાસતું, તેથી તેની જોડણીની સલાહ અંતિમ ન ગણવી."));
  page.append(root);
}
const nav=document.querySelector("nav.views"),btn=document.createElement("button");
btn.className="view";btn.setAttribute("role","tab");btn.id="v-language";btn.setAttribute("aria-selected","false");btn.textContent="ભાષા તપાસ";
nav.insertBefore(btn,document.getElementById("v-all"));
viewBtns.language=btn;btn.onclick=()=>{state.view="language";render();};
const baseRender=window.render;
window.render=function(){
  baseRender();
  if(state.view!=="language")return;
  ["secs","controls","windows","mins","ages","types","themes","regions","cities","langs","allage","rsec","prio","boostrow","geos","sportsrow","qrow"].forEach(i=>{const e=$(i);if(e)e.hidden=true;});
  $("src").hidden=true;setNote("");$("count").textContent="";setMsg("");
  $("app").style.setProperty("--sec","#5b3cc4");
  render_();
};
})();
