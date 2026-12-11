/* "Ask Copilot" bar: copies a ready prompt and opens Microsoft 365 Copilot Chat. No keys, no cost: staff use their office login. */
(function(){
const css=`
.ai{margin-top:14px;border:1.5px dashed var(--line);border-radius:14px;padding:11px 13px;background:color-mix(in srgb,var(--ink) 3%,transparent)}
.ai h5{margin:0 0 7px;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.ai .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.ai button{font:inherit;font-weight:700;font-size:14.5px;border:0;border-radius:999px;padding:7px 16px;color:#fff;cursor:pointer;transition:transform .12s}
.ai button:hover{transform:translateY(-2px)}
.ai .cop{background:linear-gradient(100deg,#0f6cbd,#7a3fd1);padding:8px 20px}
.ai .msg{font-size:13.5px;color:var(--muted);margin-top:7px;min-height:1.2em}
.ai .warn{font-size:12.5px;color:var(--muted);margin-top:4px}
.ai details{margin-top:7px}.ai summary{cursor:pointer;font-size:13px;color:var(--muted)}
.ai pre{white-space:pre-wrap;font:inherit;font-size:13.5px;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:8px 10px;max-height:200px;overflow:auto;margin:6px 0 0}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
function el(t,c,x){const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
const COPILOT="https://m365.cloud.microsoft/chat";
function copy(t){try{if(navigator.clipboard&&navigator.clipboard.writeText){return navigator.clipboard.writeText(t).then(()=>true,()=>false);}}catch(e){}
  try{const a=document.createElement("textarea");a.value=t;a.style.position="fixed";a.style.opacity="0";document.body.append(a);a.select();const ok=document.execCommand("copy");a.remove();return Promise.resolve(ok);}catch(e){return Promise.resolve(false);}}
/* make(getPrompt): getPrompt() returns the full prompt text, or "" when the box is empty */
window.AIBAR={make:function(getPrompt,label){
  const box=el("div","ai"),row=el("div","row"),msg=el("div","msg");
  box.append(el("h5",null,label||"Get help from Copilot (opens in a new tab)"),row);
  const prev=el("details"),sm=el("summary",null,"See the prompt that will be sent"),pre=el("pre");prev.append(sm,pre);
  prev.addEventListener("toggle",()=>{pre.textContent=getPrompt()||"Type something above first.";});
  const b=el("button","cop","Open Microsoft Copilot ↗");b.type="button";b.title="Copies the prompt, then opens Copilot in a new tab";
  b.onclick=()=>{const p=getPrompt();if(!p){msg.textContent="Type or paste your text above first.";return;}
    copy(p).then(ok=>{window.open(COPILOT,"_blank","noopener");
      msg.textContent=ok?"Prompt copied. In Copilot, click the message box, press Ctrl+V, then Enter. (First time only: sign in with your office account.)":"Copilot opened, but copying failed. Open 'See the prompt' below, copy it by hand and paste it in Copilot.";
      if(!ok){prev.open=true;pre.textContent=p;}});};
  row.append(b);
  box.append(msg,prev,el("div","warn","Follow newsroom policy on unpublished stories, source names and details of victims or minors. Always check AI text for facts before using it."));
  return box;}};
})();
