/* AI bar: sends the prompt to our free AI helper (Cloudflare Worker) and shows copyable answers. */
(function(){
const css=`
.ai{margin-top:14px;border:1.5px dashed var(--line);border-radius:14px;padding:11px 13px;background:color-mix(in srgb,var(--ink) 3%,transparent)}
.ai.cp{margin-top:10px;padding:8px 10px}
.ai.cp .msg{min-height:0;margin-top:0}
.ai h5{margin:0 0 7px;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.ai .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.ai button{font:inherit;font-weight:700;font-size:14.5px;border:0;border-radius:999px;padding:7px 16px;color:#fff;cursor:pointer;transition:transform .12s}
.ai button:hover{transform:translateY(-2px)}
.ai .go{background:linear-gradient(100deg,#e8590c,#c2255c);padding:8px 20px}
.ai .go[disabled]{opacity:.6;cursor:wait}
.ai .res{display:grid;gap:8px;margin-top:10px}
.ai .v{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:9px 12px}
.ai .v .t{font-size:17px;line-height:1.5;white-space:pre-wrap}
.ai .all{background:var(--ink);color:var(--panel);justify-self:start}
.ai .v .h{font-weight:800;font-size:13px;letter-spacing:.05em;text-transform:uppercase;color:var(--muted);margin-bottom:3px}
.ai .v .w{font-size:12.5px;color:var(--muted);margin-top:3px}
.ai .v button{background:var(--ink);color:var(--panel);padding:3px 12px;font-size:12.5px;margin-top:6px}
.ai .cop{background:linear-gradient(100deg,#0f6cbd,#7a3fd1);padding:8px 20px}
.ai .msg{font-size:13.5px;color:var(--muted);margin-top:7px;min-height:1.2em}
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
const COPILOT="https://m365.cloud.microsoft/chat";
function copy(t){try{if(navigator.clipboard&&navigator.clipboard.writeText){return navigator.clipboard.writeText(t).then(()=>true,()=>false);}}catch(e){}
  try{const a=document.createElement("textarea");a.value=t;a.style.position="fixed";a.style.opacity="0";document.body.append(a);a.select();const ok=document.execCommand("copy");a.remove();return Promise.resolve(ok);}catch(e){return Promise.resolve(false);}}
/* make(getPrompt, label, opts): getPrompt() returns the full prompt text, or "" when the box is empty.
   opts.key: a name that stays the same when the page redraws, so the last answer can be shown again. */
const STORE={},PENDING={},LIVE={};
function hm(t){try{return new Date(t).toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit",hour12:true});}catch(e){return"";}}
window.AIBAR={ask:function(p,cb){            /* one-off request: cb({items,cut}) or cb({error}) */
  if(!CFG||!CFG.worker_url){cb({error:"The free AI helper is not connected yet. Follow AI_SETUP.md once (about 10 minutes)."});return;}
  fetch(CFG.worker_url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt:p})}).then(r=>r.json().then(j=>({ok:r.ok,j}))).then(({ok,j})=>{
    if(!ok||j.error){cb({error:j.busy?j.error:"AI helper problem: "+(j.error||"unknown")});return;}
    const items=parseResult(j.result);if(!items.length){cb({error:"The AI sent nothing back. Try again."});return;}
    cb({items,cut:!!j.cut});
  }).catch(()=>cb({error:"Could not reach the AI helper. Check your internet and try again."}));
},make:function(getPrompt,label,opts){opts=opts||{};
  const key=opts.key||((label||"")+"|"+(opts.btn||""));
  const box=el("div",opts.compact?"ai cp":"ai"),row=el("div","row"),msg=el("div","msg");
  if(!opts.compact)box.append(el("h5",null,label||"Get AI help"));box.append(row);
  const BT=opts.btn||"✨ Write it for me",res=el("div","res"),go=el("button","go",BT);go.type="button";
  go.title="Sends this text to our free AI helper and shows the answer here";
  function busy(b){go.disabled=b;go.textContent=b?"Writing...":BT;}
  function show(r){            /* r = {items, cut, at} or {error} ; draws into THIS box */
    res.innerHTML="";busy(false);
    if(r.error){msg.textContent=r.error;return;}
    const items=r.items;
    if(opts.plan){const all=el("button","all",opts.allLabel||"Copy whole plan");all.type="button";all.onclick=()=>{copy(items.map(i=>(i.title?i.title.toUpperCase()+"\n":"")+i.text).join("\n\n")).then(()=>{all.textContent="Copied";setTimeout(()=>all.textContent=opts.allLabel||"Copy whole plan",1500);});};res.append(all);}
    items.slice(0,opts.plan?14:6).forEach(it=>{const v=el("div","v");if(it.title)v.append(el("div","h",it.title));v.append(el("div","t",it.text));if(it.why)v.append(el("div","w",it.why));
      const c=el("button",null,"Copy");c.type="button";c.onclick=()=>{copy(it.text).then(()=>{c.textContent="Copied";setTimeout(()=>c.textContent="Copy",1500);});};v.append(c);res.append(v);});
    msg.textContent=(r.cut?"The answer was long and got cut short, so the last part is missing. Press the button again, or shorten your text. ":"AI drafts. ")+"Check every fact before you use it."+(r.fromStore?" (Your last answer, "+hm(r.at)+".)":"");
  }
  LIVE[key]=show;                                  /* the newest box with this key is the one that gets updates */
  if(STORE[key])show(Object.assign({fromStore:true},STORE[key]));
  if(PENDING[key])busy(true);
  go.onclick=()=>{const p=getPrompt();if(!p){msg.textContent="Type or paste your text above first.";return;}
    if(!CFG||!CFG.worker_url){msg.textContent="The free AI helper is not connected yet. Follow AI_SETUP.md once (about 10 minutes).";return;}
    PENDING[key]=true;busy(true);msg.textContent="";res.innerHTML="";
    const done=r=>{PENDING[key]=false;if(r.items)STORE[key]={items:r.items,cut:r.cut,at:Date.now()};(LIVE[key]||show)(r);};
    fetch(CFG.worker_url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(opts.plan?{prompt:p,mode:"plan"}:{prompt:p})}).then(r=>r.json().then(j=>({ok:r.ok,j}))).then(({ok,j})=>{
      if(!ok||j.error){done({error:j.busy?j.error:"AI helper problem: "+(j.error||"unknown")});return;}
      const items=parseResult(j.result);if(!items.length){done({error:"The AI sent nothing back. Try again."});return;}
      if(opts.count)items.forEach(it=>{it.text=addCounts(it.text);});
      if(opts.countRe)items.forEach(it=>{it.text=addCountsRe(it.text,opts.countRe);});
      done({items,cut:!!j.cut});
    }).catch(()=>{done({error:"Could not reach the AI helper. Check your internet and try again."});});};
  row.append(go);
  box.append(msg,res,opts.compact?el("span"):el("div","warn","Follow newsroom policy on unpublished stories, source names and details of victims or minors. Always check AI text for facts before using it."));
  return box;}};
})();
