/* Simple login screen for the Gujarat News Live page. See the warning in the instructions: this keeps casual visitors out, it is not bank-level security. */
(function(){
// To change the username or password: open your site with ?makehash at the end of the address, type the new username and password, and paste the two lines it shows here.
const USER_HASH="41acbb165276fad89bfee130b7ad1c36daa8ff8a6d1c17e07100259d8de9c7b8";
const PASS_HASH="f515236e770b7a4bbd5ae5e006a505c4d00b38445428ac428934f70459fbeacf";
const KEY="gn.login.v1";
async function sha(t){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("gujarat-news|"+t));return Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,"0")).join("");}
function box(html){
  document.documentElement.style.visibility="visible";
  const d=document.createElement("div");
  d.id="gn-gate";d.style.cssText="position:fixed;inset:0;z-index:99999;background:#f6f3ec;display:flex;align-items:center;justify-content:center;font-family:system-ui,sans-serif";
  d.innerHTML='<form style="background:#fff;border:1px solid #ddd;border-top:6px solid #c24a00;border-radius:8px;padding:28px 30px;width:min(360px,90vw);box-shadow:0 6px 24px rgba(0,0,0,.08)">'+html+'</form>';
  document.body.appendChild(d);return d;
}
function lock(){document.documentElement.style.visibility="hidden";}
const inp='style="width:100%;box-sizing:border-box;padding:10px;margin:6px 0 14px;font-size:16px;border:1px solid #bbb;border-radius:5px"';
const btn='style="width:100%;padding:11px;font-size:16px;font-weight:700;background:#c24a00;color:#fff;border:0;border-radius:5px;cursor:pointer"';
async function start(){
  if(location.search.indexOf("makehash")>=0){
    lock();
    const g=box('<h2 style="margin:0 0 14px">Make new login</h2><label>New username</label><input id="u" '+inp+'><label>New password</label><input id="p" '+inp+'><button '+btn+'>Show lines</button><pre id="o" style="white-space:pre-wrap;word-break:break-all;font-size:12px"></pre>');
    g.querySelector("form").onsubmit=async e=>{e.preventDefault();g.querySelector("#o").textContent='const USER_HASH="'+await sha(g.querySelector("#u").value.trim().toLowerCase())+'";\nconst PASS_HASH="'+await sha(g.querySelector("#p").value)+'";';};
    return;
  }
  let ok=false;try{ok=localStorage.getItem(KEY)===PASS_HASH+USER_HASH;}catch(e){}
  if(ok)return;
  lock();
  const g=box('<h2 style="margin:0 0 4px">Gujarat News Live</h2><p style="margin:0 0 16px;color:#666">Please sign in</p><label>Username</label><input id="u" autocomplete="username" '+inp+'><label>Password</label><input id="p" type="password" autocomplete="current-password" '+inp+'><div id="e" style="color:#b00020;min-height:20px;margin-bottom:8px"></div><button '+btn+'>Sign in</button>');
  g.querySelector("form").onsubmit=async e=>{
    e.preventDefault();
    const u=await sha(g.querySelector("#u").value.trim().toLowerCase()),p=await sha(g.querySelector("#p").value);
    if(u===USER_HASH&&p===PASS_HASH){try{localStorage.setItem(KEY,PASS_HASH+USER_HASH);}catch(x){}g.remove();document.documentElement.style.visibility="visible";}
    else g.querySelector("#e").textContent="Wrong username or password.";
  };
}
if(document.body)start();else document.addEventListener("DOMContentLoaded",start);
})();
