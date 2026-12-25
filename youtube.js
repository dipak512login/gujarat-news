/* YouTube tab for Gujarati News Dashboard. Loaded by index.html; it adds its own button and screen. */
(function(){
const css=`
.secs[hidden]{display:none}
.idea-bar{margin-top:8px;border:1px dashed var(--gold);border-radius:8px;padding:7px 11px;font-size:14.5px;background:var(--panel)}
.idea-bar b{color:var(--ink)}.idea-bar .small{display:block}
.small{color:var(--muted);font-size:13.5px}
.lab{display:inline-block;border:1px solid var(--line);border-radius:999px;padding:0 8px;font-size:12px;color:var(--muted);margin:2px 4px 0 0}
.mini{display:grid;grid-template-columns:64px minmax(0,1fr);gap:8px;align-items:start;margin-top:6px}
.mini img{width:64px;height:36px;object-fit:cover;border-radius:4px;background:#ddd}
.chst{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:13.5px;color:var(--muted);margin-top:14px}.chst .bad{color:#c4302b}

/* ---- YouTube screen ---- */
.ytx{--yt:#e5262b}
.ytx a{color:inherit;text-decoration:none}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin:0 0 16px}
.tile{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:12px 14px;position:relative;overflow:hidden}
.tile:before{content:"";position:absolute;left:0;top:0;bottom:0;width:5px;background:var(--tc,var(--yt))}
.tile .k{font-size:12.5px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);font-weight:600}
.tile .n{font-size:30px;font-weight:800;line-height:1.15;margin:2px 0}
.tile .s{font-size:13.5px;color:var(--muted);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.ytabs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px;position:sticky;top:0;z-index:5;background:var(--bg,transparent);padding:4px 0}
.ytabs button,.ytf button{font:inherit;font-size:15px;font-weight:600;padding:7px 16px;border:1px solid var(--line);border-radius:999px;background:var(--panel);cursor:pointer;color:var(--ink)}
.ytabs button[aria-pressed="true"]{background:var(--yt);color:#fff;border-color:var(--yt)}
.ytabs .ct{opacity:.75;font-weight:500;margin-left:4px}
.ytf{display:flex;flex-wrap:wrap;gap:6px 8px;margin:0 0 14px;align-items:center}
.ytf button{font-size:14px;font-weight:500;padding:4px 13px}
.ytf button[aria-pressed="true"]{background:var(--ink);color:var(--panel);border-color:var(--ink)}
.tbw{overflow-x:auto;margin-top:8px}
.tbl{border-collapse:collapse;width:100%;font-size:14px}
.tbl th{text-align:left;font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:var(--muted);padding:6px 10px;border-bottom:2px solid var(--line);white-space:nowrap}
.tbl td{padding:7px 10px;border-bottom:1px solid var(--line);white-space:nowrap}
.tbl tr:last-child td{border:0}
.yai{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:14px;margin:0 0 16px;align-items:start}
.ytf .sp{width:1px;height:22px;background:var(--line);margin:0 4px}
.yh{display:flex;align-items:baseline;gap:10px;margin:4px 0 4px}
.yh h2{margin:0;font-family:var(--serif);font-size:23px}
.ysub{color:var(--muted);font-size:14.5px;margin:0 0 14px}
.ygrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:18px 16px}
.yc{display:flex;flex-direction:column;gap:9px}
.yc-th{position:relative;display:block;aspect-ratio:16/9;border-radius:12px;overflow:hidden;background:#222;box-shadow:0 1px 4px rgba(0,0,0,.18)}
.yc-th img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .25s}
.yc:hover .yc-th img{transform:scale(1.04)}
.yc-th img.none{visibility:hidden}
.ypill{position:absolute;font-size:12.5px;font-weight:700;padding:1px 7px;border-radius:6px;color:#fff;background:rgba(0,0,0,.78)}
.ypill.rk{left:8px;top:8px;background:var(--yt);font-size:14px;padding:1px 9px}
.ypill.du{right:8px;bottom:8px}
.ypill.hot{left:8px;bottom:8px;background:linear-gradient(90deg,#ff7a18,#e5262b)}
.ypill.cat{right:8px;top:8px;background:rgba(30,42,120,.9)}
.yc-body{display:grid;grid-template-columns:38px minmax(0,1fr);gap:10px}
.av{width:38px;height:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:800;font-size:16px;flex:none}
.yc h3{margin:0 0 3px;font-family:var(--sans,inherit);font-size:16.5px;line-height:1.3;font-weight:700;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.yc h3 a:hover{text-decoration:underline}
.yc-ch{font-size:14px;color:var(--muted)}
.yc-meta{font-size:13.5px;color:var(--muted)}
.yc-st{display:flex;flex-wrap:wrap;gap:4px 8px;margin-top:6px}
.ychip{font-size:12.5px;padding:1px 9px;border-radius:999px;background:color-mix(in srgb,var(--ink) 7%,transparent);color:var(--ink);white-space:nowrap}
.ychip b{font-weight:700}
.ychip.fire{background:#ffe9d6;color:#a8400a}
.bar{height:5px;border-radius:3px;background:color-mix(in srgb,var(--ink) 10%,transparent);margin-top:8px;overflow:hidden}
.bar i{display:block;height:100%;background:linear-gradient(90deg,#ff9a3c,#e5262b);border-radius:3px}
.hs{display:flex;gap:14px;overflow-x:auto;padding:2px 2px 12px;scroll-snap-type:x proximity}
.sh{flex:none;width:176px;scroll-snap-align:start}
.sh-th{position:relative;display:block;aspect-ratio:9/16;border-radius:14px;overflow:hidden;background:#222;box-shadow:0 1px 4px rgba(0,0,0,.2)}
.sh-th img{width:100%;height:100%;object-fit:cover;display:block}
.sh-th:after{content:"";position:absolute;inset:40% 0 0;background:linear-gradient(transparent,rgba(0,0,0,.88))}
.sh-tx{position:absolute;left:9px;right:9px;bottom:9px;z-index:1;color:#fff}
.sh-tx b{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;font-size:14px;line-height:1.25}
.sh-tx span{display:block;font-size:12.5px;opacity:.9;margin-top:3px}
.sh-th .ypill.rk{z-index:2}
.ytiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px;margin:12px 0}.ytile{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:10px 12px}.yt-l{font-size:12.5px;font-weight:800;color:var(--muted);text-transform:uppercase;letter-spacing:.04em}.yt-v{font-size:26px;font-weight:800;margin:2px 0}.yt-s{font-size:13px;color:var(--muted);line-height:1.4}.yh3{font-size:17px;margin:18px 0 6px}.ylist{margin:4px 0 8px 18px;line-height:1.6}
.ideas{display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:14px}
.idc{background:var(--panel);border:1px solid var(--line);border-top:5px solid var(--sc,#888);border-radius:14px;padding:13px 15px 14px}
.stl{display:inline-block;font-size:12.5px;font-weight:700;color:#fff;background:var(--sc,#888);border-radius:999px;padding:1px 11px}
.stt{display:block;font-size:12.5px;color:var(--muted);margin-top:4px}
.idc h3{margin:8px 0 6px;font-family:var(--serif);font-size:19px;line-height:1.3}
.idc h3 a:hover{text-decoration:underline}
.hook{border-left:4px solid var(--sc,#888);padding:2px 0 2px 10px;margin:6px 0 8px;font-style:italic;font-size:15px}
.idc ol{margin:6px 0 8px;padding-left:20px;font-size:14.5px}.idc li{margin:2px 0}
.dgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px}
.dc{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:13px 16px 14px}
.dc h3{margin:0 0 4px;font-family:var(--serif);font-size:19px}
.hb{display:grid;grid-template-columns:minmax(80px,34%) minmax(0,1fr) auto;gap:8px;align-items:center;font-size:14px;margin:7px 0}
.hb .t{height:12px;background:color-mix(in srgb,var(--ink) 9%,transparent);border-radius:6px;overflow:hidden}
.hb .t i{display:block;height:100%;border-radius:6px;background:var(--bc,#e5262b)}
.hb .l{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hb .v{color:var(--muted);font-size:13px}
.dc ul{list-style:none;margin:6px 0 0;padding:0}.dc li{padding:6px 0;border-bottom:1px solid var(--line);font-size:14.5px}.dc li:last-child{border:0}
.dc a:hover{text-decoration:underline}
.ynote{background:var(--panel);border:1px solid var(--line);border-left:5px solid var(--gold);border-radius:8px;padding:9px 14px;margin:0 0 14px;font-size:14.5px;color:var(--muted)}
.ynote b{color:var(--ink)}
@media (max-width:560px){.ygrid{grid-template-columns:1fr}.sh{width:150px}.tiles{grid-template-columns:1fr 1fr;gap:8px}.tile{padding:9px 10px 9px 14px}.tile .n{font-size:22px}.tile .s{font-size:12px;-webkit-line-clamp:1}}
`;
const st=document.createElement("style");st.textContent=css+`
/* ---- young, bold look: the YouTube tab is its own dark page ---- */
body.yt-on{--bg:#0c0618;--panel:#1a1030;--ink:#f6f1ff;--muted:#b6a9d6;--line:#34244f;--rule:#34244f;--shadow:0 6px 24px rgba(0,0,0,.45);
  background:#0c0618;background-image:radial-gradient(900px 420px at 8% -60px,rgba(255,61,110,.28),transparent 70%),radial-gradient(900px 480px at 100% 0,rgba(124,58,237,.32),transparent 70%),radial-gradient(700px 400px at 50% 100%,rgba(6,182,212,.16),transparent 70%);background-attachment:fixed}
body.yt-on h1,body.yt-on .eyebrow{color:var(--ink)}
.ytx{--yt:#ff3d6e}
.yhero{position:relative;overflow:hidden;border-radius:26px;padding:26px 28px;margin:0 0 18px;color:#fff;background:linear-gradient(115deg,#ff3d6e 0%,#ff8a00 42%,#7c3aed 100%);box-shadow:0 10px 36px rgba(255,61,110,.35)}
.yhero:after{content:"▶";position:absolute;right:-18px;top:-40px;font-size:230px;line-height:1;color:rgba(255,255,255,.13);transform:rotate(-8deg);pointer-events:none}
.yhero h1{margin:0;font-family:var(--sans,inherit);font-size:clamp(26px,4.6vw,42px);font-weight:900;letter-spacing:-.02em;line-height:1.05}
.yhero p{margin:6px 0 0;font-size:16px;font-weight:600;opacity:.96;max-width:640px}
.yhero .yk{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px;position:relative;z-index:1}
.yhero .yk span{background:rgba(0,0,0,.3);backdrop-filter:blur(4px);border-radius:999px;padding:5px 14px;font-size:14.5px;font-weight:700}
.tiles{gap:14px}
.tile{border:0;border-radius:20px;background:linear-gradient(160deg,color-mix(in srgb,var(--tc) 30%,var(--panel)),var(--panel) 75%);box-shadow:var(--shadow);padding:15px 17px}
.tile:before{display:none}
.tile .k{color:var(--tc);filter:brightness(1.35)}
.tile .n{font-size:32px;font-weight:900;font-family:var(--sans,inherit)}
.ytabs{padding:8px 0;gap:10px;background:linear-gradient(var(--bg),color-mix(in srgb,var(--bg) 85%,transparent))}
.ytabs button{border:0;background:var(--panel);color:var(--ink);padding:10px 20px;font-size:16px;font-weight:800;box-shadow:0 2px 10px rgba(0,0,0,.3);transition:transform .15s,box-shadow .15s}
.ytabs button:hover{transform:translateY(-2px)}
.ytabs button[aria-pressed="true"]{background:linear-gradient(100deg,#ff3d6e,#ff8a00);color:#fff;box-shadow:0 6px 18px rgba(255,61,110,.5)}
.ytf button{border:1px solid var(--line);background:var(--panel);color:var(--ink);font-weight:700;transition:transform .15s}
.ytf button:hover{transform:translateY(-1px)}
.ytf button[aria-pressed="true"]{background:var(--kc,#fff);color:#fff;border-color:transparent;box-shadow:0 4px 14px color-mix(in srgb,var(--kc,#fff) 55%,transparent)}
.ytf button[aria-pressed="true"]:not([style*="--kc"]){background:#fff;color:#1a1030}
.yh h2{font-family:var(--sans,inherit);font-size:27px;font-weight:900;letter-spacing:-.01em}
.ysub{color:var(--muted)}
.ygrid{gap:20px 18px}
.yc{background:var(--panel);border:1px solid var(--line);border-radius:22px;padding:10px 10px 14px;transition:transform .18s,box-shadow .18s,border-color .18s}
.yc:hover{transform:translateY(-5px);box-shadow:0 14px 34px rgba(255,61,110,.28);border-color:#ff3d6e}
.yc-th{border-radius:16px}
.yc-body{padding:0 4px}
.ypill.rk{background:linear-gradient(135deg,#ff3d6e,#ff8a00);font-size:15px;border-radius:9px}
.ypill.cat{background:var(--kc,#7c3aed);font-size:13px;padding:2px 10px;border-radius:999px;box-shadow:0 2px 8px rgba(0,0,0,.4)}
.ypill.hot{background:linear-gradient(90deg,#ff8a00,#ff3d6e)}
.ychip{background:color-mix(in srgb,#fff 10%,transparent);color:var(--ink)}
.ychip.fire{background:linear-gradient(90deg,#ff8a00,#ff3d6e);color:#fff;font-weight:700}
.sh-th{border-radius:20px}
.idc,.dc{border-radius:22px;border-color:var(--line);background:var(--panel)}
.idc{border-top-width:6px}
.ynote{border-radius:14px;background:var(--panel);border-color:var(--line);border-left-color:#ff8a00}
.hb .t{background:color-mix(in srgb,#fff 12%,transparent)}
.ynote ul{margin:8px 0 0;padding-left:20px}
.ynote summary{cursor:pointer;font-weight:700;color:var(--ink)}
@media (max-width:560px){.yhero{padding:20px 18px;border-radius:20px}.yhero:after{font-size:150px}}`;document.head.appendChild(st);

let ytTab="videos",ytWin=24,ytSort="score";
const YT_WINS=[[6,"6 hours"],[24,"24 hours"],[48,"2 days"],[72,"3 days"]];
const STYLE_COL={explainer:"#c4302b",bbc:"#2b2b2b",data:"#1c7ed6",feature:"#9c36b5"};
const KIND={"Podcast":["🎙","#8b5cf6"],"Interview":["🎤","#ec4899"],"Human story":["💛","#f59e0b"],"Travel":["🧭","#06b6d4"],"Vlog":["📹","#f97316"],"Celebrity":["⭐","#e11d48"],"Creators":["😎","#6366f1"],"Farming":["🌾","#22c55e"],"Show":["📺","#3b82f6"],"TV show":["📡","#0ea5e9"],"Lifestyle":["✨","#14b8a6"],"Documentary":["🎞","#a16207"],"Fashion":["👗","#d946ef"],"Feature":["📰","#64748b"]};
const kmeta=k=>KIND[k]||["▶","#7c3aed"];
function nfmt(n){if(n==null)return"n/a";if(n>=1e7)return(n/1e7).toFixed(1)+" Cr";if(n>=1e5)return(n/1e5).toFixed(1)+" L";if(n>=1e3)return(n/1e3).toFixed(1)+"K";return String(Math.round(n));}
function dur(s){if(s==null)return"";const m=Math.floor(s/60),x=s%60;return m>=60?Math.floor(m/60)+":"+String(m%60).padStart(2,"0")+":"+String(x).padStart(2,"0"):m+":"+String(x).padStart(2,"0");}
function hue(s){let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))%360;return h;}
function ytLink(t,u){const a=el("a",null,t);a.href=u;a.target="_blank";a.rel="noopener noreferrer";return a;}
function labels(arr){const s=el("div");(arr||[]).forEach(l=>s.append(el("span","lab",l)));return s;}
function thumbImg(v,cls){const i=document.createElement("img");i.className=cls||"";i.loading="lazy";i.alt="";i.src=v.thumb||("https://i.ytimg.com/vi/"+v.id+"/mqdefault.jpg");i.onerror=()=>i.classList.add("none");return i;}
function pill(cls,t){return el("span","ypill "+cls,t);}
function chip(html,cls){const c=el("span","ychip"+(cls?" "+cls:""));c.innerHTML=html;return c;}
function avatar(name){const a=el("div","av",(name||"?").trim().charAt(0).toUpperCase());a.style.background="hsl("+hue(name)+" 55% 42%)";return a;}

const OWN=/bbc news gujarati/i;
const YT_RULES="\n\nOUR RULES (every idea must follow them): Never suggest PR or ceremony events, routine crime, sports or esports, incidents elsewhere with no Gujarat link, or routine political rituals (tributes, garlands, arrivals). Every idea states in one line what changes for people in Gujarat. Base each idea on ONE listed video or headline of the SAME topic: never pair a story with an unrelated video. End every idea with 'ફોર્મેટ નિર્ણય:' and exactly one of: Short / એક્સપ્લેનર / લાઇવ / હવામાન (પ્રેઝન્ટર સિરીઝ) / વીડિયો નહીં, followed by the reason in a few words. A weather idea always goes to the weather presenter series: presenter and map in the first 10 seconds, and a Short for the one-line answer. If a story is better as an article, say 'વીડિયો નહીં'.";
const okT=t=>!window.LANES||LANES.classify({title:t,text:"",section:"national",cities:[],sources:[]}).lane!=="never";
function videoCard(v,n,opt){
  opt=opt||{};
  const c=el("article","yc");
  const th=document.createElement("a");th.className="yc-th";th.href=v.url;th.target="_blank";th.rel="noopener noreferrer";
  th.append(thumbImg(v));
  if(n!=null)th.append(pill("rk",String(n+1)));
  if(v.seconds!=null)th.append(pill("du",dur(v.seconds)));
  if(opt.cat&&v.category){const p=pill("cat",kmeta(v.category)[0]+" "+v.category);p.style.setProperty("--kc",kmeta(v.category)[1]);th.append(p);}
  else if(opt.hot)th.append(pill("hot","🔥 Fast"));
  c.append(th);
  const body=el("div","yc-body");body.append(avatar(v.channel));
  const r=el("div");const h=el("h3");h.append(ytLink(v.title,v.url));r.append(h);
  r.append(el("div","yc-ch",v.channel+(OWN.test(v.channel)?"  ·  🏠 આપણી ચેનલ":"")));
  r.append(el("div","yc-meta",nfmt(v.views)+" views · "+ago(v.published)));
  const s=el("div","yc-st");
  if(v.likes!=null)s.append(chip("👍 <b>"+nfmt(v.likes)+"</b>"));
  if(v.comments!=null)s.append(chip("💬 <b>"+nfmt(v.comments)+"</b>"));
  s.append(chip("⚡ <b>"+nfmt(v.per_hour)+"</b>/hour",opt.hot?"fire":""));
  if(v.vs_avg!=null&&v.vs_avg>0){const w=v.vs_avg>=2.5?["ઘણું વધારે","fire"]:v.vs_avg>=1.3?["વધારે",""]:v.vs_avg>=0.6?["સામાન્ય",""]:["ઓછું",""];const ch=chip("📈 આ ચેનલના સામાન્ય વીડિયો કરતાં: <b>"+w[0]+"</b>",w[1]);ch.title=v.vs_avg+"× (આ ચેનલના સામાન્ય વીડિયોની તુલનામાં, ફક્ત આ સ્નેપશૉટના ડેટા પરથી)";s.append(ch);}
  r.append(s);
  if(opt.max){const b=el("div","bar");const i=document.createElement("i");i.style.width=Math.max(4,Math.round(100*(v.score||0)/opt.max))+"%";b.append(i);b.title=opt.api?"Engagement compared with the best video here":"Views compared with the best video here";r.append(b);}
  body.append(r);c.append(body);return c;
}
function shortCard(v,n){
  const c=el("article","sh");
  const a=document.createElement("a");a.className="sh-th";a.href=v.url;a.target="_blank";a.rel="noopener noreferrer";
  a.append(thumbImg(v),pill("rk",String(n+1)));
  const t=el("div","sh-tx");t.append(el("b",null,v.title),el("span",null,v.channel+(OWN.test(v.channel)?" 🏠":"")+" · "+nfmt(v.views)+" views · ⚡ "+nfmt(v.per_hour)+"/hour"+(v.engaged!=null?" · engagement "+nfmt(v.engaged):"")+" · "+ago(v.published)));
  a.append(t);c.append(a);return c;
}
function tile(k,n,s,color){const t=el("div","tile");t.style.setProperty("--tc",color);t.append(el("div","k",k),el("div","n",n),el("div","s",s||""));return t;}

/* ---- our own channel (BBC News Gujarati) against the other Gujarati news channels ---- */
function ownPanel(root,y,vids,shs,api){
  const peers=(y.channels||[]).filter(c=>c.ok&&c.group==="gujarat"&&c.stats&&c.stats.n>=5&&!OWN.test(c.name));
  const me=(y.channels||[]).find(c=>OWN.test(c.name));
  root.append(head("BBC News Gujarati: how we are doing","Our channel against the other Gujarati news channels. Only public numbers: views, uploads and timing. Retention, traffic sources and views by city are not public; they need the YouTube Analytics sign-in, which is not connected."));
  if(!me){root.append(el("div","ynote","BBC News Gujarati is not in the channel list data yet. The channel is added in youtube_channels.json; its numbers appear after the next live update."));return;}
  if(!me.ok||!me.stats||me.stats.n<5){root.append(el("div","ynote","BBC News Gujarati could not be read: "+(me.error||"too few videos found")+". If the channel is not found, add its channel_id in youtube_channels.json."));return;}
  const t=me.stats,med=a=>{a=a.filter(x=>x!=null&&!isNaN(x)).sort((p,q)=>p-q);if(!a.length)return null;const m=a.length>>1;return a.length%2?a[m]:(a[m-1]+a[m])/2;};
  const rank=(key)=>{const all=peers.map(c=>c.stats[key]).filter(x=>x!=null);const mine=t[key];if(mine==null||!all.length)return null;return 1+all.filter(x=>x>mine).length;};
  const rows=[["Subscribers","subs",nfmt],["Uploads per day","per_day",x=>String(x)],["Shorts share","short_share",x=>x+"%"],["Usual views, long video","usual_long",nfmt],["Usual views, Short","usual_short",nfmt],["Hit rate (2x usual or more)","hit_rate",x=>x+"%"]];
  const tiles=el("div","ytiles");
  rows.forEach(([lab,key,f])=>{
    const mine=t[key],m=med(peers.map(c=>c.stats[key])),rk=rank(key);
    const d=el("div","ytile");d.append(el("div","yt-l",lab),el("div","yt-v",mine!=null?f(mine):"n/a"));
    let w="";if(mine!=null&&m!=null&&m>0){const r=mine/m;w=r>=1.3?"higher than most":r>=0.77?"about the same":"lower than most";}
    d.append(el("div","yt-s",m!=null?"Other channels' middle: "+f(Math.round(m*10)/10)+(w?" · "+w:"")+(rk?" · rank "+rk+" of "+(peers.length+1):""):""));
    tiles.append(d);});
  root.append(tiles);
  const hr=h=>{const x=h%12||12;return x+(h<12?"am":"pm");};
  const ph={};peers.forEach(c=>(c.stats.hours||[]).forEach(h=>{ph[h]=(ph[h]||0)+1;}));
  const top=Object.keys(ph).sort((a,b)=>ph[b]-ph[a]).slice(0,3).map(Number).sort((a,b)=>a-b);
  const p=el("div","ysub");p.append("We post mostly around: "+(t.hours||[]).map(hr).join(", ")+" IST. Other channels post mostly around: "+(top.length?top.map(hr).join(", "):"n/a")+" IST. Topics we cover most: "+((t.topics||[]).join(", ")||"n/a")+".");root.append(p);
  const mine=vids.filter(v=>OWN.test(v.channel)),mineS=shs.filter(v=>OWN.test(v.channel));
  root.append(el("h3","yh3","Our recent videos"));
  if(mine.length){const g=el("div","ygrid");mine.slice(0,8).forEach((v,n)=>g.append(videoCard(v,n,{api})));root.append(g);}else root.append(el("div","ynote","No video of ours in the selected time window. Change the window in the Top videos tab."));
  if(mineS.length){root.append(el("h3","yh3","Our Shorts"));const g=el("div","hs");mineS.slice(0,8).forEach((v,n)=>g.append(shortCard(v,n)));root.append(g);}
  /* rivals beating our usual views */
  const ul=t.usual_long||0,us=t.usual_short||0;
  const rv=vids.concat(shs).filter(v=>!OWN.test(v.channel)&&(v.seconds!=null&&v.seconds<=60?us:ul)>0&&v.views>=2*(v.seconds!=null&&v.seconds<=60?us:ul)).sort((a,b)=>b.views-a.views).slice(0,8);
  root.append(el("h3","yh3","Rival videos with at least 2x our usual views"));
  if(rv.length){const ul2=el("ul","ylist");rv.forEach(v=>{const li=el("li");const a=ytLink(v.title,v.url);li.append(a,el("span","small"," · "+v.channel+" · "+nfmt(v.views)+" views · "+ago(v.published)));ul2.append(li);});root.append(ul2);}
  else root.append(el("div","ynote","No rival video is far above our usual views right now."));
  /* plain-words reading */
  const lines=[];
  const mpd=med(peers.map(c=>c.stats.per_day));if(mpd!=null)lines.push("We upload "+t.per_day+" videos a day; the other channels' middle is "+mpd+".");
  const msh=med(peers.map(c=>c.stats.short_share));if(msh!=null)lines.push("Shorts are "+t.short_share+"% of our uploads; the other channels' middle is "+msh+"%.");
  const mhr=med(peers.map(c=>c.stats.hit_rate));if(mhr!=null&&t.hit_rate!=null)lines.push("About "+t.hit_rate+"% of our videos get 2x our usual views; the other channels' middle is "+mhr+"%.");
  root.append(el("h3","yh3","What this says"));const ul3=el("ul","ylist");lines.forEach(x=>ul3.append(el("li",null,x)));root.append(ul3);
  /* yesterday and today: our own videos, plain facts first */
  const IST=ms=>new Date(ms+19800000).toISOString().slice(0,10);
  const nowMs=Date.now(),yday=IST(nowMs-86400000),tday=IST(nowMs);
  const allMine=(y.videos||[]).concat(y.shorts||[]).filter(v=>OWN.test(v.channel)).map(v=>{const ms=new Date(v.published).getTime();const sh=(v.seconds!=null&&v.seconds<=60),us0=sh?us:ul,vs=v.vs_avg!=null?v.vs_avg:(us0>0&&v.views!=null?Math.round(v.views/us0*10)/10:null);return Object.assign({},v,{ms:ms,day:IST(ms),ageH:Math.max(0,(nowMs-ms)/3600000),vs_avg:vs});}).filter(v=>true).filter(v=>nowMs-v.ms<=72*3600000).sort((p,q)=>q.ms-p.ms);
  const verdict=v=>v.ageH<6?["too early to judge",""]:(v.vs_avg==null?["–",""]:v.vs_avg>=1.3?["worked","ok"]:v.vs_avg<=0.6?["weak","bad"]:["normal",""]);
  root.append(el("h3","yh3","Our videos: yesterday and today"));
  if(allMine.length&&allMine.some(v=>v.vs_avg!=null||v.per_hour!=null)){
    const wrap=el("div","tbw"),tb=document.createElement("table");tb.className="tbl";
    const th=document.createElement("tr");["Day","Video","Format","Views","Views per hour","Against our usual","Verdict"].forEach(x=>th.append(Object.assign(document.createElement("th"),{textContent:x})));tb.append(th);
    allMine.forEach(v=>{const tr=document.createElement("tr"),vd=verdict(v);
      const dayTxt=v.day===yday?"Yesterday":v.day===tday?"Today":v.day;
      const tdv=document.createElement("td");tdv.append(ytLink(v.title,v.url));
      [dayTxt,null,(v.seconds!=null&&v.seconds<=60)?"Short":"Video",nfmt(v.views),v.per_hour!=null?nfmt(v.per_hour):"–",v.vs_avg!=null?v.vs_avg+"x":"–",vd[0]].forEach((x,i)=>{if(i===1){tr.append(tdv);return;}const td=document.createElement("td");td.textContent=x;if(i===6&&vd[1])td.style.fontWeight="800";tr.append(td);});
      tb.append(tr);});
    wrap.append(tb);root.append(wrap);
    root.append(el("div","small","Views are a snapshot from the last update. A video under 6 hours old is too early to judge. 'Against our usual' compares with the middle views of our older videos."));
  }else root.append(el("div","ynote",allMine.length?"We have our videos from the last 3 days, but no numbers to judge them yet.":"No video of ours in the last 3 days in the data."));
  if(window.AIBAR){
    const everyone=(y.videos||[]).concat(y.shorts||[]);
    const note=()=>{
      const rows=allMine.map(v=>{const vd=verdict(v);
        const riv=everyone.filter(r=>!OWN.test(r.channel)&&window.LANES&&LANES.similar(v.title,r.title)&&r.views>=v.views).sort((p,q)=>q.views-p.views).slice(0,2).map(r=>r.channel+": \""+r.title.slice(0,80)+"\" ("+nfmt(r.views)+" views)").join(" ; ");
        return "- "+(v.day===yday?"YESTERDAY":v.day===tday?"TODAY":v.day)+" | "+(v.seconds!=null&&v.seconds<=60?"Short":"Video")+" | posted "+hr(new Date(v.ms+19800000).getUTCHours())+" IST | \""+v.title.slice(0,100)+"\" | "+nfmt(v.views)+" views | "+nfmt(v.per_hour)+" per hour | "+(v.vs_avg!=null?v.vs_avg+"x our usual":"no usual")+" | "+vd[0]+(riv?" | RIVALS ON SAME TOPIC WITH MORE VIEWS: "+riv:" | no rival on same topic found");}).join("\n");
      const rivTop=rv.map(v=>"- "+v.channel+": \""+v.title.slice(0,90)+"\" ("+nfmt(v.views)+" views, posted "+ago(v.published)+" ago)").join("\n")||"- none";
      return "You are a senior news editor at a Gujarati digital newsroom, working as video editor for BBC News Gujarati. Write the daily performance note for our own YouTube channel, IN GUJARATI (simple spoken Gujarati for journalists, English only for names, numbers and channel names).\n\n"+
      "Use ONLY the data below. Never invent numbers, reasons or facts. When the data cannot tell why a video did well or badly, say 'આ આંકડાઓ પરથી કહી શકાય નહીં' and give your best guess clearly marked as a guess. Videos under 6 hours old are too early to judge. You can see titles, formats, posting times and views, but NOT the thumbnail pictures, so for thumbnails give advice from the title, the topic and what rivals did, and say that you have not seen the image.\n\n"+
      "Return these sections (title = the exact name), each as lines starting with '- ':\n"+
      "1. 'ગઈકાલે અમારું પ્રદર્શન' (3-5 lines: how many videos and Shorts, total views, best and weakest, against our usual)\n"+
      "2. 'કયા વીડિયો કેમ ચાલ્યા' (for each video marked worked: the likely reason from topic, title wording, format, posting time, with the numbers)\n"+
      "3. 'કયા વીડિયો કેમ ન ચાલ્યા' (for each weak video: the likely reason, and what the rival did on the same topic if listed)\n"+
      "4. 'સ્પર્ધકો સામે શું કરવું' (3-5 concrete actions from the rival list and our stats: topics to cover, format, timing)\n"+
      "5. 'હેડલાઇન અને થંબનેલમાં શું બદલવું' (for each weak or normal video: the current title, TWO better title options in Gujarati that promise only what the video delivers, and one thumbnail suggestion: main face or place, maximum 4 words of text, what to remove. Say these are suggestions without seeing the image)\n"+
      "6. 'વધારાના સૂચનો' (up to 4: format mix, posting hours, series ideas, what to stop)\n\n"+
      "OUR VIDEOS (last 3 days):\n"+(rows||"- none")+"\n\n"+
      "OUR CHANNEL: "+t.per_day+" uploads/day, "+t.short_share+"% Shorts, usual views long "+nfmt(t.usual_long||0)+", Short "+nfmt(t.usual_short||0)+", hit rate "+t.hit_rate+"%, posts mostly around "+(t.hours||[]).map(hr).join(", ")+" IST.\n"+
      "OTHER GUJARATI NEWS CHANNELS: "+lines.join(" ")+" They post mostly around "+(top.map(hr).join(", ")||"n/a")+" IST.\n"+
      "RIVAL VIDEOS WITH AT LEAST 2x OUR USUAL VIEWS:\n"+rivTop+YT_RULES+"\nTitle rule: no clickbait, no fear words, no promise the video does not keep.";
    };
    root.append(AIBAR.make(note,"AI daily note for our channel",{key:"yt:own",plan:true,btn:"📊 Daily note in Gujarati",allLabel:"📋 Copy the note"}));
  }
}

function head(t,sub){const d=el("div");const h=el("div","yh");h.append(el("h2",null,t));d.append(h);if(sub)d.append(el("p","ysub",sub));return d;}
function hbars(rows,color){ // rows: [label,value,text]
  const box=el("div");const mx=Math.max(1,...rows.map(r=>r[1]));
  rows.forEach(r=>{const d=el("div","hb");d.style.setProperty("--bc",color);const l=el("div","l",r[0]);l.title=r[0];const t=el("div","t");const i=document.createElement("i");i.style.width=Math.max(3,Math.round(100*r[1]/mx))+"%";t.append(i);d.append(l,t,el("div","v",r[2]));box.append(d);});
  return box;
}

function renderYouTube(d){
  const y=d.youtube;
  $("hint").textContent="What is working on YouTube in Gujarat: top videos, Shorts, Gujarati stories and shows, and video ideas for our team.";
  if(!y||!y.ok&&!(y.videos||[]).length&&!(y.shorts||[]).length){
    setMsg((y&&y.note)||"YouTube videos are not available yet. They appear after the next update.");
    if(y&&(y.channels||[]).length)$("page").append(channelStatus(y));
    return;
  }
  setMsg("");
  const api=y.mode==="api",ins=y.insights||{};
  const inWin=v=>Date.now()-new Date(v.published).getTime()<=ytWin*3600000;
  const sorter=(a,b)=>ytSort==="fast"?(b.per_hour-a.per_hour):((b.score-a.score)||(b.views-a.views));
  const vids=(y.videos||[]).filter(inWin).sort(sorter),shs=(y.shorts||[]).filter(inWin).sort(sorter);
  const capped=(arr,n)=>{const out=[],per={};arr.forEach(v=>{if(out.length<n&&(per[v.channel]||0)<4){per[v.channel]=(per[v.channel]||0)+1;out.push(v);}});return out;};
  const topV=capped(vids,12),topS=capped(shs,12),viral=ins.viral||[],ideas=ins.ideas||[];
  const winTxt=(YT_WINS.find(w=>w[0]===ytWin)||[0,""])[1];
  $("count").textContent="Updated "+ago(y.updated);
  const root=el("div","ytx");

  const hero=el("div","yhero");
  hero.append(el("h1",null,"Gujarati YouTube Lab"),el("p",null,"What Gujarat is watching right now: news, stories, podcasts, travel, vlogs and creators. Find the format, steal the idea, make it ours."));
  const yk=el("div","yk");yk.append(el("span",null,"🔥 "+(vids.length+shs.length)+" videos tracked, last "+winTxt),el("span",null,"🎙 "+viral.length+" stories & shows"),el("span",null,"🕒 updated "+ago(y.updated)));hero.append(yk);root.append(hero);
  // data tiles
  const all=vids.concat(shs),tv=all.reduce((s,v)=>s+(v.views||0),0);
  const fast=all.slice().sort((a,b)=>b.per_hour-a.per_hour)[0];
  const tiles=el("div","tiles");
  tiles.append(tile("Videos tracked",String(all.length),(y.channels||[]).filter(c=>c.ok&&c.name).length+" channels · videos from the last "+winTxt+" only, as chosen above","#e5262b"));
  tiles.append(tile("Total views",nfmt(tv),"Across all videos and Shorts above","#1c7ed6"));
  tiles.append(tile("Fastest growing",fast?nfmt(fast.per_hour)+"/hr":"n/a",fast?fast.channel+": "+fast.title:"","#f08c00"));
  tiles.append(tile("Stories & shows",viral.length?viral.length+" videos":"n/a",viral.length?"Top: "+viral[0].title:"None found in the last 7 days","#9c36b5"));
  const tt=(ins.topics||[])[0];
  tiles.append(tile("Hottest topic",tt?tt.topic:"n/a",tt?tt.videos+(ins.pool?" of "+ins.pool:"")+" Gujarati videos in the last "+(ins.window_hours||48)+" hours · "+nfmt(tt.score)+(api?" engagement":" views")+(ins.pool?" · a video can count under more than one topic":""):"","#2f9e44"));
  root.append(tiles);

  // tabs
  const tabs=el("div","ytabs");
  [["own","🏠 BBC News Gujarati",null],["videos","▶ Top videos",topV.length],["shorts","Shorts",topS.length],["viral","🎙 Stories & shows",viral.length],["ideas","🎬 Video ideas",ideas.length],["data","📊 Data",null]].forEach(([k,t,n])=>{
    const b=el("button",null,t);b.type="button";b.setAttribute("aria-pressed",String(ytTab===k));
    if(n!=null)b.append(el("span","ct",String(n)));
    b.onclick=()=>{ytTab=k;render();};tabs.append(b);});
  root.append(tabs);
  if(y.note)root.append(el("div","ynote",y.note));

  const filters=()=>{
    const f=el("div","ytf");
    YT_WINS.forEach(([h,t])=>{const b=el("button",null,"Last "+t);b.type="button";b.setAttribute("aria-pressed",String(ytWin===h));b.onclick=()=>{ytWin=h;render();};f.append(b);});
    f.append(el("span","sp"));
    [["score",api?"Most engaged":"Most viewed"],["fast","Fastest growing"]].forEach(([k,t])=>{const b=el("button",null,t);b.type="button";b.setAttribute("aria-pressed",String(ytSort===k));b.onclick=()=>{ytSort=k;render();};f.append(b);});
    return f;};

  if(ytTab==="own"){
    ownPanel(root,y,vids,shs,api);
  }else if(ytTab==="videos"){
    root.append(head("Top videos from Gujarati news channels",api?"Ranked by engagement (likes + 5 × comments). The bar shows how strong a video is against the best one. ⚡ is views per hour.":"Ranked by views. Likes and comments need the YouTube API key. ⚡ is views per hour."),filters());
    if(!topV.length)root.append(el("div","ynote","No videos found in this time window. Try a longer one above."));
    const g=el("div","ygrid"),mx=Math.max(1,...topV.map(v=>v.score||0)),fth=topV.map(v=>v.per_hour).sort((a,b)=>b-a)[Math.min(2,topV.length-1)];
    topV.forEach((v,n)=>g.append(videoCard(v,n,{max:mx,api,hot:topV.length>3&&v.per_hour>=fth})));
    root.append(g);
  }else if(ytTab==="shorts"){
    root.append(head("Top Shorts",(ytSort==="fast"?"Order now: fastest growing = views per hour (⚡). ":(api?"Order now: most engaged = likes + 5 × comments. ":"Order now: most viewed = total views. "))+"Only videos of 60 seconds or less count as Shorts. This is a guess from the video length, not a label from YouTube. Pick the other order with the buttons below."),filters());
    if(!topS.length)root.append(el("div","ynote","No Shorts found in this time window. Try a longer one above."));
    const g=el("div","hs");topS.forEach((v,n)=>g.append(shortCard(v,n)));root.append(g);
  }else if(ytTab==="viral"){
    root.append(head("Gujarati stories & shows","Hand-picked Gujarati podcasts, interviews, travel, vlogs, celebrities, farming and creators (50,000+ subscribers each). Last 7 days, only videos with real viewership (small channels only if a video beats their usual by 3×), fastest growing first. Includes feature shows from the Gujarati news channels. See what young Gujarat likes, then make our own version."));
    if(ins.viral_note)root.append(el("div","ynote",ins.viral_note));
    if(window.AIBAR&&viral.length){
      const top=viral.filter(v=>okT(v.title)).sort((a,b)=>(b.views||0)-(a.views||0)).slice(0,20);
      const lines=top.map((v,i)=>(i+1)+". "+String(v.title).slice(0,100)+" | "+v.channel+" | "+(v.format||"Video")+" | "+nfmt(v.views)+" views"+(v.vs_avg&&v.vs_avg>=1.5?" | "+v.vs_avg+"x channel usual":"")).join("\n");
      const stat={};viral.forEach(v=>{const k=v.format||"Video";const o=stat[k]||(stat[k]={n:0,views:0,fire:0});o.n++;o.views+=v.views||0;if(v.vs_avg&&v.vs_avg>=1.5)o.fire++;});
      const stxt=Object.keys(stat).sort((a,b)=>stat[b].n-stat[a].n).map(k=>k+": "+stat[k].n+" videos, average "+nfmt(Math.round(stat[k].views/stat[k].n))+" views, "+stat[k].fire+" beat their channel usual by 1.5x or more").join("\n");
      const ideas=()=>"You are a senior news editor at a Gujarati digital newsroom. Below are Gujarati YouTube stories and shows that did well in the last 7 days (title | channel | format | views).\n\nSuggest 6 video or show ideas OUR team could make. For each idea, title = a ready title in Gujarati (add an English line in the text); text = lines starting with '- ': 'Format:' (podcast, interview, human story, travel, explainer, short and so on), 'Angle:' (what is new or ours), 'Guest or place:' (the kind of guest or location to look for), 'Why it should work:' (point to a pattern in the list), 'Make it ours:' (how it differs from the videos listed).\n\nRules:\n- Ideas must be original versions, never a copy of a listed video.\n- Use only what is in the list. Do not invent numbers, names or events.\n- Prefer human stories, real people, local relevance and clear promises. No clickbait. Our audience: city traders and investors, farmers, the Gujarati diaspora, students and job seekers, and families; favour ideas that serve one of these groups.\n\nVideos:\n"+lines;
      const week=()=>"You are a senior news editor at a Gujarati digital newsroom. Write a short weekly note for our video team on what is working on Gujarati YouTube, using ONLY the numbers and videos below (last 7 days).\n\nGive exactly these sections (title = section name, text = lines starting with '- '):\n1. What is working: 3 clear patterns (topics, formats, titles, length of promise), each backed by a listed video.\n2. Formats up: formats that beat their channel usual or lead on views.\n3. Formats weak or missing: formats with few videos or low views, and say if the sample is too small to judge.\n4. Do this week: 3 specific actions for our team.\n\nRules: keep every line short. Do not invent figures. If the data is thin, say so.\n\nFormat summary:\n"+stxt+"\n\nTop videos:\n"+lines;
      const ab=el("div","yai");
      const b1=el("div"),b2=el("div");
      b1.append(AIBAR.make(()=>ideas()+YT_RULES,"AI video ideas",{key:"yt:ideas",plan:true,btn:"💡 Ideas for us",allLabel:"Copy all ideas"}));
      b2.append(AIBAR.make(week,"AI weekly note",{key:"yt:week",plan:true,btn:"📊 Weekly pattern note",allLabel:"Copy the note"}));
      ab.append(b1,b2);root.append(ab);}
    const list=viral.slice(0,30);
    const g=el("div","ygrid");list.forEach((v,n)=>g.append(videoCard(v,n,{cat:true,hot:n<3})));root.append(g);
    const chs=ins.viral_channels||[];
    if(chs.length){const d=document.createElement("details");d.className="ynote";const sm=document.createElement("summary");
      sm.textContent="Channels checked ("+chs.filter(c=>c.ok).length+" of "+chs.length+" working)";d.append(sm);
      const ul=document.createElement("ul");chs.forEach(c=>{const li=document.createElement("li");
        li.textContent=c.name+(c.subs!=null?" · "+nfmt(c.subs)+" subscribers":"")+(c.ok?" · "+c.count+" popular video(s)":" · "+(c.error||"not checked"));ul.append(li);});
      d.append(ul);root.append(d);}
  }else if(ytTab==="ideas"){
    root.append(head("Video ideas for our team","Built from today's big stories, Google Trends and what works on other channels. Each one is written as a ground report, an explainer, a data piece or a feature. Check the facts before you shoot."));
    if(window.AIBAR){
      const IH=+new Intl.DateTimeFormat("en-GB",{hour:"2-digit",hour12:false,timeZone:"Asia/Kolkata"}).format(new Date())%24;
      const slotTxt=IH<13?"07:30 AM IST run (morning commissioning): focus on overnight US and NRI policy announcements, market and bullion opening cues, IMD morning weather and agri advisories, and overnight competitor YouTube momentum, so the team can plan the day's flagship explainer and morning Shorts.":"03:00 PM IST run (evening and diaspora commissioning): focus on afternoon Google Trends surges, competitor breakout topics from the day, market closing impact, and Prime Diaspora Window videos (ready to publish between 04:30 PM and 07:30 PM IST for UK evening and US East Coast morning viewers).";
      const vline=v=>"- "+String(v.title).slice(0,90)+" | "+v.channel+" | "+nfmt(v.views)+" views | "+nfmt(v.per_hour)+"/hr | "+ago(v.published);
      const heads=(()=>{const dd=state.data;if(!dd||!dd.clusters)return "";const from=Date.now()-12*3600000;
        return dd.clusters.map(c=>({c,t:Math.max(...c.items.map(x=>new Date(x.published).getTime()))})).filter(x=>x.t>=from).sort((p,q)=>q.c.items.length-p.c.items.length||q.t-p.t).slice(0,20)
          .filter(x=>!window.LANES||LANES.classify({title:x.c.title,text:"",section:x.c.section,cities:x.c.cities,sources:[]}).lane!=="never").map(x=>"- ["+x.c.section+"] "+x.c.items[0].title.slice(0,110)+" ("+x.c.items.length+" outlets)").join("\n");})();
      const commission=()=>"You are a senior news editor at a Gujarati digital newsroom, working as Senior YouTube Commissioning Producer for a lean, high-credibility Gujarati digital news team. The team has no linear TV channel and no large field crew; its strength is high-trust, high-retention digital video, visual board and map explainers, screen-capture utility videos, and sharp YouTube Shorts for Gujarati audiences (including Tier-2 and Tier-3 cities such as Surat, Rajkot, Bhavnagar, Morbi) and the global Gujarati diaspora (US, UK, Canada, East Africa, Australia).\n\n"+
"LANGUAGE RULE: write your ENTIRE output, including section titles, titles, takeaways, reporting pointers and sources, in clear natural Gujarati script. Keep only proper nouns, official acronyms (USCIS, RBI, IMD, SEBI, DGCA) and exact official domain names in English.\n\n"+
"You do NOT write full scripts. Give crisp, actionable production pointers and the names of authentic primary sources so a lean team can verify facts and shoot quickly.\n\n"+
"Production constraints: suggest only formats a small digital desk can make: anchor to camera with digital board or map graphics, screen-recorded official portal walkthroughs, clean data cards, or phone-shot reporter voiceovers. No OB vans or multi-camera setups. No clickbait: titles and thumbnail hooks must spark genuine curiosity with a clear impact hook for Gujarati viewers and the key entity first; no misleading gaps, no sensational punctuation (!!, ?!), strict neutrality.\n\nTime slot: "+slotTxt+"\n\n"+
"Research rule: you cannot search the web. Use ONLY the data below (what Gujarati news channels are getting views on now, and the headlines on our dashboard) to read the competitor and audience pulse. Find either (a) a high-demand topic where we can give a much clearer, deeper explainer than noisy TV clips, or (b) a gap the competitors have missed. Do not invent figures, events, quotes or trends that are not in the data; if something needs checking, say so.\n\n"+
"Source rule: primary and official sources only, no secondary newspaper links. For NRI, visa and travel use official government portals (uscis.gov, travel.state.gov, gov.uk, canada.ca/immigration, mea.gov.in, dgca.gov.in). For economy, markets, schemes and weather use rbi.org.in, sebi.gov.in, pib.gov.in, mausam.imd.gov.in, gujaratinformation.gujarat.gov.in, or official court and regulator filings. Name the portal or the department; give a full URL only if you are certain of it, never invent a deep link. Never cite rumours, Wikipedia or WhatsApp forwards; if a rumour is trending, pitch it only as an official fact-check from primary records.\n\n"+
"Give exactly 6 sections:\n"+
"Section 1, title = 'આજના YouTube અને કોમ્પિટિટર ટ્રેન્ડ્સ': 3 lines starting with '- ', on what Gujarati channels and the headlines show is driving views, and where our lean team has a clear opening.\n"+
"Sections 2 to 4, one per long-form video (5 to 8 minutes), title = 'વીડિયો N: ' plus a Gujarati category (for example NRI/ડાયસ્પોરા, બિઝનેસ/ખિસ્સાની વાત, હવામાન/ખેતી, નાગરિક ઉપયોગિતા, Discover/Search એક્સપ્લેનર). text = lines starting with '- ': 'ટાઇટલ અને થંબનેલ હૂક:' (a crisp Gujarati title plus 3 to 4 word thumbnail text), 'શા માટે ચાલશે:' (1 to 2 sentences), 'પોઇન્ટર 1:' confirmed core development (who, what, when), 'પોઇન્ટર 2:' direct impact on Gujarat, Tier-2 and Tier-3 cities or NRI families, 'પોઇન્ટર 3:' visual, board or screen-recording elements to show, 'પોઇન્ટર 4:' counter-view, official clarification, key numbers or deadlines, 'અધિકૃત સ્ત્રોત:' the exact official portal or department.\n"+
"Sections 5 and 6, one per YouTube Short (45 to 60 seconds), title = 'શૉર્ટ N: ' plus a topic tag. text = lines starting with '- ': 'પહેલી 3 સેકન્ડનો હૂક:' (the exact opening line or visual question), 'મુદ્દો 1:', 'મુદ્દો 2:', 'મુદ્દો 3:' (each a tight factual point plus the graphic, map or screenshot to show), 'અધિકૃત સ્ત્રોત:', 'ફનલ લિંક:' (which of the long videos above to link through the Related Video feature).\n\n"+
"Current time (IST): "+new Date().toLocaleString("en-IN",{timeZone:"Asia/Kolkata",dateStyle:"medium",timeStyle:"short"})+"\n\nTop news-channel videos now (title | channel | views | views per hour | age):\n"+vids.filter(v=>okT(v.title)).slice(0,10).map(vline).join("\n")+"\n\nTop Shorts now:\n"+shs.filter(v=>okT(v.title)).slice(0,6).map(vline).join("\n")+"\n\nStories and shows doing well:\n"+viral.slice(0,6).map(vline).join("\n")+"\n\nHeadlines on our dashboard (last 12 hours):\n"+(heads||"(none)");
      const cb=el("div");
      cb.append(AIBAR.make(()=>commission()+YT_RULES,"AI video commissioning",{key:"yt:commission",plan:true,btn:"🎥 Plan today's videos",allLabel:"Copy the whole plan"}));
      root.append(cb);
      {
        const qs=ins.questions,box=el("div","ynote");
        box.append(el("b",null,"❓ What viewers are asking"));
        if(!qs||!(qs.top||[]).length){
          box.append(el("p","small","No viewer questions found yet. They appear after the next update, when the YouTube API key is working and videos have comments."));
        }else{
          box.append(el("p","small","Questions from the top comments under today's best Gujarati videos (names are not kept). Comments are ideas only, not facts."));
          const ul=document.createElement("ul");
          qs.top.slice(0,12).forEach(x=>{const li=document.createElement("li");li.append(document.createTextNode("“"+x.q+"” "));const a=document.createElement("a");a.href=x.url;a.target="_blank";a.rel="noopener noreferrer";a.textContent="· "+x.channel+(x.likes?" · "+x.likes+" likes":"");li.append(a);ul.append(li);});
          box.append(ul);
          const qp=()=>"You are a senior news editor at a Gujarati digital newsroom. Below are questions viewers asked in the comments under popular Gujarati news videos today (question | likes | video it was under | channel).\n\nFind the 5 questions or themes that come up most or matter most to Gujarat viewers and that a clear, well-sourced video could answer better than the channels they came from. For each, give one section: title = the viewer question in simple Gujarati; text = lines starting with '- ': 'શા માટે:' (why viewers want this answered, citing the questions below), 'વીડિયો ટાઇટલ:' (a Gujarati title, no clickbait), 'ફોર્મેટ:' (long video, Short or screen-recorded explainer, doable by a small digital desk), 'જવાબ ક્યાંથી ચકાસવો:' (the official body, portal or department to check, never rumours or social media), 'સાવધાની:' (what must be confirmed before publishing).\n\nRules: use only the questions below. Do not invent facts, figures, dates or rules, and do not answer the question yourself. Comments are not facts. Skip sports, abuse and personal attacks. Make it our own original idea, not a copy of the video the question was under.\n\nQuestions:\n"+qs.top.slice(0,20).map(x=>"- "+x.q.slice(0,200)+" | "+x.likes+" likes | "+x.title.slice(0,70)+" | "+x.channel).join("\n");
          box.append(AIBAR.make(qp,"AI ideas from viewer questions",{key:"yt:questions",plan:true,btn:"💡 Ideas from viewer questions",allLabel:"Copy all ideas"}));
        }
        root.append(box);
      }
    }
    if(window.AIBAR&&ideas.length)root.append(el("div","small","Press 🎬 Develop this idea on a card to get titles, a hook, a script outline, a shoot list and a thumbnail idea. AI drafts: check every fact before you shoot."));
    if(!ideas.length)root.append(el("div","ynote","No ideas yet. They appear when big stories or trends are found."));
    const g=el("div","ideas"),hidI=[];
    const shownIdeas=ideas.filter(i=>{
      if(!window.LANES)return true;
      const L=LANES.classify({title:i.title,text:(i.hook||"")+" "+(i.why||""),section:"gujarat",cities:[],sources:[]});
      i._lane=L;
      if(L.lane==="never"){hidI.push({title:i.title,lane:L});return false;}
      return true;
    });
    shownIdeas.forEach(i=>{
      const c=el("article","idc");c.style.setProperty("--sc",STYLE_COL[i.style_key]||"#555");
      const top=el("div");top.append(el("span","stl",i.style||"Idea"),el("span","stt",(i.style_tag||"")+(i.format?" · "+(i.format==="short"?"Short, under 60 sec":"Long, 3 to 5 min"):"")));c.append(top);
      const h=el("h3");h.append(i.link?ytLink(i.title,i.link):i.title);c.append(h);
      if(i.hook)c.append(el("div","hook",i.hook));
      if((i.beats||[]).length){const ol=el("ol");i.beats.forEach(b=>ol.append(el("li",null,b)));c.append(ol);}
      const lb=labels((i.priority||[]).map(p=>"★ "+p).concat(i.labels||[]));c.append(lb);
      {const wx=/weather|rain|cyclone|cold|heat|monsoon|imd|હવામાન|વરસાદ|ઠંડી|વાવાઝોડ|માવઠ/i.test(i.title+" "+(i.style||"")+" "+(i.style_tag||""));
       const f=wx?"હવામાન (પ્રેઝન્ટર સિરીઝ)":i.format==="short"?"Short":"એક્સપ્લેનર";
       const why=wx?"હવામાન એ પ્રેઝન્ટરની સિરીઝ છે: પહેલી 10 સેકન્ડમાં પ્રેઝન્ટર અને નકશો, એક લીટીના જવાબ માટે Short":i.format==="short"?"એક દૃશ્ય/એક હકીકત, 60 સેકન્ડથી ઓછી":"કેમ/કેવી રીતે સમજાવવાનું છે, લેખ કરતાં વીડિયો વધુ કામ આવે";
       const fd=el("div","small");fd.append(el("b",null,"ફોર્મેટ નિર્ણય: "+f),document.createTextNode(" — "+why));if(i._lane&&i._lane.lane==="hold")fd.append(" · ⚠ "+i._lane.gu);c.append(fd);}
      c.append(el("div","small",i.why));
      if(window.AIBAR){
        const pk=()=>"You are a senior news editor at a Gujarati digital newsroom. Turn this video idea into a ready production plan for our team.\n\nIdea: "+i.title+"\nStyle: "+(i.style||"")+" ("+(i.style_tag||"")+")\nFormat: "+(i.format==="short"?"YouTube Short, vertical, under 60 seconds":"long video, 3 to 5 minutes")+"\nHook so far: "+(i.hook||"")+"\nBeats so far: "+(i.beats||[]).join("; ")+"\nWhy now: "+(i.why||"")+(i.ref?"\nSimilar video that did well: "+i.ref.title+" ("+i.ref.channel+", "+nfmt(i.ref.views)+" views)":"")+"\n\nGive these sections (title = section name, text = lines starting with '- '):\n1. Titles: 3 YouTube title options, 55 to 85 characters, in the language of the idea, specific and not clickbait.\n2. Hook: the first 3 seconds, spoken and on screen.\n3. Script outline: the beats in order with a rough time for each.\n4. Shoot list: places, people to speak to, and key shots, including b-roll.\n5. Thumbnail: a 3 to 5 word text and the picture to use.\n6. Verify first: what facts must be confirmed before we shoot or publish, and any sensitivity (victims, minors, allegations) to check with the editor.\n\nRules: use only facts given above. Do not invent names, numbers or quotes. Make it our own original version, not a copy of the similar video.";
        c.append(AIBAR.make(pk,"",{key:"idea:"+i.title,plan:true,compact:true,btn:"🎬 Develop this idea",allLabel:"📋 Copy all"}));}
      if(i.ref&&(!window.LANES||!LANES.itemChecks(i.title,[i.ref.title],"").length)){const m=el("div","mini");m.append(thumbImg(i.ref));const t=el("div","small");t.append("Seen on "+i.ref.channel+": ",ytLink(i.ref.title,i.ref.url));m.append(t);c.append(m);}
      g.append(c);});
    root.append(g);
    if(window.LANES){const hb=LANES.hiddenBox(hidI,"આઇડિયા નિયમોથી છુપાવ્યા");if(hb)root.append(hb);}
  }else{
    root.append(head("The numbers","Last "+(ins.window_hours||48)+" hours on Gujarati channels."));
    {
      const rows=(y.channels||[]).filter(c=>c.ok&&c.group==="gujarat"&&c.stats&&c.stats.n>=5).sort((a,b)=>(OWN.test(b.name)?1:0)-(OWN.test(a.name)?1:0)||((b.stats.usual_long||b.stats.usual_short||0)-(a.stats.usual_long||a.stats.usual_short||0)));
      if(!(y.channels||[]).some(c=>OWN.test(c.name)&&c.ok))root.append(el("div","ynote","🏠 BBC News Gujarati હજી ટેબલમાં નથી: ચેનલ ઉમેરાઈ છે પણ ડેટા આવ્યો નથી (પછીના અપડેટમાં આવશે, કે ચેનલ મળી નથી તો youtube_channels.json માં channel_id ઉમેરો)."));
      const hr=h=>{const t=h%12||12;return t+(h<12?"am":"pm");};
      const line=c=>{const t=c.stats;return c.name+" | "+(t.subs?nfmt(t.subs)+" subscribers | ":"")+t.per_day+" uploads/day | "+t.short_share+"% Shorts | usual views: long "+(t.usual_long!=null?nfmt(t.usual_long):"n/a")+", Short "+(t.usual_short!=null?nfmt(t.usual_short):"n/a")+" | hit rate "+t.hit_rate+"% (videos with 2x usual or more, of "+t.sampled+" checked) | avg long video "+(t.avg_long_min||"n/a")+" min | posts mostly around "+t.hours.map(hr).join(", ")+" IST | topics: "+((t.topics||[]).join(", ")||"n/a")+" | best recent: "+(t.best?t.best.title.slice(0,60)+" ("+nfmt(t.best.views)+" views)":"n/a");};
      if(rows.length){
        const sec=el("section","dc");sec.style.marginBottom="14px";
        sec.append(el("h3",null,"How each news channel works"),el("div","small","From each channel's last ~50 uploads. \"Usual\" = the middle (median) views of videos older than 3 days. Hit rate = share of videos with 2x the usual views or more."));
        const wrap=el("div","tbw"),tb=document.createElement("table");tb.className="tbl";
        const th=document.createElement("tr");["Channel","Subs","Uploads/day","Shorts","Usual views (long)","Usual views (Short)","Hit rate","Best hours (IST)","Top topics"].forEach(x=>th.append(Object.assign(document.createElement("th"),{textContent:x})));tb.append(th);
        rows.forEach(c=>{const t=c.stats,tr=document.createElement("tr");[(OWN.test(c.name)?"🏠 ":"")+c.name,t.subs?nfmt(t.subs):"n/a",String(t.per_day),t.short_share+"%",t.usual_long!=null?nfmt(t.usual_long):"n/a",t.usual_short!=null?nfmt(t.usual_short):"n/a",t.hit_rate!=null?t.hit_rate+"%":"n/a",t.hours.map(hr).join(", "),(t.topics||[]).join(", ")||"n/a"].forEach((x,i)=>{const td=document.createElement("td");td.textContent=x;if(i===0)td.style.fontWeight="700";tr.append(td);});tb.append(tr);});
        wrap.append(tb);sec.append(wrap);root.append(sec);
        if(window.AIBAR){
          const days=Math.round(rows.reduce((a,c)=>a+c.stats.days,0)/rows.length);
          const lines=rows.map(line).join("\n");
          const other=[];
          if((ins.topics||[]).length)other.push("Topics by "+(api?"engagement":"views")+" in the last "+(ins.window_hours||48)+" hours: "+ins.topics.map(t=>t.topic+" ("+t.videos+" videos, "+nfmt(t.score)+")").join("; "));
          if((ins.hot||[]).length)other.push("Stories covered by 2 or more channels: "+ins.hot.map(h=>h.title.slice(0,80)+" ["+h.channels.join(", ")+"]").join("; "));
          const f=ins.format||{};if(f.n_short||f.n_long)other.push("Average "+(api?"engagement":"views")+": Shorts "+nfmt(f.avg_short)+" ("+f.n_short+" videos), long "+nfmt(f.avg_long)+" ("+f.n_long+" videos)");
          {const tr=ins.trend;if(tr&&tr.ready){other.push("Change compared with "+tr.gap+" days ago (share of all news videos by topic, and channel habits): "+tr.up.map(t=>"UP "+t.topic+" "+t.then+"% to "+t.now+"%").concat(tr.down.map(t=>"DOWN "+t.topic+" "+t.then+"% to "+t.now+"%"),tr.channels.map(c=>c.name+": "+c.notes.join(", "))).join("; "));}}
          const explain=()=>"You are a senior news editor at a Gujarati digital newsroom. Explain these YouTube numbers to our video team in simple words, then say how WE can use them. Our team are journalists, not data people.\n\nGive these sections (title = section name, text = lines starting with '- '):\n1. What each number means: one plain line each for usual views, hit rate, uploads per day, Shorts share, best hours and subscribers.\n2. What stands out: 4 clear findings from the table, each with the numbers behind it.\n3. What this means for us: how a small Gujarati newsroom can use each finding.\n4. Do this week: 3 specific actions, and for each a small test we can run and what result would tell us we were wrong.\n5. Be careful: the limits of this data (sample size, views are not watch time, etc.).\n\nRules:\n- Use only the numbers below. Do not invent figures.\n- Say 'went with', never 'because'. Do not claim causes.\n- Data informs editors, it does not decide. Our editorial standards come first, so never suggest copying a viral crime or sensational video.\n- Each channel was checked on about "+days+" days of uploads; say if a sample looks small.\n\nChannel numbers:\n"+lines+(other.length?"\n\nOther numbers:\n"+other.join("\n"):"");
          const comp=()=>"You are a senior news editor at a Gujarati digital newsroom. Using ONLY the numbers below, explain how each competitor Gujarati news channel works on YouTube and where we can win.\n\nFor each of the first 8 channels, one section (title = channel name, text = lines starting with '- '): 'How they work:' (volume, format mix, timing), 'Strong at:' , 'Weak or missing:', 'Our opening:' (one specific thing we could do differently).\nThen a last section titled 'Gaps for us' with 3 to 5 lines: formats, topics or posting times that no or few channels use well.\n\nRules:\n- Use only the numbers below. Do not invent figures or facts about the channels.\n- Say 'went with', never 'because'. If a channel has few videos in a format, say the sample is small.\n- Competitor numbers do not always transfer to us (they have TV brands behind them), so suggest tests, not certainties.\n- Never suggest copying a video; suggest our own angle.\n\nChannels (sorted by usual views):\n"+lines;
          const ab=el("div","yai");
          const b1=el("div"),b2=el("div");
          b1.append(AIBAR.make(explain,"AI numbers explained",{key:"yt:explain",plan:true,btn:"🧭 Explain these numbers",allLabel:"Copy all"}));
          b2.append(AIBAR.make(comp,"AI competitor profiles",{key:"yt:comp",plan:true,btn:"🕵 Competitor profiles",allLabel:"Copy all"}));
          ab.append(b1,b2);root.append(ab);}
      }else root.append(el("div","ynote","Channel numbers appear after the next update (they need the YouTube API key to be working)."));
    }
    {
      const tr=ins.trend;
      const sec=el("section","dc");sec.style.marginBottom="14px";
      sec.append(el("h3",null,"📈 This week compared with a week ago"));
      if(!tr||!tr.ready){
        sec.append(el("p","small","The tool now saves a small daily snapshot. The comparison appears after about 5 days of saved history ("+((tr&&tr.days)||0)+" day"+(((tr&&tr.days)||0)===1?"":"s")+" saved so far)."));
      }else{
        sec.append(el("div","small","Compared with "+tr.gap+" days ago ("+tr.since+"). Topic numbers are the share of all news videos found."));
        const ul=document.createElement("ul");
        tr.up.forEach(t=>{const li=document.createElement("li");li.textContent="⬆ "+t.topic+": "+t.then+"% → "+t.now+"% of videos";ul.append(li);});
        tr.down.forEach(t=>{const li=document.createElement("li");li.textContent="⬇ "+t.topic+": "+t.then+"% → "+t.now+"% of videos";ul.append(li);});
        tr.channels.forEach(c=>{const li=document.createElement("li");li.textContent=c.name+": "+c.notes.join("; ");ul.append(li);});
        if(!ul.children.length)ul.append(Object.assign(document.createElement("li"),{textContent:"No big change this week."}));
        sec.append(ul);
      }
      root.append(sec);
    }
    const g=el("div","dgrid");
    const by={};(y.videos||[]).concat(y.shorts||[]).filter(v=>Date.now()-new Date(v.published).getTime()<=(ins.window_hours||48)*3600000).forEach(v=>{const b=by[v.channel]||(by[v.channel]={n:0,views:0});b.n++;b.views+=v.views||0;});
    const ch=Object.entries(by).sort((a,b)=>b[1].views-a[1].views).slice(0,10);
    const c1=el("section","dc");c1.append(el("h3",null,"Which channels are getting views"),el("div","small","Total views of videos posted in this period."));
    if(ch.length)c1.append(hbars(ch.map(([n,b])=>[n,b.views,nfmt(b.views)+" · "+b.n+" videos"]),"#e5262b"));else c1.append(el("p","small","No data yet."));
    g.append(c1);
    const c2=el("section","dc");c2.append(el("h3",null,"What viewers are watching"),el("div","small","Topics by total "+(api?"engagement":"views")+"."));
    if((ins.topics||[]).length){c2.append(hbars(ins.topics.map(t=>[t.topic,t.score,nfmt(t.score)+" · "+t.videos+" video"+(t.videos>1?"s":"")]),"#1c7ed6"));
      const ul=el("ul");ins.topics.slice(0,4).forEach(t=>{const li=el("li");li.append(el("b",null,t.topic+": "),ytLink(t.example.title,t.example.url),el("span","small"," · "+t.example.channel));ul.append(li);});c2.append(ul);}
    else c2.append(el("p","small","Not enough videos to find a pattern yet."));
    g.append(c2);
    if((ins.hot||[]).length){const c=el("section","dc");c.append(el("h3",null,"Everyone is covering this"),el("div","small","Same story on two or more channels. Find a new angle, not a copy."));
      const ul=el("ul");ins.hot.forEach(h=>{const li=el("li");li.append(ytLink(h.title,h.url),el("div","small",h.channels.join(", ")+" · "+nfmt(h.views)+" views"));ul.append(li);});c.append(ul);g.append(c);}
    const f=ins.format||{};
    if(f.n_short||f.n_long){const c=el("section","dc");c.append(el("h3",null,"Format and timing"));const ul=el("ul");
      if(f.avg_short!=null&&f.avg_long!=null){const li=el("li");li.textContent="Average "+(api?"engagement":"views")+": Shorts "+nfmt(f.avg_short)+" ("+f.n_short+" videos) vs long videos "+nfmt(f.avg_long)+" ("+f.n_long+").";ul.append(li);}
      if((f.best_hours||[]).length){const li=el("li");li.textContent="Most top videos were published around "+f.best_hours.map(h=>{const t=h%12||12;return t+(h<12?" am":" pm");}).join(", ")+" IST.";ul.append(li);}
      c.append(ul);g.append(c);}
    if((ins.priority||[]).length){const c=el("section","dc");c.append(el("h3",null,"Priority topics on YouTube"));const ul=el("ul");
      ins.priority.forEach(p=>{const li=el("li");li.append(el("b",null,"★ "+p.topic+" "));
        if(p.videos){li.append(el("span","small","· "+p.videos+" video"+(p.videos>1?"s":"")+" · "+nfmt(p.views)+" views"));li.append(el("br"),ytLink(p.best.title,p.best.url),el("span","small"," · "+p.best.channel));}
        else li.append(el("span","small","· no video yet. Open for us."));ul.append(li);});c.append(ul);g.append(c);}
    root.append(g);
    root.append(channelStatus(y));
  }
  $("page").append(root);
}
function channelStatus(y){
  const box=el("div","chst");
  (y.channels||[]).forEach(c=>{const s=el("span",c.ok?"":"bad",c.ok?c.name+" ("+c.count+")":c.name+": "+c.error);box.append(s);});
  return box;
}

/* ---- explainer idea bar under a news story ---- */
const baseStory=window.story;
window.story=function(r,cfg,extra){
  const a=baseStory(r,cfg,extra);
  try{
    const y=state.data&&state.data.youtube,m=(y&&y.news_ideas)||[];
    const idea=m.find(x=>x.title===r.c.title);
    if(idea){const bar=el("div","idea-bar");bar.append(el("b",null,"🎬 Video idea · "+(idea.style||"Explainer")+": "),idea.text);if(idea.hook)bar.append(el("span","small","“"+idea.hook+"”"));bar.append(labels(idea.labels),el("span","small",idea.why));a.append(bar);}
  }catch(e){}
  return a;
};

/* ---- capsule stories: why it matters, what to watch, explainer idea ---- */
const baseCap=window.capStory;
window.capStory=function(st,n,lead,color){
  const a=baseCap(st,n,lead,color);
  try{
    if(st.why||st.watch){const b=el("div","idea-bar");if(st.why){b.append(el("b",null,"Why it matters: "),st.why);}if(st.watch){const w=el("span","small");w.append(el("b",null,"Watch next: "),st.watch);b.append(w);}a.append(b);}
    if(st.idea){const b=el("div","idea-bar");b.append(el("b",null,"🎬 Video idea"+(st.idea.style?" · "+st.idea.style:"")+": "),st.idea.text);b.append(labels(st.idea.labels),el("span","small",st.idea.why));a.append(b);}
  }catch(e){}
  return a;
};

/* ---- the explainer panel stays closed once you close it ---- */
const basePanel=window.explainerPanel;
window.explainerPanel=function(e){
  const box=basePanel(e),key="gn.expl."+e.topic;
  let saved=null;try{saved=localStorage.getItem(key);}catch(x){}
  box.open=saved!=="0";
  setTimeout(()=>box.addEventListener("toggle",()=>{try{localStorage.setItem(key,box.open?"1":"0");}catch(x){}}),0);
  return box;
};

const nav=document.querySelector("nav.views"),btn=document.createElement("button");
btn.className="view";btn.setAttribute("role","tab");btn.id="v-youtube";btn.setAttribute("aria-selected","false");btn.textContent="YouTube";
const allBtn=document.getElementById("v-all");nav.insertBefore(btn,allBtn);
viewBtns.youtube=btn;btn.onclick=()=>{state.view="youtube";render();};
const baseRender=window.render;
window.render=function(){
  document.body.classList.toggle("yt-on",state.view==="youtube");
  baseRender();
  const d=state.data;
  if(state.view!=="youtube"||!d)return;
  ["secs","controls","windows","mins","ages","types","themes","regions","cities","langs","allage","rsec","prio","boostrow","geos","sportsrow","qrow"].forEach(i=>{const e=$(i);if(e)e.hidden=true;});
  $("src").hidden=true;$("page").innerHTML="";setNote("");$("count").textContent="";setMsg("");
  $("app").style.setProperty("--sec","#c4302b");
  renderYouTube(d);
};
})();
