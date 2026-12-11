/* Story planner tab: paste a headline or story idea. Get the details to collect, the sources to line up, an editorial-standards checklist, and Discover-friendly subheads. AI plan plus fixed standards checklist. */
(function(){
const css=`
.pl a{color:inherit}
.pl h2{margin:4px 0 2px;font-family:var(--serif);font-size:23px}
.pl-sub{color:var(--muted);font-size:14.5px;margin:0 0 14px}
.pl-in{width:100%;box-sizing:border-box;font:inherit;font-size:17px;padding:10px 12px;border:1.5px solid var(--line);border-radius:10px;background:var(--bg,#fff);color:var(--ink);resize:vertical;min-height:80px}
.pl-box{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin-bottom:14px}
.pl-types{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 0;align-items:center}
.pl-chip{font-size:13.5px;font-weight:700;color:#fff;background:#6b4eff;border-radius:999px;padding:2px 12px}
.pl-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:14px;margin-bottom:14px}
.pl-card{background:var(--panel);border:1px solid var(--line);border-top:5px solid var(--c);border-radius:14px;padding:12px 16px 14px}
.pl-card h3{margin:0 0 6px;font-family:var(--serif);font-size:19px}
.pl-card ul{list-style:none;margin:0;padding:0}
.pl-card li{padding:5px 0;border-bottom:1px solid var(--line);font-size:15px}
.pl-card li:last-child{border:0}
.pl-card label{display:grid;grid-template-columns:22px 1fr;gap:6px;cursor:pointer}
.pl-card input{width:17px;height:17px;margin-top:2px}
.pl-card label.done span{opacity:.55;text-decoration:line-through}
.pl-sec{font-size:12.5px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.05em;margin:10px 0 2px}
.pl-flag{background:#fff4e5;border:1px solid #f0b36a;border-left:5px solid #f08c00;border-radius:8px;padding:9px 13px;margin:0 0 10px;font-size:14.5px;color:#7a4a00}
.pl-sh{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:4px 14px}
.pl-sh div{padding:5px 0;border-bottom:1px solid var(--line);font-size:15px}
.pl-sh .h{font-weight:700;color:var(--muted);font-size:12.5px;text-transform:uppercase}
.pl-btn{font:inherit;font-weight:700;font-size:14.5px;color:#fff;background:#6b4eff;border:0;border-radius:999px;padding:7px 16px;cursor:pointer}
.pl-note{background:var(--panel);border:1px solid var(--line);border-left:5px solid var(--gold);border-radius:8px;padding:10px 14px;font-size:14.5px;color:var(--muted)}
.pl-note b{color:var(--ink)}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);

/* ---- story types: how to spot them, what to collect, who to ask, which standards matter, which subheads help ---- */
const T={
crime:{label:"Crime / police",rx:/murder|arrest|police|\bfir\b|robbery|fraud|scam|rape|kidnap|stabb|accused|loot|theft|smuggl|drugs|cyber|હત્યા|ધરપકડ|પોલીસ|દુષ્કર્મ|છેતરપિંડી|ચોરી|લૂંટ|આરોપી|અપહરણ|ડ્રગ્સ|સાયબર/i,
 facts:["Exact place, date and time of the incident","Full names, ages and roles of those involved (check spelling)","What exactly is alleged, and the sections of law applied","FIR number, police station and date it was registered","Who has been arrested and who is still absent","What the police say happened, and what the family or the accused say","Motive claimed, and whether it is confirmed or only alleged","Next court date or next police step"],
 sources:["Police officer on record (name and rank)","FIR copy or court order","Family of the victim","Accused's side or lawyer","Eyewitness or neighbour","Local reporter who saw the place"],
 std:["acc","attr","crime","reply","priv","harm","ugc"],photos:["Place of incident (no victim identification)","Police statement or press conference","Court or police station exterior"],subs:["what","who","police","accused_side","timeline","next","help"]},
accident:{label:"Accident / disaster",rx:/accident|fire\b|blast|collapse|flood|drown|tragedy|died|dead|killed|cyclone|earthquake|stampede|અકસ્માત|આગ|બ્લાસ્ટ|પૂર|દુર્ઘટના|ડૂબ|ભૂકંપ|વાવાઝોડ/i,
 facts:["Exact place, date and time","Number dead, injured and missing, with the official source for each number","Names and ages of the dead and injured (after families are told)","What caused it, officially, and what is still unknown","Rescue status and who is leading it","Compensation or relief announced","Who is responsible, and any earlier warnings or complaints","Hospital and helpline details"],
 sources:["Official on record (collector, police, fire, hospital)","Survivors and eyewitnesses","Families","Expert on the cause (engineer, fire officer)","Documents (permits, inspection reports)"],
 std:["acc","attr","harm","priv","reply","ugc","stats"],photos:["Scene from a safe distance","Rescue work","Hospital (no patient faces without consent)"],subs:["what","numbers","cause","rescue","people","responsibility","next","help"]},
court:{label:"Court / legal",rx:/\bcourt\b|high court|supreme court|verdict|\bbail\b|petition|\bhc\b|judge|hearing|કોર્ટ|હાઈકોર્ટ|સુપ્રીમ|જામીન|ચુકાદો|અરજી|સુનાવણી/i,
 facts:["Name of the court and the case number","Who filed it, against whom, and what they ask for","What the judge ordered, in the judge's own words where possible","Reasons given by the court","Next hearing date","What the order means in practice, and who it affects","Whether it can be appealed"],
 sources:["Court order copy","Lawyers of both sides","Petitioner","Government or the other side's response","Legal expert"],
 std:["acc","attr","crime","reply","impart"],photos:["Court building","Petitioner (with consent)"],subs:["what","order","why","both","timeline","next"]},
politics:{label:"Politics / government",rx:/\bbjp\b|congress|\baap\b|election|minister|\bcm\b|\bmla\b|assembly|rally|campaign|vote|chief minister|ભાજપ|કોંગ્રેસ|ચૂંટણી|મુખ્યમંત્રી|વિધાનસભા|મંત્રી|ધારાસભ્ય|રેલી/i,
 facts:["Who said or did it, with the exact words and the date and place","What is claimed and what the evidence is","The other side's response","Background: what happened before","What changes if this goes ahead, and for whom","Cost, numbers or dates involved"],
 sources:["The person or party named, directly","Opposing party or critic","Official document, notice or speech text","Independent expert","Affected people"],
 std:["acc","attr","impart","reply","stats"],photos:["The person at the event","Venue or document"],subs:["what","why","both","background","means","next"]},
scheme:{label:"Government scheme / service / rule",rx:/scheme|subsid|yojana|apply|application|deadline|portal|ration|pension|licen[cs]e|rule|policy|notification|gst|tax|epf|aadhaar|યોજના|સહાય|અરજી|નિયમ|પોર્ટલ|રેશન|પેન્શન|જાહેરનામું|કર/i,
 facts:["What exactly is new or changed, from the official notification","Who is eligible and who is not","Amount, rate or benefit, with the official number","Start date and last date","How to apply or comply, step by step","Where to go and which documents are needed","Helpline or website","Who has complained or what problems are reported"],
 sources:["Official notification or circular","Department official on record","Beneficiary who tried it","Independent expert (CA, lawyer, activist)"],
 std:["acc","attr","stats","reply"],photos:["Office or portal screenshot (check it is current)","Beneficiary at the counter"],subs:["what","who","how","dates","means","help","faq"]},
civic:{label:"Civic / local issue",rx:/road|pothole|garbage|traffic|municipal|corporation|\bamc\b|\bsmc\b|water supply|drain|sewage|electricity|power cut|school|hospital|bridge|રસ્તા|ખાડા|કચરો|ટ્રાફિક|કોર્પોરેશન|મહાનગરપાલિકા|પાણી|ગટર|વીજળી|પુલ/i,
 facts:["Exact location (area, landmark)","Since when, and how many people are affected","What the official body says, and who is responsible","Earlier complaints and what happened to them","Budget or tender, if any","What is promised and by when"],
 sources:["Residents affected","Municipal or department official","Local councillor","Earlier complaint or RTI","Expert (engineer, planner)"],
 std:["acc","attr","reply","stats"],photos:["The problem, clear and dated","Residents (with consent)"],subs:["what","people","officials","history","next","help"]},
weather:{label:"Weather / environment",rx:/rain|monsoon|weather|heat ?wave|cold wave|forecast|temperature|pollution|\baqi\b|drought|વરસાદ|માવઠું|હવામાન|આગાહી|ઠંડી|ગરમી|તાપમાન|પ્રદૂષણ|દુષ્કાળ/i,
 facts:["Official forecast or alert, with the issuing body and time","Areas and dates affected","Numbers: temperature, rainfall, AQI, with the station","What it means for travel, farming, health or schools","Official advice and helpline","Comparison with last year or the normal"],
 sources:["IMD or the state weather office","Local official (collector, disaster cell)","Farmers or residents","Expert (meteorologist)"],
 std:["acc","attr","stats","harm"],photos:["Current photo with place and time","Map or chart"],subs:["what","where","numbers","means","advice","next"]},
health:{label:"Health",rx:/hospital|health|doctor|disease|dengue|covid|virus|vaccine|cancer|medicine|patient|હોસ્પિટલ|આરોગ્ય|ડોક્ટર|રોગ|રસી|દર્દી|દવા/i,
 facts:["Official figure and who reported it","What the doctor or health body says, by name","Who is at risk, and symptoms","What readers should do or avoid","Where to get help or treatment","Evidence for any claim (study or official guidance)"],
 sources:["Doctor or specialist on record","Health department","Patient or family (with consent)","Study or official guidance"],
 std:["acc","attr","harm","priv","stats","suicide"],photos:["Hospital exterior","Doctor (with consent)"],subs:["what","risk","advice","numbers","help","faq"]},
education:{label:"Education / jobs",rx:/exam|result|student|school|college|recruitment|vacanc|teacher|gseb|neet|admission|university|પરીક્ષા|પરિણામ|વિદ્યાર્થી|શાળા|ભરતી|શિક્ષક|પ્રવેશ|યુનિવર્સિટી/i,
 facts:["Official date, number of posts or seats, and eligibility","How to apply or check results, step by step","Last date and fee","Official website or notification link","Who it affects and what changed","Student or candidate voice"],
 sources:["Official notification","Board or university official","Students or parents","Teacher or expert"],
 std:["acc","attr","stats"],photos:["Students (with consent, minors with parent's permission)","Notification or website"],subs:["what","who","how","dates","help","faq"]},
business:{label:"Business / money",rx:/\bgold\b|silver|price|tax|bank|loan|\bgst\b|\brbi\b|\bsebi\b|inflation|invest|business|export|diamond|textile|સોનું|ચાંદી|ભાવ|બેંક|વેપાર|કર|નિકાસ|હીરા|કાપડ/i,
 facts:["The key number, its source and date","Compare: last year, last month, other states","What caused the change","Who gains and who loses","What it means for a household or a business","What experts expect next"],
 sources:["Official data or filing","Company or association","Affected business owners","Independent economist"],
 std:["acc","attr","stats","impart"],photos:["Market or workplace","Simple chart"],subs:["what","numbers","why","means","expert","next"]},
human:{label:"Human interest / feature",rx:/inspir|first time|record|journey|village|farmer|topper|success|dream|award|honou?r|rescue|heroic|પ્રેરણા|પ્રથમ વખત|રેકોર્ડ|ગામ|ખેડૂત|સફળતા|એવોર્ડ|સન્માન|બચાવ/i,
 facts:["Full name, age, place and what they do","The moment or turning point, with date","What is unusual or new about it","What it took: time, money, obstacles","What others say about them (family, teacher, official)","What happens next for them"],
 sources:["The person themselves, on record","Family or friends","Teacher, colleague or official who knows them","Documents (certificate, award, record)"],
 std:["acc","attr","priv","consent"],photos:["Clear portrait with face visible and at least 1200 px wide","The place or work in action","Details of daily life"],subs:["what","who","journey","voices","means","next"]},
wildlife:{label:"Wildlife / nature",rx:/lion|leopard|\bgir\b|wildlife|forest|bird|tiger|elephant|sanctuary|national park|સિંહ|દીપડો|ગીર|વન વિભાગ|પક્ષી|અભયારણ્ય/i,
 facts:["Place, date and time","Species and numbers, with the official source","What the forest department says","What is happening to the animals or habitat","Risk to people and what to do","Earlier incidents or the trend"],
 sources:["Forest officer on record","Local residents","Wildlife expert","Official census or report"],
 std:["acc","attr","stats","harm","ugc"],photos:["Animal or habitat, with date and place","Forest officials at work"],subs:["what","where","numbers","risk","advice","next"]},
event:{label:"Event / festival",rx:/festival|utsav|mela|fair|yatra|navratri|uttarayan|diwali|kite|summit|exhibition|inaugurat|ઉત્સવ|મેળો|યાત્રા|નવરાત્રી|ઉત્તરાયણ|દિવાળી|સમિટ|પ્રદર્શન|ઉદ્ઘાટન/i,
 facts:["Dates, timings and exact venue","Who is attending or performing, and who is the chief guest","Entry, tickets, travel and parking","Road closures or special arrangements","What is new this year","Safety or crowd arrangements"],
 sources:["Organisers","Police or traffic department","Visitors or participants","Local officials"],
 std:["acc","attr","stats"],photos:["Venue and crowd (wide shot)","A detail that is only here","Participants (with consent)"],subs:["what","dates","how","new","advice","help"]},
explain:{label:"General / explainer",rx:/.^/,
 facts:["The one-line answer to what happened","Who is involved and what they said","Why it happened and why now","What changes for readers","What is still not known","What happens next and when"],
 sources:["Primary source or document","Official on record","Someone affected","Independent expert"],
 std:["acc","attr","impart"],photos:["A clear original photo of the place or person"],subs:["what","why","means","background","next"]}};

/* ---- editorial standards, summarised from the principles of the BBC Editorial Guidelines (accuracy, impartiality, harm and offence, fairness and consent, privacy, reporting crime) ---- */
const STD={
acc:["Accuracy","Check every key fact (names, numbers, dates, places) with at least two independent sources, or with the original document.","Accuracy matters more than speed. If something cannot be verified yet, wait, or say clearly that it is unconfirmed."],
attr:["Accuracy","Say who told us each claim. Keep fact, claim and our own opinion apart.","Do not present rumour or guesswork as fact. Say what we do not know."],
impart:["Impartiality","On a disputed issue, include the main views fairly and in proportion.","Use neutral words. Avoid loaded or judging language in the headline and the first paragraph."],
reply:["Fairness and right of reply","If the story makes allegations or strong criticism, give the person or body a fair chance to respond before we publish.","Record when and how we asked, and what they said. If they refuse or do not reply, say so in the story."],
crime:["Reporting crime","Use \"accused\" and \"alleged\" until a court decides. Do not suggest guilt in the headline.","Never name victims of sexual offences, or children in conflict with the law. Check the legal desk for the exact current rules."],
harm:["Harm and offence","Is every graphic photo or video needed to tell the story? If distressing, warn viewers and keep it as small as the story allows.","Take care with the bereaved. Tell families before you publish names where you can."],
priv:["Privacy","Naming or filming private individuals needs a public-interest reason. Take extra care with children and vulnerable people.","Do not publish home addresses, phone numbers or other details that could cause harm."],
consent:["Fairness to contributors","Tell contributors how their words and pictures will be used, and get their agreement. Get a parent's permission for children.","Give them a chance to check facts about themselves."],
ugc:["Verifying photos and video","For photos, video or messages from the public or social media: who made it, when, and where? Check with the source, a reverse image search, landmarks and weather.","Get permission and give credit. If we cannot verify it, do not present it as confirmed."],
stats:["Numbers and statistics","Name the source and the date of every number. Compare like with like (same period, same area).","Explain what the number means for people. Do not round or compare in a way that changes the meaning."],
suicide:["Suicide and self-harm","Do not describe the method or the place. Do not present it as a solution or as simple cause and effect.","Include where to get help, for example Tele-MANAS 14416. Confirm the current helpline with your editor."]};
const SH={
what:["What happened","શું થયું?"],who:["Who is involved","કોણ સામેલ છે?"],police:["What the police say","પોલીસ શું કહે છે?"],accused_side:["The other side","બીજી બાજુ શું કહે છે?"],
timeline:["Timeline","ઘટનાક્રમ"],next:["What happens next","હવે આગળ શું?"],help:["Where to get help","મદદ ક્યાંથી મળશે?"],numbers:["The numbers","આંકડામાં"],
cause:["What caused it","કારણ શું હતું?"],rescue:["Rescue and relief","બચાવ અને રાહત"],people:["What people say","લોકો શું કહે છે?"],responsibility:["Who is responsible","જવાબદાર કોણ?"],
order:["What the court said","કોર્ટે શું કહ્યું?"],why:["Why it matters","આ મહત્વનું કેમ છે?"],both:["Both sides","બંને પક્ષ"],background:["Background","પૃષ્ઠભૂમિ"],
means:["What it means for you","તમારા માટે શું અર્થ?"],how:["How to apply or follow it","કેવી રીતે કરવું?"],dates:["Key dates","મહત્વની તારીખો"],faq:["Questions people ask","લોકો શું પૂછે છે?"],
officials:["What officials say","અધિકારીઓ શું કહે છે?"],history:["What happened before","અગાઉ શું થયું હતું?"],where:["Where it will hit","ક્યાં અસર થશે?"],advice:["What to do","શું કરવું?"],
risk:["Who is at risk","કોને જોખમ છે?"],journey:["The journey","સફર"],voices:["In their words","તેમના શબ્દોમાં"],expert:["What experts say","નિષ્ણાતો શું કહે છે?"],
new:["What is new this year","આ વર્ષે નવું શું?"]};
const FLAGS=[[/suicide|killed himself|ended (his|her) life|આપઘાત|આત્મહત્યા/i,"This looks like a suicide story. Follow suicide-reporting care: no method, no place, include help information, and check with your editor."],
 [/rape|molest|sexual|દુષ્કર્મ|છેડતી|યૌન/i,"This may involve a sexual offence. Do not identify the victim in any way (name, photo, address, school, family). Check the legal desk."],
 [/\b(minor|child|boy|girl|student)\b|સગીર|બાળક|બાળકી|વિદ્યાર્થી/i,"A child may be involved. Take extra care: no identifying details, permission from a parent or guardian, and check the legal rules."],
 [/allegation|accused|alleg|scam|fraud|corrupt|આરોપ|ભ્રષ્ટાચાર|છેતરપિંડી/i,"Allegations: the person or body accused must get a fair chance to reply before publishing. Note when you asked."]];

let pText="",done={};
function key(s){return s.trim().toLowerCase().slice(0,80);}
function detect(t){
  const sc=Object.keys(T).filter(k=>k!=="explain").map(k=>[k,(t.match(new RegExp(T[k].rx.source,"gi"))||[]).length]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);
  return sc.length?sc.slice(0,2).map(x=>x[0]):["explain"];
}
function card(title,color,items,tickKey){
  const c=el("section","pl-card");c.style.setProperty("--c",color);c.append(el("h3",null,title));
  const ul=el("ul");items.forEach((it,i)=>{
    const li=el("li"),lb=el("label"),cb=document.createElement("input");cb.type="checkbox";
    const id=tickKey+i+it.slice(0,20);cb.checked=!!done[id];lb.classList.toggle("done",cb.checked);
    cb.onchange=()=>{done[id]=cb.checked;lb.classList.toggle("done",cb.checked);};
    lb.append(cb,el("span",null,it));li.append(lb);ul.append(li);});
  c.append(ul);return c;
}
function plan(out,t){
  out.innerHTML="";if(!t.trim())return;
  const types=detect(t),main=types.map(k=>T[k]);
  const box=el("div","pl-box");box.append(el("b",null,"Standard checklist for: "));
  const ty=el("div","pl-types");main.forEach(m=>ty.append(el("span","pl-chip",m.label)));box.append(ty);out.append(box);
  FLAGS.forEach(([rx,msg])=>{if(rx.test(t))out.append(el("div","pl-flag",msg));});
  const uniq=a=>[...new Set(a)];
  const facts=uniq(main.flatMap(m=>m.facts)),sources=uniq(main.flatMap(m=>m.sources)),photos=uniq(main.flatMap(m=>m.photos));
  const grid=el("div","pl-grid");
  grid.append(card("Details to collect","#1c7ed6",facts,"f"),card("Sources to line up","#2f9e44",sources,"s"));
  // standards
  const ids=uniq(["acc","attr"].concat(main.flatMap(m=>m.std)));
  const stdItems=[];ids.forEach(id=>{const [sec,a,b]=STD[id];stdItems.push(sec+": "+a);if(b)stdItems.push(sec+": "+b);});
  const sc=card("Editorial standards check","#c4302b",stdItems,"e");grid.append(sc);
  grid.append(card("Photos and video to get","#e8590c",photos.concat(["Lead photo at least 1200 px wide, original, with caption, credit and date","One vertical clip or photo set for Reels and Stories"]),"p"));
  out.append(grid);
  // subheads
  const subs=uniq(main.flatMap(m=>m.subs));
  const sb=el("div","pl-box");sb.append(el("h3",null,"Suggested subheads (for Google Discover and easy reading)"));
  sb.append(el("p","small","Questions and short plain labels help readers scan on a phone and help Google understand the page. Use three to five. Put the answer in the first line under each."));
  const g=el("div","pl-sh");g.append(el("div","h","English"),el("div","h","ગુજરાતી"));
  subs.slice(0,7).forEach(k=>{if(SH[k]){g.append(el("div",null,SH[k][0]),el("div",null,SH[k][1]));}});
  sb.append(g);
  const must=el("ul");["Headline: say what the story is, with the place or the person. No clickbait.","First paragraph answers who, what, where and when.","Lead image at least 1200 px wide, original and relevant, with caption and credit.","Publish date and a named author on the page. Update the date only when you really update the story.","Add a short \"what happens next\" so readers know what to look for."].forEach(x=>must.append(el("li",null,x)));
  sb.append(el("div","pl-sec","Discover must-haves"),must);out.append(sb);
  const cp=el("button","pl-btn","Copy plan as text");cp.type="button";
  cp.onclick=()=>{const L=[t.trim(),"","TYPE: "+main.map(m=>m.label).join(", "),"","DETAILS TO COLLECT"].concat(facts.map(x=>"- "+x),["","SOURCES"],sources.map(x=>"- "+x),["","EDITORIAL STANDARDS"],stdItems.map(x=>"- "+x),["","PHOTOS / VIDEO"],photos.map(x=>"- "+x),["","SUBHEADS"],subs.slice(0,7).filter(k=>SH[k]).map(k=>"- "+SH[k][0]+" / "+SH[k][1])).join("\n");
    try{navigator.clipboard.writeText(L);cp.textContent="Copied";setTimeout(()=>cp.textContent="Copy plan as text",1500);}catch(e){}};
  out.append(cp);
}
function renderPlan(){
  const page=$("page");page.innerHTML="";
  $("hint").textContent="Paste a headline or story idea. See what to collect, who to ask, which standards apply, and which subheads suit Google Discover.";
  const root=el("div","pl");
  root.append(el("h2",null,"Story planner"),el("p","pl-sub","For reporters and editors. Works in Gujarati and English. Press Plan story for me for an AI plan (angles, information needed, BBC-style standards) made for this exact story. Under it you get the standard newsroom checklist, which is fixed (not AI) so the standards never change."));
  const b=el("div","pl-box"),ta=document.createElement("textarea");ta.className="pl-in";ta.placeholder="Paste the headline or the story idea here, for example: Surat diamond workers protest over unpaid wages";ta.value=pText;b.append(ta);
  const aiPrompt=()=>{const t=ta.value.trim();if(!t)return"";
    return "You are a senior news editor at a Gujarati digital newsroom. A reporter has this headline or story idea. Build a practical reporting plan for exactly this story. Follow the principles of the BBC Editorial Guidelines: accuracy (verify with two independent sources or the original document, say who told us what, separate fact from claim), impartiality (include the main views fairly), fairness and right of reply (give anyone accused a fair chance to respond), harm and offence, privacy and consent (extra care with children and victims), and careful reporting of crime, suicide and sexual offences.\n\nGive these sections, in this order:\n1. Story type: what kind of story this is, in one line.\n2. Angles: 4 different ways to tell it (for example human story, explainer, accountability, local impact, data). One line each, then which one you would lead with and why.\n3. Information needed: the exact facts, numbers, documents and dates we must collect for this story (specific, not generic).\n4. Questions to ask: 8 specific questions for the people involved.\n5. Who to call: the specific people, offices and documents to check, and why. Include the other side or the person affected.\n6. Verify first: what must be confirmed before publishing, and what is still unknown.\n7. BBC-style standards check: which of the principles above apply to THIS story and exactly what to do about each. Name any legal or sensitivity risk to check with the editor or legal desk. Do not give legal advice.\n8. Pictures and video: what to shoot or get, and what not to show.\n9. Subheads: 4 to 5 subheads in Gujarati and English.\n10. Headlines: 3 options, 35 to 85 characters.\n\nRules:\n- Write in Gujarati if the idea is in Gujarati, otherwise English (subheads in both).\n- Use only facts in the idea below. Do not invent names, numbers, quotes or events. If something is unknown, say it needs checking.\n- Be specific to this story, not a generic checklist.\n\nStory idea: "+t;};
  b.append(window.AIBAR?AIBAR.make(aiPrompt,"AI reporting plan",{plan:true,btn:"🗂 Plan story for me"}):el("p",null,"The AI bar did not load. Refresh the page."));
  root.append(b);
  const out=el("div");root.append(out);
  const n=el("div","pl-note");n.innerHTML="<b>How to read this.</b> The standards list is a plain summary of the principles in the BBC's published Editorial Guidelines (accuracy, impartiality, fairness and right of reply, harm and offence, privacy, reporting crime). It is not an official BBC tool and does not replace your editor, your own guidelines or the legal desk. Legal points such as naming victims or minors must be checked with your legal team.";root.append(n);
  page.append(root);
  ta.addEventListener("input",()=>{pText=ta.value;plan(out,pText);});plan(out,pText);
}
const nav=document.querySelector("nav.views"),btn=document.createElement("button");
btn.className="view";btn.setAttribute("role","tab");btn.id="v-plan";btn.setAttribute("aria-selected","false");btn.textContent="Story planner";
nav.insertBefore(btn,document.getElementById("v-all"));
viewBtns.plan=btn;btn.onclick=()=>{state.view="plan";render();};
const baseRender=window.render;
window.render=function(){
  baseRender();
  if(state.view!=="plan")return;
  ["secs","controls","windows","mins","ages","types","themes","regions","cities","langs","allage","rsec","prio","boostrow","geos","sportsrow","qrow"].forEach(i=>{const e=$(i);if(e)e.hidden=true;});
  $("src").hidden=true;setNote("");$("count").textContent="";setMsg("");
  $("app").style.setProperty("--sec","#6b4eff");
  renderPlan();
};
})();
