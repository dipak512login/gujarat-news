/* Today's stories tab: the AI acts as commissioning editor and pitches 5 story briefs for the current IST time slot, using the headlines already on the dashboard. */
(function(){
const css=`
.td h2{margin:4px 0 2px;font-family:var(--serif);font-size:23px}
.td-sub{color:var(--muted);font-size:14.5px;margin:0 0 14px}
.td-box{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin-bottom:14px}
.td-slot{font-size:15px;margin:0 0 10px}
.td-note{background:var(--panel);border:1px solid var(--line);border-left:5px solid var(--gold);border-radius:8px;padding:10px 14px;font-size:14.5px;color:var(--muted)}
.td-note b{color:var(--ink)}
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
function render1(){
  const page=$("page");page.innerHTML="";
  $("hint").textContent="AI acts as commissioning editor and pitches 5 story briefs for this time of day, using the headlines on the dashboard.";
  const root=el("div","td"),s=slot();
  root.append(el("h2",null,"Today's stories"),el("p","td-sub","Five story pitches for Gujarat readers and the diaspora, written in Gujarati. Press the button at the start of each shift, or every 3 hours."));
  const b=el("div","td-box");
  b.append(el("p","td-slot","Time slot now: "+s.n));
  b.append(window.AIBAR?AIBAR.make(prompt,"AI story pitches",{key:"today",plan:true,btn:"📰 Pitch 5 stories for now",allLabel:"Copy all 5 briefs",countRe:/^\s*-\s*હેડલાઇન:/}):el("p",null,"The AI bar did not load. Refresh the page."));
  root.append(b);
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
