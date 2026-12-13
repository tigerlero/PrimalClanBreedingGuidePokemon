import fs from 'node:fs/promises';
const file='data/pokemon-reference-gen1-4.json';
const data=JSON.parse(await fs.readFile(file,'utf8'));
let done=0,failed=0,next=0;
const tasks=[...Object.entries(data.abilities).map(([name,value])=>({kind:'ability',name,value,key:'grDetailed',text:value.effect})),...Object.entries(data.moves).map(([name,value])=>({kind:'move',name,value,key:'grShort',text:value.short}))].filter(x=>x.text&&!x.value[x.key]);
async function worker(){while(true){const i=next++;if(i>=tasks.length)return;const task=tasks[i];try{const url=`https://api.mymemory.translated.net/get?q=${encodeURIComponent(task.text)}&langpair=en|el`;const r=await fetch(url);const body=await r.json();const translated=body.responseData?.translatedText;if(!r.ok||body.responseStatus!==200||!translated||translated===task.text)throw new Error(`translation status ${body.responseStatus}`);task.value[task.key]=translated;done++}catch(e){failed++;console.log('translation missing',task.kind,task.name,e.message)}if((done+failed)%50===0){data.translation={source:'MyMemory machine translation',note:'Greek translations are machine translated from PokéAPI English Gen IV reference descriptions; the original English is retained.',translated:done,missing:failed};await fs.writeFile(file,JSON.stringify(data));await fs.writeFile('data/pokemon-reference-gen1-4.js','window.POKEMON_REFERENCE = '+JSON.stringify(data)+';')}}}
await Promise.all(Array.from({length:6},worker));
data.translation={source:'MyMemory machine translation',note:'Greek translations are machine translated from PokéAPI English Gen IV reference descriptions; the original English is retained.',translated:done,missing:failed};
await fs.writeFile(file,JSON.stringify(data));await fs.writeFile('data/pokemon-reference-gen1-4.js','window.POKEMON_REFERENCE = '+JSON.stringify(data)+';');
console.log('translated',done,'missing',failed,'tasks',tasks.length);
