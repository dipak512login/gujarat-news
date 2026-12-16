/* Post helper tab: paste a Facebook post, Instagram caption or Reel caption/script. AI rewrites it. */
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
const PLAT={fb:{name:"Facebook post",col:"#1877f2",tags:2,emoji:3,hook:125,ph:"Paste the article text, key facts or your draft post here..."},
            ig:{name:"Instagram post",col:"#c13584",tags:5,emoji:5,hook:125,ph:"Paste the article text, key facts or your draft caption here..."},
            reel:{name:"Reel",col:"#e8590c",tags:4,emoji:3,hook:100,ph:"Paste the article text, key facts or your draft caption here..."}};
let sPlat="fb",sText="",sScript="";
function vlen(s){try{return [...new Intl.Segmenter("gu",{granularity:"grapheme"}).segment(s)].length;}catch(e){return [...s.replace(/\p{M}/gu,"")].length;}}
const isGu=s=>/[઀-૿]/.test(s);
function words(s){return (s.match(/[\p{L}\p{M}\p{N}']+/gu)||[]).length;}

function render_(){
  const page=$("page");page.innerHTML="";
  $("hint").textContent="Paste a Facebook post, Instagram caption or Reel caption. AI writes better versions you can copy.";
  const root=el("div","sp"),P=PLAT[sPlat];root.style.setProperty("--pc",P.col);
  root.append(el("h2",null,"Post helper"),el("p","sp-sub","Paste a BBC story link, or the text. Works in Gujarati and English. Press Make my post better and AI writes copy made for the platform you picked: Facebook teasers, Instagram cover headlines, caption and hashtags, or Reel hooks. Check the facts before you post."));
  const tabs=el("div","sp-tabs");
  Object.keys(PLAT).forEach(k=>{const b=el("button",null,PLAT[k].name);b.type="button";b.style.setProperty("--pc",PLAT[k].col);b.setAttribute("aria-pressed",String(k===sPlat));b.onclick=()=>{sPlat=k;render();};tabs.append(b);});
  root.append(tabs);
  const wrap=el("div","sp-wrap"),left=el("div","sp-box"),right=el("div"),out=el("div");
  const ta=document.createElement("textarea");ta.className="sp-in";ta.placeholder=P.ph;ta.value=sText;
  if(window.AIBAR&&AIBAR.linkRow)left.append(AIBAR.linkRow(ta));
  left.append(el("label","sp-lab",P.name+" text"),ta);
  let sc=null;
  if(sPlat==="reel"){left.append(el("label","sp-lab","Spoken script (optional)"));left.firstChild;sc=document.createElement("textarea");sc.className="sp-in s";sc.placeholder="Paste what will be said in the video. We estimate how long it runs and check the first seconds.";sc.value=sScript;left.append(sc);}
  const aiPrompt=()=>{const t=ta.value.trim().slice(0,3800),sp=sc?sc.value.trim().slice(0,1200):"";if(!t&&!sp)return"";
    const core="You are a social media editor at a Gujarati digital newsroom and an audience-growth strategist. Turn the news details below into high-performing, platform-native copy.\n\nCORE RULES:\n1. Platform-native psychology: adapt the hook, pacing and call to action to this platform only.\n2. Zero cheap clickbait: build curiosity and stakes, but keep every claim 100% faithful to the facts given. Do not invent names, numbers, quotes or places.\n3. Scannable: short lines, natural conversational phrasing for mobile.\n4. Write in the same language as the original (Gujarati stays Gujarati, English stays English).\n5. No engagement bait: never write 'Click the link below', 'Comment YES', 'tag a friend' or 'like and share'.\n\n";
    const out="\n\nFormat: each option or item below is its own section (title = its name, for example 'Option A: The Curiosity Gap'). Inside a section put each line of copy on its own line starting with '- '.";
    const D={
      fb:"DELIVERABLE: FACEBOOK LINK TEASERS (3 options). Goal: drive clicks to the website without engagement-bait.\n- Option A (The Curiosity Gap): 2 to 3 short sentences that set up an intriguing shift or hidden detail and stop right before the payoff.\n- Option B (Direct Stakes / Utility): 1 to 2 punchy lines on why this matters to the reader's daily life, wallet or city.\n- Option C (Discussion Starter): a conversational observation followed by one open, non-spammy question.\nEach teaser under 45 words.",
      ig:"DELIVERABLE: INSTAGRAM FEED / CAROUSEL COPY. Goal: stop the scroll and earn saves and shares.\n- Cover Headline: 3 options, each 6 to 8 words, bold and punchy, to sit on a news graphic (one section, 3 lines).\n- Caption Hook: the first 125 characters, which must hook before the '...more' cut-off (give 2 options).\n- Caption Body: 3 to 4 short bullet points or micro-paragraphs with the core facts, ending with a subtle call to action such as 'Save this for later'.\n- Hashtags: 5 to 7 niche, location and topic tags, no generic spam tags.",
      reel:"DELIVERABLE: INSTAGRAM REEL HOOKS AND TEASER. Goal: maximise 3-second retention, watch time and shares.\n- On-Screen Text Hook: 3 options, 4 to 7 words each, for the first 3 seconds (conflict, surprise or direct impact).\n- Spoken Opening Line: 3 options, one natural high-energy sentence for the anchor or voiceover in the first 3 seconds.\n- Reel Caption: 1 to 2 punchy lines that carry the tension, plus 4 to 5 targeted hashtags.\n"+(sp?"- Also tighten the spoken script I give you (about 20 to 40 seconds, main fact first) as one more section.\n":"")};
    return core+D[sPlat]+out+"\n\nARTICLE DETAILS:\n"+t+(sp?"\n\nSpoken script so far:\n"+sp:"");};
  if(window.AIBAR)left.append(AIBAR.make(aiPrompt,"AI post copy",{key:"post:"+sPlat,btn:"📣 Make my post better",plan:true,allLabel:"Copy all"}));
  right.append(out);wrap.append(left,right);root.append(wrap);
  page.append(root);
  const draw=()=>{
    out.innerHTML="";sText=ta.value;if(sc)sScript=sc.value;
    const t=ta.value.trim(),bits=[];
    if(t)bits.push(vlen(t)+" characters, "+words(t)+" words");
    if(sc&&sc.value.trim()){const w=words(sc.value);bits.push("script: "+w+" words, about "+Math.round(w/2.3)+" seconds spoken");}
    out.append(el("div","sp-box",bits.length?bits.join(" · "):"Paste your text on the left, then press Make my post better. The AI versions appear under the button."));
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
