/* Puts the top buttons in the order the desk wants. Loaded after all other tabs have added theirs. */
(function(){
const nav=document.querySelector("nav.views");if(!nav)return;
["v-top","v-checker","v-today","v-youtube","v-all","v-discover","v-social","v-language","v-plan","v-trends","v-gap","v-angles","v-events","v-guide"].forEach(id=>{const b=document.getElementById(id);if(b)nav.appendChild(b);});
["v-morning","v-evening","v-epaper"].forEach(id=>{const b=document.getElementById(id);if(b)nav.appendChild(b);});
})();
