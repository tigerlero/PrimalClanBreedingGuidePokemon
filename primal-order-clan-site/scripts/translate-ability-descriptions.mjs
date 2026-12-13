import fs from 'node:fs/promises';
const file='data/pokemon-reference-gen1-4.json';
const data=JSON.parse(await fs.readFile(file,'utf8'));
const entries=Object.entries(data.abilities);
let done=0,failed=0,next=0;
async function worker(){while(true){const i=next++;if(i>=entries.length)return;const [name,a]=entries[i];if(a.gr){done++;continue}try{const q=a.short||a.effect;if(!q){failed++;continue}const url=`https://api.mymemory.translated.net/get?q=${encodeURIComponent(q)}&langpair=en|el`;const r=await fetch(url);const body=await r.json();const translated=body.responseData?.translatedText;if(!r.ok||body.responseStatus!==200||!translated||translated===q)throw new Error(`translation status ${body.responseStatus}`);a.gr=translated;done++;}catch(e){failed++;console.log('translation missing',name,e.message)}if(done%20===0){data.translation={source:'MyMemory machine translation',note:'Greek ability summaries are machine translated from PokéAPI English short effects; verify in-game for MMO-specific behavior.',translated:done};await fs.writeFile(file,JSON.stringify(data));await fs.writeFile('data/pokemon-reference-gen1-4.js','window.POKEMON_REFERENCE = '+JSON.stringify(data)+';')}}}
await Promise.all(Array.from({length:5},worker));
data.translation={source:'MyMemory machine translation',note:'Greek ability summaries are machine translated from PokéAPI English short effects; verify in-game for MMO-specific behavior.',translated:done,missing:failed};
await fs.writeFile(file,JSON.stringify(data));await fs.writeFile('data/pokemon-reference-gen1-4.js','window.POKEMON_REFERENCE = '+JSON.stringify(data)+';');
console.log('translations',done,'missing',failed);
