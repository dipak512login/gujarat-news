/* ભાષા તપાસ tab: language mentor + BBC guidelines check. It points out problems and suggests fixes; it never rewrites or translates. */
(function(){
/* Proof Check is shown on the test copy only for now */
if(!/\/test(\/|$)/.test(location.pathname))return;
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
.lg-sn{font-size:12px;font-weight:800;background:#e7f5ff;color:#1864ab;border-radius:999px;padding:1px 8px;margin-right:6px}
.lg-st{font-size:12.5px;font-weight:800;border-radius:999px;padding:2px 10px}
.lg .sp-src{margin-top:4px}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
let lText="",lSrc="",lOut=null,lQ="",lAns="",lBusy=false,lMsg="",lRules=null;
const norm=s=>String(s||"").replace(/[“”"‘’'`]/g,"").replace(/\s+/g," ").trim();
function vlen(s){try{return [...new Intl.Segmenter("gu",{granularity:"grapheme"}).segment(s)].length;}catch(e){return [...s.replace(/\p{M}/gu,"")].length;}}
function loadRules(cb){if(lRules!==null)return cb();fetch("language_rules.txt?"+Date.now()).then(r=>r.ok?r.text():"").catch(()=>"").then(t=>{lRules=(t||"").trim().slice(0,3500);cb();});}

const BASE="You are a senior news editor at a Gujarati digital newsroom, working as editorial quality-assurance reviewer and Gujarati language mentor for the BBC News Gujarati team.\n\nSTRICT RULES:\n1. Never rewrite the story, never write a headline or an intro, never translate. Only point out problems in the COPY below and say how to fix each one.\n2. Every item is ONE line: the exact words from the copy (copied character for character, in quotes), then ' → ' and the suggested fix, then ' | ' and a short reason in Gujarati that names the rule. For BBC and fact items, where no fix is possible, write: the exact words, then ' | ' and the reason.\n3. The spelling standard is the Sarth Gujarati Jodani Kosh. If you are not sure of the standard spelling or rule, write 'ચકાસો' as the fix and say you are not sure. Never invent a rule and never claim a spelling you are not sure of.\n4. Write reasons in Gujarati. Maximum 15 items per section. Skip a section that has nothing wrong. Do not pad.\n5. Do not flag a word just because it is rare. Do not flag names of people or places as spelling errors unless the same name is written two different ways in the copy.\n\nHOW TO WORK: the COPY is split into numbered sentences like [3]. Read EVERY sentence and EVERY word, one by one, in order, and think about each word before you decide. Do not stop after the first problems; check all sentences. Start every line with the sentence number in square brackets, for example: - [3] “exact words” → fix | reason.\n\nReturn these sections (title = the exact name), each line starting with '- ':\n- 'જોડણી અને અનુસ્વાર' (short/long vowels, anusvar, conjuncts)\n- 'વ્યાકરણ અને વાક્યરચના' (gender and number agreement, tense, punctuation, sentences that are too long or unclear)\n- 'શબ્દપસંદગી' (hard, wrong or unnatural words and idioms; suggest the simpler standard word)\n- 'લિપ્યંતરણ' (names and foreign words written in Gujarati script)\n- 'BBC માર્ગદર્શિકા' (privacy, victim anonymity, minors, sub judice and court reporting, impartiality, allegations without attribution, user-generated content, loaded or sensational words). For each item the reason must START with the clause name in English, exactly from this list (BBC Editorial Guidelines 2025), then a short Gujarati explanation: Section 2: Impartiality; Section 3: Accuracy; Section 4: Conflicts of Interest; Section 5: Harm and Offence; Section 6: Fairness; Section 7: Privacy; Section 8: Crime and Anti-Social Behaviour; Section 9: Children and Young People as Contributors; Section 10: Politics and Public Policy; Section 11: Statistics, Data, Polls and Surveys; Section 12: War, Terror and Extreme Violence, Disaster and Disorder. Use no other section number or name. In 'જોડણી', 'વ્યાકરણ' and 'શબ્દપસંદગી' reasons, name the TEAM LANGUAGE RULES number (like R3) when one applies\n- 'તથ્ય ચકાસો' (names, numbers, dates and legal details to check against a record; say WHAT to check; never say whether it is true)\n";
function askPrompt(q){return "You are a senior news editor at a Gujarati digital newsroom, acting as Gujarati language mentor for the BBC News Gujarati team. Answer the question below about Gujarati spelling, grammar, usage, idioms or transliteration of a name, in simple Gujarati, in at most 6 lines, naming the rule. Give the correct form with one example. If you are not sure, say so plainly and tell them to check the Sarth Jodani Kosh. Do not translate any text and do not write any story or headline.\n"+(lRules?"\nTEAM LANGUAGE RULES:\n"+lRules+"\n":"")+"\nQUESTION:\n"+q.slice(0,1500);}

const GD="૦૧૨૩૪૫૬૭૮૯";
const ndig=t=>String(t||"").replace(/[૦-૯]/g,c=>String(GD.indexOf(c)));
const hasGu=t=>/[઀-૿]/.test(t);
function guRatio(t){const l=(String(t).match(/[A-Za-z઀-૿]/g)||[]);if(!l.length)return 0;return l.filter(c=>/[઀-૿]/.test(c)).length/l.length;}
function sentences(t){return String(t||"").split(/(?<=[।.!?])\s+|\n+/).map(x=>x.trim()).filter(x=>x.length>1);}
function numbered(list,from){return list.map((x,i)=>"["+(from+i+1)+"] "+x).join("\n");}
function chunks(list,max){const out=[];let cur=[],len=0,start=0;list.forEach((x,i)=>{if(cur.length&&len+x.length>max){out.push({from:start,list:cur});cur=[];len=0;start=i;}cur.push(x);len+=x.length;});if(cur.length)out.push({from:start,list:cur});return out;}
const MAXC=6000,CH=2000;
function langPrompt(ch){return BASE+(lRules?"\nTEAM LANGUAGE RULES (follow these first):\n"+lRules+"\n":"")+"\nCOPY:\n"+numbered(ch.list,ch.from);}
function factPrompt(ch,src){return "You are a senior news editor at a Gujarati digital newsroom (BBC News Gujarati standards), acting as fact-checker. Compare the COPY with the SOURCES, claim by claim.\n\nHOW TO WORK: the COPY is split into numbered sentences like [3]. Read EVERY sentence. For each sentence find every checkable claim: numbers, amounts, percentages, dates, days, names, titles and designations, places, who did what, quotes, attributions (who said it), cause and effect, and strength words (confirmed, alleged, claimed, arrested, convicted). Think about each claim and find the matching passage in the SOURCES before you decide. The COPY may be Gujarati and the SOURCES may be English or Gujarati: compare the meaning, and compare numbers and names exactly.\n\nReport ONLY the claims that have a problem, one per line, each starting with '- ':\n- [sentence number] “exact words from the COPY, copied character for character” → STATUS | reason in Gujarati; sources say: “a short quote from the SOURCES, maximum 12 words”\nSTATUS must be exactly one of: CONTRADICTS (sources say something different), NOT IN SOURCES (no support found), CHANGED (a number, name, date, title or place differs), STRONGER (copy is stronger or more certain than the sources), ATTRIBUTION (who said or did it is missing or different).\nIf a claim is fine, do not list it. Last line of your answer: '- SUMMARY → checked N claims, M fully supported'.\n\nRules: use ONLY the SOURCES text below. Never use outside knowledge. Never say something is true or false in the real world, only whether the SOURCES support the copy. If the SOURCES do not cover a sentence, say NOT IN SOURCES. Return one section with title 'સ્ત્રોત સાથે સરખામણી'.\n"+(ch.from?"":"")+"\nCOPY:\n"+numbered(ch.list,ch.from)+"\n\nSOURCES:\n"+src.slice(0,MAXC);}
function parseLine(l){l=l.replace(/^\s*[-•*]\s*/,"").trim();let sn=0;const m0=l.match(/^\[(\d+)\]\s*/);if(m0){sn=+m0[1];l=l.slice(m0[0].length);}
  let quote=l,fix="",why="";
  const a=l.indexOf("→");let rest="";
  if(a>=0){quote=l.slice(0,a);rest=l.slice(a+1);const p=rest.indexOf("|");if(p>=0){fix=rest.slice(0,p);why=rest.slice(p+1);}else fix=rest;}
  else{const p=l.indexOf("|");if(p>=0){quote=l.slice(0,p);why=l.slice(p+1);}}
  return {sn:sn,quote:quote.trim().replace(/^[“"'‘]+|[”"'’]+$/g,""),fix:fix.trim().replace(/^[“"'‘]+|[”"'’]+$/g,""),why:why.trim()};}

/* instant checks that need no AI: they always run, and never guess */
function quick(copy,src){
  const out=[],S=sentences(copy),push=(sec,sn,quote,why)=>out.push({sec:sec,sn:sn,quote:quote,why:why});
  S.forEach((s,i)=>{const n=i+1;
    let m;
    if((m=s.match(/(\S{2,})\s+\1(?=\s|[,.।!?]|$)/)))push("Quick checks",n,m[0],"એ જ શબ્દ બે વાર લખાયો છે.");
    if((m=s.match(/\S*\s+[,.।!?;:]\S*/)))push("Quick checks",n,m[0].trim(),"વિરામચિહ્ન પહેલાં ખાલી જગ્યા છે.");
    if(/[“”"]/.test(s)){const q=(s.match(/[“”]/g)||[]),d=(s.match(/"/g)||[]).length;const o=(s.match(/“/g)||[]).length,c=(s.match(/”/g)||[]).length;if(o!==c||d%2)push("Quick checks",n,s.slice(0,60),"અવતરણ ચિહ્ન ખૂલ્યું છે પણ બંધ થયું નથી (કે ઊલટું).");}
    if(hasGu(s)){const lat=(s.match(/\b[A-Za-z][A-Za-z.\-]{2,}\b/g)||[]).filter(w=>!/^(BBC|UK|USA|IPL|GST|PM|CM|GPSC|GSSSB|TET|TAT|ATM|PAN|OTP|FIR|CCTV|WhatsApp|Facebook|Instagram|YouTube)$/i.test(w));
      if(lat.length)push("Quick checks",n,lat.slice(0,4).join(", "),"ગુજરાતી વાક્યમાં અંગ્રેજી શબ્દ બાકી છે. જાણી જોઈને ન હોય તો ગુજરાતી લિપિમાં લખો.");}
  });
  if(/[૦-૯]/.test(copy)&&/\d/.test(copy.replace(/[૦-૯]/g,"")))push("Quick checks",0,"ગુજરાતી અને અંગ્રેજી આંકડા ભેગા","આખા લખાણમાં એક જ પ્રકારના આંકડા રાખો (ગુજરાતી કે અંગ્રેજી).");
  if(/ {2,}/.test(copy.replace(/\n/g," ")))push("Quick checks",0,"બેવડી ખાલી જગ્યા","લખાણમાં એક કરતાં વધુ ખાલી જગ્યા ઉપરાઉપરી છે.");
  const sn=ndig(String(src||"")).replace(/(\d),(?=\d)/g,"$1");
  if(src&&src.trim().length>30){
    const have=new Set((sn.match(/\d+(?:\.\d+)?/g)||[]).map(x=>x.replace(/^0+(?=\d)/,"")));
    const seen=new Set();
    S.forEach((s,i)=>{(ndig(s).replace(/(\d),(?=\d)/g,"$1").match(/\d+(?:\.\d+)?/g)||[]).forEach(x=>{const k=x.replace(/^0+(?=\d)/,"");if(k.length<2||seen.has(k+"@"+i))return;seen.add(k+"@"+i);if(!have.has(k))push("Numbers not found in sources",i+1,x,"આ આંકડો સ્ત્રોતના લખાણમાં મળ્યો નહીં. સ્ત્રોત ખોલીને ચકાસો (શબ્દોમાં લખેલો આંકડો હોય તો સરખાવો).");});});
    if(guRatio(src)>=0.3){const ns=norm(src);
      (copy.match(/[“"][^”"]{18,}[”"]/g)||[]).forEach(q=>{const t=norm(q);if(t.split(" ").length>=4&&ns.indexOf(t)<0)push("Quotes not found word for word in sources",0,q.replace(/^[“"]|[”"]$/g,""),"સ્ત્રોતમાં આ અવતરણ શબ્દશઃ મળ્યું નહીં. ફેરફાર થયો હોય તો અવતરણ ચિહ્ન ન વાપરો કે સ્ત્રોત મુજબ સુધારો.");});}
  }
  return out;
}
const FS={"CONTRADICTS":["#fde8e8","#8a1f1f","સ્ત્રોતથી વિરુદ્ધ"],"NOT IN SOURCES":["#fff3bf","#7c5e00","સ્ત્રોતમાં નથી"],"CHANGED":["#ffe8cc","#a04a00","બદલાયેલું"],"STRONGER":["#f3d9fa","#6b2c91","સ્ત્રોત કરતાં વધુ મજબૂત"],"ATTRIBUTION":["#d0ebff","#1864ab","કોણે કહ્યું / કર્યું"]};
function verdict(){if(!lOut)return null;const its=[];(lOut.items||[]).forEach(it=>String(it.text||"").split("\n").forEach(l=>{const p=parseLine(l);if(p.quote&&!/^SUMMARY$/i.test(p.quote))its.push({t:it.title||"",p:p});}));
  const st=x=>FS[(x.p.fix||"").toUpperCase()],cnt=k=>its.filter(x=>x.t.indexOf(k)===0).length;
  const con=its.filter(x=>(x.p.fix||"").toUpperCase()==="CONTRADICTS").length,bbc=cnt("BBC"),unv=its.filter(x=>{const s=(x.p.fix||"").toUpperCase();return s==="NOT IN SOURCES"||s==="CHANGED"||s==="ATTRIBUTION"||s==="STRONGER";}).length,lang=cnt("જોડણી")+cnt("વ્યાકરણ"),q=(lOut.quick||[]).length;
  if(con)return {c:"#b3261e",h:"અટકાવો — સ્ત્રોત સાથે વિરોધ",w:con+" દાવો સ્ત્રોતથી વિરુદ્ધ છે. પહેલા આ ઉકેલો."};
  if(bbc)return {c:"#b3261e",h:"પહેલાં ચકાસો — BBC માર્ગદર્શિકા",w:bbc+" લીટી BBC Editorial Guidelines મુજબ તપાસવી જરૂરી."};
  if(unv)return {c:"#b26a00",h:"પહેલાં ચકાસો — તથ્ય",w:unv+" દાવો સ્ત્રોતમાં મળ્યો નહીં કે બદલાયો છે."};
  if(lang+q>=6)return {c:"#b26a00",h:"પહેલાં સુધારો — ભાષા",w:(lang+q)+" ભાષાના મુદ્દા મળ્યા."};
  if(!lOut.summary&&!(lOut.src&&lOut.hasSrc))return {c:"#555",h:"અધૂરી તપાસ",w:"સ્ત્રોત વગર તથ્ય તપાસાયા નથી. સંપાદક નિર્ણય કરે."};
  return {c:"#1b6e3c",h:"મોટી સમસ્યા મળી નહીં",w:"આ ‘તૈયાર’ નથી. અંતિમ નિર્ણય સંપાદકનો."};}
function draw(res){res.innerHTML="";if(!lOut)return;
  {const v=verdict();if(v&&(lOut.items.length||lOut.done)){const b=el("div","lg-ok");b.style.cssText="border-left:5px solid "+v.c+";padding:8px 10px;margin:6px 0;font-weight:600;color:"+v.c;b.textContent="નિર્ણય: "+v.h;b.append(el("div","why",v.w));res.append(b);}}
  const src=norm(lOut.src);let n=0;
  const secHead=t=>{res.append(el("div","lg-sec",t));};
  if(lOut.quick&&lOut.quick.length){
    const by={};lOut.quick.forEach(q=>{(by[q.sec]=by[q.sec]||[]).push(q);});
    Object.keys(by).forEach(k=>{secHead(k);by[k].forEach(q=>{n++;const d=el("div","lg-it"),row=el("div");if(q.sn)row.append(el("span","lg-sn","વાક્ય "+q.sn));row.append(el("span","bad",q.quote));d.append(row,el("span","why",q.why));res.append(d);});});}
  (lOut.items||[]).forEach(it=>{const lines=String(it.text||"").split("\n").map(x=>x.trim()).filter(Boolean);if(!lines.length)return;
    const sec=el("div","lg-sec",it.title||"");res.append(sec);
    lines.forEach(l=>{const p=parseLine(l);if(!p.quote)return;
      if(/^SUMMARY$/i.test(p.quote)){lOut.summary=p.fix||p.why;return;}
      n++;
      const found=src.indexOf(norm(p.quote))>=0;
      const d=el("div","lg-it"+(found?"":" miss"));
      const row=el("div");if(p.sn)row.append(el("span","lg-sn","વાક્ય "+p.sn));row.append(el("span","bad",p.quote));
      const st=FS[(p.fix||"").toUpperCase()];
      if(st){const b=el("span","lg-st",st[2]);b.style.background=st[0];b.style.color=st[1];row.append(document.createTextNode("  "),b);}
      else if(p.fix){row.append(document.createTextNode("  →  "));row.append(el("span","fix",p.fix));}
      d.append(row);if(p.why)d.append(el("span","why",p.why));
      if(!found)d.append(el("div","aiflag","⚠ આ શબ્દો તમારા લખાણમાં મળ્યા નહીં. AI ની ભૂલ હોઈ શકે, અવગણો."));
      if(!st&&p.fix&&p.fix!=="ચકાસો"){const b=el("button",null,"📋 Copy fix");b.type="button";b.onclick=()=>AIBAR.copyText(p.fix).then(()=>{b.textContent="✓ Copied";setTimeout(()=>b.textContent="📋 Copy fix",1500);});d.append(b);}
      res.append(d);});});
  if(lOut.summary)res.append(el("div","lg-ok","સ્ત્રોત સાથે સરખામણી: "+lOut.summary));
  if(lOut.notes&&lOut.notes.length)lOut.notes.forEach(t=>res.append(el("div","aiflag",t)));
  if(!n)res.append(el("div","lg-ok","✓ કોઈ મુદ્દો મળ્યો નહીં. છતાં અંતિમ ચકાસણી તમારે જ કરવી."));}

const askP=(p,o)=>new Promise(r=>AIBAR.ask(p,r,o));
async function runAll(copy,srcText,prog,onUpdate){
  const S=sentences(copy.slice(0,MAXC)),parts=chunks(S,CH),hasSrc=srcText&&srcText.trim().length>30;
  lOut={items:[],hasSrc:!!hasSrc,done:false,src:copy.slice(0,MAXC),quick:quick(copy.slice(0,MAXC),srcText),notes:[],summary:""};onUpdate();
  const steps=parts.length+(hasSrc?parts.length:0);let k=0,model="";
  for(const ch of parts){k++;prog("Step "+k+" of "+steps+": reading every word, sentences "+(ch.from+1)+"–"+(ch.from+ch.list.length)+"…");
    const r=await askP(langPrompt(ch),{plan:true,temp:0.1,timeout:100});
    if(r.error){lOut.notes.push("Language check, part "+(parts.indexOf(ch)+1)+": "+r.error);}else{lOut.items=lOut.items.concat(r.items);model=r.model||model;}
    onUpdate();}
  if(hasSrc){for(const ch of parts){k++;prog("Step "+k+" of "+steps+": comparing sentences "+(ch.from+1)+"–"+(ch.from+ch.list.length)+" with the sources…");
    const r=await askP(factPrompt(ch,srcText),{plan:true,temp:0.1,timeout:100});
    if(r.error){lOut.notes.push("Source comparison, part "+(parts.indexOf(ch)+1)+": "+r.error);}else{lOut.items=lOut.items.concat(r.items.map(x=>Object.assign({},x,{title:"સ્ત્રોત સાથે સરખામણી"})));model=r.model||model;}
    onUpdate();}}
  else lOut.notes.push("કોઈ સ્ત્રોત આપ્યો નથી, તેથી તથ્યોની સ્ત્રોત સાથે સરખામણી થઈ નથી. ફક્ત ભાષા અને BBC તપાસ થઈ.");
  if(copy.length>MAXC)lOut.notes.push("ફક્ત પહેલા "+MAXC+" અક્ષર તપાસાયા. બાકીનો ભાગ અલગથી તપાસો.");
  lOut.done=true;onUpdate();return model;}

function render_(){
  const page=$("page");page.innerHTML="";
  $("hint").textContent="Proof Check: લખાણનો દરેક શબ્દ વંચાય છે, પછી સ્ત્રોત સાથે સરખામણી થાય છે. AI લખાણ ફરી લખતું નથી અને અનુવાદ કરતું નથી.";
  const root=el("div","lg sp");
  root.append(el("h2",null,"Proof Check"),el("p","sp-sub","પગલું 1: તમારું લખાણ મૂકો. પગલું 2: સ્ત્રોતનું લખાણ મૂકો (BBC લિંક પણ ચાલે). દરેક વાક્ય અને દરેક શબ્દ તપાસાય છે: જોડણી, વ્યાકરણ, લિપ્યંતરણ, BBC નિયમો, અને દરેક આંકડો, નામ, તારીખ, અવતરણ સ્ત્રોત સાથે મેળવાય છે. આમાં 2 થી 6 AI વિનંતી વપરાય છે."));
  const c1=AIBAR.card("lang:check"),inf=AIBAR.INFO["lang:check"],box=el("div");
  const ta=document.createElement("textarea");ta.className="sp-in";ta.placeholder="1. અહીં તમારું લખાણ કે સ્ટોરી પેસ્ટ કરો...";ta.value=lText;
  const cnt=el("div","sp-cnt"),row=el("div","row"),go=el("button","go","🔍 Run full proof check"),msg=el("div","msg"),res=el("div","res");go.type="button";row.append(go);
  const upd=()=>{lText=ta.value;const t=ta.value.trim();cnt.textContent=t?vlen(t)+" અક્ષર"+(t.length>MAXC?" · ફક્ત પહેલા "+MAXC+" અક્ષર તપાસાશે":""):"";};ta.addEventListener("input",upd);upd();
  const sa=document.createElement("textarea");sa.className="sp-in sp-src";sa.style.minHeight="110px";sa.placeholder="2. સ્ત્રોતનું લખાણ અહીં પેસ્ટ કરો (એક કરતાં વધુ સ્ત્રોત હોય તો બધું એકસાથે). ખાલી રાખશો તો ફક્ત ભાષા તપાસાશે.";sa.value=lSrc;
  const scnt=el("div","sp-cnt"),supd=()=>{lSrc=sa.value;const t=sa.value.trim();scnt.textContent=t?vlen(t)+" અક્ષર"+(t.length>MAXC?" · ફક્ત પહેલા "+MAXC+" અક્ષર વપરાશે":""):"";};sa.addEventListener("input",supd);supd();
  c1.append(el("div","lg-sec","1 · Your story"),AIBAR.linkRow(ta,null,()=>go.click()),ta,cnt,el("div","lg-sec","2 · Sources (for fact comparison)"),AIBAR.linkRow(sa,null,null),sa,scnt,row,AIBAR.sensRow(),msg,res);root.append(c1);
  const redraw=()=>{if(document.body.contains(res))draw(res);};
  if(lOut)draw(res);if(lMsg)msg.textContent=lMsg;
  let tm=null;
  go.onclick=()=>{if(lBusy)return;const t=ta.value.trim();if(t.length<20){msg.textContent="પહેલાં લખાણ મૂકો.";return;}
    lBusy=true;go.disabled=true;go.textContent="Checking…";let cur="";const t0=Date.now();
    tm=setInterval(()=>{if(!document.body.contains(msg)){clearInterval(tm);return;}msg.textContent=cur+" ("+Math.round((Date.now()-t0)/1000)+" સેકન્ડ). પેજ બંધ ન કરશો.";},1000);
    loadRules(()=>runAll(t,sa.value,x=>{cur=x;},redraw).then(model=>{clearInterval(tm);lBusy=false;go.disabled=false;go.textContent="🔍 Run full proof check";
      lMsg="આ AI ની સલાહ છે, અંતિમ નિર્ણય તમારો. 'ચકાસો' હોય ત્યાં જોડણીકોશ જુઓ."+(model?" [AI: "+model+"]":"");
      if(document.body.contains(msg))msg.textContent=lMsg;redraw();}));};
  /* quick question */
  const c2=AIBAR.card("lang:ask"),inf2=AIBAR.INFO["lang:ask"],qi=document.createElement("textarea");qi.className="sp-in";qi.style.minHeight="70px";qi.placeholder="દા.ત. 'ઉપલબ્ધ' કે 'ઉપલબ્ધ્ય'? Benjamin Netanyahu ગુજરાતીમાં કેવી રીતે લખાય?";qi.value=lQ;qi.addEventListener("input",()=>{lQ=qi.value;});
  const r2=el("div","row"),g2=el("button","go","Ask a language question"),m2=el("div","msg"),a2=el("div","res");g2.type="button";r2.append(g2);c2.append(qi,r2,m2,a2);root.append(c2);
  if(lAns)a2.append(el("div","opt",lAns));
  g2.onclick=()=>{const q=qi.value.trim();if(q.length<3){m2.textContent="પહેલાં સવાલ લખો.";return;}g2.disabled=true;g2.textContent="Thinking…";m2.textContent="";
    loadRules(()=>AIBAR.ask(askPrompt(q),r=>{g2.disabled=false;g2.textContent="Ask a language question";if(r.error){m2.textContent=r.error;return;}
      const t=(r.items||[]).map(x=>x.text+(x.why?"\n"+x.why:"")).join("\n\n");lAns=t;a2.innerHTML="";a2.append(el("div","opt",t));
      m2.textContent="આ AI ની સલાહ છે. જોડણી માટે સાર્થ જોડણીકોશ જુઓ."+(r.model?" [AI: "+r.model+"]":"");},{temp:0.2,timeout:100}));};
  root.append(el("div","sp-note","અપ્રકાશિત સ્ટોરી અને પીડિત કે સગીરની વિગતો માટે ન્યૂઝરૂમ નીતિ પાળો. ચાલુ કરેલું 🔒 હોય ત્યારે લખાણ Google ને મોકલાતું નથી. AI જોડણીકોશ જોઈને નથી તપાસતું, તેથી તેની જોડણીની સલાહ અંતિમ ન ગણવી. સ્ત્રોત સાથેની સરખામણી ફક્ત તમે આપેલા સ્ત્રોતના લખાણ પર આધારિત છે, સાચું-ખોટું નક્કી કરતી નથી."));
  page.append(root);
}
const nav=document.querySelector("nav.views"),btn=document.createElement("button");
btn.className="view";btn.setAttribute("role","tab");btn.id="v-language";btn.setAttribute("aria-selected","false");btn.textContent="Proof Check";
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
