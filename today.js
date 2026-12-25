/* Today's stories tab: the AI acts as commissioning editor and pitches 5 story briefs for the current IST time slot, using the headlines already on the dashboard. */
(function(){
const css=`
.td h2{margin:4px 0 2px;font-family:var(--serif);font-size:23px}
.td-sub{color:var(--muted);font-size:14.5px;margin:0 0 14px}
.td-box{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin-bottom:14px}
.td-slot{font-size:15px;margin:0 0 10px}
.td-note{background:var(--panel);border:1px solid var(--line);border-left:5px solid var(--gold);border-radius:8px;padding:10px 14px;font-size:14.5px;color:var(--muted)}
.td-note b{color:var(--ink)}

.td-list{margin:0 0 16px}
.md-h{display:flex;flex-wrap:wrap;gap:10px;align-items:baseline;margin:0 0 6px}
.md-h h3{margin:0;font-family:var(--serif);font-size:22px}
.md-meta{font-size:14px;color:var(--muted);margin:0 0 10px}
.md-warn{background:#fff4e5;border:1px solid #f0c27b;border-left:5px solid #e8590c;border-radius:10px;padding:9px 13px;margin:0 0 10px;font-size:14.5px}
.md-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:10px;align-items:start}
.md-c{background:var(--panel);border:1px solid var(--line);border-left:5px solid #1c7ed6;border-radius:12px;padding:9px 12px;margin:0;min-width:0}
.md-det{margin-top:4px}.md-det>summary{cursor:pointer;font-size:13px;font-weight:700;color:#1c7ed6}
.md-row{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px;flex-wrap:wrap}
.md-c.idea{border-left-color:#9c36b5}
.md-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:4px}
.md-n{background:#1c7ed6;color:#fff;font-weight:800;border-radius:999px;min-width:24px;height:24px;display:inline-flex;align-items:center;justify-content:center;font-size:14px}
.md-c.idea .md-n{background:#9c36b5}
.md-tag{font-size:13px;font-weight:700;color:var(--muted)}
.md-hl{font-size:16px;font-weight:800;line-height:1.5;margin:2px 0 6px}
.md-hl small{font-size:12px;font-weight:600;color:var(--muted);margin-left:6px}
.md-l{font-size:14px;line-height:1.55;margin:3px 0}.md-l b{color:var(--ink)}
.md-src{font-size:12.5px;color:var(--muted)}.md-src a{margin-right:10px}
.md-idea{display:inline-block;font-size:12px;font-weight:700;color:#fff;background:#9c36b5;border-radius:999px;padding:1px 10px}
.md-copy{background:var(--ink);color:var(--panel);border:0;border-radius:999px;padding:4px 12px;font:inherit;font-weight:700;font-size:13px;cursor:pointer}
.md-all{margin:0 0 10px}
.td-more{margin:6px 0 14px}.td-more>summary{cursor:pointer;font-weight:700;font-size:15.5px;padding:10px 14px;background:var(--panel);border:1px solid var(--line);border-radius:12px}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
function istHour(){return +new Intl.DateTimeFormat("en-GB",{hour:"2-digit",hour12:false,timeZone:"Asia/Kolkata"}).format(new Date())%24;}
function slot(){const h=istHour();
  if(h>=6&&h<12)return {n:"06:00-11:59 IST",t:"Morning utility: weather, market-open cues, bullion rates, overnight global and US developments that affect NRIs, and urgent civic alerts."};
  if(h>=12&&h<16)return {n:"12:00-15:59 IST",t:"Rising Google Trends explainers, UK-morning diaspora angles, and afternoon evergreen health, personal finance and lifestyle topics."};
  if(h>=16&&h<19)return {n:"16:00-18:59 IST",t:"Prime Diaspora Window (US East Coast morning, UK afternoon): NRI visas, flights, dollar-rupee movement, and major Gujarat political or cultural developments."};
  return {n:"19:00-23:59 IST (also used for 00:00-05:59)",t:"Flagship ground reports, deep accountability stories, agricultural and weather advisories, and late-night cultural, heritage or lifestyle reads."};
}
function feed(){
  const d=state.data;if(!d||!d.clusters)return "";
  const from=Date.now()-12*3600000,SL={gujarat:"Gujarat",national:"National",business:"Business"};
  const rows=d.clusters.map(c=>{const t=Math.max(...c.items.map(i=>new Date(i.published).getTime()));return {c,t};}).filter(x=>x.t>=from)
    .sort((a,b)=>b.c.items.length-a.c.items.length||b.t-a.t).slice(0,40);
  return rows.map(x=>"- ["+(SL[x.c.section]||x.c.section)+"] "+x.c.items[0].title.slice(0,110)+" ("+x.c.items.length+" outlet"+(x.c.items.length>1?"s":"")+", "+Math.max(0,Math.round((Date.now()-x.t)/60000))+" min ago)").join("\n");
}
function prompt(){
  const s=slot(),f=feed();
  const now=new Date().toLocaleString("en-IN",{timeZone:"Asia/Kolkata",dateStyle:"medium",timeStyle:"short"});
  return "You are a senior news editor at a Gujarati digital newsroom, working as Senior Commissioning Editor for a high-credibility Gujarati digital newsroom. Now, analyse the current news cycle and pitch exactly 5 high-impact story commissions tailored to Gujarati readers: Gujarat's metros, Tier-2 and Tier-3 cities (Surat, Rajkot, Bhavnagar, Morbi, Jamnagar, Kutch) and the global Gujarati diaspora (UK, US, Canada, East Africa, Australia).\n\n"+
"LANGUAGE RULE: write your ENTIRE response, including section titles, category tags, headlines, reporting pointers, verification sources and visual briefs, in natural journalistic Gujarati script. Use English only for proper nouns, official acronyms (RBI, SEBI, IMD, CEPA, USCIS) and official website URLs.\n\n"+
"You do NOT write full articles. You deliver structured editorial briefs with reporting pointers and primary verification sources so a journalist can check facts and write the story quickly.\n\n"+
"Pick the 5 stories using these criteria:\n1. Pocketbook and MSME impact: how it affects Gujarat's traders, diamond, textile, ceramic and engineering clusters, stock and bullion investors, farmers, or household budgets.\n2. Hyperlocal and civic utility: weather and monsoon alerts, infrastructure, exam and scheme deadlines, transport disruptions, municipal rules.\n3. Time-slot fit. Current IST time: "+now+". Slot "+s.n+": "+s.t+"\n4. Google Discover headline discipline: a specific impact hook, with the main entity (city, scheme or person) in the first 3 words. Gujarati headlines strictly 65 to 75 characters. Never withhold crucial information, no sensational punctuation (!!, ?!), no hyperbole unless reporting a verified literal event.\n5. Balance and no repeats: strict neutrality, multi-perspective attribution, zero sensationalism.\n\n"+
"Source rules: every pitch must name exact primary institutions, official portals or official designations where the reporter must verify facts (for example IMD Ahmedabad, RBI, SEBI, Gujarat CMO or Information Department, DGCA, municipal corporations, district collectors or SPs, court orders, official filings). Never cite Wikipedia, blogs, anonymous social media or WhatsApp forwards as sources. If a topic is trending because of a viral rumour, frame the commission as an official fact-check against the relevant authority. Mark fast-moving figures or claims as needing phone confirmation before publication.\n\n"+
"Base the stories on the headlines listed below where they fit, and add important stories from your own knowledge only if they are clearly general and evergreen (for example standing deadlines or rules); do not invent facts, figures, quotes or events. If a figure is not in the list, say it must be checked. Do not pitch sports or entertainment.\n\n"+
"Give exactly 5 sections. For each section: title = 'સ્ટોરી N: ' plus a Gujarati category tag (for example બિઝનેસ/MSME, નાગરિક ઉપયોગિતા, રાજ્ય રાજકારણ, ડાયસ્પોરા, Discover એક્સપ્લેનર). text = lines each starting with '- ', in this order:\n- 'હેડલાઇન:' one Gujarati headline (65 to 75 characters; do not count them yourself)\n- 'શા માટે અત્યારે:' 1 to 2 sentences on why it matters in this time slot and which reader group it serves\n- 'પોઇન્ટર 1:' core confirmed facts (who, what, where, when)\n- 'પોઇન્ટર 2:' direct pocketbook or ground impact on Gujarat, Tier-2 and Tier-3 cities, or the diaspora\n- 'પોઇન્ટર 3:' required counter-perspective, official response, or policy or historical context\n- 'પોઇન્ટર 4:' key figures, rates, deadlines or rules for a highlight box\n- 'પ્રાથમિક સ્ત્રોત:' the exact official agency, ministry or portal\n- 'ફોન કરવા માટે:' the specific official designation, trade body or domain expert to call\n- 'વિઝ્યુઅલ:' a clean 16:9 (1280x720 px) photo direction with no text overlay, plus one second format such as a 60-second vertical reel, data table or WhatsApp card\n\n"+
"Headlines now on our dashboard (last 12 hours, [section] headline (outlets, age)):\n"+(f||"(none loaded)");
}

/* ---- Morning meeting pack: which stories to do today, plus video ideas, built from the same filtered news the dashboard shows ---- */
let DM={};
function nfmt(n){if(n==null)return "n/a";if(n>=1e7)return (n/1e7).toFixed(1)+" Cr";if(n>=1e5)return (n/1e5).toFixed(1)+" L";if(n>=1e3)return (n/1e3).toFixed(1)+"K";return String(Math.round(n));}
function meetingFeed(){
  const d=state.data;if(!d||!d.clusters)return {news:[],vids:[],shorts:[],qs:[]};
  const now=Date.now(),from=now-18*3600000,ts=i=>new Date(i.published).getTime();
  const rows=d.clusters.map(c=>({c,t:Math.max(...c.items.map(ts))})).filter(x=>x.t>=from&&["gujarat","national","business"].includes(x.c.section));
  const pick=(sec,n)=>rows.filter(x=>x.c.section===sec).sort((a,b)=>((b.c.priority||[]).length?1:0)-((a.c.priority||[]).length?1:0)||b.c.items.length-a.c.items.length||b.t-a.t).slice(0,n);
  const news=[].concat(pick("gujarat",14),pick("national",6),pick("business",4));
  const y=d.youtube||{},w48=now-48*3600000;
  const top=a=>(a||[]).filter(v=>new Date(v.published).getTime()>=w48).sort((p,q)=>(q.per_hour||0)-(p.per_hour||0));
  const qs=((y.insights||{}).questions||{}).top||[];
  return {news,vids:top(y.videos).slice(0,8),shorts:top(y.shorts).slice(0,3),qs:qs.slice(0,6)};
}
function meetingPrompt(){
  const f=meetingFeed(),now=Date.now();
  const sec={gujarat:"Gujarat",national:"National",business:"Business"};
  const nl=x=>{const c=x.c,dm=DM[c.title];return "- N"+(f.news.indexOf(x)+1)+" | ["+sec[c.section]+(c.topics&&c.topics.length?"/"+c.topics.slice(0,2).join(","):"")+"] "+c.items[0].title.slice(0,115)+" | "+c.items.length+" outlets | "+Math.max(0,Math.round((now-x.t)/60000))+" min ago"+((c.priority||[]).length?" | marked priority":"")+(dm?" | Discover type: "+dm.kind:"");};
  const vl=v=>"- "+String(v.title).slice(0,85)+" | "+v.channel+" | "+nfmt(v.views)+" views | "+nfmt(v.per_hour)+"/hr";
  const build=(nn,vv,ss,qq)=>{
    const head="You are a senior news editor at a Gujarati digital newsroom. Prepare the pack for our morning editorial meeting: which stories we should do today, and a few video ideas. Our readers: Gujarat first (city traders and investors, farmers, families, students and job seekers) and the Gujarati diaspora.\n\n"+
"LANGUAGE RULE: write everything in simple natural Gujarati (headlines in Gujarati too). Keep only proper nouns, acronyms and codes (N1, V2) in English.\n\n"+
"OUR REQUIREMENTS: the lists below come only from our trusted outlets, with sports and social media already removed, from the last 18 hours. Fewer but relevant stories. Use only these lists; do not invent facts, figures, quotes or events. The same event can appear once in Gujarati and once in English: treat it as one story. Skip anything old with no new development, and skip sports and entertainment.\n\n"+
"HOW TO CHOOSE (in order of weight): 1. Hard news and real new developments (court rulings, government decisions, accidents with deaths, major crime with public impact, elections and big political moves). 2. Freshness: what changed overnight and this morning. 3. Impact on Gujarat readers' pockets and daily life (prices, tax, weather and farm rates, exams, transport, civic rules). 4. Proximity to Gujarat. 5. Confirmation by several outlets, but outlet count alone must not decide. 6. Among stories of similar weight, prefer those that also suit Google Discover (a human angle, an explainer, everyday interest; lines marked Discover type come from our own plain rules, a rough guide, with no scores). Importance first, never promote a minor story only for Discover.\n\n"+
"Give exactly 9 sections:\n- Sections 1 to 6: the 6 stories we should do today, strongest first. title = 'સ્ટોરી N: ' plus a short Gujarati topic. text = lines starting with '- ': 'હેડલાઇન:' (one Gujarati headline, 65 to 75 characters, entity in the first 3 words, no clickbait), 'કેમ આજે:' (one sentence), 'એંગલ:' (our own angle, how we add value), 'ચકાસવું અને ફોન:' (what to confirm and which official body or person to call; never rumours), 'ફોર્મેટ:' (text, long video, Short or card), 'આધાર:' (the source codes used, for example N3, N7).\n- Sections 7 to 9: 3 video ideas that a lean desk can make (anchor with board or map graphics, screen recording of an official portal, data card or phone voiceover). title = 'વીડિયો N: ' plus a Gujarati topic. text = lines starting with '- ': 'ટાઇટલ:' (Gujarati, no clickbait), 'ફોર્મેટ:' (long video 5 to 8 minutes or Short 45 to 60 seconds), 'શેના પર આધારિત:' (news codes, or video or question codes), 'શું બતાવવું:' (the visuals), 'સ્ત્રોત:' (the official portal or department to verify from).\nIdeas may build on what is working on YouTube (list V) or on viewer questions (list Q), but must be our own original take, not a copy.\n\nCurrent time (IST): "+new Date().toLocaleString("en-IN",{timeZone:"Asia/Kolkata",dateStyle:"medium",timeStyle:"short"})+"\n\n";
    const nlist="News (code | [section/topic] headline | outlets | age):\n"+(nn.map(nl).join("\n")||"(none loaded)");
    const vlist="\n\nTop news-channel videos in the last 48 hours (V):\n"+(vv.map((v,i)=>"- V"+(i+1)+" "+vl(v).slice(2)).join("\n")||"(none)")+"\n\nTop Shorts:\n"+(ss.map((v,i)=>"- V"+(vv.length+i+1)+" "+vl(v).slice(2)).join("\n")||"(none)");
    const qlist="\n\nViewer questions from comments (Q):\n"+(qq.map((q,i)=>"- Q"+(i+1)+" "+String(q.q).slice(0,140)).join("\n")||"(none)");
    return head+nlist+vlist+qlist;
  };
  let nn=f.news,vv=f.vids,ss=f.shorts,qq=f.qs,p=build(nn,vv,ss,qq);
  while(p.length>11500&&(nn.length>8||vv.length>3)){if(nn.length>8)nn=nn.slice(0,nn.length-1);else vv=vv.slice(0,vv.length-1);ss=ss.slice(0,Math.min(ss.length,2));qq=qq.slice(0,4);p=build(nn,vv,ss,qq);}
  return p;
}

/* ---- the curated list built every morning by the background job (meeting.json) ---- */
function glen(s){try{return Array.from(new Intl.Segmenter("gu",{granularity:"grapheme"}).segment(s)).length;}catch(e){return s.length;}}
function istDay(d){return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata"}).format(d);}
function copyText(t,btn,done){const ok=()=>{const o=btn.textContent;btn.textContent="✓ કૉપી થયું";setTimeout(()=>btn.textContent=o,1500);};
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(ok,()=>{});}else{const a=document.createElement("textarea");a.value=t;document.body.append(a);a.select();try{document.execCommand("copy");ok();}catch(e){}a.remove();}}
function cardText(it,i){return "સ્ટોરી "+(i+1)+" — "+it.title.replace(/^સ્ટોરી\s*\d+\s*:\s*/,"")+"\n"+it.lines.map(l=>l.k+": "+l.v).join("\n")+(it.sources.length?"\nસ્ત્રોત: "+it.sources.map(s=>s.source+" "+s.url).join(" | "):"");}
const STALE_H=6;   /* hours after which the morning list is marked as old, even on the same day */
function renderMeeting(box){
  box.innerHTML="";box.append(el("p","md-meta","યાદી લોડ થઈ રહી છે…"));
  fetch("meeting.json?t="+Date.now(),{cache:"no-store"}).then(r=>{if(!r.ok)throw new Error("none");return r.json();}).then(m=>{
    box.innerHTML="";
    const h=el("div","md-h");h.append(el("h3",null,"🗓 આજની મીટિંગ યાદી"));box.append(h);
    const at=new Date(m.at),today=istDay(new Date()),mine=m.date===today;
    box.append(el("p","md-meta","તૈયાર (prepared): "+at.toLocaleString("en-IN",{timeZone:"Asia/Kolkata",day:"numeric",month:"short",hour:"numeric",minute:"2-digit",hour12:true})+" IST · "+m.items.length+" સ્ટોરી · AI ડ્રાફ્ટ છે, દરેક હકીકત અને સ્ત્રોત ચકાસો. આપોઆપ બને છે, બટન દબાવવાની જરૂર નથી."));
    const hrs=Math.floor((Date.now()-at.getTime())/3600000),clk=at.toLocaleTimeString("en-IN",{timeZone:"Asia/Kolkata",hour:"numeric",minute:"2-digit",hour12:true});
    if(!mine)box.append(el("div","md-warn","⚠ આ "+m.date+" ની જૂની યાદી છે. આજની યાદી સવારે 6:30 પછી આપોઆપ બનશે (થોડું મોડું પણ થઈ શકે)."));
    else if(hrs>=STALE_H)box.append(el("div","md-warn","⚠ આ યાદી સવારે "+clk+" વાગ્યે બની હતી, "+hrs+" કલાક પહેલાં. તે રોજ એક જ વાર બને છે, એટલે દિવસ દરમિયાન આવેલા નવા સમાચાર તેમાં નથી. તાજા સમાચાર માટે Top News જુઓ."));
    if(m.cut)box.append(el("div","md-warn","AI નો જવાબ લાંબો હોવાથી થોડી સ્ટોરી ઓછી છે."));
    let items=m.items,hid=[];
    if(window.LANES){items=[];m.items.forEach(it=>{const hl=(it.lines.find(l=>l.k.indexOf("હેડલાઇન")===0)||{}).v||it.title,wh=(it.lines.find(l=>l.k.indexOf("કેમ")===0)||{}).v||"",k=(it.sources[0]&&it.sources[0].kind)||"";
      const L=LANES.classify({title:hl,text:wh+" . "+it.sources.map(x=>x.title).join(" . "),section:/gujarat/i.test(k)?"gujarat":"national",cities:[],sources:it.sources.map(x=>x.source)});
      it.lane=L;if(L.lane==="never")hid.push({title:hl,lane:L});else items.push(it);});
      items.sort((a,b)=>LANES.RANK[a.lane.lane]-LANES.RANK[b.lane.lane]||((a.lane.low?1:0)-(b.lane.low?1:0)));}
    const all=el("button","md-copy md-all","📋 આખી યાદી કૉપી કરો");all.type="button";all.onclick=()=>copyText(items.map(cardText).join("\n\n"),all);box.append(all);
    const grid=el("div","md-grid");box.append(grid);
    items.forEach((it,i)=>{
      const c=el("div","md-c"+(it.ai_idea?" idea":"")),top=el("div","md-top");
      top.append(el("span","md-n",String(i+1)),el("span","md-tag",it.title.replace(/^સ્ટોરી\s*\d+\s*:\s*/,"")));if(it.ai_idea)top.append(el("span","md-idea","AI આઇડિયા"));if(it.lane)top.append(LANES.chip(it.lane));c.append(top);if(it.lane)c.append(LANES.whyLine(it.lane));
      const det=document.createElement("details");det.className="md-det";det.append(el("summary",null,"એંગલ, ચકાસણી, ફોર્મેટ"));let nd=0;
      it.lines.forEach(l=>{
        if(l.k.indexOf("હેડલાઇન")===0){const p=el("div","md-hl",l.v),sm=el("small",null," · "+glen(l.v)+" અક્ષર");sm.title="હેડલાઇનમાં કુલ અક્ષર (મૂળાક્ષર) ની સંખ્યા";p.append(sm);c.append(p);}
        else if(l.k.indexOf("આધાર")===0){return;}
        else{const p=el("div","md-l");p.append(el("b",null,l.k+": "),document.createTextNode(l.v));if(l.k.indexOf("કેમ")===0)c.append(p);else{det.append(p);nd++;}}
      });
      if(nd)c.append(det);
      const row=el("div","md-row"),sr=el("div","md-src");
      if(it.sources.length){it.sources.slice(0,2).forEach(s=>{const a=document.createElement("a");a.href=s.url;a.target="_blank";a.rel="noopener noreferrer";a.textContent=s.source+" · "+s.age;a.title=s.title;a.style.marginRight="8px";sr.append(a);});}
      else sr.append(document.createTextNode("સ્ત્રોત નથી, ચકાસો"));
      const b=el("button","md-copy","📋 કૉપી");b.type="button";b.onclick=()=>copyText(cardText(it,i),b);
      row.append(sr,b);c.append(row);
      grid.append(c);
    });
    if(window.LANES&&hid.length){const hb=LANES.hiddenBox(hid,"સ્ટોરી નિયમોથી છુપાવી");if(hb)box.append(hb);}
  }).catch(()=>{box.innerHTML="";const h=el("div","md-h");h.append(el("h3",null,"🗓 આજની મીટિંગ યાદી"));box.append(h,el("div","md-warn","આજની યાદી હજી તૈયાર નથી. તે રોજ સવારે 6:30 પછી આપોઆપ બને છે. થોડી વાર પછી પેજ રિફ્રેશ કરો."));});
}
function render1(){
  const page=$("page");page.innerHTML="";
  $("hint").textContent="સવારની મીટિંગ માટે આજની ચૂંટેલી સ્ટોરી. દરરોજ સવારે 6:30 પછી AI આપોઆપ બનાવે છે.";
  const root=el("div","td"),s=slot();
  root.append(el("h2",null,"Today's stories"));
  const list=el("div","td-list");root.append(list);renderMeeting(list);
  const more=document.createElement("details");more.className="td-more";more.append(el("summary",null,"➕ વધારાનાં AI સૂચનો (બટન દબાવીને): 5 સ્ટોરી પિચ અને લાઇવ મીટિંગ પૅક"));
  const b=el("div","td-box");
  b.append(el("p","td-slot","Time slot now: "+s.n));
  b.append(window.AIBAR?AIBAR.make(prompt,"AI story pitches",{key:"today",plan:true,btn:"📰 Pitch 5 stories for now",allLabel:"Copy all 5 briefs",countRe:/^\s*-\s*હેડલાઇન:/}):el("p",null,"The AI bar did not load. Refresh the page."));
  more.append(b);
  if(window.AIBAR){
    if(window.loadDisc)loadDisc(m=>{DM=m||{};});
    const mb=el("div","td-box");
    mb.append(AIBAR.make(meetingPrompt,"AI meeting pack",{key:"today:meeting",plan:true,allLabel:"📋 આખું મીટિંગ પૅક કૉપી કરો",countRe:/^\s*-\s*હેડલાઇન:/}));
    more.append(mb);
  }
  root.append(more);
  const n=el("div","td-note");n.innerHTML="<b>How to use this.</b> The AI sees the headlines from the last 12 hours on this dashboard and your time slot. It cannot see Google Trends or earlier pitches, so check Trends yourself and skip a pitch your team already ran. Every fact, figure and source must be checked by the reporter. Do not publish AI text as it is. Follow newsroom policy on unpublished material.";
  root.append(n);page.append(root);
}
const nav=document.querySelector("nav.views"),btn=document.createElement("button");
btn.className="view";btn.setAttribute("role","tab");btn.id="v-today";btn.setAttribute("aria-selected","false");btn.textContent="Today's stories";
nav.insertBefore(btn,document.getElementById("v-all"));
viewBtns.today=btn;btn.onclick=()=>{state.view="today";render();};
const baseRender=window.render;
window.render=function(){
  baseRender();
  if(state.view!=="today")return;
  ["secs","controls","windows","mins","ages","types","themes","regions","cities","langs","allage","rsec","prio","boostrow","geos","sportsrow","qrow"].forEach(i=>{const e=$(i);if(e)e.hidden=true;});
  $("src").hidden=true;setNote("");$("count").textContent="";setMsg("");
  $("app").style.setProperty("--sec","#c2410c");
  render1();
};
})();
