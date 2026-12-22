/* Social Media tab: story link or text -> fact sheet (tick the facts) -> platform posts written only from the ticked facts. */
(function(){
const css=`
.sp a{color:inherit}
.sp h2{margin:4px 0 2px;font-family:var(--serif);font-size:23px}
.sp-sub{color:var(--muted);font-size:14.5px;margin:0 0 14px}
.sp-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 4px}
.sp-tabs button{font:inherit;font-size:15px;font-weight:600;padding:7px 16px;border:2px solid var(--pc);border-radius:999px;background:var(--panel);color:var(--ink);cursor:pointer}
.sp-tabs button[aria-pressed="true"]{background:var(--pc);color:#fff}
.sp-box{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin-bottom:12px}
.sp-in{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:10px 12px;border:1.5px solid var(--line);border-radius:10px;background:var(--bg,#fff);color:var(--ink);resize:vertical;min-height:130px;line-height:1.45}
.sp-lab{font-size:13px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.05em;margin:0 0 6px;display:block}
.sp-cnt{font-size:13px;color:var(--muted);margin-top:4px}
.fx-cat{font-size:12.5px;font-weight:800;color:var(--muted);text-transform:uppercase;letter-spacing:.05em;margin:10px 0 3px}
.fx{display:grid;grid-template-columns:26px 44px 1fr;gap:6px;align-items:center;margin:3px 0}
.fx input[type=checkbox]{width:18px;height:18px}
.fx b{font-size:12px;color:#1c5cab;background:#e7f1fd;border-radius:999px;text-align:center;padding:1px 0}
.fx input[type=text]{font:inherit;font-size:15px;padding:5px 8px;border:1px solid var(--line);border-radius:8px;background:var(--bg,#fff);color:var(--ink);min-width:0;width:100%;box-sizing:border-box}
.fx.off input[type=text]{opacity:.45;text-decoration:line-through}
.fx-add{display:flex;gap:8px;margin-top:10px}
.fx-add input{flex:1;font:inherit;font-size:15px;padding:7px 10px;border:1px dashed var(--line);border-radius:8px;background:var(--bg,#fff);color:var(--ink);min-width:0}
.fx-add button{font:inherit;font-weight:700;border:0;border-radius:999px;padding:6px 16px;background:var(--ink);color:var(--panel);cursor:pointer}
.fx-sum{font-size:14px;font-weight:700;margin-top:8px}
.sp-note{background:var(--panel);border:1px solid var(--line);border-left:5px solid var(--gold);border-radius:8px;padding:10px 14px;margin:14px 0 0;font-size:14.5px;color:var(--muted)}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
const PLAT={fb:{name:"Facebook",col:"#1877f2"},ig:{name:"Instagram",col:"#c13584"},reel:{name:"Reel",col:"#e8590c"},wa:{name:"WhatsApp",col:"#128c7e"}};
let sPlat="fb",sText="",sFacts=[],sNext=1,sOut={},sAngle={tension:"",audience:"",job:"conversation",not:""},sBusy=false,sMsg="",sNote="";
function vlen(s){try{return [...new Intl.Segmenter("gu",{granularity:"grapheme"}).segment(s)].length;}catch(e){return [...s.replace(/\p{M}/gu,"")].length;}}
function words(s){return (s.match(/[\p{L}\p{M}\p{N}']+/gu)||[]).length;}
const JOBS={conversation:"વાતચીત (કોમેન્ટ)",share:"શેર / કોઈને મોકલવું",save:"સેવ (ઉપયોગી માહિતી)",click:"લિંક ક્લિક",watch:"વીડિયો જોવાય"};
const JOBTXT={conversation:"start a genuine conversation: end with one open question the facts make people curious about",share:"be worth sending to one specific person: a clear, surprising or useful fact people forward",save:"be worth saving: dates, who is affected, what to do next",click:"give ONE concrete reason to open the full story, using a detail from the facts (never a withheld answer)",watch:"hold attention to the end: the payoff comes last"};
const TIERS=["Hook","Supporting","Background"],TIER_GU={Hook:"હૂક તથ્ય",Supporting:"સહાયક તથ્ય",Background:"પૃષ્ઠભૂમિ (પોસ્ટમાં ન વાપરવું)"};
const META_RX=/(વાંચવાનો સમય|વાંચન સમય|મિનિટ[:：]?\s*વાંચ|\bmin(ute)?s? read\b|reading time|પ્રકાશિત થયું|published on|તસવીર[:：]|photo credit|ફૉલો કરો|follow us|સંબંધિત સ્ટોરી|related stories)/i;
const META="Never list the publication date or time, reading time, author or reporter names, photo credits, 'follow us' lines or 'related stories' as facts.";

function part1(t){return "PART 1 - FACT SHEET AND ANGLE. Use ONLY what the story says. Add nothing from memory: no background, no opinions, no guesses. Write in the same language as the story. "+META+"\nReturn these sections (title = the exact name), each line starting with '- ':\n- 'FACT Hook': at most 3 facts, the ones that would make a reader stop scrolling\n- 'FACT Supporting': 4 to 6 more facts that make a post complete (numbers, people and what they said, place and time, what changes for the reader)\n- 'FACT Background': other facts that are true but NOT for a post (years, history, minor detail)\n- 'ANGLE Tension': ONE line: the real surprise, conflict or stake in this story. If there is none, write NONE\n- 'ANGLE Audience': ONE line: who exactly should stop scrolling (place, community, age, interest)\n- 'ANGLE Job': exactly one word: conversation, share, save, click or watch\n- 'ANGLE Not claim': ONE line: what a post must not say or imply\nWrite every fact as 'F<number>: <one short line>' with numbers running 1, 2, 3... across all FACT sections in the order listed. Keep names, numbers and units exactly as in the story. Maximum 14 facts.\n";}
function factsPrompt(t){return "You are a senior news editor at a Gujarati digital newsroom. Read the story below.\n\n"+part1(t)+"\nSTORY:\n"+t.slice(0,6500);}
function combinedPrompt(t){return "You are a senior news editor at a Gujarati digital newsroom. Do TWO jobs on the story below in ONE answer.\n\n"+part1(t)+"\nPART 2 - THE POST. Write it using ONLY the Hook and Supporting facts from PART 1, tagging lines with their F numbers.\n"+(sPlat==="fb"?FBRULES:RULES)+"\n"+RECIPE[sPlat]+"\n\nSTORY:\n"+t.slice(0,6500);}
function angleBlock(){return "\nANGLE (set by the editor):\n- tension: "+(sAngle.tension||"NONE")+"\n- audience: "+(sAngle.audience||"general Gujarati readers")+"\n- job of this post: "+JOBTXT[sAngle.job]+"\n- must NOT claim or imply: "+(sAngle.not||"anything not in the facts")+"\nIf tension is NONE, write a plain, clear update and do NOT invent drama.\n";}
function writePrompt(on){const f=on.map(x=>"F"+x.id+" ["+x.cat+"]: "+x.text).join("\n");return (sPlat==="fb"?FBRULES:RULES)+angleBlock()+"\n"+RECIPE[sPlat]+"\n\nFACTS:\n"+f;}
function sourceText(){return sText+"\n"+sFacts.map(f=>f.text).join("\n");}
const TAG=/\s*\(\s*(?:તથ્ય|F)[:\s]*(F?\d+(?:\s*[,،]\s*F?\d+)*)\s*\)\s*$/;

const RULES="You are a social media editor at a Gujarati digital newsroom. Write social copy for a news story using ONLY the numbered facts below.\n\nRULES:\n1. Use ONLY the numbered facts. Add nothing else: no background, no 'common knowledge', no invented names, numbers, quotes or places. Creativity means choosing which fact to lead with, the sentence shape, the rhythm and the framing. It never means adding information.\n2. Every option must state the main fact in its first line. Never withhold the answer or tease a missing answer. The hook is a real second detail, consequence or number taken from the facts.\n3. Make the options genuinely different: each leads with a different fact and uses a different angle (what it means for the reader; the person involved; the number; before and after; the place; a plain explainer). Do not reword the same sentence.\n4. Voice: natural, everyday Gujarati that a reader would say aloud, not a word-for-word translation of English. Short sentences. Keep common English words in Gujarati script (વિઝા, બજેટ, હાઈકોર્ટ). If the facts are in English, write in English.\n5. Audience: write so that a 22-year-old and a working woman both feel it is for them: concrete, respectful, no stereotypes, no jargon.\n6. Sensitive stories (crime, accident, death, a minor, sexual violence, communal tension): calm factual tone, no emoji, no victim names or identifying details, no questions that ask people to guess.\n7. No engagement bait ('comment yes', 'tag a friend', 'click the link below') and no phrases that withhold or exaggerate ('જાણો શું થયું', 'you won't believe', 'shocking'). At most one emoji per option, none if the story is sensitive.\n8. End every option line with the facts it uses, like (F2, F4). Hashtag lines need no tags.\n9. Inside one option, separate its short lines with ' | '. Every option is ONE line starting with '- '. Section titles are exactly the names given below.\n";
const RECIPE={
fb:"DELIVERABLE: FACEBOOK POST PACKAGE.\n\nSection 'Facebook post A': 1 option. ONE line made of these parts separated by ' | ': (1) the hook line, (2) one or two short body lines, one idea each, (3) one genuine open question (leave it out if the story is sensitive). End the line with the facts used, like (F1, F3). Up to 60 words in all.\nSection 'Facebook post B': 1 option, same parts, but a DIFFERENT hook formula and a different lead fact.\nSection 'Why these hooks': 2 lines in Gujarati, one per post: which hook formula it uses and why it suits the angle.\nSection 'First comment': 2 options, each ONE line adding one more concrete detail from the facts, then the words [લિંક]. No question.\nSection 'Visual brief': 1 option: which photo, card or video frame to use, up to 10 words of cover text, and a reminder to credit the photographer or agency.",
ig:"DELIVERABLE: INSTAGRAM CAROUSEL AND CAPTION.\n\nSection 'Cover headline options': 3 options, 6 to 8 words each, stating the main fact in plain words for a news graphic.\nSection 'Carousel slides': one line per slide in order: 'Cover: ...', 'Slide 2: ...' up to 'Slide 6: ...', then 'Last slide: ...' (what to watch next, from the unknown facts, or the reader's next step if the facts give one). Each slide is up to 12 words and uses one fact.\nSection 'Caption': 2 options. Each option is the first 125 characters (the hook, must contain the main fact) then ' | ' and up to 2 short lines of detail.\nSection 'Hashtags': 1 line of 5 to 7 specific place and topic hashtags.",
reel:"DELIVERABLE: INSTAGRAM / FACEBOOK REEL (20 to 40 seconds).\n\nSection 'On-screen hook, first 3 seconds': 3 options, 4 to 7 words each.\nSection 'Script beats': 5 to 7 lines in time order, each like '0-3s: voiceover ... | on screen: ...'. The first beat states the main fact. Use one fact per beat. Natural spoken sentences.\nSection 'Reel caption': 2 options, 1 to 2 short lines each.",
wa:"DELIVERABLE: WHATSAPP FORWARD (a message people will send to family and friends).\n\nSection 'WhatsApp message': 2 options. Each has 3 short lines separated by ' | ': (1) the main fact, (2) why it matters to the reader, (3) one useful detail. Plain, calm, easy to forward. The team adds the link."};
const FBRULES=RULES.replace(/2\. Every option must state.*?\n(?=3\.)/s,"2. HOOK: the first line must work alone before 'see more'. It must name who or what the story is about; never hide the subject. It may be a question ONLY if the facts answer it. Use one of these formulas, different for post A and post B: tension question; contradiction; specific detail; consequence (only if a fact states it); direct address to the place or people affected; a number that matters. Never withhold the answer or tease a missing answer.\n2b. QUESTION: end with ONE genuine open question the facts make people curious about. Never list answer options inside the question, never steer to a conclusion, never ask people to vote, like, share, tag or 'write in the comments'; just ask. Sensitive stories get no question.\n");
/* the answer of PART 1 (+ PART 2 posts if present) -> facts, angle, post sections */
function splitCombined(items){const facts=[],ang={},posts=[];
  items.forEach(it=>{const t=String(it.title||"").trim(),m=/^FACT\s*(Hook|Supporting|Background)/i.exec(t);
    if(m){const tier=m[1][0].toUpperCase()+m[1].slice(1).toLowerCase();
      String(it.text||"").split("\n").map(l=>l.replace(/^\s*[-•*]\s*/,"").trim()).filter(Boolean).forEach(l=>{const mm=/^F?(\d+)\s*[:：.)\-]\s*(.*)$/.exec(l);const tx=(mm?mm[2]:l).trim();if(!tx||META_RX.test(tx))return;facts.push({id:mm?+mm[1]:0,cat:tier,text:tx,on:tier!=="Background"});});}
    else if(/^ANGLE/i.test(t))ang[t.replace(/^ANGLE\s*/i,"").toLowerCase().replace(/\s+/g," ")]=String(it.text||"").replace(/^\s*[-•*]\s*/,"").trim();
    else if(it.text)posts.push(it);});
  const ids=facts.map(f=>f.id),ok=ids.every(Boolean)&&new Set(ids).size===ids.length;
  if(!ok)facts.forEach((f,i)=>{f.id=i+1;});
  let hooks=0;facts.forEach(f=>{if(f.cat==="Hook"&&++hooks>3)f.cat="Supporting";});   /* never more than 3 hook facts */
  return {facts,ang,posts,idsOk:ok};}
function setAngle(a){const j=String(a.job||"").toLowerCase().match(/conversation|share|save|click|watch/);
  const tn=String(a.tension||"").trim();
  sAngle={tension:/^none\b/i.test(tn)?"":tn,audience:a.audience||"",job:j?j[0]:"conversation",not:a["not claim"]||a.not||""};}

/* ---- hard gates (code, not AI): engagement bait and clickbait are removed; softer problems are flagged ---- */
const BAIT_HARD=/(like|share|tag)\b[^.|]{0,30}\b(if you agree|agree|friend)|tag (a |your )?friend|comment\s*(yes|"?1"?)\b|લાઈક|લાઇક|શેર કરો|મિત્રને ટૅગ|ટૅગ કરો|સહમત હો/i;
const CLICKBAIT=/તમે માનશો નહીં|જાણો કેમ|જાણો શું|ચોંકાવનારો|ચોંકાવનારી|you won'?t believe|shocking|જાણીને ચોંકી/i;
const ASK_SOFT=/કોમેન્ટ(માં)?\s*(કરો|લખો|જણાવો)|comment below|લિંક પર ક્લિક કરો/i;
function stem(w){return [...w.toLowerCase()].slice(0,4).join("");}   /* Gujarati endings change (ભાજપના / ભાજપમાં): compare the first 4 characters */
function gate(line,hookWords,ids,facts){const drop=BAIT_HARD.test(line)?"engagement bait":CLICKBAIT.test(line)?"clickbait wording":"";const fl=[];
  if(ASK_SOFT.test(line))fl.push("સીધી કોમેન્ટ/ક્લિકની માંગ (Meta તેને ઓછી પહોંચ આપી શકે)");
  if((line.match(/\p{Extended_Pictographic}/gu)||[]).length>1)fl.push("એક કરતાં વધુ ઇમોજી");
  if(/[A-Z]{6,}/.test(line.replace(/\b(BBC|UNESCO|COVID|ISRO|GSRTC|GUJCET|NEET)\b/g,"")))fl.push("અંગ્રેજી મોટા અક્ષરોમાં શબ્દ");
  const q=line.split("|").find(x=>/[?？]/.test(x));
  if(q&&/(,|\bor\b|\sકે\s).*(,|\bor\b|\sકે\s)/.test(q.replace(/[?？]/g,"")))fl.push("પ્રશ્નમાં વિકલ્પો આપ્યા છે: શું તે સ્ત્રોતમાં છે? ખુલ્લો પ્રશ્ન રાખો");
  const first=line.split("|")[0];if(hookWords.size&&![...(first.match(/[\p{L}\p{M}\p{N}]{3,}/gu)||[])].some(w=>hookWords.has(stem(w))))fl.push("પહેલી લીટીમાં સ્ટોરીનો મુખ્ય વિષય (નામ/સ્થળ) દેખાતો નથી");
  ids.forEach(i=>{if(!facts.some(f=>String(f.id)===i))fl.push("ટૅગ F"+i+" તથ્ય યાદીમાં નથી");});
  return {drop,fl};}

function drawFacts(res,sum){res.innerHTML="";
  TIERS.forEach(tier=>{const list=sFacts.filter(f=>f.cat===tier);if(!list.length)return;res.append(el("div","fx-cat",TIER_GU[tier]));list.forEach(f=>{
    const r=el("div","fx"+(f.on?"":" off")),cb=document.createElement("input");cb.type="checkbox";cb.checked=f.on;cb.setAttribute("aria-label","Use F"+f.id);
    const tx=document.createElement("input");tx.type="text";tx.value=f.text;
    cb.onchange=()=>{f.on=cb.checked;r.className="fx"+(f.on?"":" off");sOut={};upd();};tx.oninput=()=>{f.text=tx.value;sOut={};};
    const chip=el("b",null,"F"+f.id);chip.title="દબાવો: આ તથ્યને હૂક / સહાયક / પૃષ્ઠભૂમિમાં ખસેડો";chip.style.cursor="pointer";chip.onclick=()=>{f.cat=TIERS[(TIERS.indexOf(f.cat)+1)%3];f.on=f.cat!=="Background";sOut={};drawFacts(res,sum);};
    r.append(cb,chip,tx);res.append(r);});});
  const add=el("div","fx-add"),ai=document.createElement("input"),ab=el("button",null,"＋ મારું તથ્ય");ab.type="button";ai.placeholder="કોઈ તથ્ય ખૂટે છે? અહીં લખો (સ્ટોરીમાંથી ચકાસેલું જ)";
  ab.onclick=()=>{const v=ai.value.trim();if(!v)return;sFacts.push({id:Math.max(0,...sFacts.map(f=>f.id))+1,cat:"Supporting",text:v,on:true});sOut={};drawFacts(res,sum);};
  add.append(ai,ab);res.append(add);
  function upd(){sum.textContent=sFacts.filter(f=>f.on).length+" / "+sFacts.length+" તથ્ય ટિક કર્યાં. F-નંબર દબાવીને હૂક/સહાયક/પૃષ્ઠભૂમિ બદલો. ફક્ત ટિક કરેલાંમાંથી પોસ્ટ લખાશે.";}
  upd();}

function utmLink(plat){const m=/(https?:\/\/[^\s)]+)/.exec(sText);if(!m)return "";try{const u=new URL(m[1]);const d=new Date(Date.now()+19800000).toISOString().slice(0,10).replace(/-/g,"");u.searchParams.set("utm_source",({fb:"facebook",ig:"instagram",reel:"reels",wa:"whatsapp"})[plat]||plat);u.searchParams.set("utm_medium","social");u.searchParams.set("utm_campaign","social_"+d);return u.toString();}catch(e){return "";}}

function drawOut(res,o){res.innerHTML="";
  const src=o.src,facts=o.facts,hookWords=new Set();
  (o.hookFacts||[]).forEach(t=>(String(t).match(/[\p{L}\p{M}\p{N}]{3,}/gu)||[]).forEach(w=>hookWords.add(stem(w))));
  let removed=0;
  o.items.forEach(it=>{const v=el("div","v");v.append(el("div","h",it.title||"Post"));
    const hashSec=/hashtag|હૅશ|હેશ/i.test(it.title||"");const lines=String(it.text||"").split("\n").map(l=>l.replace(/^\s*[-•*]\s*/,"").trim()).filter(Boolean);
    const plain=[];let shownN=0;
    lines.forEach(l=>{const m=TAG.exec(l);const ids=m?m[1].split(/[,،]/).map(x=>x.replace(/\D/g,"")).filter(Boolean):[];const body=(m?l.replace(TAG,""):l).trim();
      const isPost=/post|પોસ્ટ/i.test(it.title||"");const g=gate(body,isPost?hookWords:new Set(),ids,facts);
      if(g.drop){removed++;return;}
      const shown=body.replace(/\s*\|\s*/g,"\n").replace(/\[લિંક\]|\[link\]/gi,"[લિંક]");plain.push(shown);shownN++;
      const op=el("div","opt"),t=el("div","t",shown);const n=vlen(body.replace(/\s*\|\s*/g," "));t.append(el("span","cc",n+" અક્ષર · "+words(body)+" શબ્દ"));op.append(t);
      if(ids.length){const ch=el("div","chips");ids.forEach(i=>{const f=facts.find(x=>String(x.id)===i);const c=el("span","chip","F"+i);if(f)c.title=f.text;ch.append(c);});op.append(ch);}
      const fl=AIBAR.check(body,src).concat(g.fl);if(!ids.length&&!hashSec&&isPost)fl.push("કયાં તથ્યમાંથી લખ્યું તેનો ટૅગ નથી");
      if(fl.length)op.append(el("div","aiflag","⚠ ચકાસો: "+fl.join(" · ")));
      const b=el("button",null,"📋 કૉપી");b.type="button";b.onclick=()=>{AIBAR.copyText(shown).then(()=>{b.textContent="✓ કૉપી થયું";setTimeout(()=>b.textContent="📋 કૉપી",1500);});};op.append(b);v.append(op);});
    if(shownN)res.append(v);});
  if(removed)res.append(el("div","aiflag","🚫 "+removed+" વિકલ્પ આપમેળે કાઢી નાખ્યા (એંગેજમેન્ટ-બેઇટ કે ક્લિકબેઇટ શબ્દો). ફરી લખો દબાવો."));
  const u=utmLink(o.plat||sPlat);if(u&&(o.plat||sPlat)==="fb"){const w=el("div","opt"),t=el("div","t","લિંક (UTM સાથે): "+u);w.append(t);const b=el("button",null,"📋 કૉપી");b.type="button";b.onclick=()=>AIBAR.copyText(u).then(()=>{b.textContent="✓ કૉપી થયું";setTimeout(()=>b.textContent="📋 કૉપી",1500);});w.append(b);res.append(w);}}

function render_(){
  const page=$("page");page.innerHTML="";
  $("hint").textContent="સ્ટોરીની લિંક કે લખાણ મૂકો અને એક બટન દબાવો. તથ્યો, એંગલ અને પોસ્ટ સાથે મળશે; પછી જોઈએ તો સુધારો.";
  const root=el("div","sp"),P=PLAT[sPlat];root.style.setProperty("--pc",P.col);
  root.append(el("h2",null,"Social Media"),el("p","sp-sub","સ્ટોરીની BBC લિંક કે લખાણ મૂકો અને એક જ બટન દબાવો. AI તથ્યો કાઢે છે (હૂક, સહાયક, પૃષ્ઠભૂમિ), સ્ટોરીનો એંગલ શોધે છે અને પોસ્ટ લખે છે. દરેક લીટીમાં વપરાયેલાં તથ્યો દેખાય છે. સ્ત્રોતમાં ન હોય તેવા આંકડા કે નામ લાલ ચેતવણીમાં આવે છે."));
  const c1=el("div","sp-box");c1.append(el("label","sp-lab","સ્ટોરી"));
  const ta=document.createElement("textarea");ta.className="sp-in";ta.placeholder="સ્ટોરીનું લખાણ અહીં પેસ્ટ કરો, અથવા ઉપર BBC લિંક મૂકો...";ta.value=sText;
  const cnt=el("div","sp-cnt");
  c1.append(AIBAR.linkRow(ta),ta,cnt);root.append(c1);
  const draw=()=>{sText=ta.value;const t=ta.value.trim();cnt.textContent=t?vlen(t)+" characters, "+words(t)+" words":"";};ta.addEventListener("input",draw);draw();
  const f1=AIBAR.card("social:write"),inf=AIBAR.INFO["social:write"],row1=el("div","row"),g1=el("button","go",inf.btn),m1=el("div","msg");g1.type="button";row1.append(g1);
  f1.append(row1,AIBAR.sensRow(),m1);root.append(f1);
  const wrap=el("div");root.append(wrap);
  let tm=null,t0=0;
  const say=t=>{sMsg=t;m1.textContent=t||"";};
  const clock=(label)=>{t0=Date.now();clearInterval(tm);tm=setInterval(()=>{if(!document.body.contains(m1)){clearInterval(tm);return;}say(label+" "+Math.round((Date.now()-t0)/1000)+" સેકન્ડ… પેજ બંધ ન કરશો.");},1000);say(label+" 0 સેકન્ડ… પેજ બંધ ન કરશો.");};
  const stop=()=>{clearInterval(tm);sBusy=false;g1.disabled=false;g1.textContent=inf.btn;};
  function writeOnly(plat,after){                     /* posts from the ticked facts + angle (one request) */
    const on=sFacts.filter(f=>f.on&&f.text.trim());if(!on.length){say("ઓછામાં ઓછું એક તથ્ય ટિક કરો.");return;}
    sBusy=true;g1.disabled=true;g1.textContent="AI લખી રહ્યું છે…";clock(PLAT[plat].name+" પોસ્ટ લખી રહ્યા છે…");
    AIBAR.ask(writePrompt(on),r=>{stop();if(r.error){say(r.error);return;}
      sOut[plat]={plat:plat,items:r.items,model:r.model,src:sourceText(),facts:sFacts.map(f=>({id:f.id,text:f.text})),hookFacts:on.filter(f=>f.cat==="Hook"||f.cat==="Supporting").map(f=>f.text)};
      say((r.cut?"જવાબ લાંબો હોવાથી છેલ્લો ભાગ કપાયો છે. ફરી લખો દબાવો. ":"આ AI નો ડ્રાફ્ટ છે. ")+"લાલ ચેતવણી હોય ત્યાં સ્ત્રોત સાથે મેળવો."+(r.model?" [AI: "+r.model+"]":"")+(typeof r.left==="number"?" · આજે Google ની બાકી વિનંતી: "+r.left:""));drawWrap();if(after)after();},{plan:true,temp:0.85,timeout:100});}
  function twoStep(t){                                /* fallback if the combined answer was unusable: facts first, then posts, still without another click */
    clock("તથ્યો કાઢી રહ્યા છે…");
    AIBAR.ask(factsPrompt(t),r=>{if(r.error){stop();say(r.error);return;}
      const s=splitCombined(r.items);if(s.facts.length<2){stop();say("AI એ તથ્યો આપ્યાં નહીં. બટન ફરી દબાવો.");return;}
      sFacts=s.facts;setAngle(s.ang);sOut={};drawWrap();writeOnly(sPlat);},{plan:true,temp:0.2,timeout:100});}
  g1.onclick=()=>{if(sBusy)return;const t=ta.value.trim();if(t.length<60){say("પહેલાં સ્ટોરીનું લખાણ કે લિંક મૂકો.");return;}
    sBusy=true;g1.disabled=true;g1.textContent="AI કામ કરી રહ્યું છે…";clock("તથ્ય, એંગલ અને પોસ્ટ બની રહ્યાં છે…");const plat=sPlat;
    AIBAR.ask(combinedPrompt(t),r=>{
      if(r.error){stop();say(r.error);return;}
      const s=splitCombined(r.items);
      if(s.facts.filter(f=>f.on).length<2||!s.posts.length){twoStep(t);return;}
      stop();sFacts=s.facts;sNext=sFacts.length+1;setAngle(s.ang);
      sOut={};sOut[plat]={plat:plat,items:s.posts,model:r.model,src:t+"\n"+sFacts.map(f=>f.text).join("\n"),facts:sFacts.map(f=>({id:f.id,text:f.text})),hookFacts:sFacts.filter(f=>f.on).map(f=>f.text)};
      say("તૈયાર. પહેલાં તથ્યો અને એંગલ ચકાસો. આ AI નો ડ્રાફ્ટ છે."+(s.idsOk?"":" (તથ્ય નંબર ફરી ગોઠવ્યા છે, ટૅગ ચકાસો.)")+(r.cut?" જવાબ કપાયો છે, 🔁 ફરી લખો દબાવો.":"")+(r.model?" [AI: "+r.model+"]":"")+(typeof r.left==="number"?" · આજે Google ની બાકી વિનંતી: "+r.left:""));
      drawWrap();},{plan:true,temp:0.6,timeout:100});};
  function drawWrap(){wrap.innerHTML="";if(!sFacts.length)return;
    /* angle panel */
    const ap=el("div","sp-box");ap.append(el("label","sp-lab","સ્ટોરીનો એંગલ (AI એ સૂચવ્યો, તમે સુધારી શકો)"));
    const fld=(lab,key,ph)=>{const r=el("div","fx-add"),l=el("b",null,lab);l.style.cssText="min-width:96px;font-size:13px";const i=document.createElement("input");i.type="text";i.value=sAngle[key];i.placeholder=ph;i.style.cssText="flex:1;font:inherit;font-size:15px;padding:6px 9px;border:1px solid var(--line);border-radius:8px;background:var(--bg,#fff);color:var(--ink);min-width:0";i.oninput=()=>{sAngle[key]=i.value;sOut={};};r.append(l,i);return r;};
    ap.append(fld("ટેન્શન","tension","સ્ટોરીનો ખરો સવાલ/વિરોધાભાસ. ખાલી = એવું કશું નથી, સાદી અપડેટ પોસ્ટ બનશે"),fld("કોના માટે","audience","કોણે સ્ક્રૉલ અટકાવવું જોઈએ"),fld("ન કહેવું","not","પોસ્ટમાં શું દર્શાવવું નહીં"));
    const jr=el("div","fx-add"),jl=el("b",null,"પોસ્ટનું કામ");jl.style.cssText="min-width:96px;font-size:13px";const js=document.createElement("select");js.style.cssText="font:inherit;font-size:15px;padding:6px 9px;border:1px solid var(--line);border-radius:8px";Object.keys(JOBS).forEach(k=>{const o=document.createElement("option");o.value=k;o.textContent=JOBS[k];if(k===sAngle.job)o.selected=true;js.append(o);});js.onchange=()=>{sAngle.job=js.value;sOut={};};jr.append(jl,js);ap.append(jr);
    if(!sAngle.tension)ap.append(el("div","small","⚠ AI ને આ સ્ટોરીમાં ખાસ ટેન્શન મળ્યું નથી, તેથી સાદી, સ્પષ્ટ અપડેટ પોસ્ટ લખાશે. તમે ટેન્શન લખી શકો."));
    wrap.append(ap);
    /* platform tabs + posts */
    const f2=el("div","ai"),tabs=el("div","sp-tabs");
    Object.keys(PLAT).forEach(k=>{const b=el("button",null,PLAT[k].name);b.type="button";b.style.setProperty("--pc",PLAT[k].col);b.setAttribute("aria-pressed",String(k===sPlat));b.onclick=()=>{if(sBusy)return;sPlat=k;root.style.setProperty("--pc",PLAT[k].col);drawWrap();if(!sOut[k])writeOnly(k);};tabs.append(b);});
    const r2=el("div","res"),rw=el("button","go","🔁 ફરી લખો (ટિક કરેલાં તથ્યો અને એંગલથી)");rw.type="button";rw.onclick=()=>{if(!sBusy)writeOnly(sPlat);};
    f2.append(tabs,el("div","row"),r2);f2.querySelector(".row").append(rw);wrap.append(f2);
    if(sOut[sPlat])drawOut(r2,sOut[sPlat]);else r2.append(el("div","small","આ પ્લૅટફૉર્મ માટે પોસ્ટ બની રહી છે…"));
    /* facts */
    const fb=el("div","sp-box"),sum=el("div","fx-sum"),r1=el("div","res");fb.append(el("label","sp-lab","તથ્ય પત્રક (ચકાસો)"),sum,r1);wrap.append(fb);drawFacts(r1,sum);}
  if(sBusy){g1.disabled=true;g1.textContent="AI કામ કરી રહ્યું છે…";clock("કામ ચાલુ છે…");}else if(sMsg)m1.textContent=sMsg;
  drawWrap();
  root.append(el("div","sp-note","અપ્રકાશિત સ્ટોરી, સ્ત્રોતનાં નામ અને પીડિત કે સગીરની વિગતો માટે ન્યૂઝરૂમ નીતિ પાળો. AI ના લખાણની હકીકત હંમેશાં ચકાસો. લાલ ચેતવણી ફક્ત આંકડા અને અંગ્રેજી નામ તપાસે છે, ગુજરાતી નામ તમે જાતે ચકાસો. એંગેજમેન્ટ-બેઇટ અને ક્લિકબેઇટ શબ્દવાળા વિકલ્પો આપમેળે કાઢી નંખાય છે. પ્રકાશન પહેલાં નક્કી કરેલા પત્રકારની મંજૂરી જરૂરી છે."));
  page.append(root);
}
const nav=document.querySelector("nav.views"),btn=document.createElement("button");
btn.className="view";btn.setAttribute("role","tab");btn.id="v-social";btn.setAttribute("aria-selected","false");btn.textContent="Social Media";
nav.insertBefore(btn,document.getElementById("v-all"));
viewBtns.social=btn;btn.onclick=()=>{state.view="social";render();};
const baseRender=window.render;
window.render=function(){
  baseRender();
  if(state.view!=="social")return;
  ["secs","controls","windows","mins","ages","types","themes","regions","cities","langs","allage","rsec","prio","boostrow","geos","sportsrow","qrow"].forEach(i=>{const e=$(i);if(e)e.hidden=true;});
  $("src").hidden=true;setNote("");$("count").textContent="";setMsg("");
  $("app").style.setProperty("--sec","#1877f2");
  render_();
};
})();
