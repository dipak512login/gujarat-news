/* Discover tab: story picks ranked for Google Discover, an AI headline helper, and an audit of our own articles. */
(function(){
const css=`
.dsc a{color:inherit;text-decoration:none}
.dsc-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}
.dsc-tabs button{font:inherit;font-size:15px;font-weight:600;padding:7px 16px;border:1px solid var(--line);border-radius:999px;background:var(--panel);cursor:pointer;color:var(--ink)}
.dsc-tabs button[aria-pressed="true"]{background:#1a73e8;color:#fff;border-color:#1a73e8}
.dsc h2{margin:4px 0 2px;font-family:var(--serif);font-size:23px}
.dsc-sub{color:var(--muted);font-size:14.5px;margin:0 0 14px}
.dsc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:14px}
.dsc-card{background:var(--panel);border:1px solid var(--line);border-left:6px solid var(--dc,#888);border-radius:14px;padding:13px 16px 14px}
.dsc-top{display:flex;align-items:center;gap:12px}
.dsc-ring{flex:none;width:54px;height:54px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:17px;color:var(--dc,#888);background:conic-gradient(var(--dc,#888) calc(var(--p)*1%),color-mix(in srgb,var(--ink) 10%,transparent) 0)}
.dsc-ring span{background:var(--panel);width:42px;height:42px;border-radius:50%;display:flex;align-items:center;justify-content:center}
.dsc-cl{margin:8px 0 4px}.dsc-clr{display:flex;gap:7px;align-items:flex-start;font-size:14px;margin:2px 0}.dsc-clr.y>span:first-child{color:#2f9e44;font-weight:800}.dsc-clr.n>span:first-child{color:#c92a2a;font-weight:800}.dsc-clr.q>span:first-child{color:#868e96;font-weight:800}.dsc-fix{font-size:14px;background:#fff4e5;border-radius:8px;padding:5px 9px;margin:6px 0}.dsc-lanebox{flex:none;min-width:54px;text-align:center}.dsc-card h3{margin:0;font-family:var(--serif);font-size:18px;line-height:1.3}
.dsc-card h3 a:hover{text-decoration:underline}
.dsc-meta{color:var(--muted);font-size:13.5px;margin-top:2px}
.dsc-why{display:flex;flex-wrap:wrap;gap:5px;margin:9px 0 6px}
.dsc-why span{font-size:12.5px;border:1px solid var(--line);border-radius:999px;padding:1px 9px;color:var(--muted)}
.dsc-do{font-size:14.5px;margin:6px 0 0}.dsc-do b{color:var(--ink)}
.dsc-box{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin-bottom:14px}
.dsc-in{width:100%;box-sizing:border-box;font:inherit;font-size:18px;padding:10px 12px;border:1.5px solid var(--line);border-radius:10px;background:var(--bg,#fff);color:var(--ink);resize:vertical;min-height:70px}
.dsc-meter{display:flex;align-items:center;gap:12px;margin:12px 0 8px}
.dsc-meter .bar{flex:1;height:12px;background:color-mix(in srgb,var(--ink) 10%,transparent);border-radius:6px;overflow:hidden}
.dsc-meter .bar i{display:block;height:100%;border-radius:6px;transition:width .2s}
.dsc-meter b{font-size:26px;min-width:60px}
.dsc-ck{list-style:none;margin:6px 0 0;padding:0}
.dsc-ck li{padding:6px 0;border-bottom:1px solid var(--line);font-size:15px;display:grid;grid-template-columns:24px 1fr;gap:6px}
.dsc-ck li:last-child{border:0}
.dsc-ck .no{color:#c4302b}.dsc-ck .yes{color:#2f9e44}.dsc-ck .small{grid-column:2}
.dsc-tpl{margin:6px 0 0;padding-left:20px;font-size:15.5px}.dsc-tpl li{margin:4px 0}
.dsc-rules summary{cursor:pointer;font-weight:700}
.dsc-rules ul{margin:8px 0 0;padding-left:20px;font-size:14.5px}
.dsc-art{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:12px 16px;margin-bottom:10px}
.dsc-art summary{cursor:pointer;display:flex;align-items:center;gap:12px;list-style:none}
.dsc-art summary::-webkit-details-marker{display:none}
.dsc-note{background:var(--panel);border:1px solid var(--line);border-left:5px solid var(--gold);border-radius:8px;padding:10px 14px;margin:0 0 14px;font-size:14.5px;color:var(--muted)}
.dsc-note b{color:var(--ink)}
.dsc code{background:color-mix(in srgb,var(--ink) 8%,transparent);padding:1px 5px;border-radius:4px;font-size:13px}
.hv-go{font:inherit;font-weight:700;font-size:15px;border:0;border-radius:999px;padding:9px 20px;background:#1a73e8;color:#fff;cursor:pointer;margin:8px 0}.hv-go:disabled{opacity:.6;cursor:wait}
.hv-go2{font:inherit;font-weight:700;font-size:14px;border:0;border-radius:999px;padding:7px 16px;background:#7048e8;color:#fff;cursor:pointer;margin-top:8px}
.hv-dna{border:1px solid var(--line);border-radius:12px;padding:10px 14px;margin:10px 0;background:var(--panel)}.hv-dna summary{cursor:pointer;font-weight:700}
.hv-f{display:block;margin:8px 0}.hv-f b{display:block;font-size:13.5px;color:var(--muted)}.hv-f textarea{width:100%;font:inherit;font-size:15px;color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:6px 9px;resize:vertical}
.hv-g{margin:16px 0 6px;font-size:15px;color:var(--muted)}
.hv-c{border:1px solid var(--line);border-left:5px solid #1a73e8;border-radius:12px;padding:10px 14px;margin:0 0 10px;background:var(--panel)}.hv-c.top{border-left-color:#f08c00;background:color-mix(in srgb,#f08c00 7%,var(--panel))}
.hv-h{font-family:var(--serif);font-size:19px;line-height:1.35;font-weight:700;color:var(--ink)}.hv-m{font-size:13px;color:var(--muted);margin:2px 0}.hv-w{font-size:14.5px;margin:3px 0;color:var(--ink)}
.hv-chips{display:flex;flex-wrap:wrap;gap:5px;margin:4px 0}.hv-chip{font-size:12.5px;border:1px solid var(--line);border-radius:999px;padding:0 9px;color:var(--muted)}.hv-chip.on{background:#e7f6ec;color:#1e7a3c;border-color:#b6e0c3}
.hv-row{display:flex;gap:8px;margin-top:6px;flex-wrap:wrap}.hv-row button,.hv-c>button{font:inherit;font-size:13.5px;font-weight:700;border:1px solid var(--line);border-radius:999px;padding:4px 12px;background:var(--panel);color:var(--ink);cursor:pointer}
.hv-edit{width:100%;font:inherit;font-size:16px;margin-top:8px;padding:7px 10px;border:1px solid var(--line);border-radius:8px;color:var(--ink);background:var(--bg)}
.hv-c .aiflag{font-size:13px;font-weight:700;color:#c92a2a;background:#fff0f0;border-radius:8px;padding:4px 9px;margin-top:5px}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
let dData=null,dLoading=false,dErr="",dTab="picks",dText="";
const KIND={human:"Human story",explain:"Explainer",life:"Everyday interest",news:"News"};
const col=s=>s>=60?"#2f9e44":s>=40?"#f08c00":"#c4302b";
function vlen(s){try{return [...new Intl.Segmenter("gu",{granularity:"grapheme"}).segment(s)].length;}catch(e){return [...s.replace(/\p{M}/gu,"")].length;}}
const LCOL={push:"#2f9e44",consider:"#1971c2",hold:"#e8590c"};
function lanePicks(list){                      /* plain rules, no scores: Never-show picks are hidden, the rest are sorted Push, Consider, Hold */
  if(!window.LANES)return {keep:list,hidden:[]};
  const keep=[],hidden=[];
  list=LANES.mergePicks(list);
  list.forEach(x=>{const L=LANES.classify({title:x.title,text:"",section:x.section,cities:[],sources:[x.source]});x.lane=L;(L.lane==="never"?hidden:keep).push({x:x,i:keep.length+hidden.length});});
  const k=keep.sort((a,b)=>LANES.RANK[a.x.lane.lane]-LANES.RANK[b.x.lane.lane]||((a.x.lane.low?1:0)-(b.x.lane.low?1:0))||(b.x.outlets-a.x.outlets)||(a.i-b.i)).map(o=>o.x);
  return {keep:k,hidden:hidden.map(o=>({title:o.x.title,lane:o.x.lane}))};
}
let dQueue="write";
const CLICKY=/you won'?t believe|shocking|stunning|what happened next|will shock you|ચોંકાવનારું|ચોંકી જશો|વિશ્વાસ નહીં કરો|જાણીને ચોંકી|જુઓ શું થયું/i;
const dchk=()=>{try{return JSON.parse(localStorage.getItem("gn.dchk")||"{}");}catch(e){return {};}};
function setChk(t,k,v){const o=dchk();o[t]=o[t]||{};o[t][k]=v;try{localStorage.setItem("gn.dchk",JSON.stringify(o));}catch(e){}}
function winLeft(iso){const h=(Date.now()-new Date(iso).getTime())/3600000;return isFinite(h)?48-h:null;}
/* plain checklist, no score: some checks are done by the code (marked આપમેળે), two need the editor's tick */
function checklist(x){
  const wrap=el("div","dsc-cl"),saved=(dchk()[x.title])||{},fix=[];
  const row=(ok,txt,auto)=>{const r=el("div","dsc-clr "+(ok===true?"y":ok===false?"n":"q"));r.append(el("span",null,ok===true?"✓":ok===false?"✗":"?"),el("span",null,txt+(auto?" (આપમેળે)":"")));wrap.append(r);};
  const nm=LANES.hasName(x.title);row(nm,"હેડલાઇનમાં નામ/સ્થળ છે",true);if(!nm)fix.push("હેડલાઇનમાં મુખ્ય વ્યક્તિ કે સ્થળનું નામ ઉમેરો");
  const cons=x.lane&&x.lane.lane==="push"?true:x.lane&&x.lane.lane==="consider"?null:false;row(cons,"ગુજરાત પર અસર",true);if(cons!==true)fix.push("'ગુજરાતમાં શું બદલાય છે' એક લીટીમાં લખો");
  const cl=!CLICKY.test(x.title);row(cl,"હેડલાઇન વચન કરતાં વધુ નથી કહેતી",true);if(!cl)fix.push("ચોંકાવનારા શબ્દો કાઢો; લેખ જે સાબિત કરે તે જ લખો");
  const wl=winLeft(x.published);if(wl!=null){row(wl>6?true:wl>0?null:false,"Discover વિન્ડો ખુલ્લી"+(wl>0?" (લગભગ "+Math.round(wl)+" કલાક બાકી)":" (પૂરી)"),true);if(wl<=6)fix.push("વિન્ડો પૂરી થવા આવી: હમણાં જ પ્રકાશિત કરો");}
  [["orig","મૌલિક વિગત છે (અમારો પોતાનો અવાજ/દસ્તાવેજ/ડેટા)","અમારી પોતાની એક વિગત ઉમેરો: અવાજ, દસ્તાવેજ કે આંકડા"],["img","મોટી સાચી તસવીર (1200px+, સાચી વ્યક્તિ/સ્થળ, ઓછું લખાણ, હક સાફ)","સાચી ઘટનાની 1200px+ તસવીર લો, લોગો/સ્ક્રીનશૉટ નહીં"]].forEach(([k,t,f])=>{
    const l=el("label","dsc-clr "+(saved[k]?"y":"q")),cb=document.createElement("input");cb.type="checkbox";cb.checked=!!saved[k];
    cb.onchange=()=>{setChk(x.title,k,cb.checked);l.className="dsc-clr "+(cb.checked?"y":"q");};
    l.append(cb,el("span",null,t+" (તમે ટિક કરો)"));wrap.append(l);if(!saved[k])fix.push(f);
  });
  if(fix.length){const f=el("div","dsc-fix");f.append(el("b",null,"મુખ્ય સુધારા: "),document.createTextNode(fix.slice(0,2).join(" · ")));wrap.append(f);}
  return wrap;
}
function skipBox(x,kind,after){
  const d=el("div","md-dec"),mk=(cls,t,fn)=>{const b=el("button","md-b "+cls,t);b.type="button";b.onclick=fn;return b;};
  const prev=DEC.last(x.title,"discover");
  if(prev){d.append(el("div","md-state "+(prev.act==="made"?"":"s"),(prev.act==="made"?"✍ બનાવીશું":prev.act==="refresh_ready"?"♻ તાજું કરવા યોગ્ય":"⏭ સ્કિપ: "+(prev.reasonText||""))+" · "+(prev.who||"?")+" · "+DEC.istTime(prev.t)));
    d.append(mk("u","↩ પાછું લો",()=>{DEC.log({kind:"discover",act:"undo",title:x.title});after();}));return d;}
  const why=document.createElement("select");const o0=document.createElement("option");o0.value="";o0.textContent="સ્કિપ માટે કારણ";why.append(o0);
  DEC.SKIP_REASONS.forEach(r=>{const o=document.createElement("option");o.value=r[0];o.textContent=r[1];why.append(o);});
  const hint=el("div","md-hint");
  const need=()=>{if(!DEC.who()){hint.textContent="પહેલાં Today's stories ટૅબમાં 'સંપાદક' માં તમારું નામ લખો.";return false;}return true;};
  d.append(mk("a","✍ બનાવીશું",()=>{hint.textContent="";if(!need())return;DEC.log({kind:"discover",act:"made",title:x.title,lane:x.lane?x.lane.lane:"",link:x.link||x.url||"",queue:kind});after();}),
    mk("s","⏭ સ્કિપ",()=>{hint.textContent="";if(!need())return;if(!why.value){hint.textContent="કારણ પસંદ કરો.";return;}DEC.log({kind:"discover",act:"skip",title:x.title,lane:x.lane?x.lane.lane:"",reason:why.value,reasonText:DEC.reasonText(why.value),queue:kind});after();}),why,hint);
  return d;
}
/* queues 2 and 3 use our own latest articles (from the Site audit feed) */
function renderOwn(root,q){
  const a=dData.audit||{},all=(a.articles||[]).filter(x=>!x.error);
  if(!a.configured||!all.length){root.append(el("div","dsc-note","અમારા પોતાના લેખો Site audit ના ફીડમાંથી આવે છે. હજી ફીડ જોડાયેલું નથી કે લેખ મળ્યા નથી."));return;}
  const age=x=>x.published?(Date.now()-new Date(x.published).getTime())/3600000:null;
  const hasDates=all.some(x=>x.published);
  const list=all.filter(x=>q==="old"?(age(x)!=null&&age(x)>=48):(age(x)==null||age(x)<48));
  root.append(el("p","dsc-sub",q==="old"?"જૂની સ્ટોરી ફરી ત્યારે જ, જ્યારે સાચી નવી માહિતી ઉમેરાઈ હોય. ફક્ત તારીખ બદલવી ચાલશે નહીં.":"હમણાં લાઇવ કે આયોજિત લેખો: પ્રકાશન પહેલાં/પછી સુધારવા જેવી બાબતો."));
  if(!hasDates)root.append(el("div","dsc-note",q==="old"?"ફીડમાં લેખની તારીખ હજી મળતી નથી (આગલા અપડેટ પછી મળશે), તેથી કયા લેખ જૂના છે તે હમણાં કહી શકાતું નથી.":"લેખની તારીખ ફીડમાં મળતી નથી, તેથી બધા લેખ અહીં બતાવ્યા છે."));
  if(!list.length){root.append(el("div","dsc-note","આ કતારમાં હાલ કોઈ લેખ નથી."));return;}
  list.forEach(x=>{
    const c=el("article","dsc-card");c.style.setProperty("--dc","#1971c2");
    const h=el("h3"),ln=el("a",null,x.title||x.url);ln.href=x.url;ln.target="_blank";ln.rel="noopener noreferrer";h.append(ln);
    c.append(h,el("div","dsc-meta",(age(x)!=null?Math.round(age(x))+" કલાક પહેલાં પ્રકાશિત · ":"")+(x.total?x.passed+"/"+x.total+" ટેકનિકલ ચકાસણી પાસ":"")));
    const fails=(x.checks||[]).filter(k=>!k.ok&&k.fix).slice(0,2);
    if(fails.length){const f=el("div","dsc-fix");f.append(el("b",null,"મુખ્ય સુધારા: "),document.createTextNode(fails.map(k=>k.fix).join(" · ")));c.append(f);}
    const cl=checklist(Object.assign({},x,{lane:{lane:"consider"},published:x.published||null}));c.append(cl);
    if(q==="old"){
      const inp=document.createElement("input");inp.type="text";inp.className="dsc-in";inp.style.fontSize="15px";inp.placeholder="નવું શું ઉમેર્યું? (નવી હકીકત/આંકડા/અવાજ, ઓછામાં ઓછા 20 અક્ષર)";
      const hint=el("div","md-hint"),b=el("button","md-b a","♻ તાજું કરવા યોગ્ય");b.type="button";
      b.onclick=()=>{hint.textContent="";if(!DEC.who()){hint.textContent="પહેલાં Today's stories ટૅબમાં સંપાદક નામ લખો.";return;}
        const t=inp.value.trim();if(t.length<20||/^(ફક્ત )?(તારીખ|date)/i.test(t)){hint.textContent="સાચી નવી માહિતી લખો. ફક્ત તારીખ બદલવી ચાલશે નહીં.";return;}
        DEC.log({kind:"discover",act:"refresh_ready",title:x.title,link:x.url,queue:"old",extra:t});hint.textContent="✓ નોંધ્યું";};
      c.append(inp,b,hint);
    }else c.append(skipBox({title:x.title,url:x.url,lane:{lane:"consider"}},"opt",()=>render()));
    root.append(c);
  });
}
function renderPicks(root){
  root.append(el("h2",null,"Discover Picks"),el("p","dsc-sub","ત્રણ કતાર, કોઈ સ્કોર નથી. ✍ નવું લખો = આજની સ્ટોરી જે Discover માટે લખી શકાય. 🛠 સુધારો = અમારા ચાલુ/આયોજિત લેખ. ♻ જૂનું તાજું કરો = જૂના લેખમાં સાચી નવી માહિતી."));
  const qs=el("div","dsc-tabs");
  [["write","✍ નવું લખો"],["opt","🛠 ચાલુ/આયોજિત સુધારો"],["old","♻ જૂનું તાજું કરો"]].forEach(([k,t])=>{const b=el("button",null,t);b.type="button";b.setAttribute("aria-pressed",String(dQueue===k));b.onclick=()=>{dQueue=k;render();};qs.append(b);});
  root.append(qs);
  if(dQueue!=="write"){renderOwn(root,dQueue);return;}
  renderWrite(root);
}
function renderWrite(root){
  const lp=lanePicks(dData.picks||[]),p=lp.keep;
  if(!p.length){root.append(el("div","dsc-note","No picks yet. They appear after the next update."));if(window.LANES){const hb0=LANES.hiddenBox(lp.hidden,"સ્ટોરી નિયમોથી છુપાવી");if(hb0)root.append(hb0);}return;}
  if(window.AIBAR){
    const cand=p.slice(0,18);
    const pk=()=>"You are a senior news editor at a Gujarati digital newsroom. Below are today's candidate stories (from many outlets) for Google Discover. Choose the 8 best for OUR audience in Gujarat and write what we should do with each.\n\nOur readers: city traders and investors (gold and silver rates, markets, tax, budget), farmers (weather, માવઠું, crop and APMC prices, schemes), the Gujarati diaspora (visa, immigration), students and job seekers (exams, recruitment), and families (health, prices, fact-checks). Prefer stories that serve one of these groups.\n\nWhat Discover rewards: a human angle, a clear answer or explainer, everyday interest, local relevance, a strong original image. Grim crime, routine politics and press-note stories do poorly.\n\nFor each of your 8 picks, in order of strength, give: title = the original headline exactly as listed; text = three lines starting with '- ': 'Why:' (one line), 'Our headline:' (35 to 85 characters, same language as the original), 'Image:' (what photo to use or shoot).\n\nRules: use only facts in the listed headline. Do not invent details. If a story needs checking before we run it, say so in Why.\n\nCandidates (lane = our plain rule: PUSH, CONSIDER or HOLD; outlets = how many covered it). Prefer PUSH, and say in Why if you pick a HOLD story:\n"+cand.map((x,i)=>(i+1)+". "+x.title.slice(0,120)+" ["+(KIND[x.kind]||x.kind)+", "+x.outlets+" outlet"+(x.outlets>1?"s":"")+(x.lane?", lane "+x.lane.lane.toUpperCase():"")+"]").join("\n");
    const bx=el("div","dsc-box");bx.append(AIBAR.make(pk,"AI picks",{key:"picks",plan:true,allLabel:"Copy all picks",btn:"⭐ Pick for me"}));root.append(bx);
  }
  const g=el("div","dsc-grid");
  p.forEach(x=>{
    const c=el("article","dsc-card");c.style.setProperty("--dc",x.lane?LCOL[x.lane.lane]:col(x.score));
    const top=el("div","dsc-top"),ring=el("div",x.lane?"dsc-lanebox":"dsc-ring");if(x.lane)ring.append(LANES.chip(x.lane));else{ring.style.setProperty("--p",x.score);ring.append(el("span",null,String(x.score)));}
    const h=el("h3");const a=el("a",null,x.title);a.href=x.link;a.target="_blank";a.rel="noopener noreferrer";h.append(a);
    const w=el("div");w.append(h,el("div","dsc-meta",KIND[x.kind]+" · "+x.outlets+" outlet"+(x.outlets>1?"s":"")+" · "+ago(x.published)));
    top.append(ring,w);c.append(top);
    if(x.lane)c.append(LANES.whyLine(x.lane));
    const why=el("div","dsc-why");(x.priority||[]).forEach(q=>why.append(el("span",null,"★ "+q)));x.why.forEach(q=>why.append(el("span",null,q)));c.append(why);
    c.append(checklist(x));c.append(skipBox(x,"write",()=>render()));
    g.append(c);});
  root.append(g);
  if(window.LANES){const hb=LANES.hiddenBox(lp.hidden,"સ્ટોરી નિયમોથી છુપાવી");if(hb)root.append(hb);}
}
/* ---- Headline helper v2: first the story's DNA, then headlines written from the DNA, then checked in code ---- */
const DNA_FIELDS=[["Entities","મુખ્ય નામ"],["News","સમાચાર શું છે"],["Tension","ટેન્શન / સવાલ"],["Consequence","વાચક માટે અસર"],["Search words","લોકો શું સર્ચ કરે"],["Only we have","ફક્ત આપણી પાસે"],["Must not claim","શું ન લખવું"]];
const JOBS=[["TOP","🏆 ટૉપ 3"],["Discover","Discover માટે"],["Search","Search માટે"],["Homepage","હોમપેજ / BBC"],["Social","Social / WhatsApp"]];
const SPOKEN_EXAMPLES="Style anchors (about the STYLE only, never reuse their facts): "+
 "'ભાજપના પૂર્વ મંત્રી જવાહર ચાવડાએ અખિલેશ યાદવને જૂનાગઢ કેમ બોલાવ્યા?' (both names, one honest open question); "+
 "'જૂનાગઢમાં આહીર સંમેલન: ચાવડાના આમંત્રણમાં અખિલેશ યાદવ, પણ સ્થાનિક ભાજપ નેતાઓનાં નામ નથી' (specific detail plus tension, only if the text says it); "+
 "'25 ડિસેમ્બરે જૂનાગઢમાં આહીર સંમેલન, જવાહર ચાવડા સાથે અખિલેશ યાદવ હાજર રહેશે' (straight: date, place, names).";
function noTension(s){s=String(s||"").trim();return !s||/^(નથી|કોઈ નથી|none|n\/a|no)\s*[.।]?$/i.test(s);}
function headStem(w){return w.length<=3?w:w.slice(0,Math.max(3,w.length-2));}
function inText(name,text){const t=ndigits(text||"");return String(name||"").split(/\s+/).filter(w=>w.length>=2).some(w=>t.indexOf(headStem(ndigits(w)))>=0);}
function ndigits(s){return String(s||"").replace(/[૦-૯]/g,c=>String("૦૧૨૩૪૫૬૭૮૯".indexOf(c)));}
function wordCount(s){return (String(s||"").trim().match(/\S+/g)||[]).length;}
const DNA_DEFS="1. Entities: 2 to 4 named people, parties, organisations or places that readers recognise or search for, comma separated.\n"+
  "2. News: what happened or will happen, with the date and place, in one sentence.\n"+
  "3. Tension: the conflict, surprise, contradiction or open question inside the story that would make a reader stop, in one sentence. If the story has no real tension, write exactly: નથી\n"+
  "4. Consequence: why a Gujarati reader should care, one sentence.\n"+
  "5. Search words: 4 to 6 words or short phrases people would actually type in Gujarati (add the common English spelling for names), comma separated.\n"+
  "6. Only we have: the one quote, document or ground detail that makes this story different from other outlets' versions, or: નથી\n"+
  "7. Must not claim: 1 to 3 things the story does NOT prove, which a careless headline might claim (for example: names missing from an invitation card do not prove those leaders are absent from the event).";
const HOW_TO="1. Privately draft 15 headlines with different techniques, then keep only the strongest. Never output a plain summary of the topic.\n"+
  "3. Name first. The main person or place must appear early, so the reader knows who and what from the headline alone. Never start with 'આ', 'એ', 'તે' or an unnamed 'નેતા' or 'મંત્રી'.\n"+
  "4. Close the 'who' and 'what'. Open only a 'why', 'how' or 'what next', and only if the story text really answers it. Never hold back the key fact. A question headline must be answerable from the text.\n"+
  "5. Use the technique that fits the DNA: contrast (A says, but the facts or B say otherwise); the telling detail (one specific number, date, name or quote from the text); stakes for the reader (who is affected, what changes, from when); the honest open question; or a plain strong fact with an active verb.\n"+
  "6. Everyday spoken Gujarati, not translated English or heavy formal words. One idea. A strong active verb. No ALL CAPS, no '!!', no ending '…', no 'જાણો', 'ચોંકાવનારું', 'You won't believe'.\n"+
  "7. Names, numbers and dates only from the text. Never a stronger verb than the facts allow. Allegations need attribution (… નો આરોપ, પોલીસ મુજબ). Mention caste, community or religion only if editorially relevant. Never break the DNA 'Must not claim' list.\n"+
  "8. Aim for about 45 to 80 characters. Clear beats short.";
const HEAD_OUT="3 TOP headlines (ranked, best first), then up to 8 alternatives, 11 items at most. For each: title = the headline only (no number, no label); text = exactly three lines, each starting with '- ':\n"+
  "- જોબ: one of TOP, Discover, Search, Homepage, Social\n- કેમ સારી: one short Gujarati line on why it works and which fact or tension it keeps\n- ટેક્નિક: contrast, detail, stakes, question or fact\n"+
  "Order: 3 TOP, then 2 Discover (a stranger scrolling past: name plus event plus tension or consequence), 2 Search (the words people type come first, clear), 2 Homepage (shortest, plain and authoritative, a question only if truly open), 2 Social (spoken Gujarati, one human detail, still accurate).";
const DESK_ROLE="You are a senior sub-editor at a Gujarati digital newsroom. You write the headlines for BBC News Gujarati that win on Google Discover and WhatsApp: accurate, clear and never clickbait, yet headlines a reader actually stops for. The human editors on this desk are very good, so a safe one-line summary of the topic is not enough. Write headlines the desk would be proud to publish.\n\n";
/* one request does both jobs: first the story DNA, then the headlines (faster and one point of failure instead of two) */
function comboPrompt(src){
  return DESK_ROLE+"STORY TEXT:\n"+src+"\n\nDo two parts inside ONE answer, as one JSON list.\n\nPART 1, STORY DNA (the first 7 items). Use ONLY what the text says; invent nothing. Write the values in Gujarati (names as in the story). title = the field name exactly as written, text = the value:\n"+DNA_DEFS+
  "\n\nPART 2, HEADLINES (the items after the 7 DNA items). Use your DNA. Rules:\n2. If your Tension is નથી, say so in the first TOP item's why line and write straight, specific headlines; never invent conflict or drama. Otherwise keep the tension: at least the first two TOP headlines must carry it, using the story's own facts: name both sides of a conflict, or the surprising contradiction, or the open question that the story answers.\n"+HOW_TO+"\n\n"+SPOKEN_EXAMPLES+"\n\nPART 2 OUTPUT: "+HEAD_OUT;
}
function dnaPrompt(src){
  return "You are a senior news editor at a Gujarati digital newsroom. Read the story below and write its 'story DNA' BEFORE any headline is written. Use ONLY what the text says. Do not invent names, numbers, quotes or facts. Write the values in Gujarati (names exactly as in the story; keep English names in English if the story is in English).\n\nReturn one item per field. title = the field name exactly as written below; text = the value.\n"+DNA_DEFS+"\n\nSTORY:\n"+src;
}
function headPrompt(src,dna){
  const d=DNA_FIELDS.map(([k])=>k+": "+(dna[k]||"")).join("\n"),noT=noTension(dna.Tension);
  return DESK_ROLE+"STORY DNA (checked by the editor):\n"+d+"\n\nSTORY TEXT:\n"+src+"\n\nHOW TO WRITE:\n"+
  (noT?"2. This story has no clear tension. Say so in the first TOP item's why line, and write straight, specific, useful headlines. Do NOT invent conflict or drama.\n":"2. Keep the tension. At least the first two TOP headlines must carry the Tension above using the story's own facts: name both sides of a conflict, or the surprising contradiction, or the open question that the story answers.\n")+
  HOW_TO+"\n\n"+SPOKEN_EXAMPLES+"\n\nOUTPUT: "+HEAD_OUT;
}
function readDna(items){const d={};items.forEach(it=>{const t=String(it.title||"").trim().toLowerCase();const f=DNA_FIELDS.find(x=>t.indexOf(x[0].toLowerCase())===0);if(f)d[f[0]]=String(it.text||"").replace(/^\s*-\s*/,"").trim();});return d;}
function parseHeads(items){
  return items.map(it=>{const line=k=>{const m=new RegExp("-\\s*"+k+"\\s*:\\s*(.+)").exec(it.text||"");return m?m[1].trim():"";};
    let job=line("જોબ").replace(/[^A-Za-z]/g,""),why=line("કેમ સારી")||it.why||"",tech=line("ટેક્નિક");
    const j=JOBS.find(x=>x[0].toLowerCase()===job.toLowerCase());
    return {h:String(it.title||"").replace(/^\s*[-\d.)\s]+/,"").replace(/^["“]|["”]$/g,"").trim(),job:j?j[0]:"Other",why,tech};
  }).filter(x=>x.h);
}
function headFlags(h,src,dna){
  const f=(window.AIBAR&&AIBAR.check?AIBAR.check(h,src):[]).slice();
  const ents=String(dna.Entities||"").split(/[,،;]/).map(s=>s.trim()).filter(Boolean);
  if(ents.length&&!ents.some(e=>inText(e,h)))f.push("હેડલાઇનમાં કોઈ મુખ્ય નામ નથી (વિષય છુપાયેલો લાગે)");
  if(/^\s*(આ|એ|તે|આવા|આ રીતે)\s/.test(h))f.push("હેડલાઇન અસ્પષ્ટ સર્વનામથી શરૂ થાય છે");
  if(/[!]{2,}|\u2026\s*$|\.\.\.\s*$/.test(h))f.push("વધુ પડતી વિરામચિહ્ન");
  const n=vlen(h);if(n>85)f.push("લાંબી ("+n+" અક્ષર): મોબાઇલ પર કપાઈ શકે");
  return f;
}
function renderChecker(root){
  root.append(el("h2",null,"Headline helper"),el("p","dsc-sub","Paste a BBC story link (it reads the story and starts by itself) or the story text (Gujarati or English). Step 1 finds the story's DNA: the names, the news and the real tension. You can correct it. Step 2 writes a ranked Top 3 plus options for Discover, Search, Homepage and Social, and checks every headline in code. A headline alone is too little for the tool to find the tension, so paste the story text where you can."));
  const box=el("div","dsc-box"),ta=document.createElement("textarea");ta.className="dsc-in";ta.placeholder="Paste the story link above, or the story text here...";ta.value=dText;
  const cnt=el("div","small"),out=el("div","hv-out"),msg=el("div","small");
  const go=el("button","hv-go","✍ હેડલાઇન બનાવો (DNA → હેડલાઇન)");go.type="button";
  if(window.AIBAR&&AIBAR.linkRow)box.append(AIBAR.linkRow(ta,null,()=>go.click()));
  box.append(ta,cnt,go,(window.AIBAR&&AIBAR.sensRow?AIBAR.sensRow():el("span")),msg,out,el("div","small","આ AI નો ડ્રાફ્ટ છે. દરેક નામ, આંકડો અને તારીખ ચકાસીને જ પ્રકાશિત કરો; અંતિમ મંજૂરી પત્રકારની. અપ્રકાશિત સ્ટોરી, સ્ત્રોતનાં નામ અને પીડિત કે સગીરની વિગતો માટે ન્યૂઝરૂમ નીતિ પાળો."));root.append(box);
  const draw=()=>{dText=ta.value;const n=vlen(ta.value.trim());cnt.textContent=n?n+" characters":"";};
  ta.addEventListener("input",draw);draw();
  let dna={},busy=false;
  const say=t=>{msg.textContent=t||"";};
  function ask(prompt,o,cb){AIBAR.ask(prompt,cb,o);}
  function showHeads(items,src,model){
    const old=out.querySelector(".hv-heads");if(old)old.remove();
    const wrap=el("div","hv-heads"),rows=parseHeads(items);
    const noT=noTension(dna.Tension);
    if(noT)wrap.append(el("div","dsc-note","આ સ્ટોરીમાં સ્પષ્ટ ટેન્શન મળ્યું નથી, એટલે સીધી અને સ્પષ્ટ હેડલાઇન સૂચવી છે. ડ્રામા ઊભો કર્યો નથી."));
    const ents=String(dna.Entities||"").split(/[,،;]/).map(s=>s.trim()).filter(Boolean);
    JOBS.concat([["Other","અન્ય"]]).forEach(([k,label])=>{
      const g=rows.filter(r=>r.job===k);if(!g.length)return;
      wrap.append(el("h4","hv-g",label));
      g.forEach((r,i)=>{
        const c=el("div","hv-c"+(k==="TOP"?" top":""));
        const hl=el("div","hv-h",(k==="TOP"?(i+1)+". ":"")+r.h);c.append(hl);
        const m=el("div","hv-m",vlen(r.h)+" અક્ષર · "+wordCount(r.h)+" શબ્દ"+(r.tech?" · "+r.tech:""));c.append(m);
        if(r.why)c.append(el("div","hv-w","કેમ સારી: "+r.why));
        const chips=el("div","hv-chips");ents.forEach(e=>{const has=inText(e,r.h);chips.append(el("span","hv-chip"+(has?" on":""),(has?"✓ ":"")+e));});if(ents.length)c.append(chips);
        const fl=headFlags(r.h,src,dna);if(fl.length)c.append(el("div","aiflag","⚠ ચકાસો: "+fl.join(" · ")));
        const row=el("div","hv-row"),cp=el("button",null,"📋 કૉપી"),ed=el("button",null,"✏ સુધારીને કૉપી");cp.type=ed.type="button";
        cp.onclick=()=>{AIBAR.copyText(r.h).then(()=>{cp.textContent="✓ કૉપી થયું";setTimeout(()=>cp.textContent="📋 કૉપી",1500);});};
        ed.onclick=()=>{if(c.querySelector(".hv-edit"))return;const inp=document.createElement("input");inp.type="text";inp.className="hv-edit";inp.value=r.h;const ok=el("button",null,"📋 આ કૉપી કરો");ok.type="button";
          const upd=()=>{m.textContent=vlen(inp.value)+" અક્ષર · "+wordCount(inp.value)+" શબ્દ";};inp.addEventListener("input",upd);
          ok.onclick=()=>AIBAR.copyText(inp.value).then(()=>{ok.textContent="✓ કૉપી થયું";setTimeout(()=>ok.textContent="📋 આ કૉપી કરો",1500);});
          c.append(inp,ok);inp.focus();};
        row.append(cp,ed);c.append(row);wrap.append(c);});
    });
    wrap.append(el("div","small","[AI"+(model?": "+model:"")+"] નામ અને આંકડા સ્ત્રોતમાં મળે છે કે નહીં તે કોડ તપાસે છે; ભાષા અને ઢબ અંગે નિર્ણય તમારો."));
    out.append(wrap);
  }
  function showDna(){
    const old=out.querySelector(".hv-dna");if(old)old.remove();
    const d=document.createElement("details");d.className="hv-dna";d.open=true;d.append(el("summary",null,"🧬 સ્ટોરી DNA (ખોટું હોય તો સુધારો, પછી “ફરી હેડલાઇન” દબાવો)"));
    DNA_FIELDS.forEach(([k,lab])=>{const r=el("label","hv-f");r.append(el("b",null,lab));const t=document.createElement("textarea");t.rows=2;t.value=dna[k]||"";t.addEventListener("input",()=>{dna[k]=t.value;});r.append(t);
      if(k==="Entities"){String(dna.Entities||"").split(/[,،;]/).map(s=>s.trim()).filter(Boolean).forEach(e=>{if(!inText(e,ta.value))r.append(el("div","aiflag","⚠ “"+e+"” સ્ટોરીમાં મળ્યું નહીં. AI એ ઉમેર્યું હશે."));});}
      d.append(r);});
    const re=el("button","hv-go2","🔁 સુધારેલા DNA થી ફરી હેડલાઇન");re.type="button";re.onclick=()=>writeHeads();d.append(re);
    out.prepend(d);
  }
  let tick=null;
  function clock(text){const t0=Date.now();clearInterval(tick);const f=()=>say(text+" ("+Math.round((Date.now()-t0)/1000)+" સેકન્ડ). સામાન્ય રીતે 20 થી 60 સેકન્ડ લાગે છે, પેજ બંધ ન કરશો.");f();tick=setInterval(f,1000);}
  function stop(){clearInterval(tick);tick=null;busy=false;go.disabled=false;}
  function writeHeads(){      /* headlines only, from the DNA as the editor corrected it */
    const src=ta.value.trim().slice(0,5000);if(busy)return;busy=true;go.disabled=true;clock("હેડલાઇન લખી રહ્યું છે");
    ask(headPrompt(src,dna),{plan:true,temp:0.85,timeout:100},r=>{stop();if(r.error){say(r.error);return;}say("");showHeads(r.items,src,r.model);});
  }
  function twoStep(src){      /* fallback if the one-request answer was not usable */
    busy=true;go.disabled=true;clock("① સ્ટોરીનું DNA કાઢી રહ્યું છે");
    ask(dnaPrompt(src),{plan:true,temp:0.2,timeout:100},r=>{
      if(r.error){stop();say(r.error);return;}
      dna=readDna(r.items);
      if(!Object.keys(dna).length){stop();say("DNA સમજાયું નહીં. ફરી પ્રયત્ન કરો.");return;}
      stop();showDna();writeHeads();});
  }
  go.onclick=()=>{
    const src=ta.value.trim().slice(0,5000);if(!src){say("પહેલાં સ્ટોરીની લિંક અથવા લખાણ પેસ્ટ કરો.");return;}
    if(busy)return;busy=true;go.disabled=true;out.innerHTML="";clock("DNA અને હેડલાઇન લખી રહ્યું છે");
    ask(comboPrompt(src),{plan:true,temp:0.8,timeout:100},r=>{
      if(r.error){stop();say(r.error);return;}
      const d=readDna(r.items),rest=r.items.filter(it=>{const t=String(it.title||"").trim().toLowerCase();return !DNA_FIELDS.some(x=>t.indexOf(x[0].toLowerCase())===0);});
      if(Object.keys(d).length>=4&&parseHeads(rest).length>=3){dna=d;stop();say("");showDna();showHeads(rest,src,r.model);}
      else twoStep(src);});
  };
  const d=el("details","dsc-box dsc-rules");d.append(el("summary",null,"Discover rules in one minute"));
  const ul=el("ul");["Large photo at least 1200 px wide, and the tag max-image-preview:large on every article page.",
    "Headline says what the story is. No clickbait, no hiding the key fact. Curiosity should come from a real tension or open question that the story answers.",
    "Fresh and timely, with a clear publish date and a named author.",
    "Original reporting and a human angle do best. Explain why people should care.",
    "Mobile-friendly, fast page with few pop-ups.",
    "Discover is personal and not searched for. Stories need a strong image and an interest to match."].forEach(t=>ul.append(el("li",null,t)));d.append(ul);root.append(d);
}
function renderAudit(root){
  const a=dData.audit||{};
  root.append(el("h2",null,"Site audit"),el("p","dsc-sub","Checks our own latest articles for the technical things Google Discover needs: large image, image size, headline, dates, structured data."));
  if(!a.configured){const n=el("div","dsc-note");n.innerHTML="<b>Not set up yet.</b> Open <code>discover_site.json</code> in GitHub, paste your website's feed link (for example <code>https://yoursite.com/feed/</code>) and save. The audit appears after the next update.";root.append(n);return;}
  if(a.note)root.append(el("div","dsc-note",a.note));
  if(!(a.articles||[]).length)return;
  if(window.AIBAR){
    const arts=a.articles.slice(0,12);
    const pk=()=>"You are a senior news editor at a Gujarati digital newsroom. Review our own recent article headlines for Google Discover. For each headline give an honest verdict and a better version.\n\nFor each headline: title = the original headline exactly; text = three lines starting with '- ': 'Verdict:' (Strong, OK or Weak, with one reason), 'Better headline:' (35 to 85 characters, same language, key fact first, no clickbait), 'Image idea:' (what lead image would suit it).\n\nRules: use only facts in the headline. Do not invent details. The technical checks (image size, dates, structured data) are done separately, so judge only the headline and image idea.\n\nHeadlines:\n"+arts.map((x,i)=>(i+1)+". "+String(x.title||x.url).slice(0,140)).join("\n");
    const bx=el("div","dsc-box");bx.append(AIBAR.make(pk,"AI headline review",{key:"audit",plan:true,allLabel:"Copy all",btn:"🔎 Check and suggest"}));root.append(bx);
  }
  const sum=el("div","dsc-box");sum.append(el("b",null,"Average score "+a.avg+" across "+a.checked+" latest articles"));
  if(a.same_scores)sum.append(el("div","small","All articles have the same score because most of these checks look at the site's page template (image rule, robots tag, https), which is the same on every article. Only the headline and image checks differ from article to article."));
  if((a.common||[]).length){const ul=el("ul","dsc-ck");a.common.forEach(f=>{const li=el("li");li.append(el("span","no","✗"),el("span",null,f.label+" — failing on "+f.count+" of "+a.checked));li.append(el("span","small",f.fix));ul.append(li);});sum.append(el("div","small","Fix these first:"),ul);}
  root.append(sum);
  a.articles.forEach(x=>{
    const d=el("details","dsc-art"),s=document.createElement("summary"),ring=el("div","dsc-ring");ring.style.setProperty("--p",x.score);ring.style.setProperty("--dc",col(x.score));ring.append(el("span",null,String(x.score)));
    const t=el("div");const ln=el("a",null,x.title||x.url);ln.href=x.url;ln.target="_blank";ln.rel="noopener noreferrer";t.append(ln);if(x.error)t.append(el("div","small",x.error));
    if(x.total)t.append(el("div","small",x.passed+" of "+x.total+" checks passed"));
    if(x.title_matches===false)t.append(el("div","small","⚠ The page we opened has a different headline ("+(x.page_title||"").slice(0,70)+"). The headline checks below describe that page, so check the link."));
    s.append(ring,t);d.append(s);
    const ul=el("ul","dsc-ck");(x.checks||[]).forEach(c=>{const li=el("li");li.append(el("span",c.ok?"yes":"no",c.ok?"✓":"✗"),el("span",null,c.label+(c.detail?" ("+c.detail+")":"")));if(!c.ok&&c.fix)li.append(el("span","small",c.fix));ul.append(li);});d.append(ul);root.append(d);});
}
function renderDiscover(){
  const page=$("page");page.innerHTML="";
  $("hint").textContent="Tools for Google Discover: which stories to push, better headline versions, and whether our articles are set up right.";
  if(dErr){page.append(el("p",null,dErr));return;}
  if(!dData){page.append(el("p",null,"Loading..."));return;}
  const root=el("div","dsc"),tabs=el("div","dsc-tabs");
  [["picks","⭐ Discover Picks"],["head","✍ Headline helper"],["audit","🔎 Site audit"]].forEach(([k,t])=>{const b=el("button",null,t);b.type="button";b.setAttribute("aria-pressed",String(dTab===k));b.onclick=()=>{dTab=k;render();};tabs.append(b);});
  root.append(tabs);
  if(dTab==="picks")renderPicks(root);else if(dTab==="head")renderChecker(root);else renderAudit(root);
  page.append(root);
}
function loadD(){
  if(dData||dLoading)return;dLoading=true;
  fetch("discover.json?t="+Date.now(),{cache:"no-store"}).then(r=>{if(!r.ok)throw new Error("HTTP "+r.status);return r.json();})
    .then(j=>{dData=j;dLoading=false;if(state.view==="discover")render();})
    .catch(e=>{dLoading=false;dErr="Could not load Discover data ("+e.message+"). It appears after the next update run.";if(state.view==="discover")render();});
}
const nav=document.querySelector("nav.views"),btn=document.createElement("button");
btn.className="view";btn.setAttribute("role","tab");btn.id="v-discover";btn.setAttribute("aria-selected","false");btn.textContent="Discover";
nav.insertBefore(btn,document.getElementById("v-all"));
viewBtns.discover=btn;btn.onclick=()=>{state.view="discover";dData=null;render();};
const baseRender=window.render;
window.render=function(){
  baseRender();
  if(state.view!=="discover")return;
  ["secs","controls","windows","mins","ages","types","themes","regions","cities","langs","allage","rsec","prio","boostrow","geos","sportsrow","qrow"].forEach(i=>{const e=$(i);if(e)e.hidden=true;});
  $("src").hidden=true;setNote("");$("count").textContent="";setMsg("");
  $("app").style.setProperty("--sec","#1a73e8");
  loadD();renderDiscover();
};
})();
