/* AI guide tab: one page that says what each AI button is for, when to use it, and the newsroom rules. Reads the same list the buttons use. */
(function(){
const css=`.gd h2{margin:4px 0 2px;font-family:var(--serif);font-size:23px}
.gd .gs{color:var(--muted);font-size:15px;margin:0 0 14px}
.gd .gc{background:var(--panel);border:1px solid var(--line);border-left:6px solid #e8590c;border-radius:14px;padding:12px 16px;margin-bottom:10px}
.gd .gn{font-size:18px;font-weight:800}.gd .gw{font-size:13px;color:var(--muted);margin-bottom:4px}
.gd .gt{font-size:15px;line-height:1.6}.gd .gt b{color:var(--ink)}
.gd .rule{background:var(--panel);border:1px solid var(--line);border-left:6px solid #c2255c;border-radius:14px;padding:12px 16px;margin:14px 0;font-size:15px;line-height:1.6}`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
function render1(){
  const page=$("page");page.innerHTML="";
  $("hint").textContent="AI બટનો શેના માટે છે, ક્યારે વાપરવા અને કયા નિયમો પાળવા.";
  const root=el("div","gd");
  root.append(el("h2",null,"AI શું કરી શકે?"),el("p","gs","દરેક AI બટન નારંગી-ગુલાબી AI સહાયક કાર્ડમાં છે. અહીં બધાની યાદી છે."));
  const r=el("div","rule");r.innerHTML="<b>પહેલાં આ નિયમો:</b><br>• AI નો જવાબ ડ્રાફ્ટ છે, તૈયાર સ્ટોરી નથી. દરેક હકીકત, આંકડો અને સ્ત્રોત તપાસો.<br>• અપ્રકાશિત સ્ટોરી, સ્ત્રોતનાં નામ અને પીડિત કે સગીરની વિગતો AI માં ન નાખો (ન્યૂઝરૂમ નીતિ).<br>• Top News નો AI ક્રમ ફક્ત તમારી સ્ક્રીન પર દેખાય છે, બીજાને નહીં.<br>• જવાબ પેજ રિફ્રેશ કરો ત્યાં સુધી રહે છે, પછી જતો રહે છે. જરૂરી હોય તે કૉપી કરી લો.";
  root.append(r);
  const I=(window.AIBAR&&AIBAR.INFO)||{};
  Object.keys(I).forEach(k=>{const i=I[k],c=el("div","gc");
    c.append(el("div","gn",i.name),el("div","gw","ક્યાં: "+i.where));
    const t=el("div","gt");t.innerHTML="";t.append(document.createTextNode(i.what+" "));
    const a=el("div"),b=el("div");a.append(el("b",null,"ક્યારે વાપરવું: "),document.createTextNode(i.when));b.append(el("b",null,"શું મળશે: "),document.createTextNode(i.get));
    c.append(t,a,b);root.append(c);});
  page.append(root);
}
const nav=document.querySelector("nav.views"),btn=document.createElement("button");
btn.className="view";btn.setAttribute("role","tab");btn.id="v-guide";btn.setAttribute("aria-selected","false");btn.textContent="AI guide";
nav.appendChild(btn);viewBtns.guide=btn;btn.onclick=()=>{state.view="guide";render();};
const baseRender=window.render;
window.render=function(){
  baseRender();
  if(state.view!=="guide")return;
  ["secs","controls","windows","mins","ages","types","themes","regions","cities","langs","allage","rsec","prio","boostrow","geos","sportsrow","qrow"].forEach(i=>{const e=$(i);if(e)e.hidden=true;});
  $("src").hidden=true;setNote("");$("count").textContent="";setMsg("");
  $("app").style.setProperty("--sec","#c2410c");
  render1();
};
})();
