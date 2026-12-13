/* Journalist desk: fills the space under the lead story with markets, weather/AQI and useful links. */
(function(){
const css=`
.desk{margin-top:18px;display:grid;gap:10px}
@media (max-width:820px),(display-mode:standalone) and (pointer:coarse){.desk{display:none!important}}
.desk h4{margin:0 0 8px;font-size:12.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.desk h4 em{font-style:normal;text-transform:none;letter-spacing:0;font-weight:500;font-size:12.5px}
.dk-box{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:10px 12px;box-shadow:var(--shadow,none)}
.dk-mk{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:6px}
.dk-q{border-radius:10px;padding:5px 8px;background:color-mix(in srgb,var(--c) 9%,var(--panel));border-left:4px solid var(--c)}
.dk-q.up{--c:#16a34a}.dk-q.dn{--c:#dc2626}.dk-q.fl{--c:#64748b}
.dk-q .n{font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--muted);font-weight:600}
.dk-q .p{font-size:16.5px;font-weight:800;line-height:1.2}
.dk-q .c{font-size:12px;font-weight:700;color:var(--c)}
.dk-sub{margin:12px 0 6px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.dk-wx{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:6px}
a.dk-w{display:block;color:inherit;text-decoration:none;transition:transform .12s,border-color .12s}a.dk-w:hover{transform:translateY(-2px);border-color:var(--sec)}
.dk-go{margin-left:auto;font-size:13px;font-weight:700;text-transform:none;letter-spacing:0;color:#fff;background:#1b5632;border-radius:999px;padding:3px 12px;text-decoration:none}
.dk-go:hover{background:#14442a}
.dk-w{border-radius:10px;padding:5px 9px;background:color-mix(in srgb,var(--ink) 5%,var(--panel));border:1px solid var(--line)}
.dk-w b{display:block;font-size:12.5px;color:var(--muted)}
.dk-w .t{font-size:17px;font-weight:800;display:flex;align-items:center;gap:6px;justify-content:space-between}
.dk-w .s{font-size:12.5px;color:var(--muted)}
.dk-aqi{font-size:11px;font-weight:700;color:#fff;border-radius:999px;padding:0 7px}
.dk-ln{display:flex;flex-wrap:wrap;gap:6px 8px}
.dk-ln a{font-size:13.5px;font-weight:600;border:1px solid var(--line);border-radius:999px;padding:3px 12px;background:var(--panel);color:var(--ink);text-decoration:none}
.dk-ln a:hover{border-color:var(--sec);color:var(--sec)}
.dk-note{font-size:12px;color:var(--muted);margin-top:8px}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
const LINKS=[["IMD weather","https://mausam.imd.gov.in/"],["Sachet alerts","https://sachet.ndma.gov.in/"],["Air quality (CPCB)","https://airquality.cpcb.gov.in/"],
["BSE","https://www.bseindia.com/"],["NSE","https://www.nseindia.com/"],["RBI","https://www.rbi.org.in/"],["SEBI","https://www.sebi.gov.in/"],
["PIB","https://pib.gov.in/"],["Gujarat Govt","https://gujaratindia.gov.in/"],["Gujarat High Court","https://gujarathighcourt.nic.in/"],["Supreme Court","https://www.sci.gov.in/"],["Election Commission","https://eci.gov.in/"]];
const GH="https://gujarathavaman.in/";
const CITY_GU={"Ahmedabad":"અમદાવાદ","Gandhinagar":"ગાંધીનગર","Surat":"સુરત","Vadodara":"વડોદરા","Rajkot":"રાજકોટ","Bhavnagar":"ભાવનગર","Jamnagar":"જામનગર","Bhuj":"ભુજ"};
const WX={0:"☀️ Clear",1:"🌤 Mostly clear",2:"⛅ Partly cloudy",3:"☁️ Cloudy",45:"🌫 Fog",48:"🌫 Fog",51:"🌦 Drizzle",53:"🌦 Drizzle",55:"🌦 Drizzle",61:"🌧 Rain",63:"🌧 Rain",65:"🌧 Heavy rain",80:"🌦 Showers",81:"🌧 Showers",82:"⛈ Heavy showers",95:"⛈ Thunderstorm",96:"⛈ Thunderstorm",99:"⛈ Thunderstorm"};
function aqiInfo(a){if(a==null)return null;if(a<=50)return["Good","#16a34a"];if(a<=100)return["Moderate","#ca8a04"];if(a<=150)return["Unhealthy for some","#ea580c"];if(a<=200)return["Unhealthy","#dc2626"];if(a<=300)return["Very unhealthy","#9333ea"];return["Hazardous","#7f1d1d"];}
const fmt=(n,d)=>n==null?"n/a":Number(n).toLocaleString("en-IN",{minimumFractionDigits:d,maximumFractionDigits:d});
function ist(t){try{return new Date(t*1000).toLocaleString("en-IN",{timeZone:"Asia/Kolkata",day:"numeric",month:"short",hour:"numeric",minute:"2-digit",hour12:true});}catch(e){return"";}}
function mk(parent,tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;parent.append(e);return e;}
function build(d){
  const root=document.createElement("div");root.className="desk";
  safe(root,()=>{if((d.markets||[]).length){
    const box=mk(root,"section","dk-box");const h=mk(box,"h4",null,"📈 Markets");
    const last=Math.max(...d.markets.map(m=>m.time||0));mk(h,"em",null,(d.markets_stale?"old data · ":"")+"last trade "+ist(last)+" IST");
    const g=mk(box,"div","dk-mk");
    const draw=(arr,sym)=>arr.forEach(m=>{const cls=m.pct>0.005?"up":m.pct<-0.005?"dn":"fl";const q=mk(g,"div","dk-q "+cls);mk(q,"div","n",m.name);
      mk(q,"div","p",(m.kind==="usd"?"$":m.kind==="stock"?"₹":"")+fmt(m.price,m.kind==="index"?0:2));
      mk(q,"div","c",(m.pct>0?"▲ +":m.pct<0?"▼ ":"")+fmt(m.pct,2)+"%  ("+(m.chg>0?"+":"")+fmt(m.chg,m.kind==="index"?0:2)+")");});
    draw(d.markets.filter(m=>m.kind!=="stock"));
    d.markets.filter(m=>m.kind==="stock").forEach(m=>{const cls=m.pct>0.005?"up":m.pct<-0.005?"dn":"fl";const q=mk(g,"div","dk-q "+cls);mk(q,"div","n",m.name);mk(q,"div","p","₹"+fmt(m.price,2));mk(q,"div","c",(m.pct>0?"▲ +":m.pct<0?"▼ ":"")+fmt(m.pct,2)+"%");});
    mk(box,"div","dk-note","Delayed Yahoo Finance prices; verify on BSE/NSE before publishing. Gold and silver are international dollar rates, not Indian city rates.");
  }});
  safe(root,()=>{if((d.weather||[]).length){
    const box=mk(root,"section","dk-box");const h=mk(box,"h4",null,"🌤 હવામાન અને હવાની ગુણવત્તા · આજે");if(d.weather_stale)mk(h,"em",null,"જૂનો ડેટા");
    const go=mk(h,"a","dk-go","ગુજરાત હવામાન ↗");go.href=GH;go.target="_blank";go.rel="noopener noreferrer";go.title="gujarathavaman.in પર જિલ્લાવાર આગાહી અને સત્તાવાર ચેતવણી";
    const g=mk(box,"div","dk-wx");
    d.weather.forEach(w=>{const c=mk(g,"a","dk-w");c.href=w.url||GH;c.target="_blank";c.rel="noopener noreferrer";mk(c,"b",null,CITY_GU[w.city]||w.name_gu||w.city);const t=mk(c,"div","t",w.temp==null?"n/a":Math.round(w.temp)+"°");
      const a=aqiInfo(w.aqi);if(a){const s=mk(t,"span","dk-aqi","AQI "+Math.round(w.aqi));s.style.background=a[1];}
      c.title="ગુજરાત હવામાન પર જુઓ · "+(w.sky_gu||WX[w.code]||"")+(w.max!=null?" · "+Math.round(w.min)+"–"+Math.round(w.max)+"°C":"")+(w.rain!=null?" · વરસાદની શક્યતા "+w.rain+"%":"")+(a?" · air: "+a[0]:"")+(w.alert_gu?" · ચેતવણી: "+w.alert_gu:"");
      if(w.alert>=2)mk(c,"div","s","⚠ "+(w.alert_gu||"ચેતવણી")).style.color=w.alert>=3?"#dc2626":"#b45309";
      else if(w.rain!=null&&w.rain>=40||[61,63,65,80,81,82,95,96,99].includes(w.code))mk(c,"div","s",(w.sky_gu||WX[w.code]||"Rain")+(w.rain!=null?" "+w.rain+"%":""));});
  }});
  const lb=mk(root,"section","dk-box");mk(lb,"h4",null,"🔗 Quick links for reporters");
  const ln=mk(lb,"div","dk-ln");LINKS.forEach(([t,u])=>{const a=mk(ln,"a",null,t);a.href=u;a.target="_blank";a.rel="noopener noreferrer";});
  return root;
}
let data=null,tried=false,loadErr="";
function load(){if(tried)return;tried=true;fetch("desk.json?"+Date.now(),{cache:"no-store"}).then(r=>{if(!r.ok)throw new Error("desk.json HTTP "+r.status);return r.json();}).then(d=>{data=d;if(window.state&&state.view==="top")render();}).catch(e=>{loadErr=String(e&&e.message||e);if(window.state&&state.view==="top")render();});}
function safe(root,fn){try{fn();}catch(e){const n=document.createElement("div");n.className="dk-note";n.textContent="Panel part could not be drawn: "+String(e&&e.message||e);root.append(n);}}
const base=window.render;
window.render=function(){
  base();
  load();
  try{
    if(state.view!=="top")return;
    const lead=document.querySelector("#page .front-top .lead");
    if(!lead||lead.querySelector(".desk"))return;
    if(loadErr){const w=document.createElement("div");w.className="desk";const n=document.createElement("div");n.className="dk-note";n.textContent="Markets and weather could not load: "+loadErr;w.append(n);lead.append(w);return;}
    if(!data)return;
    lead.append(build(data));
  }catch(e){
    try{const lead=document.querySelector("#page .front-top .lead");if(lead&&!lead.querySelector(".desk")){const w=document.createElement("div");w.className="desk";const n=document.createElement("div");n.className="dk-note";n.textContent="Markets and weather panel error: "+String(e&&e.message||e);w.append(n);lead.append(w);}}catch(x){}
  }
};
})();
