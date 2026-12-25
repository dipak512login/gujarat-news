/* Life impact tags, the daily video decision card (with AI hook scripts) and the Local pulse block.
   Everything here is client-side rules on data the dashboard already has. No scores, no outcome claims. */
(function(){
const $=id=>document.getElementById(id);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};
const low=s=>String(s||"").toLowerCase();
const rx=(en,gu)=>new RegExp((en?"\\b(?:"+en+")\\b":"")+(en&&gu?"|":"")+(gu?"(?:"+gu+")":""),"i");

/* ---- 1. life impact: what should a person in Gujarat now do, know or avoid? ---- */
const IMPACT=[
 {k:"money",ic:"₹",gu:"પૈસા/ભાવ",q:"કેટલું, ક્યારથી અને કોને અસર? ખિસ્સા પર શું ફરક?",
  re:rx("price|prices|petrol|diesel|gold|silver|tax|gst|refund|subsidy|msp|salary|pension|loan|emi|fee hike|fees|cashback|rate cut|inflation","ભાવ|સોનું|ચાંદી|પેટ્રોલ|ડીઝલ|ટેક્સ|સબસિડી|પેન્શન|પગાર|લોન|રિફંડ|ફી વધારો|મોંઘવારી")},
 {k:"jobs",ic:"🎓",gu:"નોકરી/પરીક્ષા",q:"કોણ અરજી કરી શકે, છેલ્લી તારીખ, ક્યાં અરજી કરવી?",
  re:rx("recruitment|recruit|hiring|vacancy|vacancies|exam|exams|admit card|exam result|board result|gpsc|gsssb|tet|tat|scholarship|admission|syllabus|apprentice","ભરતી|પરીક્ષા|પરીક્ષાનું પરિણામ|બોર્ડનું પરિણામ|સ્કોલરશિપ|શિષ્યવૃત્તિ|પ્રવેશ|વેકેન્સી")},
 {k:"health",ic:"🩺",gu:"આરોગ્ય",q:"લક્ષણ, કોણે જોખમ, ક્યાં સારવાર/રસી?",
  re:rx("outbreak|dengue|malaria|flu|vaccine|vaccination|hospital|medicine|medicines|heatstroke|cholera|swine flu|cancer|health advisory|diabetes","ડેન્ગ્યુ|મેલેરિયા|રસી|દવા|દવાઓ|સ્વાઇન ફ્લૂ|કૉલેરા|કોલેરા|કેન્સર|ડાયાબિટીસ")},
 {k:"travel",ic:"🌦",gu:"હવામાન/મુસાફરી",q:"ક્યાં, ક્યારે, શું ટાળવું કે શું સાથે રાખવું?",
  re:rx("weather|rain|rains|cold wave|heatwave|cyclone|imd|train|trains|flight|flights|diversion|traffic|highway|metro|monsoon|fog","હવામાન|વરસાદ|ઠંડી|ગરમી|વાવાઝોડું|ટ્રેન|ફ્લાઇટ|ટ્રાફિક|ડાયવર્ઝન|માવઠું|ધુમ્મસ|કોલ્ડ વેવ")},
 {k:"rules",ic:"📄",gu:"નિયમ/દસ્તાવેજ",q:"નવો નિયમ શું, ક્યારથી, કયા દસ્તાવેજ કે છેલ્લી તારીખ?",
  re:rx("aadhaar|ration card|licence|license|registration|deadline|last date|new rule|new rules|kyc|passport|challan|e-challan|stamp duty|notification","આધાર|રેશન કાર્ડ|લાઇસન્સ|રજિસ્ટ્રેશન|છેલ્લી તારીખ|નવો નિયમ|નવા નિયમ|પાસપોર્ટ|ઈ-ચલણ|ઈ ચલણ|જંત્રી|સ્ટૅમ્પ|નોટિફિકેશન")},
 {k:"safety",ic:"🛡",gu:"સુરક્ષા/સાવધાની",q:"કોણે સાવધાન રહેવું, શું ન કરવું, ક્યાં ફરિયાદ?",
  re:rx("scam|fraud alert|fake|recall|contaminated|adulterated|adulteration|fire safety|cyber fraud|phishing|data breach|cyber breach|account holders","સાવધાન|ઠગાઈ|નકલી|ભેળસેળ|એલર્ટ|સાયબર ફ્રોડ|છેતરપિંડી")}
];
function impact(text){const t=String(text||"");return IMPACT.filter(x=>x.re.test(t));}
function impactChips(list){
  const w=el("span","imp-w");
  list.forEach(x=>{const c=el("span","imp-c",x.ic+" "+x.gu);c.title="Life impact: "+x.k;w.append(c);});
  return w;
}
const css=document.createElement("style");css.textContent=`
.imp-w{display:inline-flex;gap:5px;flex-wrap:wrap;margin-left:6px}.imp-c{font-size:12px;font-weight:800;background:#e7f5ff;color:#1864ab;border-radius:999px;padding:2px 9px;white-space:nowrap}
.imp-q{font-size:13.5px;color:var(--muted);margin:4px 0 0}.imp-q b{color:var(--ink)}
.vd{background:var(--panel);border:1px solid var(--line);border-left:6px solid #e8590c;border-radius:14px;padding:14px 16px;margin:0 0 16px}
.vd h3{margin:0 0 4px;font-size:19px}.vd .vd-s{font-size:13.5px;color:var(--muted);margin:0 0 10px}
.vd-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:12px}
.vd-c{border:1px solid var(--line);border-radius:12px;padding:11px 13px;background:var(--bg)}
.vd-c h4{margin:0 0 6px;font-size:16.5px;line-height:1.4}
.vd-f{display:inline-block;font-weight:800;font-size:13.5px;background:#fff3bf;color:#7c5e00;border-radius:8px;padding:3px 10px;margin:0 0 6px}
.vd-f.n{background:#ffe3e3;color:#a61e4d}.vd-r{font-size:13.5px;color:var(--muted);margin:0 0 6px;line-height:1.5}
.vd-c select,.vd-c input{font:inherit;font-size:14px;border:1px solid var(--line);border-radius:8px;padding:4px 8px;background:var(--panel);color:var(--ink);max-width:100%}
.vd-row{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 0;align-items:center}
.vd-b{font:inherit;font-weight:700;font-size:14px;border:0;border-radius:999px;padding:6px 14px;cursor:pointer;color:#fff;background:#2f9e44}.vd-b.s{background:#868e96}
.vd-st{font-size:13.5px;font-weight:700;margin:6px 0 0}
.vd-more{margin:10px 0 0;font-size:13.5px;color:var(--muted)}
.lp{background:var(--panel);border:1px solid var(--line);border-left:6px solid #1971c2;border-radius:14px;padding:14px 16px;margin:0 0 16px}
.lp h3{margin:0 0 4px;font-size:19px}.lp .lp-s{font-size:13.5px;color:var(--muted);margin:0 0 10px;line-height:1.5}
.lp-ch{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px}.lp-ch button{font:inherit;font-size:13.5px;font-weight:700;border:1px solid var(--line);background:var(--bg);color:var(--ink);border-radius:999px;padding:4px 12px;cursor:pointer}
.lp-ch button[aria-pressed=true]{background:#1971c2;color:#fff;border-color:#1971c2}
.lp-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:10px}
.lp-i{border:1px solid var(--line);border-radius:12px;padding:9px 12px;background:var(--bg);font-size:14.5px;line-height:1.45}
.lp-i b{display:block;margin-bottom:3px}.lp-i .m{font-size:12.5px;color:var(--muted)}.lp-i .gap{color:#a61e4d;font-weight:800}
.lp h4{margin:12px 0 6px;font-size:15px}
`;document.head.append(css);

/* wrap story cards: life-impact chips + the one question the reporter must answer */
function hookStory(){
  if(typeof window.story!=="function"){setTimeout(hookStory,250);return;}
  if(window.story.__imp)return;
  const o=window.story;
  window.story=function(r,cfg,extra){
    const a=o(r,cfg,extra);
    try{
      const c=r&&r.c;if(!c)return a;
      const txt=(c.title||"")+" "+(c.items||[]).slice(0,4).map(i=>i.title).join(" ");
      const im=impact(txt);
      if(im.length){
        const k=a.querySelector(".kick");if(k)k.append(impactChips(im));
        const h=a.querySelector(".hl");
        if(h){const q=el("div","imp-q");q.append(el("b",null,"વાચક માટે સવાલ: "),document.createTextNode(im[0].q));
          const after=h.nextSibling&&h.nextSibling.className&&String(h.nextSibling.className).indexOf("why")>=0?h.nextSibling:h;after.after(q);}
      }
    }catch(e){}
    return a;
  };
  window.story.__imp=true;
}
hookStory();

/* ---- 2. daily video decision ---- */
const WEATHER=rx("weather|rain|rains|cold wave|heatwave|cyclone|imd|monsoon|fog","હવામાન|વરસાદ|ઠંડી|ગરમી|વાવાઝોડું|માવઠું|ધુમ્મસ|કોલ્ડ વેવ");
const HARD=rx("killed|dead|dies|death|deaths|accident|fire|blast|collapse|flood|earthquake","મોત|મૃત્યુ|અકસ્માત|આગ લાગ|વિસ્ફોટ|ધરાશાયી|પૂર આવ|ભૂકંપ");
function formatFor(it,im){
  const t=it.hl+" "+(it.sources[0]?it.sources[0].title:"");
  const L=it.lane.lane;
  if(L==="never"||L==="hold")return {f:"વીડિયો નહીં",n:true,why:L==="hold"?"અમારા નિયમ મુજબ હોલ્ડ: વીડિયો નહીં. પહેલાં કારણ ચકાસો.":"અમારા નિયમ મુજબ બતાવવું નહીં."};
  if(WEATHER.test(t))return {f:"હવામાન (પ્રેઝન્ટર સિરીઝ)",why:"પહેલી 10 સેકન્ડમાં પ્રેઝન્ટર અને નકશો; એક લીટીના જવાબ માટે Short."};
  if(im.length)return {f:"Short ≤30 સે. + એક્સપ્લેનર 8+ મિનિટ",why:"લોકોને કરવાનું/જાણવાનું છે: Short માં એક જવાબ, ઊંડાણ માટે લાંબો વીડિયો. 2–5 મિનિટની વચ્ચેની લંબાઈ ટાળો."};
  if(HARD.test(t)&&(it.ageH==null||it.ageH<6))return {f:"Short ≤30 સે.",why:"તાજો ફિલ્ડ/દૃશ્ય આધારિત બનાવ: ઝડપી Short, પુષ્ટિ પછી જ."};
  return {f:"એક્સપ્લેનર 8+ મિનિટ",why:"સમજાવવાની જરૂર છે: કેમ, કોને અસર, આગળ શું. 2–5 મિનિટની વચ્ચેની લંબાઈ ટાળો."};
}
function lineOf(it,pre){const l=it.lines.find(x=>x.k.indexOf(pre)===0);return l?l.v:"";}
function hookPrompt(it,fmt,im){
  const src=it.sources.map(s=>"- "+s.title+" ("+(s.source||"")+", "+(s.age||"")+" old)").join("\n")||"- (no source: this is an AI idea, so write only generic structure, no facts)";
  return "You are a senior video editor at a Gujarati digital newsroom (BBC-style standards). Write opening hooks for ONE video.\n\n"+
  "Story headline (Gujarati): "+it.hl+"\nWhy today: "+lineOf(it,"કેમ આજે")+"\nWho is affected: "+lineOf(it,"કોને અસર")+"\n"+(im.length?"Life-impact question the video must answer: "+im[0].q+"\n":"")+
  "Planned format: "+fmt.f+"\nSources (checked headlines only):\n"+src+
  "\n\nGive exactly 3 hooks. For each: title = 'હૂક 1', 'હૂક 2', 'હૂક 3' with a different approach (1 = direct answer first, 2 = person or place first, 3 = question the viewer already has). text = lines starting with '- ': 'બોલાતી પહેલી લીટી:' (Gujarati, spoken in the first 5 seconds of a Short, or first 15 seconds of a long video, maximum 20 words), 'સ્ક્રીન પર લખાણ:' (maximum 6 words), 'પહેલું દૃશ્ય:' (what we should see), 'આગળ શું:' (the next 2 beats of the script), 'વચન પૂરું કરવાની જગ્યા:' (where in the video the promise of the hook is delivered).\n\nRules:\n- Use ONLY facts in the headline and sources above. Do not invent numbers, names, quotes or dates.\n- The hook must promise only what the story really delivers. No clickbait, no fear, no 'shocking'.\n- Never put victims, minors or unconfirmed claims in a hook.\n- Plain spoken Gujarati for a young viewer on a phone.\n- Mark every number or name with the source it came from in brackets, so the reporter can verify.";
}
function card(items,m){
  const box=el("section","vd");
  box.append(el("h3",null,"🎬 આજનો વીડિયો નિર્ણય"),el("p","vd-s","આજની યાદીમાંથી વીડિયો માટે 5 સૂચન. ફોર્મેટ અમારા નિયમોથી, હૂક AI થી. લંબાઈનો આધાર: એશિયા-પૅસિફિકમાં ન્યૂઝ ચેનલોને સૌથી વધુ જોડાણ ખૂબ ટૂંકા (30 સેકન્ડ સુધી) અને લાંબા (15–20 મિનિટ) વીડિયોમાં મળે છે (Tubular Labs)."));
  const cand=items.map(it=>{const im=impact(it.hl+" "+it.lines.map(l=>l.v).join(" ")+" "+it.sources.map(s=>s.title).join(" "));return {it,im,fm:formatFor(it,im)};});
  const pick=cand.filter(x=>!x.fm.n&&!x.it.nosrc).sort((a,b)=>LANES.RANK[a.it.lane.lane]-LANES.RANK[b.it.lane.lane]||(b.im.length-a.im.length)||((a.it.ageH||0)-(b.it.ageH||0))).slice(0,5);
  const none=cand.filter(x=>x.fm.n);
  const g=el("div","vd-g");box.append(g);
  if(!pick.length)g.append(el("p","vd-s","આજે વીડિયો માટે યોગ્ય સ્ટોરી નથી."));
  pick.forEach(x=>g.append(oneCard(x,()=>{const n=card(items,m);box.replaceWith(n);})));
  if(none.length)box.append(el("p","vd-more","વીડિયો નહીં: "+none.map(x=>x.it.hl).slice(0,6).join(" · ")));
  return box;
}
function oneCard(x,redraw){
  const it=x.it,d=el("div","vd-c");
  d.append(el("h4",null,it.hl));
  d.append(el("div","vd-f",x.fm.f));
  d.append(el("div","vd-r",x.fm.why));
  if(x.im.length){const w=el("div");w.append(impactChips(x.im));w.firstChild.style.marginLeft="0";d.append(w);d.append(Object.assign(el("div","imp-q"),{innerHTML:""}));d.lastChild.append(el("b",null,"વાચક માટે સવાલ: "),document.createTextNode(x.im[0].q));}
  const who=lineOf(it,"કોને અસર");if(who){const p=el("div","vd-r");p.append(el("b",null,"કોને અસર: "),document.createTextNode(who));d.append(p);}
  if(window.AIBAR)d.append(AIBAR.make(()=>hookPrompt(it,x.fm,x.im),"AI hooks",{key:"vd:hooks",compact:true,plan:true,btn:"✨ 3 હૂક",allLabel:"📋 બધા હૂક કૉપી કરો"}));
  const prev=DEC.last(it.hl,"video");
  if(prev&&prev.act!=="undo"){
    d.append(el("div","vd-st",prev.act==="make"?"✅ બનાવીશું: "+(prev.owner||"")+(prev.deadline?" · "+prev.deadline:"")+" · "+(prev.format||""):"⏭ આજે નહીં: "+(prev.reasonText||DEC.reasonText(prev.reason))));
    const u=el("button","vd-b s","↩ પાછું");u.type="button";u.onclick=()=>{DEC.log({kind:"video",act:"undo",title:it.hl});redraw();};d.append(u);
    return d;
  }
  const row=el("div","vd-row");
  const fs=document.createElement("select");["Short ≤30 સે.","એક્સપ્લેનર 8+ મિનિટ","લાઇવ","હવામાન (પ્રેઝન્ટર સિરીઝ)"].forEach(v=>{const o=document.createElement("option");o.value=v;o.textContent=v;fs.append(o);});
  const guess=x.fm.f.indexOf("હવામાન")===0?3:x.fm.f.indexOf("Short ≤30 સે.")===0&&x.fm.f.indexOf("+")<0?0:1;fs.selectedIndex=guess;
  const ow=document.createElement("input");ow.type="text";ow.placeholder="માલિક";ow.size=9;ow.value=localStorage.getItem("gn.lastowner")||"";
  const dl=document.createElement("input");dl.type="time";dl.value="16:00";
  const ok=el("button","vd-b","✅ બનાવીશું");ok.type="button";ok.onclick=()=>{if(!ow.value.trim()){ow.focus();return;}try{localStorage.setItem("gn.lastowner",ow.value.trim());}catch(e){}DEC.log({kind:"video",act:"make",title:it.hl,lane:it.lane.lane,owner:ow.value.trim(),deadline:dl.value,format:fs.value});redraw();};
  const why=document.createElement("select");[["","આજે નહીં: કારણ"],["no_capacity","ક્ષમતા નથી"],["low_impact","અસર ઓછી"],["no_angle","વીડિયો એંગલ નથી"],["better_text","લખાણ તરીકે વધુ સારું"],["cannot_verify","ચકાસી શકાતું નથી"]].forEach(([v,t])=>{const o=document.createElement("option");o.value=v;o.textContent=t;why.append(o);});
  const no=el("button","vd-b s","⏭ આજે નહીં");no.type="button";no.onclick=()=>{if(!why.value){why.focus();return;}DEC.log({kind:"video",act:"skip",title:it.hl,lane:it.lane.lane,reason:why.value,reasonText:why.selectedOptions[0].textContent});redraw();};
  row.append(fs,ow,dl,ok,why,no);d.append(row);
  return d;
}

/* ---- 3. local pulse ---- */
const CITIES=[["Ahmedabad","અમદાવાદ","ahmedabad|amdavad","અમદાવાદ"],["Surat","સુરત","surat","સુરત"],["Vadodara","વડોદરા","vadodara|baroda","વડોદરા"],["Rajkot","રાજકોટ","rajkot","રાજકોટ"],["Bhavnagar","ભાવનગર","bhavnagar","ભાવનગર"],["Jamnagar","જામનગર","jamnagar","જામનગર"],["Kutch","કચ્છ","kutch|kachchh|bhuj","કચ્છ|ભુજ"],["Gandhinagar","ગાંધીનગર","gandhinagar","ગાંધીનગર"],["Junagadh","જૂનાગઢ","junagadh|gir","જૂનાગઢ|ગીર"],["North Gujarat","ઉત્તર ગુજરાત","mehsana|banaskantha|palanpur|patan","મહેસાણા|બનાસકાંઠા|પાલનપુર|પાટણ"]].map(c=>({en:c[0],gu:c[1],re:rx(c[2],c[3])}));
let pulseCity="";
function pulse(){
  const box=el("section","lp");
  const d=(typeof state!=="undefined"&&state.data)||{};
  box.append(el("h3",null,"📍 લોકલ પલ્સ"),el("p","lp-s","લોકો શું શોધે છે અને જુએ છે, ન્યૂઝ ચેનલોની બહાર પણ. Google Trends ફક્ત રાજ્ય સ્તરનું આપે છે, એટલે શહેરનું ફિલ્ટર શીર્ષકમાં શહેરના નામ પરથી ચાલે છે. શહેર પ્રમાણે વ્યૂ ફક્ત અમારી ચેનલના YouTube Analytics માં જ દેખાય, જે હજી જોડાયેલું નથી."));
  const chips=el("div","lp-ch");
  [{en:"",gu:"બધું"}].concat(CITIES).forEach(c=>{const b=el("button",null,c.gu);b.type="button";b.setAttribute("aria-pressed",String(pulseCity===c.en));b.onclick=()=>{pulseCity=c.en;box.replaceWith(pulse());};chips.append(b);});
  box.append(chips);
  const city=CITIES.find(c=>c.en===pulseCity);
  const ok=t=>!city||city.re.test(t||"");
  /* Google Trends, Gujarat */
  const g=(d.trends||[]).find(t=>t.name==="Gujarat"&&t.ok)||null;
  box.append(el("h4",null,"🔎 ગુજરાતમાં વધતા સર્ચ (Google Trends)"));
  const tg=el("div","lp-g");
  const tr=g?g.items.filter(t=>!t.sports&&ok(t.query+" "+(t.news||[]).map(n=>n.title).join(" "))).slice(0,8):[];
  tr.forEach(t=>{const i=el("div","lp-i");i.append(el("b",null,t.query));
    const m=el("div","m");m.append((t.traffic?t.traffic+" સર્ચ":"વધતું")+" · ");
    if(!(t.news||[]).length)m.append(el("span","gap","ભરોસાપાત્ર આઉટલેટમાં હજી હેડલાઇન નથી: ગૅપ"));else m.append((t.news.length)+" હેડલાઇન મળી");
    i.append(m);
    const im=impact(t.query);if(im.length){i.append(impactChips(im));i.lastChild.style.marginLeft="0";}
    tg.append(i);});
  if(!tr.length)tg.append(el("p","lp-s",g?"આ ફિલ્ટરમાં કોઈ સર્ચ નથી.":"Google Trends નો ડેટા હજી આવ્યો નથી."));
  box.append(tg);
  /* creators and shows beating their own usual */
  const y=d.youtube||{},ins=y.insights||{};
  const vir=(ins.viral||[]).filter(v=>ok(v.title)&&(v.vs_avg||0)>=1.3).sort((a,b)=>(b.vs_avg||0)-(a.vs_avg||0)).slice(0,8);
  box.append(el("h4",null,"▶ ન્યૂઝ ચેનલોની બહાર: પોતાના સામાન્ય કરતાં વધુ જોવાયેલા વીડિયો"));
  const vg=el("div","lp-g");
  vir.forEach(v=>{const i=el("div","lp-i");const a=el("a",null,v.title);a.href=v.url;a.target="_blank";a.rel="noopener noreferrer";const b=el("b");b.append(a);i.append(b);
    const w=v.vs_avg>=2.5?"ઘણું વધારે":"વધારે";i.append(el("div","m",v.channel+" · સામાન્ય કરતાં "+w+" · "+(v.views!=null?Number(v.views).toLocaleString("en-IN")+" વ્યૂ":"")));
    const im=impact(v.title);if(im.length){i.append(impactChips(im));i.lastChild.style.marginLeft="0";}
    vg.append(i);});
  if(!vir.length)vg.append(el("p","lp-s","આ ફિલ્ટરમાં કોઈ વીડિયો નથી. ચેનલ યાદી વધારશો તો અહીં વધુ આવશે."));
  box.append(vg);
  box.append(el("p","lp-s","ચેનલ યાદી youtube_channels.json માં છે. લોકલ ક્રિએટર, વ્લૉગ, પૉડકાસ્ટ, ખેતી કે ગામની ચેનલ ઉમેરવી હોય તો નામ કે લિંક મોકલો."));
  return box;
}

window.VDEC={card,pulse,impact,formatFor};
})();
