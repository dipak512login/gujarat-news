(function(){
"use strict";
var CFG=null,id="";
try{id=localStorage.getItem("gn_vid")||"";if(id.length<8){id=(crypto.randomUUID?crypto.randomUUID():String(Math.random()).slice(2)+Date.now()).replace(/-/g,"");localStorage.setItem("gn_vid",id);}}catch(e){id=String(Math.random()).slice(2)+Date.now();}
var st=document.createElement("style");
st.textContent=".live-pill{position:fixed;left:12px;bottom:12px;z-index:50;background:rgba(20,24,50,.92);color:#fff;border-radius:999px;padding:7px 14px;font:600 13px/1.3 system-ui,sans-serif;max-width:calc(100vw - 24px);box-shadow:0 2px 10px rgba(0,0,0,.3)}@media (max-width:640px){.live-pill:not([hidden]){position:static;display:block;width:fit-content;margin:16px 12px 20px;box-shadow:none}}.live-pill i{font-style:normal;color:#8ce99a}@media (max-width:820px){.live-pill{font-size:12px}}";
document.head.appendChild(st);
var pill=document.createElement("div");pill.className="live-pill";pill.hidden=true;document.body.appendChild(pill);
var NAME={Rajkot:"રાજકોટ",Surat:"સુરત",Ahmedabad:"અમદાવાદ",Delhi:"દિલ્હી",Other:"અન્ય"};
function show(j){if(!j||typeof j.online!=="number")return;var c=j.cities||{};
 pill.innerHTML="<i>●</i> "+j.online+" ઓનલાઇન · આજે "+j.today+" · "+["Ahmedabad","Delhi","Other"].map(function(k){return NAME[k]+" "+(c[k]||0);}).join(" · ");pill.hidden=false;}
function ping(){if(document.hidden||!CFG||!CFG.worker_url)return;
 fetch(CFG.worker_url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({ping:1,id:id})}).then(function(r){return r.ok?r.json():null;}).then(show).catch(function(){});}
fetch("ai_config.json?t="+Date.now()).then(function(r){return r.json();}).then(function(c){CFG=c;ping();setInterval(ping,60000);document.addEventListener("visibilitychange",ping);}).catch(function(){});
})();
