const fs = require('fs');
const F = 'C:/Users/darsh/OneDrive/looksy/public/about.html';
let s = fs.readFileSync(F, 'utf8');

// 1) remove inline .ab-si section
const ss = s.indexOf('<section class="ab-si"');
if (ss >= 0) {
  const se = s.indexOf('</section>', ss);
  if (se < 0) { console.log('section end not found'); process.exit(1); }
  console.log('removing section', ss, '->', se + 10, 'len', se + 10 - ss);
  s = s.slice(0, ss) + s.slice(se + 10);
} else {
  console.log('inline section already absent — proceeding');
}

// 2) build ABSI literal from markup file
const markup = fs.readFileSync('C:/Users/darsh/AppData/Local/Temp/absi-markup.html', 'utf8').trim();
if (/<\/script/i.test(markup)) { console.log('markup contains </script — abort'); process.exit(1); }
const ABSI = JSON.stringify(markup);

// 3) replace last <script>...</script> before </body>
const bodyIdx = s.lastIndexOf('</body>');
const scStart = s.lastIndexOf('<script', bodyIdx);
const scEnd = s.indexOf('</script>', scStart);
if (scStart < 0 || scEnd < 0) { console.log('script block not found'); process.exit(1); }
const oldBlock = s.slice(scStart, scEnd + 9);
// extract existing AB literal verbatim
const abMatch = oldBlock.match(/var AB='(?:[^'\\]|\\.)*';/);
if (!abMatch) { console.log('AB literal not found'); process.exit(1); }
const ABdecl = abMatch[0];

const js = `<script>
(function(){
${ABdecl}
var ABSI=${ABSI};
function esc(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function fmt(d){try{return new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}catch(e){return''}}
function card(a){var img=a.image||'/assets/insights/fallback-news.svg';return '<a class="ab-si-card" href="'+esc(a.url||'/security-insights')+'"><span class="ab-si-media"><img src="'+esc(img)+'" alt="'+esc(a.title||'')+'" loading="eager" onerror="this.onerror=null;this.src=&quot;/assets/insights/fallback-news.svg&quot;"></span><span class="ab-si-body"><span class="ab-si-meta"><span>'+esc(fmt(a.publishedAt))+'</span><span class="ab-si-cat">'+esc(a.category||'Security')+'</span></span><h3 class="ab-si-title">'+esc(a.title||'')+'</h3>'+(a.excerpt?'<p class="ab-si-ex">'+esc(a.excerpt)+'</p>':'')+'<span class="ab-si-go">Read article →</span></span></a>'}
var arts=null,tries=0,loading=false;
function loadArts(){
 if(arts!==null||loading||tries>=3)return;
 tries++;loading=true;
 fetch('/api/insights/articles').then(function(r){if(!r.ok)throw new Error('http');return r.json()})
  .then(function(j){arts=(j&&j.articles)||[];loading=false;fillSI();})
  .catch(function(){loading=false;if(tries>=3){arts=[];fillSI();}else setTimeout(loadArts,2500)});
}
function fillSI(){
 var sec=document.querySelector('.ab-si');if(!sec)return;
 var grid=sec.querySelector('#abSiGrid');if(!grid||grid.dataset.filled)return;
 if(!arts){loadArts();return;}
 grid.dataset.filled='1';
 var emp=document.getElementById('abSiEmpty');
 if(!arts.length){grid.innerHTML='';if(emp)emp.hidden=false;return;}
 var h='';arts.slice(0,3).forEach(function(a,i){h+=card(a,i)});
 grid.innerHTML=h;
 if(emp)emp.hidden=true;
}
function ensureSI(){
 if(document.querySelector('.ab-si')){fillSI();return;}
 var core=document.querySelector('.ab-core');
 var demo=document.querySelector('[data-framer-name="Book a demo"]');
 if(core)core.insertAdjacentHTML('afterend',ABSI);
 else if(demo)demo.insertAdjacentHTML('beforebegin',ABSI);
 else return;
 fillSI();
}
function ensureAB(){
if(document.querySelector(".ab-core"))return;
var t=document.querySelector(".ab-si")||document.querySelector("[data-framer-name=\\"Book a demo\\"]");
if(t)t.insertAdjacentHTML("beforebegin",AB);
}
ensureAB();
ensureSI();
new MutationObserver(function(){ensureAB();ensureSI();}).observe(document.documentElement,{childList:true,subtree:true});
})();
</script>`;

s = s.slice(0, scStart) + js + s.slice(scEnd + 9);
fs.writeFileSync(F, s);
console.log('done, new len', s.length);
