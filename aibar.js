/* "Ask Copilot" bar: copies a ready prompt and opens Microsoft 365 Copilot Chat. No keys, no cost: staff use their office login. */
(function(){
const css=`
.ai{margin-top:14px;border:1.5px dashed var(--line);border-radius:14px;padding:11px 13px;background:color-mix(in srgb,var(--ink) 3%,transparent)}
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
function parseResult(t){t=String(t||"").trim().replace(/^```(?:json)?/i,"").replace(/```$/,"").trim();
  try{const a=JSON.parse(t);const arr=Array.isArray(a)?a:(a.versions||a.items||[a]);return arr.map(x=>typeof x==="string"?{text:x,why:""}:{text:Array.isArray(x.text)?x.text.map(y=>"- "+y).join("\n"):String(x.text||x.headline||x.version||""),why:String(x.why||x.reason||""),title:String(x.title||x.section||"")}).filter(x=>x.text);}catch(e){}
  return t?[{text:t,why:""}]:[];}
const COPILOT="https://m365.cloud.microsoft/chat";
function copy(t){try{if(navigator.clipboard&&navigator.clipboard.writeText){return navigator.clipboard.writeText(t).then(()=>true,()=>false);}}catch(e){}
  try{const a=document.createElement("textarea");a.value=t;a.style.position="fixed";a.style.opacity="0";document.body.append(a);a.select();const ok=document.execCommand("copy");a.remove();return Promise.resolve(ok);}catch(e){return Promise.resolve(false);}}
/* make(getPrompt): getPrompt() returns the full prompt text, or "" when the box is empty */
window.AIBAR={make:function(getPrompt,label,opts){opts=opts||{};
  const box=el("div","ai"),row=el("div","row"),msg=el("div","msg");
  box.append(el("h5",null,label||"Get AI help"),row);
  const prev=el("details"),sm=el("summary",null,"See the prompt that will be sent"),pre=el("pre");prev.append(sm,pre);
  prev.addEventListener("toggle",()=>{pre.textContent=getPrompt()||"Type something above first.";});
  const res=el("div","res"),go=el("button","go","✨ Write it for me (free)");go.type="button";
  go.title="Sends this text to our free AI helper and shows rewrites here";
  go.onclick=()=>{const p=getPrompt();if(!p){msg.textContent="Type or paste your text above first.";return;}
    if(!CFG||!CFG.worker_url){msg.textContent="The free AI helper is not connected yet. Follow AI_SETUP.md once (about 10 minutes). Until then use the Copilot button.";return;}
    go.disabled=true;go.textContent="Writing...";msg.textContent="";res.innerHTML="";
    fetch(CFG.worker_url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(opts.plan?{prompt:p,mode:"plan"}:{prompt:p})}).then(r=>r.json().then(j=>({ok:r.ok,j}))).then(({ok,j})=>{
      if(!ok||j.error){msg.textContent=j.busy?j.error:"AI helper problem: "+(j.error||"unknown")+". You can still use the Copilot button.";return;}
      const items=parseResult(j.result);if(!items.length){msg.textContent="The AI sent nothing back. Try again.";return;}
      if(opts.plan){const all=el("button","all",opts.allLabel||"Copy whole plan");all.type="button";all.onclick=()=>{copy(items.map(i=>(i.title?i.title.toUpperCase()+"\n":"")+i.text).join("\n\n")).then(()=>{all.textContent="Copied";setTimeout(()=>all.textContent=opts.allLabel||"Copy whole plan",1500);});};res.append(all);}
      items.slice(0,opts.plan?12:6).forEach(it=>{const v=el("div","v");if(it.title)v.append(el("div","h",it.title));v.append(el("div","t",it.text));if(it.why)v.append(el("div","w",it.why));
        const c=el("button",null,"Copy");c.type="button";c.onclick=()=>{copy(it.text).then(()=>{c.textContent="Copied";setTimeout(()=>c.textContent="Copy",1500);});};v.append(c);res.append(v);});
      msg.textContent="AI drafts. Check every fact before you use them.";
    }).catch(()=>{msg.textContent="Could not reach the AI helper. Check your internet, or use the Copilot button.";}).finally(()=>{go.disabled=false;go.textContent="✨ Write it for me (free)";});};
  row.append(go);
  const b=el("button","cop","Open Microsoft Copilot ↗");b.type="button";b.title="Copies the prompt, then opens Copilot in a new tab";
  b.onclick=()=>{const p=getPrompt();if(!p){msg.textContent="Type or paste your text above first.";return;}
    copy(p).then(ok=>{window.open(COPILOT,"_blank","noopener");
      msg.textContent=ok?"Prompt copied. In Copilot, click the message box, press Ctrl+V, then Enter. (First time only: sign in with your office account.)":"Copilot opened, but copying failed. Open 'See the prompt' below, copy it by hand and paste it in Copilot.";
      if(!ok){prev.open=true;pre.textContent=p;}});};
  row.append(b);
  box.append(msg,res,prev,el("div","warn","Follow newsroom policy on unpublished stories, source names and details of victims or minors. Always check AI text for facts before using it."));
  return box;}};
})();
