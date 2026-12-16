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
let sPlat="fb",sText="",sFacts=[],sNext=1,sOut={};
function vlen(s){try{return [...new Intl.Segmenter("gu",{granularity:"grapheme"}).segment(s)].length;}catch(e){return [...s.replace(/\p{M}/gu,"")].length;}}
function words(s){return (s.match(/[\p{L}\p{M}\p{N}']+/gu)||[]).length;}

function factsPrompt(t){return "You are a senior news editor at a Gujarati digital newsroom. Read the story below and extract a FACT SHEET for the social media team.\n\nRULES:\n1. Use ONLY what is written in the story. Add nothing from memory: no background, no opinions, no guesses.\n2. Keep each fact short and self-contained (one line), with names, numbers and units exactly as in the story.\n3. Write in the same language as the story.\n4. If the story does not say something, leave it out.\n\nReturn these sections (title = the section name), each line starting with '- ':\n- Main fact (exactly 1 line: what happened, to whom, where, when)\n- Numbers (every figure, with what it measures)\n- People and voices (who is named, their role, and what they said or did)\n- Place and time\n- What changes for the reader (only if the story says so)\n- Human or surprising detail (at most 2 lines)\n- Still unknown or disputed (what the story says is not yet known)\nMaximum 16 lines in total. Skip a section that has nothing.\n\nSTORY:\n"+t.slice(0,6500);}

const RULES="You are a social media editor at a Gujarati digital newsroom. Write social copy for a news story using ONLY the numbered facts below.\n\nRULES:\n1. Use ONLY the numbered facts. Add nothing else: no background, no 'common knowledge', no invented names, numbers, quotes or places. Creativity means choosing which fact to lead with, the sentence shape, the rhythm and the framing. It never means adding information.\n2. Every option must state the main fact in its first line. Never withhold the answer or tease a missing answer. The hook is a real second detail, consequence or number taken from the facts.\n3. Make the options genuinely different: each leads with a different fact and uses a different angle (what it means for the reader; the person involved; the number; before and after; the place; a plain explainer). Do not reword the same sentence.\n4. Voice: natural, everyday Gujarati that a reader would say aloud, not a word-for-word translation of English. Short sentences. Keep common English words in Gujarati script (વિઝા, બજેટ, હાઈકોર્ટ). If the facts are in English, write in English.\n5. Audience: write so that a 22-year-old and a working woman both feel it is for them: concrete, respectful, no stereotypes, no jargon.\n6. Sensitive stories (crime, accident, death, a minor, sexual violence, communal tension): calm factual tone, no emoji, no victim names or identifying details, no questions that ask people to guess.\n7. No engagement bait ('comment yes', 'tag a friend', 'click the link below') and no phrases that withhold or exaggerate ('જાણો શું થયું', 'you won't believe', 'shocking'). At most one emoji per option, none if the story is sensitive.\n8. End every option line with the facts it uses, like (F2, F4). Hashtag lines need no tags.\n9. Inside one option, separate its short lines with ' | '. Every option is ONE line starting with '- '. Section titles are exactly the names given below.\n";
const RECIPE={
fb:"DELIVERABLE: FACEBOOK. Facebook rewards shares, saves and comments, and shows link posts to fewer people, so write for the native post and for the link post separately.\n\nSection 'Facebook reach post, short': 2 options. Each is 1 to 2 short lines (up to 25 words in all) to sit with a photo or card. Main fact first.\nSection 'Facebook reach post, medium': 2 options. Each has 3 short lines separated by ' | ': (1) the main fact, (2) why it matters to the reader, (3) one more concrete detail. Up to 70 words.\nSection 'Facebook link post': 2 options. Line 1 states the main fact in up to 85 characters like a headline; line 2 gives one concrete reason to open the full story, using a detail from the facts, not a withheld answer.",
ig:"DELIVERABLE: INSTAGRAM CAROUSEL AND CAPTION.\n\nSection 'Cover headline options': 3 options, 6 to 8 words each, stating the main fact in plain words for a news graphic.\nSection 'Carousel slides': one line per slide in order: 'Cover: ...', 'Slide 2: ...' up to 'Slide 6: ...', then 'Last slide: ...' (what to watch next, from the unknown facts, or the reader's next step if the facts give one). Each slide is up to 12 words and uses one fact.\nSection 'Caption': 2 options. Each option is the first 125 characters (the hook, must contain the main fact) then ' | ' and up to 2 short lines of detail.\nSection 'Hashtags': 1 line of 5 to 7 specific place and topic hashtags.",
reel:"DELIVERABLE: INSTAGRAM / FACEBOOK REEL (20 to 40 seconds).\n\nSection 'On-screen hook, first 3 seconds': 3 options, 4 to 7 words each.\nSection 'Script beats': 5 to 7 lines in time order, each like '0-3s: voiceover ... | on screen: ...'. The first beat states the main fact. Use one fact per beat. Natural spoken sentences.\nSection 'Reel caption': 2 options, 1 to 2 short lines each.",
wa:"DELIVERABLE: WHATSAPP FORWARD (a message people will send to family and friends).\n\nSection 'WhatsApp message': 2 options. Each has 3 short lines separated by ' | ': (1) the main fact, (2) why it matters to the reader, (3) one useful detail. Plain, calm, easy to forward. The team adds the link."};
function writePrompt(on){const f=on.map(x=>"F"+x.id+" ["+x.cat+"]: "+x.text).join("\n");return RULES+"\n"+RECIPE[sPlat]+"\n\nFACTS:\n"+f;}

function parseFacts(items){const out=[];let n=1;items.forEach(it=>{const cat=it.title||"Facts";String(it.text||"").split("\n").map(l=>l.replace(/^\s*[-•*]\s*/,"").trim()).filter(Boolean).forEach(l=>{out.push({id:n++,cat:cat,text:l,on:true});});});return out;}
function sourceText(){return sText+"\n"+sFacts.map(f=>f.text).join("\n");}
const TAG=/\s*\(\s*(?:તથ્ય|F)[:\s]*(F?\d+(?:\s*[,،]\s*F?\d+)*)\s*\)\s*$/;

function drawFacts(res,sum){res.innerHTML="";
  const cats=[];sFacts.forEach(f=>{if(cats.indexOf(f.cat)<0)cats.push(f.cat);});
  cats.forEach(c=>{res.append(el("div","fx-cat",c));sFacts.filter(f=>f.cat===c).forEach(f=>{
    const r=el("div","fx"+(f.on?"":" off")),cb=document.createElement("input");cb.type="checkbox";cb.checked=f.on;cb.setAttribute("aria-label","Use F"+f.id);
    const tx=document.createElement("input");tx.type="text";tx.value=f.text;
    cb.onchange=()=>{f.on=cb.checked;r.className="fx"+(f.on?"":" off");upd();};tx.oninput=()=>{f.text=tx.value;};
    r.append(cb,el("b",null,"F"+f.id),tx);res.append(r);});});
  const add=el("div","fx-add"),ai=document.createElement("input"),ab=el("button",null,"＋ મારું તથ્ય");ab.type="button";ai.placeholder="કોઈ તથ્ય ખૂટે છે? અહીં લખો (સ્ટોરીમાંથી ચકાસેલું જ)";
  ab.onclick=()=>{const v=ai.value.trim();if(!v)return;sFacts.push({id:sNext++,cat:"My facts",text:v,on:true});drawFacts(res,sum);};
  add.append(ai,ab);res.append(add);
  function upd(){sum.textContent=sFacts.filter(f=>f.on).length+" / "+sFacts.length+" તથ્ય ટિક કર્યાં. ફક્ત ટિક કરેલાંમાંથી પોસ્ટ લખાશે.";}
  upd();}

function drawOut(res,o){res.innerHTML="";
  const src=o.src;
  o.items.forEach(it=>{const v=el("div","v");v.append(el("div","h",it.title||"Post"));
    const hashSec=/hashtag|હૅશ|હેશ/i.test(it.title||"");const lines=String(it.text||"").split("\n").map(l=>l.replace(/^\s*[-•*]\s*/,"").trim()).filter(Boolean);
    const plain=[];
    lines.forEach(l=>{const m=TAG.exec(l);const ids=m?m[1].split(/[,،]/).map(x=>x.replace(/\D/g,"")).filter(Boolean):[];const body=(m?l.replace(TAG,""):l).trim();const shown=body.replace(/\s*\|\s*/g,"\n");plain.push(shown);
      const op=el("div","opt"),t=el("div","t",shown);const n=vlen(body.replace(/\s*\|\s*/g," "));t.append(el("span","cc",n+" અક્ષર · "+words(body)+" શબ્દ"));op.append(t);
      if(ids.length){const ch=el("div","chips");ids.forEach(i=>{const f=o.facts.find(x=>String(x.id)===i);const c=el("span","chip","F"+i);if(f)c.title=f.text;ch.append(c);});op.append(ch);}
      const fl=AIBAR.check(body,src);if(!ids.length&&!hashSec)fl.push("કયાં તથ્યમાંથી લખ્યું તેનો ટૅગ નથી");
      if(fl.length)op.append(el("div","aiflag","⚠ ચકાસો: "+fl.join(" · ")));
      const b=el("button",null,"📋 કૉપી");b.type="button";b.onclick=()=>{AIBAR.copyText(shown).then(()=>{b.textContent="✓ કૉપી થયું";setTimeout(()=>b.textContent="📋 કૉપી",1500);});};op.append(b);v.append(op);});
    res.append(v);});}

function render_(){
  const page=$("page");page.innerHTML="";
  $("hint").textContent="સ્ટોરીની લિંક કે લખાણ મૂકો, તથ્યો ચકાસો, પછી પોસ્ટ લખાવો. AI ફક્ત તમે ટિક કરેલાં તથ્યો વાપરે છે.";
  const root=el("div","sp"),P=PLAT[sPlat];root.style.setProperty("--pc",P.col);
  root.append(el("h2",null,"Social Media"),el("p","sp-sub","Paste a BBC story link or the story text. Step 1 pulls out the facts (you tick the ones to use). Step 2 writes posts for Facebook, Instagram, Reels or WhatsApp using only those facts. Every line shows which facts it used, and numbers or names that are not in the story are flagged in red."));
  const c1=el("div","sp-box");c1.append(el("label","sp-lab","સ્ટોરી"));
  const ta=document.createElement("textarea");ta.className="sp-in";ta.placeholder="સ્ટોરીનું લખાણ અહીં પેસ્ટ કરો, અથવા ઉપર BBC લિંક મૂકો...";ta.value=sText;
  const cnt=el("div","sp-cnt");
  c1.append(AIBAR.linkRow(ta),ta,cnt);root.append(c1);
  const draw=()=>{sText=ta.value;const t=ta.value.trim();cnt.textContent=t?vlen(t)+" characters, "+words(t)+" words":"";};ta.addEventListener("input",draw);draw();
  /* step 1: facts */
  const f1=AIBAR.card("social:facts"),inf1=AIBAR.INFO["social:facts"],row1=el("div","row"),g1=el("button","go",inf1.btn),m1=el("div","msg"),r1=el("div","res"),sum=el("div","fx-sum");g1.type="button";row1.append(g1);
  f1.append(row1,m1,sum,r1);root.append(f1);
  if(sFacts.length)drawFacts(r1,sum);
  g1.onclick=()=>{const t=ta.value.trim();if(t.length<60){m1.textContent="પહેલાં સ્ટોરીનું લખાણ કે લિંક મૂકો.";return;}
    g1.disabled=true;g1.textContent="AI વાંચી રહ્યું છે…";m1.textContent="લગભગ 15 સેકન્ડ લાગશે.";
    AIBAR.ask(factsPrompt(t),r=>{g1.disabled=false;g1.textContent=inf1.btn;
      if(r.error){m1.textContent=r.error;return;}
      const f=parseFacts(r.items);if(!f.length){m1.textContent="AI એ કોઈ તથ્ય આપ્યાં નહીં. ફરી પ્રયત્ન કરો.";return;}
      sFacts=f;sNext=f.length+1;sOut={};m1.textContent="ચકાસો: દરેક તથ્ય સ્ટોરી સાથે મેળવો, ખોટું હોય તો સુધારો કે ટિક કાઢી નાખો."+(r.cut?" (જવાબ કપાયો છે, ફરી પ્રયત્ન કરો.)":"")+(r.model?" [AI: "+r.model+"]":"");drawFacts(r1,sum);render_w();},{plan:true,temp:0.2});};
  /* step 2: write */
  const wrap=el("div");root.append(wrap);
  function render_w(){wrap.innerHTML="";
    const f2=AIBAR.card("social:write"),inf2=AIBAR.INFO["social:write"],tabs=el("div","sp-tabs");
    Object.keys(PLAT).forEach(k=>{const b=el("button",null,PLAT[k].name);b.type="button";b.style.setProperty("--pc",PLAT[k].col);b.setAttribute("aria-pressed",String(k===sPlat));b.onclick=()=>{sPlat=k;root.style.setProperty("--pc",PLAT[k].col);render_w();};tabs.append(b);});
    const row=el("div","row"),g2=el("button","go",inf2.btn),m2=el("div","msg"),r2=el("div","res");g2.type="button";row.append(g2);f2.append(tabs,row,m2,r2);wrap.append(f2);
    if(sOut[sPlat])drawOut(r2,sOut[sPlat]),m2.textContent="આ AI નો ડ્રાફ્ટ છે. લાલ ચેતવણી હોય ત્યાં સ્ત્રોત સાથે મેળવો."+(sOut[sPlat].model?" [AI: "+sOut[sPlat].model+"]":"");
    g2.onclick=()=>{const on=sFacts.filter(f=>f.on&&f.text.trim());if(!on.length){m2.textContent="પહેલાં તથ્ય પત્રક બનાવો અને ઓછામાં ઓછું એક તથ્ય ટિક કરો.";return;}
      const plat=sPlat;g2.disabled=true;g2.textContent="AI લખી રહ્યું છે…";m2.textContent="લગભગ 20 થી 30 સેકન્ડ લાગશે. પેજ બંધ ન કરશો.";r2.innerHTML="";
      AIBAR.ask(writePrompt(on),r=>{g2.disabled=false;g2.textContent=inf2.btn;
        if(r.error){m2.textContent=r.error;return;}
        sOut[plat]={items:r.items,model:r.model,src:sourceText(),facts:on.map(f=>({id:f.id,text:f.text}))};
        if(sPlat===plat){drawOut(r2,sOut[plat]);m2.textContent=(r.cut?"જવાબ લાંબો હોવાથી છેલ્લો ભાગ કપાયો છે. ફરી દબાવો. ":"આ AI નો ડ્રાફ્ટ છે. ")+"લાલ ચેતવણી હોય ત્યાં સ્ત્રોત સાથે મેળવો."+(r.model?" [AI: "+r.model+"]":"");}},{plan:true,temp:0.85});};
  }
  render_w();
  root.append(el("div","sp-note","અપ્રકાશિત સ્ટોરી, સ્ત્રોતનાં નામ અને પીડિત કે સગીરની વિગતો માટે ન્યૂઝરૂમ નીતિ પાળો. AI ના લખાણની હકીકત હંમેશાં ચકાસો. લાલ ચેતવણી ફક્ત આંકડા અને અંગ્રેજી નામ તપાસે છે, ગુજરાતી નામ તમારે જાતે મેળવવાં."));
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
