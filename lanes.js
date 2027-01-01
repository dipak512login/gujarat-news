/* Plain-rule lanes for the news tabs: Push / Consider / Hold / Never show. No scores, no weights.
   Every decision is one rule with a one-line reason a journalist can argue with. English and Gujarati words.
   Rules run top to bottom; the first one that matches decides. To change a rule, edit the RULES list below.
   Also merges duplicate cards (one event, one card). Nothing here is saved or published; it only changes what is shown. */
(function(){
"use strict";

/* ---------- helpers ---------- */
const nd=s=>String(s||"").replace(/[૦-૯]/g,c=>String("૦૧૨૩૪૫૬૭૮૯".indexOf(c)));
const low=s=>nd(s).toLowerCase();
const rx=(en,gu)=>new RegExp((en?"(?:\\b(?:"+en+")\\b)":"(?!)")+(gu?"|(?:"+gu+")":""),"i");

/* Gujarat link: a Gujarat place or person in the text, or the card sits in the Gujarat section */
const GUJ=rx("gujarat|gujarati|ahmedabad|surat|vadodara|baroda|rajkot|gandhinagar|bhavnagar|jamnagar|junagadh|kutch|kachchh|bharuch|nadiad|mehsana|palanpur|banaskantha|sabarkantha|morbi|botad|amreli|porbandar|dwarka|somnath|narmada|valsad|vapi|navsari|dahod|godhra|panchmahal|aravalli|himmatnagar|saurashtra|gift city|bhupendra patel|gsrtc|gpsc|gsssb|gtu",
 "ગુજરાત|અમદાવાદ|સુરત|વડોદરા|રાજકોટ|ગાંધીનગર|ભાવનગર|જામનગર|જૂનાગઢ|કચ્છ|ભરૂચ|આણંદ|નડિયાદ|મહેસાણા|પાટણ|પાલનપુર|બનાસકાંઠા|સાબરકાંઠા|મોરબી|બોટાદ|અમરેલી|પોરબંદર|દ્વારકા|સોમનાથ|નર્મદા|વલસાડ|વાપી|નવસારી|દાહોદ|ગોધરા|પંચમહાલ|અરવલ્લી|હિંમતનગર|સૌરાષ્ટ્ર|ભૂપેન્દ્ર પટેલ");

/* ---------- the rules ---------- */
const SPORTS=rx("cricket|ipl|t20|t-20|odi|test series|fifa|football|kabaddi|hockey|badminton|tennis|wicket|batter|bowler|ranji|vijay hazare|world cup|premier league|olympic|medal tally|esports|e-sports|bgis|bgmi|battlegrounds|free fire|valorant|gaming tournament|gaming festival|gamers",
 "ક્રિકેટ|આઇપીએલ|આઈપીએલ|ટી20|ફૂટબોલ|કબડ્ડી|હોકી|બેડમિન્ટન|ટેનિસ|ઓલિમ્પિક|વિજય હઝારે|રણજી|એસ્પોર્ટ્સ|ગેમિંગ ટુર્નામેન્ટ|ગેમિંગ ફેસ્ટિવલ");
const PRIVATE=rx("elope|elopes|eloped|elopement|love affair|extra-marital|extramarital",
 "ભાગીને લગ્ન|પ્રેમી પંખીડા|પ્રેમ પ્રકરણ|લવ અફેર|ભગાડી|ભાગી ગયા|ભાગી ગઈ|ભાગી ગયું");
const MOU=rx("mous?|memorandum|vibrant gujarat|vggs|investment summit|investors'? summit|global summit|signs? pacts?|letters? of intent",
 "એમઓયુ|સમજૂતી કરાર|વાઇબ્રન્ટ ગુજરાત|વાયબ્રન્ટ ગુજરાત|રોકાણ કરાર|રોકાણકાર સમિટ");
const VIP=rx("amit shah|home minister|narendra modi|\\bpm modi\\b|prime minister|president murmu|droupadi murmu|rajnath|nirmala|j\\.? ?p\\.? nadda|rahul gandhi|kejriwal|yogi adityanath|union minister",
 "અમિત શાહ|ગૃહમંત્રી|નરેન્દ્ર મોદી|વડાપ્રધાન|વડા પ્રધાન|પ્રધાનમંત્રી|મોદી|રાષ્ટ્રપતિ|મુર્મુ|રાજનાથ|નડ્ડા|રાહુલ ગાંધી|કેજરીવાલ|કેન્દ્રીય મંત્રી");
const VISIT=rx("visit|visits|visiting|will visit|arrives|arrival|tour|three-day|two-day|day-long|to inaugurate|will inaugurate|roadshow|road show",
 "પ્રવાસ|મુલાકાત|આગમન|પધારશે|રોડ શો|ત્રિદિવસીય|દ્વિદિવસીય");
const CYBER=rx("cyber ?(?:attack|breach|security incident)|data breach|data leak|hacked|hack(?:ing)? attack|ransomware|server breach",
 "સાયબર હુમલો|ડેટા લીક|હેક|રેન્સમવેર");
const CYBER_WHO=rx("bank|customers?|account holders?|upi|app|wallet|insurance|mobile users",
 "બેંક|ખાતેદાર|ગ્રાહક|યુપીઆઈ|એપ|વીમા");
const HUMAN=rx("homecoming|returns? (?:home|to hometown|to village)|hometown|emotional (?:welcome|reunion)|pilot from|nri|diaspora|overseas gujarati|gujarati-origin|gujarati origin|reunion",
 "વતન|ઘરે પરત|પરત ફર્યા|ભાવુક સ્વાગત|એનઆરઆઈ|પ્રવાસી ગુજરાતી|વિદેશી ગુજરાતી|પાઇલટ");
const RITUAL=rx("pays? (?:tribute|homage)|tributes?|paid (?:tribute|homage)|homage|garland|birth anniversary|death anniversary|punyatithi|jayanti|greets|extends wishes|wishes (?:on|for)|condolences",
 "શ્રદ્ધાંજલિ|પુષ્પાંજલિ|પુષ્પાંજલી|જન્મજયંતી|જન્મ જયંતી|પુણ્યતિથિ|હારતોરા|શુભેચ્છા|ભાવાંજલિ");
const PR=rx("(?:school|college|university|institute)[^.|]{0,60}(?:festival|annual day|annual function|fest|celebrat\\w+)|(?:festival|fest) of [a-z ]+|annual day|annual function|inaugurat\\w*|foundation stone|bhoomi ?pujan|bhumi ?pujan|shilanyas|expos?|trade fairs?|exhibition (?:begins|opens|inaugurated)|award ceremony|awards? night|felicitat\\w+|launch(?:es|ed)? (?:of )?(?:new )?(?:product|model|brand|collection|store|showroom)|(?:opens?|opened|launch(?:es|ed)?|unveil(?:s|ed)?|inaugurat\\w*) (?:its |a |an |the |new )*(?:\\d+[- ](?:room|key|bed|seater)\\s+)?(?:\\w+ ){0,3}(?:hotel|resort|restaurant|cafe|store|showroom|outlet|branch|mall|franchise|clinic|salon)|\\d+[- ](?:room|key) (?:hotel|resort)|(?:opens?|opened|launch(?:es|ed)?) [^.|]{0,25}\\d+[- ](?:room|key)|(?:hotel|resort|restaurant|store|showroom|branch)s? (?:opens|opened|launched|inaugurated)|brand ambassador|ribbon|unveil(?:s|ed)? (?:statue|logo)|grand opening",
 "લોકાર્પણ|ખાતમુહૂર્ત|શિલાન્યાસ|ભૂમિપૂજન|ઉદ્ઘાટન|એક્સ્પો|એક્સપો|પ્રદર્શનનો પ્રારંભ|વાર્ષિકોત્સવ|વાર્ષિક દિન|સન્માન સમારોહ|એવોર્ડ સમારોહ|ઇન્ટરનેશનલ સ્કૂલ|શાળામાં[^.|]{0,40}(?:મહોત્સવ|ઉજવણી)|(?:સ્કૂલ|શાળા|કોલેજ)[^.|]{0,40}ફેસ્ટિવલ|બ્રાન્ડ એમ્બેસેડર|શોરૂમ ઓપનિંગ|પ્રોડક્ટ લોન્ચ|નવી કાર લોન્ચ");
const LOCALEV=rx("(?:honou?red|felicitated|felicitation|dance competition|quiz competition|mann ki baat|satsang|bhajan sandhya|lok ?dayro)",
 "સન્માન(?!\\s*નિધિ)|સન્માનિત|સન્માનીત|સ્નેહ ?મિલન|પારિવારિક મિલન|મન કી બાત|મનકી બાત|સત્સંગ|ભજન સંધ્યા|લોકડાયરો|શોભાયાત્રા|કોમ્પીટીશન|કોમ્પિટિશન|(?:સ્પર્ધા|કાર્યક્રમ|સમારોહ|મહોત્સવ|શિબિર|સેમિનાર|વર્કશોપ|મિલન)[^.|]{0,40}(?:યોજાય|યોજાઈ|યોજાયો|યોજાયું|આયોજન)|(?:યોજાય|યોજાઈ|યોજાયો|યોજાયું|આયોજન)[^.|]{0,40}(?:સ્પર્ધા|કાર્યક્રમ|સમારોહ|મહોત્સવ|શિબિર|સેમિનાર|વર્કશોપ|મિલન)");
const INSPECT=rx("inspection|inspects|inspected|surprise check",
 "નિરીક્ષણ|ઇન્સ્પેક્શન|ઈન્સ્પેક્શન|ચેકીંગ કર્યું|ચેકિંગ કર્યું|ખખડાવ્યા");
const CONSEQ=rx("jobs?|recruit\\w*|vacanc\\w+|hiring|employment|water supply|bus service|flights?|train|metro|hospital|beds|scholarship|subsid\\w+|compensation|relief|prices?|fares?",
 "નોકરી|ભરતી|રોજગાર|પાણી પુરવઠો|બસ સેવા|ફ્લાઇટ|ટ્રેન|મેટ્રો|હોસ્પિટલ|સ્કોલરશિપ|સહાય|વળતર|ભાવ|ભાડું");
const DISTANT=rx("fires?|blaze|gutted|quakes?|earthquakes?|tremors?|landslides?|avalanches?|cloudburst|bus accident|road accident|collision|blasts?|explosions?|floods?|flash floods?|stampede|boat capsize|derail\\w*|house ?boats?|cylinder blast",
 "આગ લાગ|ભીષણ આગ|આગની ઘટના|આગમાં|ભૂકંપ|ભૂસ્ખલન|વાદળ ફાટ|બ્લાસ્ટ|વિસ્ફોટ|પૂર આવ|પૂરમાં|પૂરના|નાસભાગ|અકસ્માત|હાઉસબોટ|ટ્રેન પલટી");
const CRIME=rx("arrest\\w*|held (?:for|in|from|by)|booked|robbery|robbed|theft|stolen|burglary|murder\\w*|stabb\\w+|assault\\w*|molest\\w*|rape\\w*|accused|chain snatch\\w*|loot\\w*|dacoity|thrashed|beaten|gang ?war|kidnap\\w*|extortion|bootleg\\w*|liquor|drunk|cheating|dup(?:e|ed|es|ing)|fraudsters?",
 "બળાત્કાર|છેડતી|ચોરી|લૂંટ|હત્યા|ધરપકડ|મારામારી|છરી|અપહરણ|ખંડણી|દારૂ|છેતરપિંડી|ઝડપાયા|ઝડપાયો|ઝડપાઈ|આરોપી");
const ESCAL=rx("scam|racket|network|spurious|hooch|custodial|encounter|riot|communal|minor|child|girl aged|dalit|rights|suspended|\\bsit\\b|cbi|\\bed\\b|\\bnia\\b|high court|supreme court|verdict|sentenced|convicted|crore|systemic|negligence|police (?:failure|inaction)|paper leak|recruitment scam",
 "કૌભાંડ|રેકેટ|લઠ્ઠાકાંડ|કસ્ટોડિયલ|એન્કાઉન્ટર|રમખાણ|કોમી|સગીર|બાળકી|દલિત|સસ્પેન્ડ|હાઈકોર્ટ|હાઇકોર્ટ|સુપ્રીમ|સજા|દોષિત|કરોડ|બેદરકારી|પેપર લીક");
const SENSITIVE=rx("minor|child|girl aged|rape|molest|communal|riot|caste|dalit|suicide|victim",
 "સગીર|બાળકી|બળાત્કાર|છેડતી|કોમી|રમખાણ|જાતિ|દલિત|આત્મહત્યા|પીડિત");
const COURT=rx("(?:high court|supreme court|\\bhc\\b|\\bsc\\b|gujarat hc)[^.|]{0,80}(?:order|orders|directs|verdict|quash\\w*|rules|ruling|stays|strikes down|notice)|(?:order|verdict|ruling)[^.|]{0,60}(?:high court|supreme court)",
 "(?:હાઈકોર્ટ|હાઇકોર્ટ|સુપ્રીમ કોર્ટ|સુપ્રીમ)[^.|]{0,60}(?:આદેશ|ચુકાદો|નોટિસ|નિર્દેશ|સ્ટે|ફટકાર)|(?:આદેશ|ચુકાદો)[^.|]{0,40}(?:હાઈકોર્ટ|હાઇકોર્ટ|સુપ્રીમ)");
const GOVT=rx("cabinet (?:approves|decision|clears)|ordinance|bill passed|new policy|new rules|notification (?:issued|released)|gr issued|government (?:announces|decides|approves)|state government (?:announces|decides|approves)|election results?|bypoll results?|poll results?|mandate",
 "કેબિનેટ(?:ની)? (?:બેઠક|નિર્ણય)|કેબિનેટે|વટહુકમ|નવી નીતિ|નવા નિયમ|પરિપત્ર|જાહેરનામું|ચૂંટણી પરિણામ|પેટાચૂંટણી પરિણામ|સરકારે જાહેર|સરકારનો નિર્ણય");
const SERVICE=rx("recruit\\w*|vacanc\\w+|bharti|hiring|jobs?|\\btet\\b|\\btat\\b|htat|gpsc|gsssb|gsssb|admit card|exam (?:date|schedule|result|timetable)|results? declared|admissions?|scholarship|last date|deadline|apply (?:online|by|before)|eligib\\w+|subsid\\w+|scheme|yojana|pension|ration|\\bmsp\\b|crop insurance|farmers?|compensation|price (?:cut|hike|rise|drop)|petrol|diesel|cylinder|electricity|power (?:cut|tariff|bill)|water (?:supply|shortage|crisis)|property tax|tax relief|bus (?:service|route|fare)|train|metro|health advisory|dengue|swine flu|vaccin\\w+|ayushman|ma card|kyc|aadhaar|pan card|refund",
 "ભરતી|નોકરી|રોજગાર|ટેટ|ટાટ(?!ા)|જીપીએસસી|જીએસએસએસબી|પરીક્ષા|પરિણામ જાહેર|પ્રવેશ|સ્કોલરશિપ|છેલ્લી તારીખ|અરજી|યોજના|પેન્શન|રેશન|ટેકાના ભાવ|પાક વીમો|ખેડૂત|સહાય|વળતર|પેટ્રોલ|ડીઝલ|ગેસ સિલિન્ડર|વીજળી|વીજ બિલ|પાણી પુરવઠો|પાણીની સમસ્યા|પાણીની તંગી|પાણી કાપ|મિલકત વેરો|બસ સેવા|ટ્રેન|મેટ્રો|ડેન્ગ્યુ|રસી|આયુષ્માન|રિફંડ|શિક્ષક|શિક્ષણ સહાયક");
const WEATHER=rx("cold wave|heat ?wave|cyclone|unseasonal rain|rain alert|red alert|orange alert|yellow alert|\\bimd\\b|monsoon|rainfall|mercury|temperature (?:drops|dips|rises)|fog|kharif|rabi|sowing|mandi|apmc|groundnut|cotton prices|castor|cumin|jeera",
 "કડકડતી ઠંડી|ઠંડીનો ચમકારો|શીતલહેર|હીટવેવ|માવઠું|કમોસમી|વાવાઝોડું|હવામાન|આગાહી|ચોમાસું|વરસાદ|તાપમાન|ધુમ્મસ|વાવણી|મગફળી|કપાસ|એપીએમસી|જીરું|એરંડા");
const DIASPORA=rx("visa|immigration|h-?1b|green card|tariff|remittance|deport\\w*|gujaratis? (?:abroad|in (?:us|usa|canada|uk|australia))",
 "વિઝા|ઇમિગ્રેશન|ડિપોર્ટ|ગ્રીન કાર્ડ|ટેરિફ|વિદેશમાં ગુજરાતી");

const FILLER=rx("horoscope|rashifal|zodiac|happy new year|new year(?:'s)? (?:party|celebrations?|eve|wishes|resolutions?)|welcomes? 20\\d\\d",
 "રાશિફળ|ભવિષ્યવાણી|જન્માક્ષર|નવા વર્ષની ઉજવણી|ન્યૂ યર સેલિબ્રેશન|હેપ્પી ન્યૂ યર|ઉમળકાભેર 20\\d\\d|20\\d\\dને આવકાર");
const CHANGES=rx("(?:from|starting|effective|beginning) (?:today|tomorrow|midnight|january 1|1 january|jan\\.? 1|1st)|changes? (?:from|starting|effective) today|new rules? (?:from|come|take|kick)|(?:comes?|come|coming|takes?|taking) (?:into )?(?:force|effect)|from today[^.|]{0,40}(?:rules?|changes?|prices?|fares?|charges?)|what changes",
 "આજથી|1 જાન્યુઆરીથી|નવા નિયમ|ફેરફારો? થઈ રહ્યા|ફેરફાર લાગુ|લાગુ થશે|લાગુ થયા|અમલમાં");
const EVERGREEN=rx("how to apply|step[- ]by[- ]step|documents? required|eligibility criteria|everything you need to know|home remedies|tips (?:to|for)|know the process|benefits of",
 "જાણો (?:અરજીની|કેવી રીતે|પ્રક્રિયા|પાત્રતા|યોજના|સંપૂર્ણ)|અરજીની રીત|અરજી પ્રક્રિયા|જરૂરી દસ્તાવેજો|ઘરેલુ ઉપાય|ફાયદા");
const CHANGEW=rx("deadline|last date|extended|hike|cut|increase|decrease|raised|lowered|announced|declared|released|notified|new rate|from (?:today|tomorrow)|begins?|starts?|ends?",
 "છેલ્લી તારીખ|મુદત|વધારો|ઘટાડો|જાહેર કર્યું|જાહેર થયું|જાહેર થયા|શરૂ થ|આજથી|નવા દર|લંબાવ");
const ABROAD=rx("indians? (?:missing|killed|dead|stranded|trapped|held|detained|among|crew)|indian (?:sailors?|crew|nationals?|students?)|sailors?|crew members?|hormuz|oil tanker|crude(?: oil)? prices?|oil prices?|fuel prices?",
 "ભારતીયો?[^.|]{0,30}(?:ગુમ|મોત|ફસાયા|અટવાયા|નાવિક)|નાવિક|હોર્મુઝ|ઓઈલ ટેન્કર|ઓઇલ ટેન્કર|ક્રૂડ ઓઈલ|ક્રૂડના ભાવ");
const POLIT=rx("chief minister|\\bcm\\b|cabinet|assembly|election|by-?poll|\\bbjp\\b|congress|\\baap\\b|minister|mla|\\bmp\\b|sarpanch|local body|municipal",
 "મુખ્યમંત્રી|કેબિનેટ|વિધાનસભા|ચૂંટણી|પેટાચૂંટણી|ભાજપ|કોંગ્રેસ|આમ આદમી|મંત્રી|ધારાસભ્ય|સાંસદ|પાલિકા|પંચાયત");

/* A rule: id, lane, test(ctx), reason in Gujarati, reason in English. First match wins. */
const RULES=[
 {id:"sports",lane:"never",t:c=>SPORTS.test(c.text),gu:"રમત/એસ્પોર્ટ્સ: સમાચાર ફીડમાં નહીં (સંપાદક જાતે ઉમેરી શકે)",en:"Sports/esports: not in news feeds (an editor can add one by hand)"},
 {id:"private",lane:"never",t:c=>PRIVATE.test(c.text),gu:"અંગત જીવનની ઘટના: જાહેર અસર નથી",en:"Private-life item: no public consequence"},
 {id:"filler",lane:"never",t:c=>FILLER.test(c.text)&&c.deaths<1,gu:"કૅલેન્ડર/રાશિફળ/ઉજવણીનું ભરણું: સમાચાર નથી",en:"Calendar filler (horoscope, New Year celebration): not news"},
 {id:"changes",lane:"push",t:c=>CHANGES.test(c.text)&&!PR.test(c.text)&&!SPORTS.test(c.text),gu:"આજથી શું બદલાય છે: લોકોના જીવનને સીધી અસર કરતા નવા નિયમ/ફેરફાર",en:"What changes today: new rules or changes that affect people directly"},
 {id:"mou",lane:"hold",t:c=>MOU.test(c.text),gu:"MoU/સમિટ: નોકરી-રોકાણ સાચાં સાબિત થાય ત્યાં સુધી PR. પહેલાં ચકાસો",en:"MoU/summit: PR until the jobs and investment are verified"},
 {id:"visit",lane:"consider",t:c=>VIP.test(c.text)&&VISIT.test(c.text),gu:"VIP મુલાકાત: નિર્ણય કે અસર આવે ત્યારે જ આગળ વધારો",en:"VIP visit: push only when it brings a decision or consequence for Gujarat"},
 {id:"cyber",lane:"consider",t:c=>CYBER.test(c.text)&&CYBER_WHO.test(c.text),gu:"સાયબર ઘટના: ગ્રાહકે શું કરવું તે સર્વિસ એંગલ અને તાજી ચકાસણી સાથે જ લો",en:"Cyber incident: only as a service story (what customers should do) with fresh checks"},
 {id:"human",lane:"consider",t:c=>HUMAN.test(c.text)&&!SERVICE.test(c.text.replace(/flights?|train|metro/gi,"")),gu:"માનવીય/ડાયસ્પોરા: ગુજરાત સાથે સંબંધ અને અમારી પોતાની વિગત તપાસો",en:"Human/diaspora: check the Gujarat link and our own detail"},
 {id:"ritual",lane:"consider",low:true,t:c=>RITUAL.test(c.text),gu:"નિયમિત વિધિ/શ્રદ્ધાંજલિ: બધા આઉટલેટ્સનું એકસરખું, અમારું ઉમેરણ નથી",en:"Routine ritual/tribute: every outlet has the same version, nothing for us to add"},
 {id:"pr",lane:"never",t:c=>PR.test(c.text)&&!CONSEQ.test(c.text),gu:"PR/સમારોહ: જાહેર અસર જણાવી નથી",en:"PR/ceremony: no public consequence stated"},
 {id:"pr2",lane:"hold",t:c=>PR.test(c.text),gu:"સમારોહ છે પણ અસરના શબ્દો છે: અસર સાચી છે કે નહીં ચકાસો",en:"Ceremony, but it mentions a consequence: verify it first"},
 {id:"abroad",lane:"consider",t:c=>ABROAD.test(c.text),gu:"ભારતીયો/ઓઈલ-ભાવ સાથે જોડાયેલી વિદેશી ઘટના: ગુજરાત-ભારત અસર તપાસો",en:"World event with an Indian or fuel-price link: check the Gujarat/India impact"},
 {id:"distant",lane:"never",t:c=>DISTANT.test(c.text)&&!c.guj&&c.deaths<10,gu:"ગુજરાત સાથે સંબંધ નથી: બીજા રાજ્યની ઘટના",en:"No Gujarat link: an incident elsewhere"},
 {id:"bigdeath",lane:"push",t:c=>c.guj&&c.deaths>=5,gu:"ગુજરાતમાં મોટી ઘટના: ઘણા લોકોનાં મોત",en:"Major incident in Gujarat: several deaths"},
 {id:"crime2",lane:"consider",flag:"sensitive",t:c=>CRIME.test(c.text)&&ESCAL.test(c.text),gu:"ગુનો પણ મોટો/સંસ્થાકીય પાસું: વરિષ્ઠ સંપાદકની ચકાસણી સાથે",en:"Crime with scale or an institutional angle: senior-editor check first"},
 {id:"crime",lane:"never",t:c=>CRIME.test(c.text),gu:"રોજિંદો ગુનો: મોટા પાયે નહીં, સંસ્થાકીય ખામી કે ચુકાદો નથી",en:"Routine crime: no scale, institutional failure or court angle"},
 {id:"court",lane:"push",t:c=>c.guj&&COURT.test(c.text),gu:"કોર્ટનો આદેશ જેની અસર ગુજરાત પર છે",en:"Court order that affects Gujarat"},
 {id:"localev",lane:"never",t:c=>LOCALEV.test(c.text)&&!ESCAL.test(c.text)&&c.deaths<1,gu:"સ્થાનિક કાર્યક્રમ/સન્માન/સ્પર્ધા: જાહેર અસર નથી",en:"Local event, honour or competition: no public consequence"},
 {id:"inspect",lane:"never",t:c=>INSPECT.test(c.text)&&!ESCAL.test(c.text)&&c.deaths<1,gu:"સામાન્ય નિરીક્ષણ/ચેકિંગ: પરિણામ કે નિર્ણય નથી",en:"Routine inspection or check: no outcome or decision"},
 {id:"evergreen",lane:"consider",low:true,t:c=>EVERGREEN.test(c.text)&&!CHANGEW.test(c.text)&&c.deaths<1,gu:"સદાબહાર સમજૂતી/કેવી રીતે અરજી કરવી: કંઈ નવું બન્યું નથી, ઓછી પ્રાથમિકતા",en:"Evergreen how-to/explainer: nothing new has happened, low priority"},
 {id:"service",lane:"push",t:c=>c.guj&&SERVICE.test(c.text),gu:"ગુજરાતના લોકો માટે સીધી અસર: નોકરી/સેવા/યોજના/ભાવ. એક જ આઉટલેટ હોય તો પણ આપણે લઈ શકીએ",en:"Direct consequence for people in Gujarat (jobs, services, schemes, prices). One outlet is enough"},
 {id:"weather",lane:"push",t:c=>c.guj&&WEATHER.test(c.text),gu:"હવામાન/ખેતી: ગુજરાતના જિલ્લાઓ માટે ચેતવણી કે ભાવ",en:"Weather/farming alert or price for Gujarat districts"},
 {id:"govt",lane:"push",t:c=>c.guj&&GOVT.test(c.text),gu:"સરકારનો નિર્ણય/પરિણામ જે ગુજરાતને અસર કરે",en:"Government decision or result that affects Gujarat"},
 {id:"diaspora",lane:"consider",t:c=>DIASPORA.test(c.text),gu:"ડાયસ્પોરા અસર: 'ગુજરાત' તરીકે ન ગણો, અલગ લેબલ",en:"Diaspora consequence: label it diaspora, not Gujarat"},
 {id:"plain",lane:"consider",t:c=>c.guj,gu:"ગુજરાતનો સમાચાર પણ સ્પષ્ટ અસર લખાઈ નથી: 'ગુજરાતમાં શું બદલાય છે' એક લીટીમાં કહો",en:"Gujarat story but no clear consequence stated: say what changes in one line"},
 {id:"far",lane:"consider",low:true,t:c=>true,gu:"ગુજરાત સાથે સંબંધ જણાવ્યો નથી: ઓછી પ્રાથમિકતા",en:"No Gujarat link stated: low priority"}
];

const NUMW={two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,twenty:20,thirty:30,fifty:50,hundred:100};
function deathsIn(t){
  t=t.replace(/\b(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|twenty|thirty|fifty|hundred)\b/gi,(w)=>NUMW[w.toLowerCase()]);
  let m,best=0;const r=/(\d{1,4})\s*(?:people\s*|persons\s*|passengers\s*)?(?:dead|killed|die[ds]?|deaths?|lives|fatalit\w+|મોત|મૃત્યુ|લોકોનાં મોત|લોકોના મોત)/gi;
  while((m=r.exec(t)))best=Math.max(best,+m[1]);
  const r2=/(?:મોત|મૃત્યુ|death toll|kill(?:ed|s)?|dead)[^0-9]{0,20}(\d{1,4})/gi;
  while((m=r2.exec(t)))best=Math.max(best,+m[1]);
  return best;
}

/* classify one card. in: {title, text, section, cities, sources[]} */
function classify(o,opt){
  opt=opt||{};
  const text=low([o.title,o.text].filter(Boolean).join(" . "));
  const ctx={text:text,guj:GUJ.test(text)||o.section==="gujarat"||!!(o.cities&&o.cities.length),deaths:deathsIn(text)};
  let hit=RULES[RULES.length-1];
  if(opt.allowSports&&SPORTS.test(text)&&!PRIVATE.test(text)){
    hit={id:"sports_slot",lane:"consider",gu:"રમત: મીટિંગ યાદીના સ્પોર્ટ્સ સ્લોટ માટે મંજૂર (સમાચાર ફીડમાં નહીં)",en:"Sport: allowed in the meeting list's sports slot only"};
  }else for(let i=0;i<RULES.length;i++){if(RULES[i].t(ctx)){hit=RULES[i];break;}}
  const flags=[];
  if(hit.flag)flags.push(hit.flag);
  if(hit.lane!=="never"&&SENSITIVE.test(text)&&flags.indexOf("sensitive")<0)flags.push("sensitive");
  if((o.sources||[]).some(s=>/^bbc/i.test(String(s))))flags.push("bbc");
  const nsrc=new Set((o.sources||[]).map(String)).size;
  const lowFlag=!!hit.low||(hit.id==="plain"&&nsrc<=1);                   /* a Gujarat story with no stated consequence and one outlet sinks below the others */
  return {lane:hit.lane,low:lowFlag,rule:hit.id,gu:hit.gu,en:hit.en,flags:flags};
}

/* ---------- checks for a curated item: headline vs source, category vs source, age ---------- */
const PRIMARY=[["sports",SPORTS],["cyber",rx("cyber|hack\\w*|breach|ransomware|data leak","સાયબર|હેક|ડેટા લીક")],["health",rx("health|hospital|doctor|disease|dengue|cancer|vaccin\\w+|medicine|patients?","આરોગ્ય|હોસ્પિટલ|ડૉક્ટર|ડોક્ટર|રોગ|ડેન્ગ્યુ|કેન્સર|રસી|દવા|દર્દી")],["weather",WEATHER]];
const LABEL_TOPIC=[["sports",/સ્પોર્ટ્સ|રમત/],["health",/આરોગ્ય/],["weather",/હવામાન/],["cyber",/સાયબર/]];
function primary(t){t=low(t);return PRIMARY.filter(x=>x[1].test(t)).map(x=>x[0]);}
function itemChecks(headline,sourceTitles,label){
  const warn=[],src=low((sourceTitles||[]).join(" . ")),hl=low(headline);
  if(!src)return warn;
  const ph=primary(headline).join(","),ps=primary(src).join(",");
  if(ph!==ps&&(ph||ps))warn.push("હેડલાઇન અને સ્ત્રોતનો વિષય અલગ લાગે છે ("+(ph||"સામાન્ય")+" vs "+(ps||"સામાન્ય")+"). મેળ તપાસો");
  const lt=[];LABEL_TOPIC.forEach(x=>{if(x[1].test(label||""))lt.push(x[0]);});
  if(lt.length&&ps&&lt.join(",")!==ps&&ps.indexOf(lt[0])<0)warn.push("કૅટેગરી '"+(label||"").trim()+"' છે પણ સ્ત્રોત "+ps+" વિશે છે");
  const srcNum=src.replace(/(\d),(\d)/g,"$1$2"),miss=[];
  (hl.replace(/(\d),(\d)/g,"$1$2").match(/[a-z][a-z0-9\-]{1,}|\d{2,}/g)||[]).forEach(w=>{
    if(w.length<2||miss.indexOf(w)>=0)return;
    if(srcNum.indexOf(w)<0&&srcNum.indexOf(w.replace(/-/g,""))<0&&srcNum.indexOf(w.replace(/-/g," "))<0)miss.push(w);
  });
  if(miss.length)warn.push("હેડલાઇનમાં '"+miss.slice(0,3).join("', '")+"' છે પણ સ્ત્રોતના શીર્ષકમાં નથી. મેળ તપાસો");
  return warn;
}
function ageHours(str){
  const m=String(str||"").match(/(\d+(?:\.\d+)?)\s*(min|મિનિટ|h|hr|hrs|કલાક|d|day|days|દિવસ)/i);
  if(!m)return null;const n=parseFloat(m[1]),u=m[2].toLowerCase();
  return /^min|મિનિટ/.test(u)?n/60:/^d|દિવસ/.test(u)?n*24:n;
}

/* ---------- one event, one card ---------- */
const EVENT_ENTITIES=[
 ["amit_shah",/amit shah|અમિત શાહ/i],["modi",/narendra modi|\bpm modi\b|મોદી/i],["murmu",/murmu|મુર્મુ/i],["rajnath",/rajnath|રાજનાથ/i],
 ["cm_patel",/bhupendra patel|ભૂપેન્દ્ર પટેલ/i],["vggs",/vibrant gujarat|vggs|વાઇબ્રન્ટ ગુજરાત|વાયબ્રન્ટ ગુજરાત/i],["ahir",/ahir|આહીર/i]];
const EVENT_TYPES=[
 ["visit",/visit|tour|arrive|roadshow|road show|three-day|two-day|પ્રવાસ|મુલાકાત|આગમન|રોડ શો|ત્રિદિવસીય|દ્વિદિવસીય/i],
 ["summit",/summit|conference|mou|sammelan|સમિટ|પરિષદ|એમઓયુ|સંમેલન|સમ્મેલન/i]];
function eventKey(text){
  const t=low(text);let e=null,v=null;
  for(const x of EVENT_ENTITIES)if(x[1].test(t)){e=x[0];break;}
  for(const x of EVENT_TYPES)if(x[1].test(t)){v=x[0];break;}
  return e&&v?e+"|"+v:null;
}
const GU2EN={"અમદાવાદ":"ahmedabad","સુરત":"surat","વડોદરા":"vadodara","રાજકોટ":"rajkot","ગાંધીનગર":"gandhinagar","ભાવનગર":"bhavnagar","જામનગર":"jamnagar","જૂનાગઢ":"junagadh","કચ્છ":"kutch","ભરૂચ":"bharuch","અમિત":"amit","શાહ":"shah","મોદી":"modi","ભૂપેન્દ્ર":"bhupendra","પટેલ":"patel","આહીર":"ahir","સંમેલન":"conference","પરિષદ":"conference","સમિટ":"summit","ગિફ્ટ":"gift","અદાણી":"adani","અંબાણી":"ambani","રિલાયન્સ":"reliance","ભાજપ":"bjp","કોંગ્રેસ":"congress","વિધાનસભા":"assembly","હાઈકોર્ટ":"highcourt","હાઇકોર્ટ":"highcourt","સુપ્રીમ":"supreme","ચુકાદો":"verdict","ભરતી":"recruitment","શિક્ષક":"teacher","શિક્ષકો":"teacher","પરીક્ષા":"exam","ટેટ":"tet","ટાટ":"tat","વિઝા":"visa","ભૂકંપ":"earthquake","પ્રવાસ":"visit","મુલાકાત":"visit"};
const STOP=new Set("the and for with from that this has have had are was were will its into over after before about amid says said say news live update updates latest today new man woman police gujarat state government minister chief".split(" "));
const GUKEYS=Object.keys(GU2EN).sort((a,b)=>b.length-a.length);
function toks(t){
  const out=new Set();
  low(t).split(/[\s\-–—:;,.!?"'‘’“”()\[\]|/₹]+/).forEach(w=>{
    if(w.length<3)return;
    if(/[઀-૿]/.test(w)){
      for(const k of GUKEYS){if(w.indexOf(k)===0&&w.length<=k.length+3){out.add(GU2EN[k]);return;}}
      out.add(w);return;
    }
    if(!STOP.has(w))out.add(w);
  });
  return out;
}
function same(a,b){
  let inter=0;a.forEach(w=>{if(b.has(w))inter++;});
  if(inter<2)return false;
  const un=a.size+b.size-inter,jac=inter/un,mn=Math.min(a.size,b.size);
  return (inter>=3&&jac>=.3)||(inter===2&&jac>=.5)||(inter>=3&&inter/mn>=.6);
}
const ts=s=>new Date(s).getTime();
function mergeInto(a,b){
  const by=new Map();
  a.items.concat(b.items).forEach(i=>{const o=by.get(i.source);if(!o||ts(i.published)>ts(o.published))by.set(i.source,i);});
  const items=[...by.values()].sort((x,y)=>ts(y.published)-ts(x.published));
  const uni=(x,y)=>[...new Set((x||[]).concat(y||[]))];
  return Object.assign({},a,{items:items,title:items[0].title,latest:items[0].published,lang:items[0].lang||a.lang,
   summary:(b.summary||"").length>(a.summary||"").length?b.summary:a.summary,
   cities:uni(a.cities,b.cities),topics:uni(a.topics,b.topics),priority:uni(a.priority,b.priority),boost:Math.max(a.boost||0,b.boost||0),_merged:(a._merged||1)+(b._merged||1)});
}
const newest=c=>c.latest||c.items.reduce((m,i)=>i.published>m?i.published:m,"");
function mergeDuplicates(clusters){
  const out=[];
  clusters.forEach(c=>{
    const txt=c.items.map(i=>i.title).join(" . "),ek=eventKey(txt),tk=toks(txt);
    c._ek=ek;c._tk=tk;
    for(let k=0;k<out.length;k++){
      const o=out[k];
      if(o.section!==c.section)continue;
      const near=Math.abs(ts(newest(o))-ts(newest(c)))<=72*3600000;
      if(near&&((ek&&o._ek===ek)||same(tk,o._tk))){out[k]=mergeInto(o,c);out[k]._ek=o._ek||ek;out[k]._tk=new Set([...o._tk,...tk]);return;}
    }
    out.push(c);
  });
  return out;
}

/* Discover picks are single headlines, not clusters: join the ones about the same event (keeps the one with most outlets) */
function mergePicks(list){
  const out=[];
  list.forEach(x=>{
    const tk=toks(x.title),ek=eventKey(x.title);let done=false;
    for(let k=0;k<out.length;k++){
      const o=out[k];
      if(o.section===x.section&&((ek&&o._ek===ek)||same(tk,o._tk))){
        if((x.outlets||0)>(o.outlets||0)){x._ek=ek;x._tk=tk;x._joined=(o._joined||1)+1;out[k]=x;}else o._joined=(o._joined||1)+1;
        done=true;break;
      }
    }
    if(!done){x._ek=ek;x._tk=tk;out.push(x);}
  });
  return out;
}

/* ---------- use on the dashboard's data ---------- */
const LABEL={push:["Push","પુશ"],consider:["Consider","વિચારો"],hold:["Hold","રોકો"],never:["Never show","બતાવશો નહીં"]};
const RANK={push:0,consider:1,hold:2,never:3};
let memo=null;
function prepare(clusters){
  if(memo&&memo.src===clusters)return memo;
  const merged=mergeDuplicates(clusters||[]);
  const keep=[],hidden=[];
  merged.forEach(c=>{
    const L=classify({title:c.title,text:c.items.map(i=>i.title).join(" . ")+" . "+(c.summary||""),section:c.section,cities:c.cities,sources:c.items.map(i=>i.source)});
    if(c.section==="govt"&&L.lane==="never"){L.lane="hold";L.low=true;}   /* the Govt tab keeps every announcement; nothing is hidden there */
    c._lane=L;
    if(L.lane==="never")hidden.push({title:c.title,lane:L,section:c.section,outlets:c.items.length});else keep.push(c);
  });
  memo={src:clusters,clusters:keep,hidden:hidden,mergedAway:(clusters||[]).length-merged.length};
  return memo;
}
function chip(L){
  const s=document.createElement("span");s.className="badge lane lane-"+L.lane+(L.low?" low":"");
  s.textContent=LABEL[L.lane][0]+(L.low?" · low":"");s.title=L.en;return s;
}
function whyLine(L){
  const p=document.createElement("p");p.className="lane-why";
  p.textContent=L.gu;p.title=L.en;
  L.flags.forEach(f=>{
    const b=document.createElement("span");b.className="lane-flag lane-flag-"+f;
    b.textContent=f==="bbc"?"BBC પહેલેથી કવર":f==="sensitive"?"સંવેદનશીલ: વરિષ્ઠ સંપાદક":f;p.append(" ",b);
  });
  return p;
}
function hiddenBox(list,label){
  if(!list.length)return null;
  const d=document.createElement("details");d.className="lane-hidden";
  const s=document.createElement("summary");s.textContent="🚫 "+list.length+" "+(label||"સ્ટોરી નિયમોથી છુપાવી")+" (hidden by rules, tap to see why)";d.append(s);
  list.forEach(h=>{
    const r=document.createElement("div");r.className="lane-hrow";
    const a=document.createElement("b");a.textContent=h.title;
    const w=document.createElement("small");w.textContent=" — "+h.lane.gu;w.title=h.lane.en;
    r.append(a,w);d.append(r);
  });
  return d;
}

/* ---------- styles ---------- */
const css=document.createElement("style");
css.textContent=".badge.lane{font-weight:700;color:#fff;border:0}.lane-push{background:#2f9e44}.lane-consider{background:#1971c2}.lane-consider.low{background:#6c7a89}.lane-hold{background:#e8590c}"+
 ".lane-why{margin:4px 0 6px;font-size:14px;color:var(--muted,#5f6b7a);line-height:1.45}.lane-flag{display:inline-block;margin-left:4px;font-size:12px;font-weight:700;border-radius:999px;padding:1px 8px;background:#fff4e6;color:#d9480f;border:1px solid #ffd8a8}"+
 ".lane-flag-bbc{background:#e7f5ff;color:#1864ab;border-color:#a5d8ff}"+
 ".lane-hidden{margin:14px 0;background:var(--panel,#fff);border:1px solid var(--line,#ddd);border-radius:12px;padding:10px 14px}.lane-hidden summary{cursor:pointer;font-weight:700;font-size:14.5px}.lane-hrow{padding:6px 0;border-top:1px solid var(--line,#ddd);font-size:14px}.lane-hrow small{color:var(--muted,#5f6b7a)}";
document.head.appendChild(css);

window.LANES={hasName:t=>GUJ.test(low(t))||VIP.test(low(t))||/\b[A-Z][a-z]{2,}\b[^.|]{0,24}\b[A-Z][a-z]{2,}\b/.test(String(t||"")),itemChecks:itemChecks,ageHours:ageHours,similar:(a,b)=>same(toks(a),toks(b)),classify:classify,prepare:prepare,mergeDuplicates:mergeDuplicates,mergePicks:mergePicks,RANK:RANK,LABEL:LABEL,chip:chip,whyLine:whyLine,hiddenBox:hiddenBox,eventKey:eventKey,RULES:RULES};

/* How big a story is: lane, then deaths, politics, big decisions, what changes today, how many outlets and how fresh. */
function score(r){
  const c=r.c,L=c._lane||{lane:"consider"},txt=low([c.title].concat(c.items.map(i=>i.title)).join(" . ")+" . "+(c.summary||""));
  let v={push:40,consider:15,hold:0,never:-50}[L.lane]||0;
  if(L.low)v-=22;
  if(L.rule==="changes")v+=18;else if(L.rule==="bigdeath")v+=12;else if(L.rule==="govt")v+=10;else if(L.rule==="court")v+=8;else if(L.rule==="abroad")v+=6;
  v+=Math.min(deathsIn(txt),20)*1.5;
  if(POLIT.test(txt))v+=12;
  v+=Math.min(new Set(c.items.map(i=>i.source)).size,5)*7;
  const age=(Date.now()-Math.max.apply(null,c.items.map(i=>new Date(i.published).getTime())))/3600000;
  v+=age<1?6:age<3?3:0;
  return v;
}
/* ---------- hook into Top News (no change to layout) ---------- */
function hook(){
  if(typeof window.topRows!=="function"||typeof window.story!=="function"||typeof window.renderTop!=="function"){setTimeout(hook,200);return;}
  if(window.topRows.__lanes)return;
  const oTop=window.topRows,oStory=window.story,oRender=window.renderTop;
  window.topRows=function(d,cfg){
    const p=prepare(d.clusters||[]);
    const d2=Object.assign({},d,{clusters:p.clusters});
    const res=oTop(d2,cfg);
    const idx=new Map(res.rows.map((r,i)=>[r,i]));
    const rows=res.rows.slice(0,res.main).sort((a,b)=>{                       /* priority stories stay first; then the newsworthiness score; ties keep the old order */
      const pa=(a.prio&&a.prio.length)?0:1,pb=(b.prio&&b.prio.length)?0:1;
      return pa-pb||score(b)-score(a)||idx.get(a)-idx.get(b);
    }).concat(res.rows.slice(res.main));
    rows.forEach(r=>{r.lane=r.c._lane;});
    return {rows:rows,main:res.main,prio:res.prio};
  };
  window.topRows.__lanes=true;
  window.story=function(r,cfg,extra){
    const a=oStory(r,cfg,extra);
    if(r&&r.lane){
      const k=a.querySelector(".kick"),h=a.querySelector(".hl");
      if(k)k.append(chip(r.lane));
      if(h)h.after(whyLine(r.lane));
    }
    return a;
  };
  window.renderTop=function(d,cfg){
    oRender(d,cfg);
    const p=prepare(d.clusters||[]);
    const mine=p.hidden.filter(h=>h.section===cfg.src);
    const box=hiddenBox(mine);
    if(box){const ob=document.querySelector("#page .ob-wrap");if(ob)ob.before(box);else document.getElementById("page").append(box);}
    if(p.mergedAway>0){const n=document.getElementById("note");if(n){n.hidden=false;n.textContent=(n.textContent?n.textContent+" ":"")+p.mergedAway+" એક જ ઘટનાનાં ડુપ્લિકેટ કાર્ડ એક કાર્ડમાં જોડ્યાં."; }}
  };
}
hook();
})();
