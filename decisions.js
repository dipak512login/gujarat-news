/* Editor decisions log. Stored in THIS browser only (localStorage); nothing is sent anywhere.
   Used by Today's stories (assign / watch / skip), Discover (made / skipped) and YouTube ideas (made / skipped).
   Every entry carries the editor's name and a reason, so the weekly review can show decisions, reasons and misses.
   To keep a shared log for the whole team we would need a small backend; until then each editor can copy the log as a table. */
(function(){
"use strict";
const KEY="gn.log.v1",NAME="gn.editor",CAP="gn.cap.";
const SKIP_REASONS=[["not_gujarat","Not enough for Gujarat"],["low_impact","Low impact"],["no_angle","No BBC angle"],["pr_only","PR only"],["cannot_verify","Cannot verify"],["no_capacity","No capacity"],["legal_hold","Legal hold"],["watch_trigger","Watch: until a trigger"],["better_text","Better as text"]];
const lsGet=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true;}catch(e){return false;}};
const istDay=d=>new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata"}).format(d||new Date());
const istTime=d=>new Intl.DateTimeFormat("en-IN",{timeZone:"Asia/Kolkata",day:"numeric",month:"short",hour:"numeric",minute:"2-digit",hour12:true}).format(new Date(d));

function who(){return String(lsGet(NAME,"")||"").trim();}
function setWho(n){lsSet(NAME,String(n||"").trim().slice(0,40));}
function all(){const l=lsGet(KEY,[]);return Array.isArray(l)?l:[];}
function log(e){
  const l=all();
  const row=Object.assign({t:new Date().toISOString(),day:istDay(),who:who()},e);
  l.push(row);
  while(l.length>2000)l.shift();                           /* keep the newest 2000 decisions */
  lsSet(KEY,l);
  return row;
}
/* the latest decision for a story (an "undo" entry cancels the one before it) */
function last(title,kind){
  const l=all();
  for(let i=l.length-1;i>=0;i--){
    const r=l[i];
    if(r.title!==title||(kind&&r.kind!==kind))continue;
    if(r.act==="undo")return null;
    return r;
  }
  return null;
}
function capacity(){return +lsGet(CAP+istDay(),0)||0;}
function setCapacity(n){lsSet(CAP+istDay(),Math.max(0,Math.min(99,parseInt(n,10)||0)));}
/* points committed today: the latest decision of each story, if it was an assignment */
function committed(){
  const seen=new Map();
  all().filter(r=>r.day===istDay()&&r.kind==="today").forEach(r=>{
    if(r.act==="undo")seen.delete(r.title);else seen.set(r.title,r);
  });
  let pts=0,n=0;seen.forEach(r=>{if(r.act==="assign"){pts+=+r.points||0;n++;}});
  return {points:pts,count:n};
}
function table(rows){
  const head=["સમય (IST)","સંપાદક","વિભાગ","નિર્ણય","કારણ","લેન","સ્ટોરી","માલિક","ડેડલાઇન","પ્રયાસ","લિંક"];
  const L=rows||all();
  return [head.join("\t")].concat(L.map(r=>[istTime(r.t),r.who||"",r.kind||"",r.act||"",r.reasonText||r.reason||"",r.lane||"",String(r.title||"").replace(/\s+/g," "),r.owner||"",r.deadline||"",r.points||"",r.link||""].join("\t"))).join("\n");
}
function reasonText(code){const r=SKIP_REASONS.find(x=>x[0]===code);return r?r[1]:code||"";}
window.DEC={who:who,setWho:setWho,log:log,all:all,last:last,capacity:capacity,setCapacity:setCapacity,committed:committed,table:table,reasonText:reasonText,SKIP_REASONS:SKIP_REASONS,istDay:istDay,istTime:istTime};
})();
