/* Post helper tab: paste a Facebook post, Instagram caption or Reel caption/script. It scores it and cleans it up with fixed rules (not AI). */
(function(){
const css=`
.sp a{color:inherit}
.sp h2{margin:4px 0 2px;font-family:var(--serif);font-size:23px}
.sp-sub{color:var(--muted);font-size:14.5px;margin:0 0 14px}
.sp-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}
.sp-tabs button{font:inherit;font-size:15px;font-weight:600;padding:7px 16px;border:2px solid var(--pc);border-radius:999px;background:var(--panel);color:var(--ink);cursor:pointer}
.sp-tabs button[aria-pressed="true"]{background:var(--pc);color:#fff}
.sp-wrap{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;align-items:start}
@media (max-width:900px){.sp-wrap{grid-template-columns:1fr}}
.sp-box{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:14px 16px}
.sp-in{width:100%;box-sizing:border-box;font:inherit;font-size:16.5px;padding:10px 12px;border:1.5px solid var(--line);border-radius:10px;background:var(--bg,#fff);color:var(--ink);resize:vertical;min-height:170px;line-height:1.45}
.sp-in.s{min-height:110px}
.sp-lab{font-size:13px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.05em;margin:0 0 6px;display:block}
.sp-meter{display:flex;align-items:center;gap:12px;margin:0 0 8px}
.sp-meter .bar{flex:1;height:12px;background:color-mix(in srgb,var(--ink) 10%,transparent);border-radius:6px;overflow:hidden}
.sp-meter .bar i{display:block;height:100%;border-radius:6px;transition:width .2s}
.sp-meter b{font-size:28px;min-width:62px}
.sp-ck{list-style:none;margin:6px 0 0;padding:0}
.sp-ck li{padding:6px 0;border-bottom:1px solid var(--line);font-size:15px;display:grid;grid-template-columns:24px 1fr;gap:6px}
.sp-ck li:last-child{border:0}
.sp-ck .yes{color:#2f9e44}.sp-ck .no{color:#c4302b}.sp-ck .small{grid-column:2}
.sp-out{white-space:pre-wrap;background:color-mix(in srgb,var(--ink) 5%,transparent);border-radius:10px;padding:10px 12px;font-size:16px;line-height:1.5;min-height:60px}
.sp-btn{font:inherit;font-weight:700;font-size:14.5px;color:#fff;background:var(--pc);border:0;border-radius:999px;padding:7px 16px;cursor:pointer;margin:8px 8px 0 0}
.sp-chg{margin:8px 0 0;padding-left:20px;font-size:14px;color:var(--muted)}
.sp-sug{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}
.sp-sug button{font:inherit;font-size:14px;border:1px solid var(--line);border-radius:999px;background:var(--panel);color:var(--ink);padding:3px 12px;cursor:pointer}
.sp-note{background:var(--panel);border:1px solid var(--line);border-left:5px solid var(--gold);border-radius:8px;padding:10px 14px;margin:14px 0 0;font-size:14.5px;color:var(--muted)}
.sp-note b{color:var(--ink)}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
const PLAT={fb:{name:"Facebook post",col:"#1877f2",tags:2,emoji:3,hook:125,ph:"Paste your Facebook post text here..."},
            ig:{name:"Instagram post",col:"#c13584",tags:5,emoji:5,hook:125,ph:"Paste your Instagram caption here..."},
            reel:{name:"Reel",col:"#e8590c",tags:4,emoji:3,hook:100,ph:"Paste your Reel caption here..."}};
let sPlat="fb",sText="",sScript="";
const BAIT=/like (and|&) share|share (this|if|with)|tag (a |your )?(friend|someone)|comment (yes|1|amen|done)|type (yes|amen)|follow (and|&) share|લાઈક કરો|શેર કરો|ટેગ કરો|કમેન્ટમાં.{0,20}લખો|ફોલો કરો અને/i;
const CBW=/won'?t believe|shocking|shocked|jaw[- ]?dropping|unbelievable|must[- ]watch|you need to see|miracle|ચોંકાવનારુ|ચોંકાવનારું|ચોંકી|ચમત્કાર|હચમચાવી/i;
const URLRX=/https?:\/\/\S+|www\.\S+/g;
const TAGRX=/#[\p{L}\p{M}\p{N}_]+/gu;
const EMO=/\p{Extended_Pictographic}/gu;
const PLACES=[["Ahmedabad","અમદાવાદ"],["Surat","સુરત"],["Vadodara","વડોદરા"],["Rajkot","રાજકોટ"],["Gandhinagar","ગાંધીનગર"],["Bhavnagar","ભાવનગર"],["Jamnagar","જામનગર"],["Kutch","કચ્છ"],["Gir","ગીર"],["Dwarka","દ્વારકા"],["Somnath","સોમનાથ"],["Ambaji","અંબાજી"],["Navsari","નવસારી"],["Morbi","મોરબી"]];
function vlen(s){try{return [...new Intl.Segmenter("gu",{granularity:"grapheme"}).segment(s)].length;}catch(e){return [...s.replace(/\p{M}/gu,"")].length;}}
const isGu=s=>/[઀-૿]/.test(s);
function words(s){return (s.match(/[\p{L}\p{M}\p{N}']+/gu)||[]).length;}
function firstLine(s){return s.trim().split(/\n/)[0]||"";}

function check(p,t){
  const r=[],add=(ok,label,tip,w)=>r.push({ok,label,tip,w}),P=PLAT[p],gu=isGu(t);
  const tags=t.match(TAGRX)||[],emo=t.match(EMO)||[],urls=t.match(URLRX)||[],body=t.replace(TAGRX,"").replace(URLRX,"").trim();
  const hook=firstLine(body),hl=vlen(hook);
  add(hl>0&&hl<=P.hook,"Strong first line (up to "+P.hook+" characters, now "+hl+")","Only the first line shows before \"See more\". Put the main fact or question there, and keep it short.",3);
  add(/\d/.test(hook)||/[?:]/.test(hook)||/\b(why|how|what|who|first|new)\b|કેમ|કેવી|શું|કોણ|પ્રથમ|નવા/i.test(hook),"First line gives a reason to read (number, question, or something new)","Start with a number, a name, a question, or what is new.",2);
  add(!BAIT.test(t),"No engagement bait (\"like and share\", \"tag a friend\", \"comment YES\")","Facebook and Instagram reduce reach for asking people to like, share or tag. Ask a real question instead.",3);
  add(!CBW.test(t),"No clickbait wording","Words like shocking or you won't believe reduce trust and reach. Say what happened.",2);
  add(!/[!?]{2,}|!.*!.*!/.test(t)&&!/\b[A-Z]{5,}\b/.test(t),"No shouting (CAPITALS, !!!)","Use normal capitals and at most one exclamation mark.",1);
  add(emo.length<=P.emoji,"Not too many emojis (up to "+P.emoji+", now "+emo.length+")","Too many emojis look like spam on a news page.",1);
  add(tags.length<=P.tags,"Hashtags: "+(p==="fb"?"1 to 2":p==="ig"?"3 to 5":"3 to 4")+" (now "+tags.length+")",p==="fb"?"Hashtags add little on Facebook. Use one or two.":"Use a few specific tags (place, topic). Long tag lists look like spam.",1);
  if(p==="fb"){
    add(body.length>=40&&vlen(body)<=500,"Short and clear (40 to 500 characters, now "+vlen(body)+")","Short posts work best. Put the detail in the link.",2);
    add(urls.length<=1,"One link at most","Keep one clear link.",1);
    add(/\?\s*$/m.test(body)||/[?]/.test(body),"Invites a real reply (a question)","End with one honest question people can answer in a line.",1);
  }else if(p==="ig"){
    add(urls.length===0,"No links in the caption (not clickable on Instagram)","Remove the link and write \"Link in bio\".",2);
    add(words(body)>=25&&words(body)<=180,"Useful length: 25 to 180 words (now "+words(body)+")","Say the main facts, then one useful detail. Break it into short lines.",2);
    add(body.split(/\n/).filter(x=>x.trim()).length>=2,"Broken into short lines","Use line breaks so it reads easily on a phone.",1);
    add(/[?]/.test(body)||/save|share|follow|સેવ|શેર|ફોલો/i.test(body),"Has a gentle prompt (question, save or follow)","End with a question or \"Save this for later\".",1);
  }else{
    add(vlen(body)<=150,"Short caption (up to 150 characters, now "+vlen(body)+")","The video does the talking. Keep the caption to the hook and the key fact.",2);
    add(urls.length===0,"No links in the caption","Reels captions do not support clickable links. Use \"Link in bio\".",1);
  }
  const tot=r.reduce((a,x)=>a+x.w,0),got=r.filter(x=>x.ok).reduce((a,x)=>a+x.w,0);
  return {score:Math.round(100*got/tot),checks:r};
}

function clean(p,t){
  const P=PLAT[p],ch=[],gu=isGu(t);let s=t;
  let dropped=0;
  const baitG=new RegExp("(?:"+BAIT.source+")[^.!?\\u0964\\n]*[.!?\\u0964]?","gi");
  s=s.replace(baitG,()=>{dropped++;return "";}).replace(/[ \t]+\n/g,"\n");
  if(dropped)ch.push("Removed "+dropped+" engagement-bait phrase"+(dropped>1?"s":""));
  if(/[!?]{2,}/.test(s)){s=s.replace(/!{2,}/g,"!").replace(/\?{2,}/g,"?").replace(/[!?]{2,}/g,m=>m[0]);ch.push("Reduced repeated !!/??");}
  if(/\b[A-Z]{5,}\b/.test(s)){s=s.replace(/\b([A-Z])([A-Z]{4,})\b/g,(m,a,b)=>a+b.toLowerCase());ch.push("Changed ALL CAPS words to normal capitals");}
  const urls=s.match(URLRX)||[];
  if(p!=="fb"&&urls.length){s=s.replace(URLRX,"").replace(/[ \t]+\n/g,"\n");ch.push("Removed link (not clickable here)");}
  else if(p==="fb"&&urls.length>1){const f=urls[0];let seen=false;s=s.replace(URLRX,u=>(!seen&&u===f&&(seen=true))?u:"");ch.push("Kept the first link only");}
  const tags=s.match(TAGRX)||[];
  s=s.replace(TAGRX,"").replace(/[ \t]{2,}/g," ");
  let em=0;const maxE=P.emoji;
  s=s.replace(EMO,m=>(++em<=maxE)?m:"");if(em>maxE)ch.push("Kept "+maxE+" of "+em+" emojis");
  s=s.replace(/\n{3,}/g,"\n\n").trim();
  const first=firstLine(s);
  if(vlen(first)>P.hook){const m=first.match(/^(.{20,}?[.!?।])\s+(.*)$/);if(m){s=s.replace(first,m[1]+"\n\n"+m[2]);ch.push("Moved the first sentence onto its own line so it works as the hook");}else ch.push("First line is long: shorten it by hand");}
  if(p==="ig"&&urls.length)s+="\n\n"+(gu?"લિંક બાયોમાં":"Link in bio");
  if(p==="reel"&&urls.length)s+="  "+(gu?"લિંક બાયોમાં":"Link in bio");
  const uniq=[...new Set(tags.map(x=>x.toLowerCase()))].map(x=>tags.find(y=>y.toLowerCase()===x));
  const keepT=uniq.slice(0,P.tags);if(tags.length>keepT.length)ch.push("Kept "+keepT.length+" of "+tags.length+" hashtags");
  if(keepT.length)s+="\n\n"+keepT.join(" ");
  if(CBW.test(s))ch.push("Clickbait wording is still in the text: reword it by hand (say what happened)");
  return {text:s,changes:ch};
}
function suggestions(p,t){
  const gu=isGu(t),tl=t.toLowerCase(),out={q:[],tags:[]};
  out.q=gu?["તમારા વિસ્તારમાં શું સ્થિતિ છે? કમેન્ટમાં જણાવો.","આ અંગે તમારું શું માનવું છે?"]:["What is the situation in your area? Tell us below.","What do you think about this?"];
  PLACES.forEach(([e,g])=>{if(tl.includes(e.toLowerCase())||t.includes(g))out.tags.push("#"+(gu?g:e));});
  out.tags.push(gu?"#ગુજરાત":"#Gujarat");if(!gu)out.tags.push("#GujaratNews");
  return out;
}
function col(s){return s>=75?"#2f9e44":s>=50?"#f08c00":"#c4302b";}

function render_(){
  const page=$("page");page.innerHTML="";
  $("hint").textContent="Paste a Facebook post, Instagram caption or Reel caption. Get a score, what to fix, and a cleaned-up version.";
  const root=el("div","sp"),P=PLAT[sPlat];root.style.setProperty("--pc",P.col);
  root.append(el("h2",null,"Post helper"),el("p","sp-sub","Works in Gujarati and English. The cleaned version uses fixed rules, not AI, so read it before you post."));
  const tabs=el("div","sp-tabs");
  Object.keys(PLAT).forEach(k=>{const b=el("button",null,PLAT[k].name);b.type="button";b.style.setProperty("--pc",PLAT[k].col);b.setAttribute("aria-pressed",String(k===sPlat));b.onclick=()=>{sPlat=k;render();};tabs.append(b);});
  root.append(tabs);
  const wrap=el("div","sp-wrap"),left=el("div","sp-box"),right=el("div"),out=el("div");
  left.append(el("label","sp-lab",P.name+" text"));
  const ta=document.createElement("textarea");ta.className="sp-in";ta.placeholder=P.ph;ta.value=sText;left.append(ta);
  let sc=null;
  if(sPlat==="reel"){left.append(el("label","sp-lab","Spoken script (optional)"));left.firstChild;sc=document.createElement("textarea");sc.className="sp-in s";sc.placeholder="Paste what will be said in the video. We estimate how long it runs and check the first seconds.";sc.value=sScript;left.append(sc);}
  const aiPrompt=()=>{const t=ta.value.trim(),sp=sc?sc.value.trim():"";if(!t&&!sp)return"";
    const plat={fb:"a Facebook post for a Gujarati news page",ig:"an Instagram caption for a Gujarati news page",reel:"a Reel caption and a short spoken script for a Gujarati news page"}[sPlat];
    return "You are a social media editor at a Gujarati newsroom. Improve "+plat+".\n\nRules:\n- Keep the language of the original (Gujarati stays Gujarati).\n- Lead with the news in the first line. First "+P.hook+" characters must make sense alone.\n- Use only facts in the original. Do not invent names, numbers, quotes or places.\n- No engagement bait (no like/share/tag/comment-to-win), no clickbait, no ALL CAPS.\n- Calm, accurate tone. No emojis beyond "+P.emoji+".\n- "+(sPlat==="reel"?"Also give a spoken script of about 20 to 40 seconds (about 50 to 90 words), with the main fact in the first sentence.":"Add at most "+P.tags+" relevant hashtags at the end.")+"\n\nGive 3 versions: short, medium and one that ends with a genuine question for readers. Then list what you changed.\n\nOriginal text:\n"+t+(sp?"\n\nOriginal spoken script:\n"+sp:"");};
  if(window.AIBAR)left.append(AIBAR.make(aiPrompt,"Rewrite with Copilot (opens a new tab)"));
  right.append(out);wrap.append(left,right);root.append(wrap);
  const note=el("div","sp-note");note.innerHTML="<b>Want real AI rewrites?</b> This tool checks and tidies with fixed rules. Writing a fresh version in your newsroom's voice needs an AI service connected. Ask the team to set that up if you want it.";root.append(note);
  page.append(root);
  const draw=()=>{
    out.innerHTML="";sText=ta.value;if(sc)sScript=sc.value;
    if(!ta.value.trim()&&!(sc&&sc.value.trim())){out.append(el("div","sp-box","Paste text on the left to see the score."));return;}
    const box=el("div","sp-box");
    if(ta.value.trim()){
      const r=check(sPlat,ta.value),m=el("div","sp-meter"),bar=el("div","bar"),i=document.createElement("i");i.style.width=r.score+"%";i.style.background=col(r.score);bar.append(i);
      const b=el("b",null,String(r.score));b.style.color=col(r.score);m.append(b,bar,el("span","small",r.score>=75?"Good to post":r.score>=50?"Needs work":"Not ready"));box.append(m);
      const ul=el("ul","sp-ck");r.checks.forEach(c=>{const li=el("li");li.append(el("span",c.ok?"yes":"no",c.ok?"✓":"✗"),el("span",null,c.label));if(!c.ok)li.append(el("span","small",c.tip));ul.append(li);});box.append(ul);
      out.append(box);
      const cl=clean(sPlat,ta.value),b2=el("div","sp-box");b2.style.marginTop="14px";
      b2.append(el("label","sp-lab","Cleaned version"));const o=el("div","sp-out",cl.text);b2.append(o);
      const cp=el("button","sp-btn","Copy");cp.type="button";cp.onclick=()=>{try{navigator.clipboard.writeText(cl.text);cp.textContent="Copied";setTimeout(()=>cp.textContent="Copy",1500);}catch(e){}};b2.append(cp);
      const ul2=el("ul","sp-chg");(cl.changes.length?cl.changes:["No automatic changes were needed."]).forEach(c=>ul2.append(el("li",null,c)));b2.append(ul2);
      const sg=suggestions(sPlat,ta.value);
      b2.append(el("label","sp-lab","Add a question (click to copy)"));const q=el("div","sp-sug");sg.q.forEach(x=>{const k=el("button",null,x);k.type="button";k.onclick=()=>{try{navigator.clipboard.writeText(x);}catch(e){}k.textContent="Copied";};q.append(k);});b2.append(q);
      if(sPlat!=="fb"||true){b2.append(el("label","sp-lab","Hashtag ideas"));const h=el("div","sp-sug");sg.tags.slice(0,PLAT[sPlat].tags).forEach(x=>{const k=el("button",null,x);k.type="button";k.onclick=()=>{try{navigator.clipboard.writeText(x);}catch(e){}k.textContent="Copied";};h.append(k);});b2.append(h);}
      out.append(b2);
    }
    if(sc&&sc.value.trim()){
      const w=words(sc.value),secs=Math.round(w/2.3),firstS=(sc.value.trim().split(/(?<=[.!?।])\s+/)[0]||""),fw=words(firstS);
      const b3=el("div","sp-box");b3.style.marginTop="14px";b3.append(el("label","sp-lab","Reel script check"));
      const ul=el("ul","sp-ck"),add=(ok,l,t)=>{const li=el("li");li.append(el("span",ok?"yes":"no",ok?"✓":"✗"),el("span",null,l));if(!ok&&t)li.append(el("span","small",t));ul.append(li);};
      add(secs>=15&&secs<=45,"Length about "+secs+" seconds ("+w+" words, at normal speaking speed)","News Reels hold viewers best at 15 to 45 seconds. Cut anything that does not carry a fact.");
      add(fw<=14,"Opening sentence is "+fw+" words","Say the main point in the first 3 seconds, about 12 words or fewer.");
      add(!BAIT.test(sc.value),"No engagement bait in the script","Avoid \"like and share\" in the video itself.");
      b3.append(ul);out.append(b3);
    }
  };
  ta.addEventListener("input",draw);if(sc)sc.addEventListener("input",draw);draw();
}
const nav=document.querySelector("nav.views"),btn=document.createElement("button");
btn.className="view";btn.setAttribute("role","tab");btn.id="v-social";btn.setAttribute("aria-selected","false");btn.textContent="Post helper";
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
