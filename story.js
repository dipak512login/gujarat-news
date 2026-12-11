/* Story planner tab: paste a headline or story idea and the AI writes a reporting plan (angles, information needed, questions, sources, BBC-style standards, pictures, subheads, headlines). */
(function(){
const css=`
.pl h2{margin:4px 0 2px;font-family:var(--serif);font-size:23px}
.pl-sub{color:var(--muted);font-size:14.5px;margin:0 0 14px}
.pl-in{width:100%;box-sizing:border-box;font:inherit;font-size:17px;padding:10px 12px;border:1.5px solid var(--line);border-radius:10px;background:var(--bg,#fff);color:var(--ink);resize:vertical;min-height:90px}
.pl-box{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin-bottom:14px}
.pl-note{background:var(--panel);border:1px solid var(--line);border-left:5px solid var(--gold);border-radius:8px;padding:10px 14px;font-size:14.5px;color:var(--muted)}
.pl-note b{color:var(--ink)}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
let pText="";
function renderPlan(){
  const page=$("page");page.innerHTML="";
  $("hint").textContent="Paste a headline or story idea. AI plans the story: angles, what information to collect, who to ask, and standards to follow.";
  const root=el("div","pl");
  root.append(el("h2",null,"Story planner"),el("p","pl-sub","For reporters and editors. Works in Gujarati and English. Paste the headline or story idea and press Plan story for me."));
  const b=el("div","pl-box"),ta=document.createElement("textarea");ta.className="pl-in";ta.placeholder="Paste the headline or the story idea here, for example: Surat diamond workers protest over unpaid wages";ta.value=pText;b.append(ta);
  ta.addEventListener("input",()=>{pText=ta.value;});
  const aiPrompt=()=>{const t=ta.value.trim().slice(0,3000);if(!t)return"";
    return "You are a senior news editor at a Gujarati digital newsroom. A reporter has this headline or story idea. Build a practical reporting plan for exactly this story. Follow the principles of the BBC Editorial Guidelines: accuracy (verify with two independent sources or the original document, say who told us what, separate fact from claim), impartiality (include the main views fairly), fairness and right of reply (give anyone accused a fair chance to respond), harm and offence, privacy and consent (extra care with children and victims), and careful reporting of crime, suicide and sexual offences.\n\nGive these sections, in this order:\n1. Story type: what kind of story this is, in one line.\n2. Angles: 4 different ways to tell it (for example human story, explainer, accountability, local impact, data). One line each, then which one you would lead with and why.\n3. Information needed: the exact facts, numbers, documents and dates we must collect for this story (specific, not generic).\n4. Questions to ask: 8 specific questions for the people involved.\n5. Who to call: the specific people, offices and documents to check, and why. Include the other side or the person affected.\n6. Verify first: what must be confirmed before publishing, and what is still unknown.\n7. BBC-style standards check: which of the principles above apply to THIS story and exactly what to do about each. Name any legal or sensitivity risk to check with the editor or legal desk. Do not give legal advice.\n8. Pictures and video: what to shoot or get, and what not to show.\n9. Subheads: 4 to 5 subheads in Gujarati and English.\n10. Headlines: 3 options, 35 to 85 characters.\n\nRules:\n- Write in Gujarati if the idea is in Gujarati, otherwise English (subheads in both).\n- Use only facts in the idea below. Do not invent names, numbers, quotes or events. If something is unknown, say it needs checking.\n- Be specific to this story, not a generic checklist.\n\nStory idea: "+t;};
  b.append(window.AIBAR?AIBAR.make(aiPrompt,"AI reporting plan",{key:"plan",plan:true,btn:"🗂 Plan story for me"}):el("p",null,"The AI bar did not load. Refresh the page."));
  root.append(b);
  const n=el("div","pl-note");n.innerHTML="<b>How to read this.</b> The AI follows the principles in the BBC's published Editorial Guidelines (accuracy, impartiality, fairness and right of reply, harm and offence, privacy, reporting crime). It is not an official BBC tool and does not replace your editor, your own guidelines or the legal desk. Legal points such as naming victims or minors must be checked with your legal team.";root.append(n);
  page.append(root);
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
