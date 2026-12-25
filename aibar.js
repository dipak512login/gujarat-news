/* AI bar: sends the prompt to our free AI helper (Cloudflare Worker) and shows copyable answers. */
(function(){
const css=`
.ai{margin-top:14px;border:1px solid var(--line);border-left:6px solid #e8590c;border-radius:14px;padding:14px 16px;background:linear-gradient(0deg,rgba(232,89,12,.06),rgba(232,89,12,.06)),var(--panel)}
.ai.cp{margin-top:10px;padding:8px 10px;border-left-width:3px}
.ai.cp .msg{min-height:0;margin-top:0}
.ai h5{margin:0 0 7px;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.ai .ah{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.ai .lon{font-weight:600;font-size:14px}
.ai .tag{font-size:12px;font-weight:800;color:#fff;background:#c2255c;border-radius:999px;padding:2px 11px}
.ai .nm{font-size:20px;font-weight:800;line-height:1.3}
.ai .what{font-size:15.5px;margin:6px 0 8px;line-height:1.55}
.ai .chips{display:grid;gap:3px;margin:0 0 12px;font-size:14px;color:var(--muted);line-height:1.5}
.ai .chips b{color:var(--ink)}
.ai .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.ai button{font:inherit;font-weight:700;font-size:14.5px;border:0;border-radius:999px;padding:7px 16px;color:#fff;cursor:pointer;transition:transform .12s}
.ai button:hover{transform:translateY(-2px)}
.ai .go{background:linear-gradient(100deg,#e8590c,#c2255c);padding:11px 26px;font-size:17px;box-shadow:0 3px 10px rgba(194,37,92,.25)}
.ai.cp .go{padding:8px 20px;font-size:14.5px;box-shadow:none}
.ai .go[disabled]{opacity:.7;cursor:wait}
.ai-fold{margin-top:14px}.ai-fold>summary{cursor:pointer;list-style:none;border:1px solid var(--line);border-left:6px solid #e8590c;border-radius:14px;padding:11px 16px;background:var(--panel);font-size:15.5px}
.ai-fold>summary::-webkit-details-marker{display:none}.ai-fold>summary b{font-size:17px}.ai-fold[open]>summary{border-bottom-left-radius:0;border-bottom-right-radius:0}
.lk{margin:0 0 8px}.lkrow{display:flex;gap:8px;flex-wrap:wrap}.lkin{flex:1 1 260px;min-width:0;padding:9px 12px;border:1px solid var(--line);border-radius:10px;font:inherit;font-size:14px;background:var(--panel);color:var(--ink)}.lkgo{background:#1c7ed6;color:#fff;border:0;border-radius:999px;padding:8px 18px;font:inherit;font-weight:700;font-size:14px;cursor:pointer}.lkgo:disabled{opacity:.6}.lkmsg{font-size:13.5px;color:var(--muted);margin-top:5px}
.ai-fold>.ai{margin-top:0;border-top-left-radius:0;border-top-right-radius:0}
@media(max-width:640px){.ai .go{width:100%}}
.ai .res{display:grid;gap:8px;margin-top:10px}
.ai .v{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:9px 12px}
.ai .v .t{font-size:17px;line-height:1.5;white-space:pre-wrap}
.ai .all{background:var(--ink);color:var(--panel);justify-self:start;padding:9px 20px;font-size:15px}
.ai .v .h{font-weight:800;font-size:13px;letter-spacing:.05em;text-transform:uppercase;color:var(--muted);margin-bottom:3px}
.ai .v .aiflag{font-size:13px;font-weight:700;color:#c92a2a;background:#fff0f0;border-radius:8px;padding:4px 9px;margin-top:5px}.ai .v .chips{display:flex;flex-wrap:wrap;gap:5px;margin-top:5px}.ai .v .chip{font-size:12px;font-weight:700;background:#e7f1fd;color:#1c5cab;border-radius:999px;padding:1px 9px}.ai .v .cc{font-size:12px;color:var(--muted);margin-left:6px}.ai .v .opt{padding:6px 0;border-top:1px dashed var(--line)}.ai .v .opt:first-of-type{border-top:0}.ai .v .opt .t{font-size:16.5px}.ai .v .opt button{margin-top:5px}
.ai .v .w{font-size:12.5px;color:var(--muted);margin-top:3px}
.ai .v button{background:var(--ink);color:var(--panel);padding:6px 18px;font-size:14px;margin-top:8px}
.ai .cop{background:linear-gradient(100deg,#0f6cbd,#7a3fd1);padding:8px 20px}
.ai .msg{font-size:13.5px;color:var(--muted);margin-top:8px;min-height:1.2em;padding:0;max-width:none}
.ai .warn{font-size:12.5px;color:var(--muted);margin-top:4px}
.ai details{margin-top:7px}.ai summary{cursor:pointer;font-size:13px;color:var(--muted)}
.ai pre{white-space:pre-wrap;font:inherit;font-size:13.5px;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:8px 10px;max-height:200px;overflow:auto;margin:6px 0 0}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
function el(t,c,x){const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
let CFG=null;
fetch("ai_config.json?"+Date.now()).then(r=>r.ok?r.json():null).then(c=>{CFG=c||{};}).catch(()=>{CFG={};});
function gl(s){try{return [...new Intl.Segmenter("gu",{granularity:"grapheme"}).segment(s)].length;}catch(e){return [...s.replace(/\p{M}/gu,"")].length;}}
function addCounts(t){return t.split("\n").map(l=>/^\s*-\s/.test(l)?l.replace(/\s*\[\d+\s*chars?\]\s*$/i,"")+"  ["+gl(l.replace(/^\s*-\s*/,"").replace(/\s*\[\d+\s*chars?\]\s*$/i,""))+" chars]":l).join("\n");}
function addCountsRe(t,re){return t.split("\n").map(l=>re.test(l)?l.replace(/\s*\[\d+\s*chars?\]\s*$/i,"")+"  ["+gl(l.replace(/^[^:]*:\s*/,"").replace(/\s*\[\d+\s*chars?\]\s*$/i,""))+" chars]":l).join("\n");}
function parseResult(t){t=String(t||"").trim().replace(/^```(?:json)?/i,"").replace(/```$/,"").trim();
  const norm=x=>typeof x==="string"?{text:x,why:""}:{text:Array.isArray(x.text)?x.text.map(y=>"- "+y).join("\n"):String(x.text||x.headline||x.version||""),why:String(x.why||x.reason||""),title:String(x.title||x.section||"")};
  try{const a=JSON.parse(t);const arr=Array.isArray(a)?a:(a.versions||a.items||[a]);return arr.map(x=>typeof x==="string"?{text:x,why:""}:{text:Array.isArray(x.text)?x.text.map(y=>"- "+y).join("\n"):String(x.text||x.headline||x.version||""),why:String(x.why||x.reason||""),title:String(x.title||x.section||"")}).filter(x=>x.text);}catch(e){}
  const got=[];(t.match(/\{[^{}]*\}/g)||[]).forEach(m=>{try{const o=norm(JSON.parse(m));if(o.text)got.push(o);}catch(e){}});
  if(got.length)return got;
  return t?[{text:t,why:""}]:[];}

/* ---- safety check: numbers and English names in the AI text must exist in the source; withholding phrases are flagged ---- */
const GD="૦૧૨૩૪૫૬૭૮૯";
function ndig(s){return String(s||"").replace(/[૦-૯]/g,c=>String(GD.indexOf(c)));}
function nums(s){return (ndig(s).replace(/(\d),(?=\d)/g,"$1").match(/\d+(?:\.\d+)?/g)||[]).map(x=>x.replace(/^0+(?=\d)/,""));}
const BAN=[/you won'?t believe/i,/\bshocking\b/i,/what happens next/i,/will (?:shock|surprise|amaze) you/i,/ચોંકી/,/વિશ્વાસ (?:નહીં|નહિ) કરો/,/જાણો (?:શું થયું|કારણ|હકીકત)|શું થયું તે જાણો/,/આગળ શું થયું/,/click (?:the )?link|comment yes|tag a friend/i,/લિંક પર ક્લિક/];
const OKCAP=new Set("facebook instagram reel reels whatsapp youtube bbc news slide cover hook caption gujarat india".split(" "));
function checkText(text,src){
  const flags=[],t=String(text||"").replace(/\[\s*\d+\s*(?:chars?|અક્ષર|શબ્દ|words?)\s*\]/gi," ").replace(/\((?:તથ્ય|F)[:\s]*F?\d+(?:\s*[,،]\s*F?\d+)*\)/g," ").replace(/\b(?:slide|સ્લાઇડ|beat)\s*\d+/gi," ").replace(/\b\d+\s*[–-]\s*\d+\s*(?:s|sec|સેકન્ડ)\b/gi," ").replace(/\b\d+\s*(?:s|sec)\b/gi," ");
  const have=new Set(nums(src)),seen=new Set();
  nums(t).forEach(n=>{if(!have.has(n)&&!seen.has(n)){seen.add(n);flags.push("આંકડો "+n+" સ્ત્રોતમાં નથી");}});
  const s=String(src||"");
  if(!/[઀-૿]/.test(s)){const low=s.toLowerCase();(t.match(/\b[A-Z][A-Za-z]{2,}\b/g)||[]).forEach(w=>{const k=w.toLowerCase();if(!OKCAP.has(k)&&low.indexOf(k)<0&&!seen.has(k)){seen.add(k);flags.push("નામ/શબ્દ “"+w+"” સ્ત્રોતમાં નથી");}});}
  BAN.forEach(r=>{const m=r.exec(t);if(m)flags.push("માહિતી છુપાવતો કે અતિશયોક્તિવાળો શબ્દપ્રયોગ: “"+m[0]+"”");});
  return flags;}
const COPILOT="https://m365.cloud.microsoft/chat";
function copy(t){try{if(navigator.clipboard&&navigator.clipboard.writeText){return navigator.clipboard.writeText(t).then(()=>true,()=>false);}}catch(e){}
  try{const a=document.createElement("textarea");a.value=t;a.style.position="fixed";a.style.opacity="0";document.body.append(a);a.select();const ok=document.execCommand("copy");a.remove();return Promise.resolve(ok);}catch(e){return Promise.resolve(false);}}
/* make(getPrompt, label, opts): getPrompt() returns the full prompt text, or "" when the box is empty.
   opts.key: a name that stays the same when the page redraws, so the last answer can be shown again. */
const STORE={},PENDING={},LIVE={};
function hm(t){try{return new Date(t).toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit",hour12:true});}catch(e){return"";}}

const INFO={
 lead:{where:"Top News",name:"મુખ્ય સ્ટોરી સૂચવો",what:"AI આ યાદીની સ્ટોરીઓને સમાચાર-મહત્ત્વ મુજબ ગોઠવીને કઈ સ્ટોરી પહેલી મૂકવી તે સૂચવે છે.",when:"લીડ નક્કી કરતા પહેલાં, શિફ્ટની શરૂઆતે",get:"ટોચની 10 સ્ટોરીનો ક્રમ અને દરેકનું કારણ (ફક્ત તમારી સ્ક્રીન પર, બીજા કોઈને દેખાશે નહીં)",btn:"🧭 Suggest the lead story"},
 head:{where:"Discover → Headline helper",name:"હેડલાઇન સુધારો",what:"પહેલાં સ્ટોરીનું DNA કાઢે છે (મુખ્ય નામ, સમાચાર, સાચું ટેન્શન, વાચક માટે અસર), તમે તેને સુધારી શકો. પછી તેમાંથી ટૉપ 3 હેડલાઇન અને Discover, Search, હોમપેજ, Social માટેના વિકલ્પો લખે છે. ટેન્શન ન હોય તો તે કહે છે અને ડ્રામા ઊભો કરતું નથી.",when:"સ્ટોરી તૈયાર થયા પછી, હેડલાઇન નક્કી કરતા પહેલાં",get:"ટૉપ 3 અને વિકલ્પો, દરેક માટે કેમ સારી તેની લીટી, અક્ષર અને શબ્દની ગણતરી, મુખ્ય નામ ચિપ, અને કોડથી ચકાસેલી ચેતવણી (સ્ત્રોતમાં ન હોય તેવા આંકડા, કોઈ નામ નહીં, છુપાવતા શબ્દો)",btn:"✍ Write headlines"},
 "social:facts":{where:"Social Media · પગલું 1",name:"તથ્ય પત્રક",what:"સ્ટોરીમાંથી મુખ્ય તથ્ય, આંકડા, નામ, જગ્યા અને અસર અલગ તારવે છે. બધું સ્ટોરીમાંથી જ, કંઈ ઉમેર્યા વગર.",when:"પોસ્ટ લખતા પહેલાં, દરેક સ્ટોરી માટે",get:"ટિક કરી શકાય તેવી તથ્યોની યાદી",btn:"① Make fact sheet"},
 "social:write":{where:"Social Media",name:"પોસ્ટ બનાવો (એક ક્લિક)",what:"સ્ટોરીમાંથી ફેસબુક, ઇન્સ્ટાગ્રામ, રીલ અને વૉટ્સઍપ માટે પોસ્ટના વિકલ્પો એક જ ક્લિકમાં બનાવે છે. ફેસબુક માટે અલગ-અલગ હૂકવાળા ત્રણ વિકલ્પો મળે છે.",when:"સ્ટોરી પ્રકાશિત થયા પછી, દરેક સ્ટોરી માટે",get:"પોસ્ટના વિકલ્પો અને લાલ ચેતવણી જો આંકડો કે શબ્દ સ્ત્રોતમાં ન હોય",btn:"✨ Make posts (one click)"},
 "lang:check":{where:"ભાષા તપાસ",name:"ભાષા અને BBC નિયમ તપાસ",what:"તમારા લખાણમાં જોડણી, વ્યાકરણ, શબ્દપસંદગી, લિપ્યંતરણ, BBC માર્ગદર્શિકા અને ચકાસવાના તથ્યો શોધે છે. દરેક મુદ્દામાં તમારા લખાણના જ શબ્દો અને સુધારો દેખાય છે. ફરી લખતું નથી, અનુવાદ કરતું નથી.",when:"સ્ટોરી પ્રકાશિત કરતાં પહેલાં",get:"મુદ્દાઓની યાદી: ખોટું → સાચું, કારણ સાથે",btn:"✨ Check the text"},
 "lang:ask":{where:"ભાષા તપાસ",name:"ભાષાનો સવાલ",what:"જોડણી, વ્યાકરણ, રૂઢિપ્રયોગ કે નામના ગુજરાતી લિપ્યંતર વિશે ટૂંકો જવાબ આપે છે.",when:"લખતી વખતે કોઈ શંકા થાય ત્યારે",get:"નિયમ અને ઉદાહરણ સાથે ટૂંકો જવાબ",btn:"✨ Answer"},
 today:{where:"Today's stories",name:"આજની 5 સ્ટોરી સૂચવો",what:"ડેસ્ક પરની તાજી હેડલાઇન અને અત્યારના IST સમય મુજબ 5 સ્ટોરી-બ્રીફ બનાવે છે.",when:"દરેક શિફ્ટની શરૂઆતે અથવા દર 3 કલાકે",get:"હેડલાઇન, રિપોર્ટિંગ પોઇન્ટર, સત્તાવાર સ્ત્રોત અને કોને ફોન કરવો",btn:"📰 Suggest 5 stories"},
 "meeting:auto":{where:"Today's stories (automatic)",name:"આજની મીટિંગ યાદી (આપોઆપ)",what:"દર સવારે 6:30 પછી AI ડેસ્કની તાજી ખબરો, આરોગ્ય, ફીચર, ડાયસ્પોરા, વાઇરલ અને ટ્રેન્ડ્સમાંથી 12 સ્ટોરી ચૂંટે છે. બટન દબાવવાની જરૂર નથી.",when:"સવારની મીટિંગમાં, ચર્ચાની શરૂઆત તરીકે",get:"12 સ્ટોરી: હેડલાઇન, એંગલ, ક્યાં ફોન કરવો, ફોર્મેટ અને આધાર લિંક",btn:""},
 "today:meeting":{where:"Today's stories",name:"સવારની મીટિંગ પૅક",what:"આજે કઈ સ્ટોરી કરવી અને કયા વીડિયો બનાવવા, તેનું સૂચન. ડેસ્કની તાજી (18 કલાક) ખબરો, Discover સ્કોર અને YouTube ડેટા પરથી.",when:"સવારની એડિટોરિયલ મીટિંગ પહેલાં",get:"6 સ્ટોરી (હેડલાઇન, એંગલ, ક્યાં ફોન કરવો) અને 3 વીડિયો આઇડિયા",btn:"🗓 Make meeting pack"},
 plan:{where:"Story planner",name:"સ્ટોરીનું આયોજન",what:"તમારા વિષય પરથી BBC ધોરણો મુજબ એંગલ, જરૂરી માહિતી, પ્રશ્નો અને ચકાસણીની યાદી બનાવે છે.",when:"રિપોર્ટર ફિલ્ડમાં જાય તે પહેલાં",get:"10 વિભાગનો પ્લાન, કૉપી કરી શકાય તેવો",btn:"🗂 Make a plan"},
 picks:{where:"Discover → Picks",name:"Discover માટે શ્રેષ્ઠ સ્ટોરી",what:"AI ટોચની સ્ટોરીઓમાંથી Discover માટે 8 શ્રેષ્ઠ પસંદ કરે છે, હેડલાઇન અને ફોટો-આઇડિયા સાથે.",when:"Discover માટે શું આગળ ધપાવવું તે નક્કી કરતી વખતે",get:"8 પસંદગી અને કારણ (સંપાદકનો અભિપ્રાય, Google નો ડેટા નથી)",btn:"⭐ Pick for me",fold:true},
 audit:{where:"Discover → Site audit",name:"અમારી હેડલાઇનની સમીક્ષા",what:"AI અમારા તાજા લેખોની હેડલાઇન અને મુખ્ય ફોટા પર સંપાદકની નજરે સુધારા સૂચવે છે.",when:"અઠવાડિયામાં એક-બે વાર",get:"દરેક લેખ માટે સૂચન",btn:"🔎 Check and suggest",fold:true},
 "yt:ideas":{where:"YouTube → Stories & shows",name:"અમારા માટે વીડિયો આઇડિયા",what:"નીચેના ટોપ વીડિયો જોઈને AI અમારી ટીમ માટે 6 મૌલિક આઇડિયા આપે છે.",when:"દિવસનું પ્લાનિંગ કરતી વખતે",get:"6 આઇડિયા, કૉપી કરી શકાય તેવા",btn:"💡 Give ideas"},
 "yt:week":{where:"YouTube → Stories & shows",name:"સાપ્તાહિક પૅટર્ન નોંધ",what:"કયા વિષય અને ફોર્મેટ ચૅનલની સરેરાશ કરતાં વધુ ચાલે છે તેની ટૂંકી નોંધ.",when:"અઠવાડિયામાં એક વાર",get:"ટૂંકી નોંધ",btn:"📊 Make a note",fold:true},
 "yt:commission":{where:"YouTube → Video ideas",name:"આજના વીડિયોનો પ્લાન",what:"ટ્રેન્ડ, 3 લાંબા વીડિયો અને 2 શૉર્ટ્સનો પ્લાન, દરેક સાથે સત્તાવાર સ્ત્રોત. (લાઇવ વેબ સર્ચ કે Google Trends નથી જોતું.)",when:"સવારે 7:30 અને બપોરે 3:00 ની પ્લાનિંગ મીટિંગ વખતે",get:"6 વિભાગનો પ્લાન",btn:"🎥 Make today's plan"},
 "yt:questions":{where:"YouTube → Video ideas",name:"દર્શકોના સવાલ પરથી આઇડિયા",what:"કૉમેન્ટમાં દર્શકોએ પૂછેલા સવાલો પરથી 5 વીડિયો-આઇડિયા. કૉમેન્ટ આઇડિયા માટે છે, હકીકત નથી.",when:"એવો વિષય શોધવા જ્યારે લોકોને જવાબ જોઈએ છે",get:"5 આઇડિયા અને ક્યાંથી ચકાસવું",btn:"💡 Ideas from questions"},
 "yt:explain":{where:"YouTube → Data",name:"આંકડા સમજાવો",what:"આ પેજના આંકડા સરળ ગુજરાતીમાં સમજાવે છે અને અમે તેનો ઉપયોગ કેવી રીતે કરી શકીએ તે કહે છે.",when:"નવા આંકડા આવ્યા પછી, સાપ્તાહિક મીટિંગ પહેલાં",get:"સમજૂતી અને કરવાનાં પગલાં",btn:"🧭 Explain the numbers"},
 "yt:comp":{where:"YouTube → Data",name:"સ્પર્ધક ચૅનલ પ્રોફાઇલ",what:"દરેક સ્પર્ધક ચૅનલ કેવી રીતે કામ કરે છે અને અમારે ક્યાં તક છે તે જણાવે છે.",when:"મહિનામાં એક-બે વાર",get:"ચૅનલ દીઠ ટૂંકી પ્રોફાઇલ",btn:"🕵 Make a profile",fold:true}
};
function infoFor(key){key=key||"";return INFO[key.indexOf("post:")===0?"post":key];}
function headBlock(inf){const f=document.createDocumentFragment();
  const h=el("div","ah");h.append(el("span","tag","🤖 AI સહાયક"),el("span","nm",inf.name));
  const w=el("div","what",inf.what),c=el("div","chips"),a=el("div"),b=el("div");
  a.append(el("b",null,"ક્યારે વાપરવું: "),document.createTextNode(inf.when));b.append(el("b",null,"શું મળશે: "),document.createTextNode(inf.get));c.append(a,b);
  f.append(h,w,c);return f;}

/* ---- paste a story link: the Worker reads the page and the text is put in the box above the AI button ---- */
function linkRow(ta,sites,onLoaded){
  const row=el("div","lk"),inp=document.createElement("input"),go=el("button","lkgo","🔗 Read link"),msg=el("div","lkmsg");
  inp.type="url";inp.className="lkin";inp.placeholder="અથવા BBC સ્ટોરીની લિંક અહીં પેસ્ટ કરો (https://www.bbc.com/gujarati/…)";inp.setAttribute("aria-label","Story link");go.type="button";
  const line=el("div","lkrow");line.append(inp,go);row.append(line,msg);
  function run(){const u=inp.value.trim();
    if(!/^https:\/\/\S+$/i.test(u)){msg.textContent="સંપૂર્ણ લિંક (https થી શરૂ) પેસ્ટ કરો.";return;}
    if(!CFG||!CFG.worker_url){msg.textContent="AI સહાયક હજી જોડાયેલ નથી.";return;}
    go.disabled=true;go.textContent="Reading…";msg.textContent="";
    fetch(CFG.worker_url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({read:u})}).then(r=>r.json().then(j=>({ok:r.ok,j}))).then(({ok,j})=>{
      go.disabled=false;go.textContent="🔗 Read link";
      if(!ok||j.error){msg.textContent=j.error==="site not allowed"?"હાલ ફક્ત BBC (bbc.com, bbc.co.uk) ની લિંક ચાલે છે. બીજી સાઇટ માટે લખાણ પેસ્ટ કરો.":(j.error==="no text"?"આ પેજમાંથી લખાણ મળ્યું નહીં. લખાણ સીધું પેસ્ટ કરો.":"લિંક વાંચી શકાઈ નહીં ("+(j.error||"?")+"). લખાણ સીધું પેસ્ટ કરો.");return;}
      const body=(j.text||"").indexOf((j.description||"~~~").slice(0,40))>=0?j.text:((j.description?j.description+"\n":"")+(j.text||""));
      ta.value=(j.title?j.title+"\n\n":"")+body+"\n\n(સ્ત્રોત: "+u+")";
      ta.dispatchEvent(new Event("input",{bubbles:true}));
      msg.textContent="✓ વાંચી લીધું: "+(j.title||"સ્ટોરી")+(j.cut?" (લાંબી સ્ટોરીનો શરૂઆતનો ભાગ લીધો છે)":"")+(onLoaded?". હવે AI આપમેળે કામ શરૂ કરે છે.":". લખાણ નીચેના બૉક્સમાં છે, ચકાસો અને AI બટન દબાવો.");
      if(onLoaded)setTimeout(onLoaded,60);
    }).catch(()=>{go.disabled=false;go.textContent="🔗 Read link";msg.textContent="સાઇટ સુધી પહોંચી શકાયું નહીં. ઇન્ટરનેટ તપાસો.";});}
  go.onclick=run;inp.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();run();}});
  inp.addEventListener("paste",()=>setTimeout(()=>{if(/^https:\/\/\S+$/i.test(inp.value.trim()))run();},0));
  ta.addEventListener("paste",e=>{const t=((e.clipboardData&&e.clipboardData.getData("text"))||"").trim();if(/^https:\/\/\S+$/i.test(t)){e.preventDefault();inp.value=t;run();}});
  return row;}
/* 🔒 "unpublished / sensitive" switch: when ON the Worker never sends the text to Google's free tier (backup AI on Cloudflare only). Shared by every AI box. */
let SENS=false;try{SENS=localStorage.getItem("aiSens")==="1";}catch(e){}
function setSens(v){SENS=!!v;try{localStorage.setItem("aiSens",v?"1":"0");}catch(e){}document.querySelectorAll(".sensck").forEach(c=>{c.checked=SENS;});}
function sensRow(){const l=el("label","sens"),c=document.createElement("input");c.type="checkbox";c.className="sensck";c.checked=SENS;c.onchange=()=>setSens(c.checked);l.append(c,document.createTextNode(" 🔒 અપ્રકાશિત / સંવેદનશીલ સ્ટોરી: Google ને ન મોકલો (ફક્ત Cloudflare બેકઅપ AI વપરાશે, ગુજરાતી થોડું નબળું હોઈ શકે)"));l.title="ચાલુ હોય ત્યારે લખાણ Google ની મફત સેવામાં જતું નથી";l.style.cssText="display:block;font-size:12px;margin:6px 0;opacity:.85";return l;}
function reqBody(p,o){return JSON.stringify(Object.assign({prompt:p},o.plan?{mode:"plan"}:{},typeof o.temp==="number"?{temp:o.temp}:{},SENS?{sensitive:true}:{}));}
window.AIBAR={sensRow:sensRow,check:checkText,copyText:copy,linkRow:linkRow,INFO:INFO,card:function(key){const i=INFO[key];const d=el("div","ai");if(i)d.append(headBlock(i));return d;},ask:function(p,cb,o){o=o||{};            /* one-off request: cb({items,cut}) or cb({error}) */
  if(!CFG||!CFG.worker_url){cb({error:"The free AI helper is not connected yet. Follow AI_SETUP.md once (about 10 minutes)."});return;}
  const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),(o.timeout||100)*1000);
  fetch(CFG.worker_url,{method:"POST",signal:ac.signal,headers:{"Content-Type":"application/json"},body:reqBody(p,o)}).then(r=>r.json().then(j=>({ok:r.ok,j}))).then(({ok,j})=>{clearTimeout(tm);
    if(!ok||j.error){cb({error:j.busy?j.error:"AI સહાયકમાં સમસ્યા: "+(j.error||"unknown")});return;}
    const items=parseResult(j.result);if(!items.length){cb({error:j.cut?"AI નો જવાબ અધૂરો રહી ગયો. બટન ફરી દબાવો.":"AI એ કંઈ જવાબ આપ્યો નહીં. ફરી પ્રયત્ન કરો."});return;}
    cb({items,cut:!!j.cut,model:j.model||"",left:j.left});
  }).catch(e=>{clearTimeout(tm);cb({error:(e&&e.name==="AbortError")?"AI એ "+(o.timeout||100)+" સેકન્ડમાં જવાબ ન આપ્યો. બટન ફરી દબાવો. (સ્ટોરી ટૂંકી કરવાથી પણ મદદ મળશે.)":"AI સહાયક સુધી પહોંચી શકાયું નહીં. ઇન્ટરનેટ તપાસી ફરી પ્રયત્ન કરો."});});
},make:function(getPrompt,label,opts){opts=opts||{};
  const key=opts.key||((label||"")+"|"+(opts.btn||""));
  const box=el("div",opts.compact?"ai cp":"ai"),row=el("div","row"),msg=el("div","msg");
  const inf=infoFor(opts.key);
  if(!opts.compact){if(inf)box.append(headBlock(inf));else box.append(el("h5",null,label||"Get AI help"));}box.append(row);
  const BT=(inf&&inf.btn)||opts.btn||"✨ Write it for me",res=el("div","res"),go=el("button","go",BT);go.type="button";
  go.title="આ લખાણ અમારા મફત AI ને મોકલે છે અને જવાબ અહીં બતાવે છે";
  function busy(b){go.disabled=b;go.textContent=b?"AI is writing…":BT;msg.textContent=b?"લગભગ 20 સેકન્ડ લાગશે. પેજ બંધ ન કરશો.":(msg.dataset.keep||"");}
  function show(r){            /* r = {items, cut, at} or {error} ; draws into THIS box */
    res.innerHTML="";busy(false);
    if(r.error){msg.textContent=r.error;return;}
    const items=r.items;
    if(opts.plan){const all=el("button","all",opts.allLabel||"📋 Copy the whole plan");all.type="button";all.onclick=()=>{copy(items.map(i=>(i.title?i.title.toUpperCase()+"\n":"")+i.text).join("\n\n")).then(()=>{all.textContent="✓ Copied";setTimeout(()=>all.textContent=opts.allLabel||"📋 Copy the whole plan",1500);});};res.append(all);}
    items.slice(0,opts.plan?14:6).forEach(it=>{const v=el("div","v");if(it.title)v.append(el("div","h",it.title));v.append(el("div","t",it.text));if(it.why)v.append(el("div","w",it.why));if(it.flags&&it.flags.length)v.append(el("div","aiflag","⚠ ચકાસો: "+it.flags.join(" · ")));
      const c=el("button",null,"📋 Copy");c.type="button";c.onclick=()=>{copy(it.text).then(()=>{c.textContent="✓ Copied";setTimeout(()=>c.textContent="📋 Copy",1500);});};v.append(c);res.append(v);});
    msg.textContent=(r.cut?"જવાબ લાંબો હોવાથી છેલ્લો ભાગ કપાઈ ગયો છે. બટન ફરી દબાવો, અથવા લખાણ ટૂંકું કરો. ":"આ AI નો ડ્રાફ્ટ છે. ")+"વાપરતા પહેલાં દરેક હકીકત ચકાસો."+(r.fromStore?" (તમારો છેલ્લો જવાબ, "+hm(r.at)+".)":"")+(r.model?" [AI: "+r.model+"]":"")+(typeof r.left==="number"?" · આજે Google ની બાકી વિનંતી: "+r.left:"");msg.dataset.keep=msg.textContent;
  }
  LIVE[key]=show;                                  /* the newest box with this key is the one that gets updates */
  if(STORE[key])show(Object.assign({fromStore:true},STORE[key]));
  if(PENDING[key])busy(true);
  go.onclick=()=>{const p=getPrompt();if(!p){msg.textContent="પહેલાં ઉપર લખાણ લખો અથવા પેસ્ટ કરો.";return;}
    if(!CFG||!CFG.worker_url){msg.textContent="મફત AI સહાયક હજી જોડાયેલ નથી. AI_SETUP.md મુજબ એક વાર સેટઅપ કરો (લગભગ 10 મિનિટ).";return;}
    PENDING[key]=true;busy(true);res.innerHTML="";
    const done=r=>{PENDING[key]=false;if(r.items)STORE[key]={items:r.items,cut:r.cut,at:Date.now()};(LIVE[key]||show)(r);};
    fetch(CFG.worker_url,{method:"POST",headers:{"Content-Type":"application/json"},body:reqBody(p,opts)}).then(r=>r.json().then(j=>({ok:r.ok,j}))).then(({ok,j})=>{
      if(!ok||j.error){done({error:j.busy?j.error:"AI સહાયકમાં સમસ્યા: "+(j.error||"unknown")});return;}
      const items=parseResult(j.result);if(!items.length){done({error:"AI એ કંઈ જવાબ આપ્યો નહીં. ફરી પ્રયત્ન કરો."});return;}
      if(opts.count)items.forEach(it=>{it.text=addCounts(it.text);});
      if(opts.countRe)items.forEach(it=>{it.text=addCountsRe(it.text,opts.countRe);});
      if(opts.check){let src="";try{src=opts.check()||"";}catch(e){}items.forEach(it=>{it.flags=checkText(it.text,src);});}
      done({items,cut:!!j.cut,model:j.model||"",left:j.left});
    }).catch(()=>{done({error:"AI સહાયક સુધી પહોંચી શકાયું નહીં. ઇન્ટરનેટ તપાસી ફરી પ્રયત્ન કરો."});});};
  row.append(go);if(!opts.compact)box.append(sensRow());
  box.append(msg,res,opts.compact?el("span"):el("div","warn","અપ્રકાશિત સ્ટોરી, સ્ત્રોતનાં નામ અને પીડિત કે સગીરની વિગતો માટે ન્યૂઝરૂમ નીતિ પાળો. AI ના લખાણની હકીકત હંમેશાં ચકાસો."));
  if(inf&&inf.fold&&!opts.compact){const d=document.createElement("details");d.className="ai-fold";if(STORE[key]||PENDING[key])d.open=true;const sm=document.createElement("summary");sm.append(el("b",null,"🤖 "+inf.name),document.createTextNode(" — "+inf.what.split("।")[0].slice(0,90)+"…  (ખોલવા દબાવો)"));d.append(sm,box);return d;}
  return box;}};
})();
