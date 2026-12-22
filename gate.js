/* Simple login screen for the Gujarati News Dashboard page. See the warning in the instructions: this keeps casual visitors out, it is not bank-level security. */
(function(){
// To change the username or password: open your site with ?makehash at the end of the address, type the new username and password, and paste the two lines it shows here.
const USER_HASH="41acbb165276fad89bfee130b7ad1c36daa8ff8a6d1c17e07100259d8de9c7b8";
const PASS_HASH="f515236e770b7a4bbd5ae5e006a505c4d00b38445428ac428934f70459fbeacf";
const KEY="gn.login.v2";
// How long a login lasts in a normal browser tab (it also ends when the tab or browser is closed):
const IDLE_HOURS=4;      // asks again after this many hours without using the page
const MAX_HOURS=12;      // asks again after this many hours in any case
// If the page is installed as an app (Chrome "Install" or "Create shortcut", Safari "Add to Dock" or "Add to Home Screen"), the login is kept this many days:
const APP_DAYS=30;
const IS_APP=(window.matchMedia&&(matchMedia("(display-mode: standalone)").matches||matchMedia("(display-mode: window-controls-overlay)").matches))||window.navigator.standalone===true;
const store=()=>IS_APP?localStorage:sessionStorage;
function saveLogin(){try{const n=Date.now();store().setItem(KEY,JSON.stringify({h:PASS_HASH+USER_HASH,t:n,a:n}));}catch(e){}}
function loginOk(){
  try{
    try{localStorage.removeItem("gn.login.v1");}catch(e){}
    const r=JSON.parse(store().getItem(KEY)||"null");if(!r||r.h!==PASS_HASH+USER_HASH)return false;
    const n=Date.now();
    if(IS_APP)return n-r.t<APP_DAYS*864e5;
    return n-r.t<MAX_HOURS*36e5&&n-r.a<IDLE_HOURS*36e5;
  }catch(e){return false;}
}
function logout(){try{localStorage.removeItem(KEY);sessionStorage.removeItem(KEY);localStorage.removeItem("gn.login.v1");}catch(e){}location.reload();}
function watch(){
  const b=document.createElement("button");b.id="gn-logout";b.type="button";b.textContent="Log out";
  b.style.cssText="position:absolute;top:8px;right:10px;z-index:9999;padding:5px 12px;font:600 13px system-ui,sans-serif;background:#fff;color:#444;border:1px solid #bbb;border-radius:999px;cursor:pointer;opacity:.85";
  b.onclick=logout;document.body.appendChild(b);
  let last=0;
  const touch=()=>{const n=Date.now();if(n-last<30000)return;last=n;try{const r=JSON.parse(store().getItem(KEY)||"null");if(r){r.a=n;store().setItem(KEY,JSON.stringify(r));}}catch(e){}};
  ["click","keydown","scroll","touchstart","mousemove"].forEach(ev=>addEventListener(ev,touch,{passive:true}));
  setInterval(()=>{if(!loginOk())location.reload();},60000);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden&&!loginOk())location.reload();});
}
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
  if(loginOk()){watch();return;}
  lock();
  const g=box('<h2 style="margin:0 0 4px">Gujarati News Dashboard</h2><p style="margin:0 0 16px;color:#666">Please sign in</p><label>Username</label><input id="u" autocomplete="username" '+inp+'><label>Password</label><input id="p" type="password" autocomplete="current-password" '+inp+'><div id="e" style="color:#b00020;min-height:20px;margin-bottom:8px"></div><button '+btn+'>Sign in</button>');
  g.querySelector("form").onsubmit=async e=>{
    e.preventDefault();
    const u=await sha(g.querySelector("#u").value.trim().toLowerCase()),p=await sha(g.querySelector("#p").value);
    if(u===USER_HASH&&p===PASS_HASH){saveLogin();g.remove();document.documentElement.style.visibility="visible";watch();}
    else g.querySelector("#e").textContent="Wrong username or password.";
  };
}
if(document.body)start();else document.addEventListener("DOMContentLoaded",start);
})();
