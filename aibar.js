/* "Ask an AI" bar: copies a ready prompt and opens ChatGPT, Gemini or Claude. No keys, no cost: staff use their own logins. */
(function(){
const css=`
.ai{margin-top:14px;border:1.5px dashed var(--line);border-radius:14px;padding:11px 13px;background:color-mix(in srgb,var(--ink) 3%,transparent)}
.ai h5{margin:0 0 7px;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.ai .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.ai button{font:inherit;font-weight:700;font-size:14.5px;border:0;border-radius:999px;padding:7px 16px;color:#fff;cursor:pointer;transition:transform .12s}
.ai button:hover{transform:translateY(-2px)}
.ai .gpt{background:#10a37f}.ai .gem{background:#4285f4}.ai .cla{background:#d97757}
.ai .msg{font-size:13.5px;color:var(--muted);margin-top:7px;min-height:1.2em}
.ai .warn{font-size:12.5px;color:var(--muted);margin-top:4px}
.ai details{margin-top:7px}.ai summary{cursor:pointer;font-size:13px;color:var(--muted)}
.ai pre{white-space:pre-wrap;font:inherit;font-size:13.5px;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:8px 10px;max-height:200px;overflow:auto;margin:6px 0 0}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
function el(t,c,x){const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
const SITES=[["gpt","ChatGPT","https://chatgpt.com/?q=","Opens with the prompt filled in"],["gem","Gemini","https://gemini.google.com/app",""],["cla","Claude","https://claude.ai/new?q=","Opens with the prompt filled in"]];
function copy(t){try{if(navigator.clipboard&&navigator.clipboard.writeText){return navigator.clipboard.writeText(t).then(()=>true,()=>false);}}catch(e){}
  try{const a=document.createElement("textarea");a.value=t;a.style.position="fixed";a.style.opacity="0";document.body.append(a);a.select();const ok=document.execCommand("copy");a.remove();return Promise.resolve(ok);}catch(e){return Promise.resolve(false);}}
/* make(getPrompt): getPrompt() returns the full prompt text, or "" when the box is empty */
window.AIBAR={make:function(getPrompt,label){
  const box=el("div","ai"),row=el("div","row"),msg=el("div","msg");
  box.append(el("h5",null,label||"Get AI help (opens in a new tab)"),row);
  const prev=el("details"),sm=el("summary",null,"See the prompt that will be sent"),pre=el("pre");prev.append(sm,pre);
  prev.addEventListener("toggle",()=>{pre.textContent=getPrompt()||"Type something above first.";});
  SITES.forEach(([k,name,url,tip])=>{const b=el("button",k,name+" ↗");b.type="button";b.title=tip||"Prompt is copied, then press Ctrl+V in the chat box";
    b.onclick=()=>{const p=getPrompt();if(!p){msg.textContent="Type or paste your text above first.";return;}
      const open=()=>{const w=window.open(k==="gem"?url:url+encodeURIComponent(p.slice(0,6000)),"_blank","noopener");return w;};
      copy(p).then(ok=>{open();msg.textContent=k==="gem"?(ok?"Prompt copied. In Gemini, click the message box and press Ctrl+V.":"Open Gemini and paste your text. Copy failed, use the prompt shown below."):(ok?"Opened "+name+". If the box is empty, press Ctrl+V (prompt is copied).":"Opened "+name+".");
        if(!ok){prev.open=true;pre.textContent=p;}});};
    row.append(b);});
  box.append(msg,prev,el("div","warn","Do not paste unpublished stories, source names, or details of victims and minors into outside AI tools. Always check AI text for facts before using it."));
  return box;}};
})();
