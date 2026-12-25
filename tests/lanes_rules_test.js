global.document={createElement:()=>({}),head:{appendChild(){}}};global.window={};
require('../lanes.js');
const L=window.LANES;
const cases=[
 // [label, title, section, expectedLane, low?]
 ["1 TET-3 recruitment","Gujarat to recruit physical education teachers after 17 years as TET-3 notification issued","gujarat","push"],
 ["1g TET-3 (Gujarati)","ગુજરાતમાં 17 વર્ષ બાદ શારીરિક શિક્ષણના શિક્ષકોની ભરતી, ટેટ-3 જાહેર","gujarat","push"],
 ["2 Amit Shah visit","Amit Shah's three-day Gujarat visit: Union Home Minister to inaugurate projects in Gandhinagar","gujarat","consider"],
 ["2g Amit Shah (Gujarati)","અમિત શાહનો ત્રણ દિવસનો ગુજરાત પ્રવાસ, ગાંધીનગરમાં લોકાર્પણ","gujarat","consider"],
 ["3 Bank cyber","Bank of India, CSB Bank hit by cyber breach: what account holders should do","national","consider"],
 ["4 flydubai homecoming","flydubai pilot from Gujarat gets emotional homecoming in his village","gujarat","consider"],
 ["5 VGGS MoUs","Vibrant Gujarat Regional Conference: 59 MoUs signed, 52,000 jobs promised","gujarat","hold"],
 ["5g VGGS (Gujarati)","વાઇબ્રન્ટ ગુજરાત: 59 એમઓયુ, 52,000 નોકરીઓનો દાવો","gujarat","hold"],
 ["6 Adani school festival","Adani International School hosts IB Festival of Hope in Ahmedabad","gujarat","never"],
 ["7 Dal Lake fire","Houseboats gutted in massive fire at Dal Lake in Srinagar","national","never"],
 ["8 Himachal quake","Earthquake of magnitude 4.8 jolts Kangra in Himachal Pradesh","national","never"],
 ["9a Temple foundation stone","CM Bhupendra Patel performs foundation stone ceremony of temple in Gandhinagar","gujarat","never"],
 ["9b Industrial Expo","Industrial Expo-2026 begins in Vadodara","gujarat","never"],
 ["9g Expo (Gujarati)","વડોદરામાં ઇન્ડસ્ટ્રિયલ એક્સ્પો-2026નો પ્રારંભ","gujarat","never"],
 ["hotel opening PR","IHCL Opens 50-Room Ginger Vadodara in Sayajigunj","gujarat","never"],
 ["store opening PR","Reliance opens new showroom in Surat","gujarat","never"],
 ["hotel fire still news","Fire at hotel in Surat kills five, owner detained","gujarat","push"],
 ["hotel workers strike","Hotel workers strike in Ahmedabad over unpaid wages","gujarat","consider"],
 ["10 BGIS gaming","BGIS 2027 gaming tournament begins in Surat","gujarat","never"],
 // extra checks from the brief and edge cases
 ["Modi tribute","PM Modi pays tribute to Atal Bihari Vajpayee on birth anniversary","national","consider",true],
 ["Botad elopement","Botad: couple eloped, family files complaint","gujarat","never"],
 ["routine theft","Ahmedabad: two held for chain snatching in Navrangpura","gujarat","never"],
 ["crime big","Surat: paper leak scam, SIT formed, 12 arrested","gujarat","consider"],
 ["Gujarat bus accident 8 dead","Eight killed as bus overturns near Saputara in Dang, Gujarat","gujarat","push"],
 ["weather Gujarat","Cold wave grips Gujarat, IMD issues alert for Kutch and Saurashtra","gujarat","push"],
 ["forecast Gujarati (not fire)","ગુજરાતમાં આગામી ત્રણ દિવસ હવામાનની આગાહી: ઠંડીનો ચમકારો","gujarat","push"],
 ["former minister (not flood)","પૂર્વ મંત્રીએ કોંગ્રેસમાંથી રાજીનામું આપ્યું","gujarat","consider"],
 ["Tata not TAT","ટાટા મોટર્સના નવા પ્લાન્ટ અંગે જાહેરાત","gujarat","consider"],
 ["HC order","Gujarat High Court orders state to pay compensation to flood victims","gujarat","push"],
 ["national no link","RBI keeps repo rate unchanged, says governor","national","consider",true],
 ["Delhi fire w/ deaths>=10","Fire at Delhi factory kills 12","national","consider",null],
 ["cricket","India beat Australia in thrilling T20 match","national","never"],
 ["bank fraud arrests (routine)","Cyber fraud gang held in Surat for duping 20 people","gujarat","never"],
];
let bad=0;
for(const [label,title,sec,exp,low] of cases){
  const r=L.classify({title,text:"",section:sec,cities:[],sources:[]});
  let ok=r.lane===exp; if(low===true) ok=ok&&r.low;
  if(low===null) ok=true;
  console.log((ok?"PASS ":"FAIL ")+label.padEnd(32)+" -> "+r.lane+(r.low?"(low)":"")+" ["+r.rule+"]"+(ok?"":"  expected "+exp));
  if(!ok)bad++;
}
// duplicate merge
const mk=(t,src,pub,sec)=>({section:sec||"gujarat",title:t,lang:"en",latest:pub,summary:"",cities:[],topics:[],priority:[],boost:0,items:[{title:t,link:"x",source:src,published:pub}]});
const now=new Date().toISOString();
const cl=[mk("Amit Shah arrives in Gujarat on three-day visit","TOI",now),mk("Amit Shah to inaugurate projects during Gujarat visit","HT",now),mk("અમિત શાહ ત્રણ દિવસના ગુજરાત પ્રવાસે","Sandesh",now),mk("Rain alert for Saurashtra","TOI",now),mk("Gujarat cabinet approves new policy for solar farms","DB",now)];
const m=L.mergeDuplicates(cl);
console.log("merge:",cl.length,"->",m.length, m.map(c=>c.items.length).join(","));
if(m.length!==3)bad++;
// 'Ahir conference' variants
const ah=[mk("Ahir conference in Junagadh: Akhilesh Yadav invited","A",now),mk("જૂનાગઢમાં આહીર સંમેલન, અખિલેશ યાદવ આમંત્રિત","B",now)];
console.log("ahir merge:",L.mergeDuplicates(ah).length);
if(L.mergeDuplicates(ah).length!==1)bad++;
console.log(bad?("FAILED "+bad):"ALL OK");process.exit(bad?1:0);
