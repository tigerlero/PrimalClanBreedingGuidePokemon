
const groups=['Monster','Water 1','Bug','Flying','Field','Fairy','Grass','Human-Like','Water 3','Mineral','Amorphous','Water 2','Ditto','Dragon','Undiscovered'];
const a=document.getElementById('g1'),b=document.getElementById('g2');
if(a&&b){for(const g of groups){a.add(new Option(g,g));b.add(new Option(g,g))}
a.value='Monster';b.value='Dragon';}
function check(){const x=a.value,y=b.value;let msg;
if(x==='Undiscovered'||y==='Undiscovered')msg='<strong>Μη συμβατό.</strong> Το Undiscovered δεν κάνει breed.';
else if(x==='Ditto'&&y==='Ditto')msg='<strong>Μη συμβατό.</strong> Ditto + Ditto δεν παράγει Egg.';
else if(x==='Ditto'||y==='Ditto')msg='<strong>Πιθανότατα συμβατό.</strong> Το Ditto λειτουργεί ως universal partner, εκτός αν το άλλο Pokémon είναι Undiscovered ή έχει ειδικό περιορισμό.';
else if(x===y)msg='<strong>Συμβατό.</strong> Οι γονείς μοιράζονται το Egg Group '+x+'.';
else msg='<strong>Μη συμβατό.</strong> Δεν υπάρχει κοινό Egg Group.';
document.getElementById('pairResult').innerHTML=msg}
if(a&&b){a.addEventListener('change',check);b.addEventListener('change',check);check()}

// National Dex 001–493. The breeding calculator supports all four generations.
// Species and group membership are loaded from PokéAPI; Gen VIII group changes
// are reverted below so the result reflects FireRed/LeafGreen/Emerald.
const API='https://pokeapi.co/api/v2';
// PokéAPI supports browser CORS; direct requests work from a standalone file in modern browsers.
const API_PROXY='';
// Exact PokéAPI egg-group IDs. IDs 9–12 are Water 3, Mineral, Amorphous, Water 2.
const eggGroupNames=['Monster','Water 1','Bug','Flying','Field','Fairy','Grass','Human-Like','Water 3','Mineral','Amorphous','Water 2','Ditto','Dragon','No Eggs Discovered'];
const dexState={species:[],groups:new Map(),selected:null};
const dexCacheKey='primal-pokedex-gen4-data';
const $=id=>document.getElementById(id);
const artUrl=id=>`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
const pretty=s=>s.split('-').map(x=>x==='mr'?'Mr.':x==='mime'?'Mime':x==='farfetchd'?"Farfetch'd":x.charAt(0).toUpperCase()+x.slice(1)).join(' ');
function speciesId(url){return Number(url.split('/').filter(Boolean).pop())}
function setStatus(msg){
  const dexStatus=$('dexStatus'),breedingStatus=$('breedingDataStatus'),retry=$('retryBreedingData');
  if(dexStatus)dexStatus.textContent=msg;
  if(breedingStatus)breedingStatus.textContent=msg;
  if(retry)retry.hidden=!msg.startsWith('Δεν φορτώθηκαν');
}
async function fetchJson(url,attempts=3){
  let lastError;
  for(let n=0;n<attempts;n++){
    try{
      const controller=new AbortController();
      const timer=setTimeout(()=>controller.abort(),15000);
      let response;
      try{response=await fetch(API_PROXY+url,{mode:'cors',cache:'no-store',signal:controller.signal});}
      finally{clearTimeout(timer)}
      if(!response.ok)throw new Error(`HTTP ${response.status}`);
      return await response.json();
    }catch(err){
      lastError=err;
      if(n<attempts-1)await new Promise(resolve=>setTimeout(resolve,700*(n+1)));
    }
  }
  throw lastError||new Error('Network request failed');
}
function readDexCache(){try{const cached=JSON.parse(localStorage.getItem(dexCacheKey)||'null');if(Array.isArray(cached?.species)&&cached.species.length>=493)return cached}catch{}return null}
function writeDexCache(species){try{localStorage.setItem(dexCacheKey,JSON.stringify({savedAt:Date.now(),species}))}catch{}}
const eggGroupDisplay={'water1':'Water 1','water2':'Water 2','water3':'Water 3','plant':'Grass','humanshape':'Human-Like','ground':'Field','indeterminate':'Amorphous','no-eggs':'No Eggs Discovered'};
function normalizedEggGroup(name){return eggGroupDisplay[name]||name.split('-').map(x=>x[0]?.toUpperCase()+x.slice(1)).join(' ')}
function pokemonApiData(reference){return {id:reference.id,name:reference.name,versionGroup:reference.versionGroup,types:reference.types.map((name,i)=>({slot:i+1,type:{name}})),stats:Object.entries(reference.stats).map(([name,base_stat])=>({stat:{name},base_stat})),abilities:reference.abilities.map(a=>({ability:{name:a.name,url:`${API}/ability/${window.POKEMON_REFERENCE.abilities[a.name]?.id||a.name}/`},is_hidden:a.hidden,generation:a.generation})),moves:reference.moves.map(m=>({move:{name:m.name,url:`${API}/move/${m.name}/`},version_group_details:m.methods.map(method=>({version_group:{name:reference.versionGroup},move_learn_method:{name:method},level_learned_at:m.level||0}))}))}}
const referenceEntry=id=>window.POKEMON_REFERENCE?.pokemon?.[id-1]||null;
const bstOf=id=>{const p=referenceEntry(id);return p?Object.values(p.stats).reduce((a,b)=>a+b,0):0};
const typesOf=id=>referenceEntry(id)?.types||[];
function applyDexSpecies(species){
  dexState.species=species;
  const sel=$('dexGroup');sel.innerHTML='<option value="">Όλα τα Egg Groups</option>';
  eggGroupNames.forEach(g=>{const o=document.createElement('option');o.value=g;o.textContent=g;sel.append(o)});
  const typeSel=$('dexType');
  if(typeSel&&typeSel.options.length<=1)['Normal','Fire','Water','Electric','Grass','Ice','Fighting','Poison','Ground','Flying','Psychic','Bug','Rock','Ghost','Dragon','Dark','Steel'].forEach(t=>typeSel.add(new Option(t,t)));
  renderEggGroupExamples();renderDex();
  if(currentPage==='breeding'){normalizeParentPool();renderParentEditors();applyQueuedBreedingPokemon()}
  if(currentPage==='dex'&&!dexState.selected&&dexState.species.length)showDetail(dexState.species[0]);
  if(currentPage==='dex')renderPvpTeamPanel();
  if(currentPage==='dex')initOfflineSprites();
}
async function loadDex(){
  const bundled=window.POKEMON_REFERENCE?.pokemon;
  if(Array.isArray(bundled)&&bundled.length>=493){const rows=bundled.map(p=>({id:p.id,name:p.name,groups:p.eggGroups.map(normalizedEggGroup)}));writeDexCache(rows);applyDexSpecies(rows);setStatus(`Φορτώθηκαν ${rows.length} Pokémon από τοπικά δεδομένα Gen I–IV · offline.`);return}
  const cached=readDexCache();
  if(cached){applyDexSpecies(cached.species);setStatus(`Φορτώθηκαν ${cached.species.length} Pokémon από τοπική cache · National Dex 001–493.`);if(Date.now()-cached.savedAt<30*24*60*60*1000)return;}
  setStatus('Σύνδεση με PokéAPI…');
  try{
    setStatus('Φόρτωση λίστας Pokémon…');
    const list=await fetchJson(`${API}/pokemon-species?limit=493&offset=0`);
    const map=new Map();
    // Fetch egg groups in small parallel batches for speed without flooding the API.
    for(let start=0;start<eggGroupNames.length;start+=5){
      setStatus(`Φόρτωση Egg Groups… ${Math.min(start+5,eggGroupNames.length)}/${eggGroupNames.length}`);
      const batch=await Promise.all(eggGroupNames.slice(start,start+5).map((_,j)=>fetchJson(`${API}/egg-group/${start+j+1}`)));
      batch.forEach((g,j)=>g.pokemon_species.forEach(item=>{
        const id=speciesId(item.url);
        if(id<=493){if(!map.has(id))map.set(id,[]);map.get(id).push(eggGroupNames[start+j]);}
      }));
    }
    for(const id of [280,281,282])map.set(id,['Amorphous']);
    for(const id of [328,329,330])map.set(id,['Bug']);
    const species=list.results.map(item=>({id:speciesId(item.url),name:item.name,groups:map.get(speciesId(item.url))||[]}))
      .filter(item=>item.id>=1&&item.id<=493).sort((a,b)=>a.id-b.id);
    writeDexCache(species);applyDexSpecies(species);
    setStatus(`Φορτώθηκαν ${dexState.species.length} Pokémon · National Dex 001–493 · Gen I–IV. Το Lab υπολογίζει συμβατότητες και για Gen IV.`);
  }catch(e){
    if(cached){setStatus(`Pokédex από τοπική cache · δεν ήταν δυνατή η ανανέωση (${e.message}).`);return}
    setStatus('Δεν φορτώθηκαν τα δεδομένα Pokédex: '+e.message+'. Έλεγξε τη σύνδεση στο Internet ή δοκίμασε ξανά. Δεν απαιτείται server.');
    $('dexList').innerHTML='<div class="callout">Το Pokédex χρειάζεται Internet για να φορτώσει τα δεδομένα. Δεν χρειάζεται localhost ή τοπικός server.</div><button class="action-btn" onclick="loadDex()">Retry Pokédex</button>';
    $('dexDetail').innerHTML='<h3>Δεν φορτώθηκαν τα δεδομένα</h3><p>Έλεγξε τη σύνδεση στο Internet και πάτησε Retry Pokédex. Το αρχείο ανοίγει κανονικά με διπλό κλικ.</p>';
  }
}
function renderDex(){
  const normalize=value=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('el').trim();
  const q=normalize($('dexSearch').value),g=$('dexGroup').value,type=$('dexType')?.value||'',sort=$('dexSort')?.value||'dex';
  let filtered=dexState.species.filter(s=>(!g||s.groups.includes(g))&&(!type||typesOf(s.id).some(t=>t.toLowerCase()===type.toLowerCase()))&&(!q||normalize(s.name).includes(q)||String(s.id).padStart(3,'0').includes(q)||String(s.id)===q||normalize(pretty(s.name)).includes(q)));
  if(sort==='bst')filtered=filtered.slice().sort((a,b)=>bstOf(b.id)-bstOf(a.id)||a.id-b.id);
  const count=$('dexCount');if(count)count.textContent=`${filtered.length} Pokémon`;
  $('dexList').innerHTML=filtered.map(s=>`<button class="dex-card ${dexState.selected===s.id?'active':''}" data-id="${s.id}">
    <img loading="lazy" src="${artUrl(s.id)}" alt="${pretty(s.name)}" onerror="this.onerror=null;this.src='https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${s.id}.png'">
    <span><b>#${String(s.id).padStart(3,'0')} ${pretty(s.name)}</b><small>${sort==='bst'?`BST ${bstOf(s.id)} · `:''}${s.id>386?'Gen IV · ':''}${s.groups.join(' · ')||'Unknown group'}</small></span></button>`).join('')||'<div class="muted">Δεν βρέθηκε Pokémon.</div>';
  $('dexList').querySelectorAll('[data-id]').forEach(btn=>btn.addEventListener('click',()=>showDetail(dexState.species.find(s=>s.id===Number(btn.dataset.id)),true)));
}
function renderEggGroupExamples(){
  const root=$('eggGroupExamples');if(!root)return;
  const group=$('dexGroup').value;
  const examples={
    'Monster':[[1,'Bulbasaur'],[4,'Charmander'],[7,'Squirtle'],[131,'Lapras'],[387,'Turtwig'],[408,'Cranidos'],[443,'Gible'],[459,'Snover']],
    'Water 1':[[7,'Squirtle'],[54,'Psyduck'],[60,'Poliwag'],[116,'Horsea'],[393,'Piplup'],[418,'Buizel'],[422,'Shellos'],[423,'Gastrodon']],
    'Bug':[[10,'Caterpie'],[13,'Weedle'],[46,'Paras'],[123,'Scyther'],[265,'Wurmple'],[283,'Surskit'],[401,'Kricketot'],[412,'Burmy']],
    'Flying':[[16,'Pidgey'],[21,'Spearow'],[41,'Zubat'],[83,"Farfetch'd"],[84,'Doduo'],[276,'Taillow'],[396,'Starly'],[430,'Honchkrow']],
    'Field':[[19,'Rattata'],[37,'Vulpix'],[52,'Meowth'],[133,'Eevee'],[161,'Sentret'],[190,'Aipom'],[390,'Chimchar'],[403,'Shinx']],
    'Fairy':[[25,'Pikachu'],[35,'Clefairy'],[39,'Jigglypuff'],[113,'Chansey'],[183,'Marill'],[209,'Snubbull'],[407,'Roserade'],[417,'Pachirisu']],
    'Grass':[[1,'Bulbasaur'],[43,'Oddish'],[69,'Bellsprout'],[102,'Exeggcute'],[152,'Chikorita'],[187,'Hoppip'],[387,'Turtwig'],[420,'Cherubi']],
    'Human-Like':[[63,'Abra'],[66,'Machop'],[96,'Drowzee'],[106,'Hitmonlee'],[125,'Electabuzz'],[296,'Makuhita'],[390,'Chimchar'],[448,'Lucario']],
    'Water 3':[[72,'Tentacool'],[90,'Shellder'],[121,'Starmie'],[138,'Omanyte'],[140,'Kabuto'],[222,'Corsola'],[451,'Skorupi'],[452,'Drapion']],
    'Mineral':[[74,'Geodude'],[81,'Magnemite'],[95,'Onix'],[100,'Voltorb'],[137,'Porygon'],[299,'Nosepass'],[436,'Bronzor'],[462,'Magnezone']],
    'Amorphous':[[92,'Gastly'],[109,'Koffing'],[200,'Misdreavus'],[218,'Slugma'],[280,'Ralts'],[316,'Gulpin'],[353,'Shuppet'],[425,'Drifloon']],
    'Water 2':[[118,'Goldeen'],[129,'Magikarp'],[170,'Chinchou'],[211,'Qwilfish'],[223,'Remoraid'],[318,'Carvanha'],[456,'Finneon'],[457,'Lumineon']],
    'Ditto':[[132,'Ditto']],
    'Dragon':[[6,'Charizard'],[23,'Ekans'],[116,'Horsea'],[129,'Magikarp'],[147,'Dratini'],[230,'Kingdra'],[334,'Altaria'],[443,'Gible']],
    'No Eggs Discovered':[[150,'Mewtwo'],[151,'Mew'],[172,'Pichu'],[201,'Unown'],[243,'Raikou'],[251,'Celebi'],[386,'Deoxys'],[483,'Dialga']]
  };
  const labels={'':'Όλα τα Egg Groups','Monster':'Monster','Water 1':'Water 1','Bug':'Bug','Flying':'Flying','Field':'Field','Fairy':'Fairy','Grass':'Grass','Human-Like':'Human-Like','Water 3':'Water 3','Mineral':'Mineral','Amorphous':'Amorphous','Water 2':'Water 2','Ditto':'Ditto','Dragon':'Dragon','No Eggs Discovered':'No Eggs Discovered'};
  if(!group){root.innerHTML='<span class="egg-examples-hint">Διάλεξε Egg Group για να δεις 8 αντιπροσωπευτικά Pokémon.</span>';return}
  const current=dexState.species.filter(s=>s.groups.includes(group));
  const ids=new Set(current.map(s=>s.id));
  const curated=(examples[group]||[]).filter(([id])=>ids.has(id));
  const earlier=curated.filter(([id])=>id<387),gen4=curated.filter(([id])=>id>=387),balanced=[];
  for(let i=0;i<Math.max(earlier.length,gen4.length);i++){if(earlier[i])balanced.push(earlier[i]);if(gen4[i])balanced.push(gen4[i])}
  const chosenIds=new Set(balanced.map(([id])=>id));
  const fallback=current.filter(species=>!chosenIds.has(species.id)).sort((x,y)=>x.id-y.id).map(species=>[species.id,pretty(species.name)]);
  const chosen=[...balanced,...fallback].slice(0,8);
  root.innerHTML=`<b>${labels[group]||group}</b><span class="egg-examples-hint">Παραδείγματα Pokémon · οι ομάδες λαμβάνουν υπόψη έως Gen IV</span><div class="egg-example-list">${chosen.map(([id,name])=>`<button type="button" class="egg-example" data-example-id="${id}">#${String(id).padStart(3,'0')} ${name}</button>`).join('')}</div>${group==='Ditto'?'<small>Το Ditto είναι το μοναδικό μέλος της ομάδας και λειτουργεί ως universal partner.</small>':''}`;
  root.querySelectorAll('[data-example-id]').forEach(button=>button.addEventListener('click',()=>{
    const species=dexState.species.find(s=>s.id===Number(button.dataset.exampleId));
    if(species)showDetail(species,true);
  }));
}
function isNoEgg(s){return s.groups.includes('No Eggs Discovered')}
function natureAdvice(pk){
  const stats=Object.fromEntries(pk.stats.map(x=>[x.stat.name,x.base_stat]));
  const atk=stats.attack||0,spa=stats['special-attack']||0,spe=stats.speed||0;
  const def=stats.defense||0,spd=stats['special-defense']||0;
  // Practical first-pass recommendation from base stats, not a moveset-specific tier set.
  if(atk>=spa+12){
    if(spe>=80)return {main:'Jolly',alt:'Adamant',why:'Physical attacker: Jolly για να ξεπερνά περισσότερους αντιπάλους· Adamant για περισσότερη δύναμη.'};
    return {main:'Adamant',alt:'Jolly',why:'Physical attacker: Adamant για μεγαλύτερο Attack· Jolly αν χρειάζεσαι περισσότερη Speed.'};
  }
  if(spa>=atk+12){
    if(spe>=80)return {main:'Timid',alt:'Modest',why:'Special attacker: Timid για Speed· Modest για μεγαλύτερο Special Attack.'};
    return {main:'Modest',alt:'Timid',why:'Special attacker: Modest για μεγαλύτερο Special Attack· Timid αν χρειάζεσαι Speed.'};
  }
  if(def>=spd+10)return {main:'Impish',alt:'Relaxed',why:'Πιο physical defensive προφίλ: Impish για αντοχή χωρίς μείωση Speed.'};
  if(spd>=def+10)return {main:'Careful',alt:'Calm',why:'Πιο special defensive προφίλ: Careful για αντοχή χωρίς μείωση Speed.'};
  if(spe>=85)return {main:atk>=spa?'Jolly':'Timid',alt:atk>=spa?'Adamant':'Modest',why:'Ισορροπημένος γρήγορος attacker: δώσε προτεραιότητα στη Speed.'};
  return {main:'Neutral / role-based',alt:'Adamant ή Modest',why:'Δεν προκύπτει ξεκάθαρος ρόλος μόνο από τα base stats. Η τελική Nature εξαρτάται από moveset και EV spread.'};
}
const abilityGenerationCache=new Map();
const abilityDetailCache=new Map();
const abilityPriority=['huge-power','pure-power','adaptability','technician','intimidate','levitate','natural-cure','swift-swim','chlorophyll','drizzle','drought','sand-stream','guts','serene-grace','water-absorb','volt-absorb','flash-fire','thick-fat','marvel-scale','pressure','magic-guard','poison-heal','tinted-lens','skill-link','motor-drive','mold-breaker','filter','solid-rock','dry-skin','simple','snow-warning','iron-fist','reckless','sniper','super-luck','unaware','download','storm-drain'];
const rankedAbilityBans={186:['drizzle'],37:['drought'],38:['drought'],255:['speed-boost'],256:['speed-boost'],257:['speed-boost']};
const abilityPretty=name=>name.replaceAll('-',' ').replace(/\b\w/g,c=>c.toUpperCase());
const escapeHtml=value=>String(value||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function abilityAdvice(pk){
	const localReference=window.POKEMON_REFERENCE?.abilities;
	if(localReference){
	  const entries=pk.abilities.map(slot=>{const data=localReference[slot.ability.name];return data?{id:data.id,name:slot.ability.name,hidden:slot.is_hidden,generation:data.generation,en:data.effect||'',gr:data.gr||'',grDetailed:data.grDetailed||'',short:data.short||'',recommended:false}:null}).filter(Boolean);
      const rankedBans=rankedAbilityBans[pk.id]||[],gen4Entries=entries.filter(entry=>entry.generation<=4);
      const best=abilityPriority.find(name=>gen4Entries.some(entry=>entry.name===name)&&!rankedBans.includes(name))||gen4Entries.find(entry=>!rankedBans.includes(entry.name))?.name;
	  if(best){const selected=entries.find(entry=>entry.name===best);selected.recommended=true}
	  return {best:best?abilityPretty(best):'Δεν βρέθηκε',entries,explain:'Περιλαμβάνονται και canonical Hidden slots που προστέθηκαν μετά τη Gen IV. Η ύπαρξή τους στον MMO δεν είναι επιβεβαιωμένη· έλεγξε τη διαθεσιμότητα στο in-game Dex.'};
	}
	const abilities=(await Promise.all(pk.abilities.map(async a=>{
	  if(!abilityDetailCache.has(a.ability.url))abilityDetailCache.set(a.ability.url,fetchJson(a.ability.url).then(info=>({info})).catch(()=>null));
	  const data=await abilityDetailCache.get(a.ability.url);if(!data)return null;
	  const genMatch=data.info.generation.name.match(/generation-(i{1,3}|iv|v|vi|vii|viii|ix)$/),generation=genMatch?({i:1,ii:2,iii:3,iv:4,v:5,vi:6,vii:7,viii:8,ix:9}[genMatch[1]]):99;
	  const entry=data.info.effect_entries.find(x=>x.language.name==='en');
	  return {id:data.info.id,name:a.ability.name,hidden:a.is_hidden,generation,en:entry?.effect||data.info.flavor_text_entries.find(x=>x.language.name==='en')?.flavor_text||'',short:entry?.short_effect||'',gr:'',recommended:false};
	}))).filter(Boolean);
    const rankedBans=rankedAbilityBans[pk.id]||[],gen4Abilities=abilities.filter(ability=>ability.generation<=4);
    const best=abilityPriority.find(x=>gen4Abilities.some(a=>a.name===x)&&!rankedBans.includes(x))||gen4Abilities.find(a=>!rankedBans.includes(a.name))?.name;
	if(best){const selected=abilities.find(a=>a.name===best);selected.recommended=true}
	return {best:best?abilityPretty(best):'Δεν βρέθηκε',entries:abilities,explain:'Περιλαμβάνονται και canonical Hidden slots που προστέθηκαν μετά τη Gen IV. Η ύπαρξή τους στον MMO δεν είναι επιβεβαιωμένη· έλεγξε τη διαθεσιμότητα στο in-game Dex.'};
}
async function translateAbilityEntries(entries,root){
  await Promise.all(entries.map(async(entry,index)=>{
    const target=root.querySelector(`[data-ability-entry="${index}"] [data-ability-el]`);if(!target)return;
    if(entry.grDetailed){target.textContent=entry.grDetailed;return}
    const key=`primal-ability-el-${entry.id}`;let cached='';try{cached=localStorage.getItem(key)||''}catch{}
    if(cached){entry.grDetailed=cached;target.textContent=cached;return}
    target.textContent=entry.gr||'Η πλήρης ελληνική περιγραφή δεν είναι διαθέσιμη offline.';
    if(!entry.en||!navigator.onLine)return;
    try{
      const response=await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(entry.en)}&langpair=en|el`);
      if(!response.ok)throw new Error('Translation unavailable');
      const data=await response.json(),translated=data.responseData?.translatedText;
      if(!translated||data.responseStatus!==200)throw new Error('Translation unavailable');
      entry.grDetailed=translated;target.textContent=translated;try{localStorage.setItem(key,translated)}catch{}
    }catch{}
  }));
}
function compatible(a,b){
  if(isNoEgg(a)||isNoEgg(b))return false;
  if(a.name==='ditto')return b.name!=='ditto';
  if(b.name==='ditto')return a.name!=='ditto';
  return a.groups.some(g=>b.groups.includes(g)&&g!=='Ditto'&&g!=='No Eggs Discovered');
}
function speciesCanBreedTogether(a,b){
  if(!a||!b||isNoEgg(a)||isNoEgg(b))return false;
  if(a.name==='ditto'||b.name==='ditto')return a.name!==b.name;
  if(!compatible(a,b))return false;
  const gendersA=availableBreedingGenders(a.id),gendersB=availableBreedingGenders(b.id);
  return gendersA.includes('male')&&gendersB.includes('female')||gendersA.includes('female')&&gendersB.includes('male');
}
const evolutionDataCache=new Map(),moveDetailCache=new Map();
let dexDetailRequest=0;
const evolutionMovePriority=new Set(['earthquake','thunderbolt','ice-beam','flamethrower','surf','psychic','shadow-ball','rock-slide','sludge-bomb','return','body-slam','brick-break','aerial-ace','hidden-power','fire-blast','hydro-pump','thunder','blizzard','megahorn','crunch','cross-chop','meteor-mash','extreme-speed','dragon-claw','calm-mind','swords-dance','dragon-dance','bulk-up','substitute','protect','rest','sleep-talk','toxic','thunder-wave','will-o-wisp','rapid-spin','spikes','recover','roar','haze','encore','leech-seed','spore','wish','soft-boiled','roost','agility']);
function versionPreferences(id){return ['heartgold-soulsilver','platinum','diamond-pearl','firered-leafgreen','emerald','ruby-sapphire']}
function getLevelMoves(pk,preferred){
  const grouped=new Map();
  for(const entry of pk.moves||[])for(const detail of entry.version_group_details||[]){
    if(detail.move_learn_method.name!=='level-up')continue;
    const key=detail.version_group.name;if(!grouped.has(key))grouped.set(key,[]);
    grouped.get(key).push({name:entry.move.name,url:entry.move.url,level:detail.level_learned_at||0});
  }
  const version=preferred.find(name=>grouped.has(name))||[...grouped].sort((a,b)=>b[1].length-a[1].length)[0]?.[0];
  const moves=[...(grouped.get(version)||[])].sort((a,b)=>a.level-b.level||a.name.localeCompare(b.name));
  const unique=new Map();for(const move of moves){if(!unique.has(move.name)||move.level<unique.get(move.name).level)unique.set(move.name,move)}
  return {version,moves:[...unique.values()]};
}
function getMovesForVersion(pk,version){
  const grouped=new Map();
  for(const entry of pk.moves||[])for(const detail of entry.version_group_details||[]){
    if(detail.version_group.name!==version)continue;
    const name=entry.move.name;if(!grouped.has(name))grouped.set(name,{name,url:entry.move.url,levels:[],methods:new Set()});
    const row=grouped.get(name);row.methods.add(detail.move_learn_method.name);
    if(detail.move_learn_method.name==='level-up')row.levels.push(detail.level_learned_at||0);
  }
  return [...grouped.values()].map(row=>({...row,level:row.levels.length?Math.min(...row.levels):null,methods:[...row.methods]})).sort((a,b)=>(a.level??999)-(b.level??999)||a.name.localeCompare(b.name));
}
async function mapInBatches(items,fn,size=5){const result=[];for(let i=0;i<items.length;i+=size)result.push(...await Promise.all(items.slice(i,i+size).map(fn)));return result}
function evolutionCondition(details=[]){
  const items=[];
  for(const d of details){
    const trigger=d.trigger?.name;
    if(trigger==='level-up')items.push(d.min_level?`στο Lv. ${d.min_level}`:'με ανέβασμα level');
    else if(trigger==='trade')items.push('με ανταλλαγή');
    else if(trigger==='use-item')items.push(`με χρήση ${pretty(d.item?.name||'αντικειμένου')}`);
    else if(trigger)items.push(pretty(trigger));
    if(d.min_happiness)items.push(`φιλία ${d.min_happiness}+`);
    if(d.min_affection)items.push(`affection ${d.min_affection}+`);
    if(d.time_of_day)items.push(d.time_of_day==='night'?'τη νύχτα':'την ημέρα');
    if(d.gender!==null&&d.gender!==undefined)items.push(d.gender===1?'θηλυκό':'αρσενικό');
    if(d.held_item)items.push(`κρατώντας ${pretty(d.held_item.name)}`);
    if(d.location)items.push(`στην περιοχή ${pretty(d.location.name)}`);
    if(d.known_move)items.push(`γνωρίζοντας ${pretty(d.known_move.name)}`);
    if(d.known_move_type)items.push(`γνωρίζοντας κίνηση ${pretty(d.known_move_type.name)}`);
    if(d.party_species)items.push(`με ${pretty(d.party_species.name)} στην ομάδα`);
    if(d.party_type)items.push(`με Pokémon τύπου ${pretty(d.party_type.name)} στην ομάδα`);
    if(d.trade_species)items.push(`ανταλλαγή για ${pretty(d.trade_species.name)}`);
    if(d.min_beauty)items.push(`Beauty ${d.min_beauty}+`);
    if(d.relative_physical_stats!==null&&d.relative_physical_stats!==undefined)items.push('με συγκεκριμένη αναλογία Attack/Defense');
    if(d.needs_overworld_rain)items.push('με βροχή στον χάρτη');
    if(d.turn_upside_down)items.push('με την κονσόλα γυρισμένη ανάποδα');
  }
  return [...new Set(items)].join(' · ')||'ειδική συνθήκη εξέλιξης';
}
function evolutionPaths(node,path=[],edges=[]){
  const current=[...path,{name:node.species.name,id:speciesId(node.species.url)}];
  if(!node.evolves_to?.length)return [{nodes:current,edges}];
  return node.evolves_to.flatMap(child=>evolutionPaths(child,current,[...edges,evolutionCondition(child.evolution_details)]));
}
function stageNodeFor(node,id){if(speciesId(node.species.url)===id)return node;for(const child of node.evolves_to||[]){const result=stageNodeFor(child,id);if(result)return result}return null}
async function cachedApiData(cache,key,url){if(!cache.has(key))cache.set(key,fetchJson(url));try{return await cache.get(key)}catch(error){cache.delete(key);throw error}}
async function pokemonEvolutionData(id){const local=window.POKEMON_REFERENCE?.pokemon?.[id-1];if(local)return pokemonApiData(local);return cachedApiData(evolutionDataCache,id,`${API}/pokemon/${id}`)}
async function moveDetails(move){const local=window.POKEMON_REFERENCE?.moves?.[move.name];if(local)return {name:move.name,type:{name:local.type},damage_class:{name:local.damageClass},power:local.power,accuracy:local.accuracy,priority:local.priority,effect_chance:local.effectChance,short_effect:local.grShort||local.short,effect:local.grEffect||local.effect,short_effect_en:local.short,effect_en:local.effect,mmoNote:local.mmoNoteEl||local.mmoNote||'',mmoNoteEn:local.mmoNote||''};if(!moveDetailCache.has(move.url))moveDetailCache.set(move.url,fetchJson(move.url));try{return await moveDetailCache.get(move.url)}catch{moveDetailCache.delete(move.url);return null}}
function evolutionMoveScore(move,info,types,stats){
  if(!info)return evolutionMovePriority.has(move.name)?58:0;
  if(info.damage_class?.name==='status')return (evolutionMovePriority.has(move.name)?55:12)+(info.priority>0?10:0);
  const attack=stats.attack||0,special=stats['special-attack']||0,physical=attack>=special;
  let score=(info.power||0)*0.45+(info.accuracy||85)*0.12;
  if(types.includes(info.type?.name))score+=25;
  if((physical&&info.damage_class?.name==='physical')||(!physical&&info.damage_class?.name==='special'))score+=20;
  if(info.priority>0)score+=16;
  if(evolutionMovePriority.has(move.name))score+=22;
  return score;
}
async function buildEvolutionMovePanel(species,sp,pk){
  const panel=document.createElement('section');panel.className='evolution-move-guide';panel.innerHTML='<h3>Εξέλιξη & κινήσεις για PvP</h3><p class="muted">Φόρτωση τοπικών δεδομένων εξέλιξης και level-up κινήσεων…</p>';
  try{
    let chain=null;
    if(sp.evolutionChainId&&window.POKEMON_REFERENCE?.evolutionChains?.[sp.evolutionChainId])chain={chain:window.POKEMON_REFERENCE.evolutionChains[sp.evolutionChainId]};
    else if(sp.evolution_chain?.url)chain=await cachedApiData(evolutionDataCache,sp.evolution_chain.url,sp.evolution_chain.url);
    const preferred=versionPreferences(species.id),learnset=getLevelMoves(pk,preferred),moves=learnset.moves;
    const types=pk.types.map(t=>t.type.name),stats=Object.fromEntries(pk.stats.map(x=>[x.stat.name,x.base_stat]));
    const node=chain?stageNodeFor(chain.chain,species.id):null;
    const paths=chain?evolutionPaths(chain.chain).filter(path=>path.nodes.some(n=>n.id===species.id)):[];
    const children=node?.evolves_to||[];
    let timingHtml='';
    if(!children.length)timingHtml='<p>Αυτή είναι η τελική μορφή της γραμμής ή δεν έχει επόμενη καταγεγραμμένη εξέλιξη.</p>';
    else{
      const childResults=await Promise.all(children.map(async child=>{
        const childId=speciesId(child.species.url),childPk=await pokemonEvolutionData(childId),childMoves=getLevelMoves(childPk,learnset.version?[learnset.version,...preferred]:preferred).moves;
        const childByName=new Map(childMoves.map(m=>[m.name,m.level]));
        const lost=moves.filter(m=>!childByName.has(m.name)||childByName.get(m.name)>m.level);
        const examined=lost.filter(m=>evolutionMovePriority.has(m.name));
        const toInspect=(examined.length?examined:lost).slice(0,8);
        const evaluated=await mapInBatches(toInspect,async move=>({move,info:await moveDetails(move)}));
        const useful=evaluated.map(x=>({...x,score:evolutionMoveScore(x.move,x.info,types,stats)})).filter(x=>x.score>=48).sort((a,b)=>b.score-a.score).slice(0,5);
        return {name:pretty(child.species.name),condition:evolutionCondition(child.evolution_details),useful};
      }));
      timingHtml=childResults.map(result=>`<div class="evolution-timing-card"><b>Για ${escapeHtml(result.name)} · ${escapeHtml(result.condition)}</b>${result.useful.length?`<p>Μάθε πρώτα την κίνηση που προσφέρει χρήσιμο PvP value σε αυτή τη μορφή και μετά εξέλιξε:</p><ul>${result.useful.map(x=>`<li><b>${escapeHtml(pretty(x.move.name))}</b> — ${x.move.level?`Lv. ${x.move.level}`:'από την αρχή'}${x.info?.power?` · ${escapeHtml(pretty(x.info.type.name))}, ${x.info.power} δύναμη`:''}${x.info?.short_effect?` · ${escapeHtml(x.info.short_effect)}`:''}</li>`).join('')}</ul>`:'<p>Δεν εντοπίστηκαν level-up PvP κινήσεις που να απαιτούν καθυστέρηση βάσει της σύγκρισης των δύο learnsets. Εξέλιξέ το όταν έχεις έτοιμα τα moves και τα requirements του MMO.</p>'}</div>`).join('');
    }
    const candidateIndexes=new Set();
    for(let i=0;i<Math.min(14,moves.length);i++)candidateIndexes.add(Math.round(i*(moves.length-1)/Math.max(1,Math.min(14,moves.length)-1)));
    moves.forEach((m,i)=>{if(evolutionMovePriority.has(m.name))candidateIndexes.add(i)});
    const selected=[...candidateIndexes].map(i=>moves[i]).filter(Boolean).slice(0,28);
    const rated=await mapInBatches(selected,async move=>({move,info:await moveDetails(move)}));
    const recommendations=rated.map(x=>({...x,score:evolutionMoveScore(x.move,x.info,types,stats)})).sort((a,b)=>b.score-a.score).slice(0,4);
    const versionLabel=({'firered-leafgreen':'FireRed / LeafGreen','emerald':'Emerald','ruby-sapphire':'Ruby / Sapphire','heartgold-soulsilver':'HeartGold / SoulSilver','platinum':'Platinum','diamond-pearl':'Diamond / Pearl'})[learnset.version]||learnset.version||'PokéAPI';
    const pathsHtml=paths.length?paths.map(path=>path.nodes.map((n,i)=>`${escapeHtml(pretty(n.name))}${i<path.edges.length?` <span>→</span> <small>(${escapeHtml(path.edges[i])})</small>`:''}`).join(' ')).map(x=>`<li>${x}</li>`).join(''):'<li>Δεν υπάρχει καταγεγραμμένη εξέλιξη.</li>';
    const recHtml=recommendations.filter(x=>x.score>20).map(x=>`<article class="move-recommendation"><b>${escapeHtml(pretty(x.move.name))}</b><span>${x.move.level?`Lv. ${x.move.level}`:'Level 1 / reminder'} · ${x.info?escapeHtml(pretty(x.info.type.name))+' · '+escapeHtml(pretty(x.info.damage_class.name))+(x.info.power?` · ${x.info.power} power`:' · status'):''}</span><small>${x.info?.power?`${types.includes(x.info.type.name)?'STAB · ':''}${(stats.attack||0)>=(stats['special-attack']||0)?'Ταιριάζει περισσότερο στο Attack':'Ταιριάζει περισσότερο στο Special Attack'} και διαθέσιμη ισχύς για το build.`:'Χρήσιμη επιλογή υποστήριξης ή setup για PvP.'}</small></article>`).join('')||'<p class="muted">Δεν βρέθηκε αρκετό level-up data για shortlist. Δες την πλήρη λίστα παρακάτω.</p>';
    const allMoves=getMovesForVersion(pk,learnset.version);
    const methodLabel={machine:'TM / HM',egg:'Egg Move',tutor:'Move Tutor','level-up':'Level-up',reminder:'Move Reminder'};
    const detailedMoves=await mapInBatches(allMoves,async move=>({move,info:await moveDetails(move)}));
    const moveRows=detailedMoves.map(({move,info})=>{
      const source=move.level!==null?(move.level?`Lv. ${move.level}`:'Level 1 / reminder'):move.methods.map(x=>methodLabel[x]||pretty(x)).join(' · ');
      const values=info?`${escapeHtml(pretty(info.type?.name||''))} · ${escapeHtml(pretty(info.damage_class?.name||''))} · ${info.power??'—'} power`:'—';
      const greek=info?.effect||info?.short_effect||'Δεν υπάρχει περιγραφή.';
      const english=info?.effect_en||info?.short_effect_en||'Description unavailable.';
      const descriptions=`<details><summary>ΕΛ / EN</summary><p><b>ΕΛ:</b> ${escapeHtml(greek)}${info?.mmoNote?` ${escapeHtml(info.mmoNote)}`:''}</p><p><b>EN:</b> ${escapeHtml(english)}${info?.mmoNoteEn?` ${escapeHtml(info.mmoNoteEn)}`:''}</p></details>`;
      return `<tr><td>${escapeHtml(source)}</td><td>${escapeHtml(pretty(move.name))}</td><td>${values}</td><td>${descriptions}</td><td>${evolutionMovePriority.has(move.name)?'<span class="tag">PvP check</span>':''}</td></tr>`;
    }).join('')||'<tr><td colspan="5">Δεν βρέθηκαν κινήσεις για αυτή την έκδοση.</td></tr>';
    panel.innerHTML=`<h3>Εξέλιξη & κινήσεις για PvP</h3><p class="evolution-source-note">Γραμμή εξέλιξης και learnset αναφοράς: ${escapeHtml(versionLabel)}. Τα δεδομένα του MMO μπορεί να διαφέρουν· έλεγξε τις απαιτήσεις και το Move Relearner μέσα στο παιχνίδι.</p><h4>Πώς εξελίσσεται</h4><ul class="evolution-path-list">${pathsHtml}</ul><h4>Πότε να το εξελίξεις</h4><div class="evolution-timing-list">${timingHtml}</div><h4>Level-up κινήσεις που αξίζει να ελέγξεις για PvP</h4><div class="move-recommendations">${recHtml}</div><details class="all-level-moves"><summary>Όλες οι ${allMoves.length} κινήσεις και πώς τις μαθαίνει</summary><div class="level-move-table-wrap"><table class="level-move-table"><thead><tr><th>Πότε / Πηγή</th><th>Κίνηση</th><th>Τύπος · Ισχύς</th><th>Περιγραφή</th><th>Σημείωση</th></tr></thead><tbody>${moveRows}</tbody></table></div></details><p class="evolution-disclaimer">Η σύσταση εξέλιξης συγκρίνει level-up κινήσεις της τωρινής μορφής με την επόμενη. Αν η τωρινή μορφή μαθαίνει χρήσιμη κίνηση νωρίτερα ή η εξέλιξη δεν τη μαθαίνει, περίμενε να την πάρεις και μετά εξέλιξε. Το PvP shortlist είναι heuristic από τύπο, ισχύ και βασικά stats, όχι εγγυημένο MMO meta set.</p>`;
  }catch(error){panel.innerHTML=`<h3>Εξέλιξη & κινήσεις για PvP</h3><p class="muted">Δεν φορτώθηκαν τα δεδομένα εξέλιξης/κινήσεων: ${escapeHtml(error.message)}. Χρειάζεται σύνδεση στο PokéAPI.</p>`}
  return panel;
}
async function showDetail(s,scrollToDetail=false,selectedFormKey=''){
  const requestId=++dexDetailRequest;
  if(!s)return;dexState.selected=s.id;renderDex();
  const formVariants=window.GEN4_FORM_REFERENCE?.forms?.[s.id]||[];
  const selectedForm=formVariants.find(form=>form.key===selectedFormKey)||formVariants.find(form=>form.default)||null;
  const freeSlot=parentPool.findIndex(p=>p.id===null);
  const defaultBreedingSlot=freeSlot<0?0:freeSlot;
  const poolFull=freeSlot<0;
  // The Pokédex covers all four generations, so show Gen IV compatibility too.
  const partners=!isNoEgg(s)?dexState.species.filter(p=>compatible(s,p)):[];
  const egg=isNoEgg(s);
  $('dexDetail').innerHTML=`<div class="muted" style="text-align:center">NATIONAL DEX #${String(s.id).padStart(3,'0')}</div>
    <img class="mon-art" src="${selectedForm?.sprite||artUrl(s.id)}" alt="${pretty(s.name)}${selectedForm?` · ${selectedForm.label}`:''}" onerror="this.onerror=null;this.src='https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${selectedForm?.spriteId||s.id}.png'">
    <h3>${pretty(s.name)}</h3>
    <div style="text-align:center;margin-bottom:12px">${s.groups.map(g=>`<span class="tag">${g}</span>`).join('')||'<span class="tag">No group data</span>'}</div>
    ${formVariants.length>1?`<div class="dex-form-picker"><label for="dexForm">Μορφή Pokémon · διαθέσιμες αναφορές Gen I–IV</label><select id="dexForm">${formVariants.map(form=>`<option value="${form.key}" ${form.key===selectedForm?.key?'selected':''}>${pretty(s.name)} · ${form.label}${form.battleOnly?' · μορφή μάχης':''}</option>`).join('')}</select><small>Η επιλογή ενημερώνει τύπους, base stats, abilities και τυχόν κινήσεις μορφής. Οι μορφές/αλλαγές στον MMO μπορεί να διαφέρουν· επιβεβαίωσέ τες στο παιχνίδι.</small></div>`:''}
    <div class="dex-breeding-add" ${egg?'hidden':''}><label for="dexBreedingSlot">Προσθήκη στο Breeding Lab</label><div><select id="dexBreedingSlot">${parentPool.map((p,i)=>`<option value="${i}" ${i===defaultBreedingSlot?'selected':''} ${p.id!==null&&!poolFull?'disabled':''}>Parent ${String.fromCharCode(65+i)}${p.id!==null?` · ${parentLabel(p)}`:' · κενό'}</option>`).join('')}</select><a class="action-btn" data-add-to-breeding href="breeding-lab.html?add=${s.id}&slot=${defaultBreedingSlot}">＋ Προσθήκη στο Lab</a></div><button type="button" class="action-btn secondary-btn" data-add-to-team="${s.id}" ${egg?'hidden':''}>🛡️ Προσθήκη στην ομάδα</button><small class="dex-slot-note muted">${poolFull?'Όλα τα 16 slots είναι γεμάτα — η προσθήκη θα αντικαταστήσει τον επιλεγμένο γονέα (ρoζ προειδοποίηση θα δείξει στο Lab).':`Αυτόματη επιλογή: πρώτο κενό slot (Parent ${String.fromCharCode(65+defaultBreedingSlot)}). Τα κατειλημμένα slots είναι ανενεργά.`}</small></div>
    ${egg?'':'<p class="dex-egg-link"><a href="egg-moves.html?pokemon='+s.id+'">Δες Egg Moves για PvP →</a></p>'}
    <div class="callout">${egg?'<b>Δεν μπορεί να αναπαραχθεί.</b> Ανήκει στο No Eggs Discovered.':`<b>Μπορεί να αναπαραχθεί.</b> Το Lab υπολογίζει συμβατούς γονείς από το National Dex 001–493. Η διαθεσιμότητα του συγκεκριμένου Pokémon στον MMO ελέγχεται στο in-game Dex.`}</div>
    <div class="dex-stats" id="dexStats"><div><b>—</b>Τύποι</div><div><b>—</b>Φύλο</div><div><b>—</b>Egg Groups</div></div>
    <div class="dex-base-stats" id="dexBaseStats" aria-label="Base stats"></div>
    <h3 style="text-align:left;font-size:17px;margin-top:18px">Συμβατοί parents <span class="pill">${partners.length}</span></h3>
    <p class="muted">${egg?'Δεν υπάρχουν συμβατοί parents.':'Οι παρακάτω μοιράζονται Egg Group ή είναι Ditto. Η λίστα καλύπτει Gen I–IV· για κανονικό ζευγάρι χρειάζονται αντίθετα φύλα.'}</p>
    <div class="parent-list">${partners.map(p=>`<button class="parent-chip" data-parent="${p.id}"><img loading="lazy" src="${artUrl(p.id)}" alt="${pretty(p.name)}" onerror="this.onerror=null;this.src='https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${p.id}.png'"><span>#${String(p.id).padStart(3,'0')} ${pretty(p.name)}<br><small>${p.groups.join(' / ')}</small></span></button>`).join('')||`<span class="muted">${egg?'Δεν υπάρχουν συμβατοί parents.':'Δεν βρέθηκαν διαθέσιμοι συμβατοί parents.'}</span>`}</div>
    <p class="muted" style="margin-top:14px">MMO reminder: και οι δύο γονείς καταναλώνονται μετά το breeding. Επιβεβαίωσε IVs, Nature και Egg Moves πριν συνεχίσεις.</p>`;
  if(scrollToDetail)requestAnimationFrame(()=>$('dexDetail').scrollIntoView({behavior:'smooth',block:'start'}));
  const addSelect=$('dexBreedingSlot'),addLink=$('dexDetail').querySelector('[data-add-to-breeding]');
  const slotNote=$('dexDetail').querySelector('.dex-slot-note');
  addSelect.addEventListener('change',()=>{addLink.href=`breeding-lab.html?add=${s.id}&slot=${addSelect.value}`;
    if(slotNote&&poolFull)slotNote.textContent=`Προσοχή: θα αντικατασταθεί ο Parent ${String.fromCharCode(65+Number(addSelect.value))}${parentPool[Number(addSelect.value)].id!==null?` (${parentLabel(parentPool[Number(addSelect.value)])})`:''}. Έλεγξε IVs/Nature πριν συνεχίσεις — στο MMO οι γονείς χάνονται.`;});
  addLink.addEventListener('click',()=>{saveParentPool();try{const url=new URL(addLink.href);url.searchParams.set('pool',JSON.stringify(parentPool));addLink.href=url.href}catch{}});
  $('dexDetail').querySelectorAll('[data-add-to-team]').forEach(btn=>btn.addEventListener('click',()=>addToPvpTeam(Number(btn.dataset.addToTeam))));
  $('dexDetail').querySelectorAll('[data-parent]').forEach(btn=>btn.addEventListener('click',()=>showDetail(dexState.species.find(p=>p.id===Number(btn.dataset.parent)),true)));
  $('dexForm')?.addEventListener('change',event=>showDetail(s,false,event.target.value));
  try{
    const ref=window.POKEMON_REFERENCE,staticPokemon=ref?.pokemon?.[s.id-1],staticSpecies=ref?.species?.[s.id-1];
    const [sp,basePk]=staticPokemon&&staticSpecies?[{gender_rate:staticSpecies.genderRate,hatch_counter:staticSpecies.hatchCounter,evolutionChainId:staticSpecies.evolutionChainId},pokemonApiData(staticPokemon)]:await Promise.all([fetchJson(`${API}/pokemon-species/${s.id}`),fetchJson(`${API}/pokemon/${s.id}`)]);
    const formMoves=(selectedForm?.extraMoves||[]).map(move=>({move:{name:move.name,url:`${API}/move/${move.name}/`},version_group_details:move.methods.map(method=>({version_group:{name:basePk.versionGroup},move_learn_method:{name:method},level_learned_at:move.level||0}))}));
    const pk=selectedForm?{...basePk,types:selectedForm.types.map((name,index)=>({slot:index+1,type:{name}})),stats:Object.entries(selectedForm.stats).map(([name,base_stat])=>({stat:{name},base_stat})),abilities:selectedForm.abilities.map(slot=>({ability:{name:slot.name,url:`${API}/ability/${window.POKEMON_REFERENCE?.abilities?.[slot.name]?.id||slot.name}/`},is_hidden:slot.hidden,generation:slot.generation})),moves:[...basePk.moves,...formMoves]}:basePk;
    if(requestId!==dexDetailRequest)return;
    const gender=sp.gender_rate===-1?'Genderless':sp.gender_rate===0?'100% αρσενικό':sp.gender_rate===8?'100% θηλυκό':`${(8-sp.gender_rate)/8*100}% αρσενικό · ${sp.gender_rate/8*100}% θηλυκό`;
    const types=pk.types.sort((a,b)=>a.slot-b.slot).map(t=>pretty(t.type.name)).join(' / ');
    $('dexStats').innerHTML=`<div><b>${types}</b>Τύποι</div><div><b>${gender}</b>Φύλο</div><div><b>${sp.hatch_counter}</b>Egg cycles</div>`;
    const statLabels={'hp':'HP','attack':'Attack','defense':'Defense','special-attack':'Sp. Attack','special-defense':'Sp. Defense','speed':'Speed'},baseStatRows=pk.stats.map(stat=>`<div><span>${statLabels[stat.stat.name]||pretty(stat.stat.name)}</span><b>${stat.base_stat}</b></div>`).join(''),baseStatTotal=pk.stats.reduce((total,stat)=>total+stat.base_stat,0);
    $('dexBaseStats').innerHTML=`<div class="dex-base-stat-list">${baseStatRows}</div><div class="dex-base-stat-total"><span>Base Stat Total</span><b>${baseStatTotal}</b></div>`;
    const advice=natureAdvice(pk);
    const ability=await abilityAdvice(pk);
    if(requestId!==dexDetailRequest)return;
    const genderAdvice=sp.gender_rate===-1?'Genderless — δεν επιλέγεται φύλο.':'Για PvP: αρσενικό ή θηλυκό, δεν υπάρχει διαφορά στα stats στη Gen III. Για breeding, συνήθως η θηλυκή καθορίζει το είδος του Egg.';
    const box=document.createElement('div');box.className='pvp-advice';
    box.innerHTML=`<h4>⚔️ PvP προτεινόμενα στοιχεία</h4>
      <div>Nature: <span class="nature">${advice.main}</span>${advice.alt&&advice.alt!==advice.main?` <span class="muted">/ εναλλακτικά ${advice.alt}</span>`:''}</div>
      <p>${advice.why}</p>
      <div>Προτεινόμενη Ability: <span class="nature">${ability.best}</span></div>
	  <p class="pvp-note">${ability.explain}</p>
      <div>Φύλο: <span class="gender">${sp.gender_rate===-1?'Genderless':'Male ή Female'}</span></div>
      <p class="pvp-note">${genderAdvice}</p>
      <p class="pvp-note"><b>Σημείωση:</b> Η Nature είναι αρχική πρόταση από τα base stats. Για πραγματικά competitive build πρέπει να συνυπολογιστούν moveset, Ability, item, EVs και format του MMO.</p>`;
    $('dexStats').after(box);
    const abilityPanel=document.createElement('section');abilityPanel.className='ability-reference';abilityPanel.innerHTML=`<h4>Abilities · Ικανότητες αναφοράς</h4><p class="ability-reference-intro">Πλήρεις περιγραφές στα Ελληνικά και Αγγλικά είναι αποθηκευμένες offline. Οι abilities Gen V+ προέρχονται από νεότερες canonical Hidden Ability εγγραφές και δεν επιβεβαιώνουν διαθεσιμότητα στον MMO. Για τα πραγματικά slots κάθε species, ισχύει το in-game Dex.</p><div class="ability-list">${ability.entries.map((entry,i)=>`<article class="ability-entry" data-ability-entry="${i}"><header><b>${escapeHtml(abilityPretty(entry.name))}${entry.hidden?' · Hidden':''}</b><span>Gen ${entry.generation}${entry.generation>4?' · MMO μη επιβεβαιωμένο':''}${entry.recommended?' · Πρόταση':''}</span></header><div class="ability-bilingual"><p><strong>Ελληνικά</strong><br><span data-ability-el>${escapeHtml(entry.grDetailed||entry.gr||'Δεν υπάρχει ελληνική περιγραφή διαθέσιμη.')}</span></p><p><strong>English</strong><br>${escapeHtml(entry.en||'No detailed English description available.')}</p></div></article>`).join('')||'<p class="muted">Δεν βρέθηκαν ability entries στο τοπικό reference.</p>'}</div>`;
    const restricted=(rankedAbilityBans[s.id]||[]).filter(name=>ability.entries.some(entry=>entry.name===name));
    if(restricted.length){const warning=document.createElement('p');warning.className='callout';warning.textContent=`Ranked / tournaments: ${restricted.map(abilityPretty).join(', ')} δεν επιτρέπεται για αυτό το Pokémon (MMO update 0.30.95). Σε άλλες μάχες επιτρέπεται.`;abilityPanel.append(warning)}
    box.after(abilityPanel);translateAbilityEntries(ability.entries,abilityPanel);
    try{const pvpPanel=await window.buildPvpAdvicePanel(s,pk);if(requestId!==dexDetailRequest)return;box.after(pvpPanel)}catch{if(requestId!==dexDetailRequest)return;const note=document.createElement('p');note.className='pvp-note';note.textContent='Δεν ήταν δυνατή η δημιουργία PvP προτάσεων για αυτό το Pokémon.';box.after(note)}
    const evolutionPanel=await buildEvolutionMovePanel(s,sp,pk);if(requestId!==dexDetailRequest)return;abilityPanel.after(evolutionPanel);
  }catch(e){if(requestId!==dexDetailRequest)return;const stats=$('dexStats');if(stats)stats.innerHTML='<div><b>Offline</b>Stats / abilities</div><div><b>—</b>Δεν φορτώθηκαν</div><div><b>—</b>Δοκίμασε ξανά</div>';const note=document.createElement('p');note.className='pvp-note';note.textContent='Δεν ήταν δυνατή η φόρτωση των λεπτομερειών από το PokéAPI. Έλεγξε τη σύνδεση και ξαναδοκίμασε.';stats?.after(note);}
}
$('dexSearch').addEventListener('input',renderDex);
$('dexGroup').addEventListener('change',()=>{renderDex();renderEggGroupExamples()});
$('dexType')?.addEventListener('change',renderDex);
$('dexSort')?.addEventListener('change',renderDex);
$('dexSearch').addEventListener('search',renderDex);


// MMO cost calculator — Poké Mart screenshot confirms ₽40,000 per Power Item and ₽15,000 per Everstone.
const costIds=['costIv','costBreed','costGender','costEverstone','qtyIv','useGender','useEverstone','breedCount'];
function num(id){return Math.max(0,Number($(id).value)||0)}
function updateCosts(){
  const iv=num('costIv'),breed=num('costBreed'),gender=num('costGender'),stone=num('costEverstone');
  const q=num('qtyIv'),g=num('useGender'),e=num('useEverstone'),n=Math.max(1,num('breedCount'));
  const base=iv*q+breed+gender*g;
  const per=base+(e?stone:0);
  const known=base;
  const everKnown=$('costEverstone').value.trim()!=='';
  $('costResult').innerHTML=`<div class="iv-result"><div><b>${known.toLocaleString('el-GR')}</b>Γνωστό κόστος</div><div><b>${everKnown&&e?per.toLocaleString('el-GR'):'—'}</b>Κόστος με Everstone</div><div><b>${q}</b>Power Items</div></div><p>Αν δεν χρησιμοποιήσεις Everstone: <strong>${base.toLocaleString('el-GR')}</strong>.</p>`;
  const totalKnown=base*n,full=everKnown?per*n:null;
  $('totalCost').innerHTML=`<div class="iv-result"><div><b>${totalKnown.toLocaleString('el-GR')}</b>Σύνολο χωρίς Everstone</div><div><b>${full!==null?full.toLocaleString('el-GR'):'—'}</b>Σύνολο με Everstone</div><div><b>${n}</b>Breedings</div></div>`;
}
costIds.forEach(id=>$(id).addEventListener('input',updateCosts));
updateCosts();


// IV Breeding Lab: local candidate pool, four editable parents.
const statNames=['HP','Atk','Def','SpA','SpD','Spe'];
const parentPool=Array.from({length:16},(_,i)=>({id:null,gender:i%2===0?'male':'female',level:50,powerStat:-1,ivs:[null,null,null,null,null,null],capped:[false,false,false,false,false,false],nature:false,ha:false}));
try{const saved=JSON.parse(sessionStorage.getItem('primal-breeding-parents')||'null');if(Array.isArray(saved))saved.slice(0,16).forEach((p,i)=>{if(p){Object.assign(parentPool[i],p);if(Array.isArray(p.ivs)&&p.ivs.length===6&&p.ivs.every(v=>Number(v)===0)&&(!Array.isArray(p.capped)||!p.capped.some(Boolean)))parentPool[i].ivs=Array(6).fill(null)}})}catch{}
if(!parentPool.some(p=>p.id!==null))try{const saved=JSON.parse(localStorage.getItem('primal-breeding-plan-parents')||'null');if(Array.isArray(saved))saved.slice(0,parentPool.length).forEach((p,i)=>{if(p)Object.assign(parentPool[i],p)})}catch{}
function saveParentPool(){try{sessionStorage.setItem('primal-breeding-parents',JSON.stringify(parentPool));localStorage.setItem('primal-breeding-plan-parents',JSON.stringify(parentPool))}catch{}}
function parentLabel(p){const sp=dexState.species.find(x=>x.id===p.id);return sp?`#${String(sp.id).padStart(3,'0')} ${pretty(sp.name)}${p.nature?' · Ν':''}${p.ha?' · HA':''}`:'— μη επιλεγμένο —'}
const genderLabels={male:'Αρσενικό',female:'Θηλυκό',none:'Genderless'};
function availableBreedingGenders(id){
  if(!id)return ['male','female','none'];
  const rate=window.POKEMON_REFERENCE?.species?.[id-1]?.genderRate;
  if(rate===-1)return ['none'];
  if(rate===0)return ['male'];
  if(rate===8)return ['female'];
  return ['male','female'];
}
function normalizeParentPool(){
  for(let i=0;i<parentPool.length;i++){
    const p=parentPool[i];
    p.id=Number.isInteger(Number(p.id))&&Number(p.id)>0&&Number(p.id)<=493?Number(p.id):null;
    const species=dexState.species.find(x=>x.id===p.id);if(!species||isNoEgg(species))p.id=null;
    p.level=Math.max(1,Math.min(100,Number(p.level)||50));
    p.powerStat=Number.isInteger(Number(p.powerStat))&&Number(p.powerStat)>=0&&Number(p.powerStat)<=5?Number(p.powerStat):-1;
    p.nature=!!p.nature;p.ha=!!p.ha;
    const storedIvs=Array.isArray(p.ivs)?p.ivs:[];
    p.ivs=Array.from({length:6},(_,j)=>Number(storedIvs[j])===31?31:null);
    p.capped=[false,false,false,false,false,false];
    const allowed=availableBreedingGenders(p.id);if(!allowed.includes(p.gender))p.gender=allowed[0];
  }
  saveParentPool();
}
function syncGenderControl(index){
  const parent=parentPool[index],select=$(`parent-editor-${index}`)?.querySelector('[data-gender]');if(!select)return;
  const allowed=availableBreedingGenders(parent.id);if(!allowed.includes(parent.gender))parent.gender=allowed[0];
  select.innerHTML=allowed.map(gender=>`<option value="${gender}">${genderLabels[gender]}</option>`).join('');select.value=parent.gender;
}
function renderParentEditors(){
  const root=$('parentEditors');
  parentPool.forEach(p=>{const allowed=availableBreedingGenders(p.id);if(!allowed.includes(p.gender))p.gender=allowed[0]});
  root.innerHTML=parentPool.map((p,i)=>`<div class="parent-editor" id="parent-editor-${i}">
    <h3><span>Parent ${String.fromCharCode(65+i)}</span><span class="pill">#${i+1}</span></h3>
    <label for="parent-search-${i}">Αναζήτηση Pokémon</label><input id="parent-search-${i}" type="search" data-species-search="${i}" placeholder="Όνομα ή αριθμός Dex…" autocomplete="off"><label>Pokémon</label><select data-species="${i}"><option value="">Επίλεξε Pokémon…</option>${dexState.species.filter(x=>x.id<=493&&!isNoEgg(x)).map(x=>`<option value="${x.id}" ${p.id===x.id?'selected':''}>#${String(x.id).padStart(3,'0')} ${pretty(x.name)}</option>`).join('')}</select><small class="parent-choice-note" data-choice-note="${i}"></small>
	  <label>Φύλο</label><select data-gender="${i}">${availableBreedingGenders(p.id).map(g=>`<option value="${g}" ${p.gender===g?'selected':''}>${genderLabels[g]}</option>`).join('')}</select>
	  <label>Level</label><input type="number" min="1" max="100" value="${p.level}" data-level="${i}" aria-label="Level Parent ${String.fromCharCode(65+i)}">
	  <label>Power item στον γονέα</label><select data-power="${i}"><option value="-1" ${p.powerStat<0?'selected':''}>Κανένα</option>${statNames.map((st,j)=>`<option value="${j}" ${p.powerStat===j?'selected':''}>Power ${['Weight','Bracer','Belt','Lens','Band','Anklet'][j]} · ${st}</option>`).join('')}</select>
	  <div class="iv-grid">${statNames.map((st,j)=>`<div class="iv-field iv-chip-field"><span class="iv-chip-label">${st}</span><button type="button" class="iv31-chip${p.ivs[j]===31?' on':''}" data-iv31="${i}" data-stat="${j}" aria-pressed="${p.ivs[j]===31}" title="${st}: πάτα για 31 / δεν με νοιάζει">${p.ivs[j]===31?'31 ✓':'31'}</button></div>`).join('')}</div>
	  <label>Γρήγορη εισαγωγή IVs</label><div class="iv-paste-row"><input type="text" data-iv-paste="${i}" placeholder="31/31/x/31/31/31" aria-label="Επικόλληση IV string για Parent ${String.fromCharCode(65+i)}"><button type="button" class="secondary-btn" data-iv-paste-btn="${i}">Επικόλληση</button></div><small class="parent-choice-note" data-paste-note="${i}"></small><div class="parent-flags"><label><input type="checkbox" data-nature-toggle="${i}" ${p.nature?'checked':''}> Φύση που θέλω</label><label><input type="checkbox" data-ha-toggle="${i}" ${p.ha?'checked':''}> Hidden Ability</label></div>
  </div>`).join('');
  root.querySelectorAll('[data-species]').forEach(el=>el.addEventListener('change',()=>{const index=+el.dataset.species;parentPool[index].id=el.value?+el.value:null;syncGenderControl(index);updateParentSelectors();saveParentPool();onParentDataChanged()}));
  root.querySelectorAll('[data-species-search]').forEach(el=>el.addEventListener('input',updateParentSelectors));
	  root.querySelectorAll('[data-gender]').forEach(el=>el.addEventListener('change',()=>{parentPool[+el.dataset.gender].gender=el.value;updateParentSelectors();saveParentPool();onParentDataChanged()}));
	  root.querySelectorAll('[data-level]').forEach(el=>el.addEventListener('change',()=>{parentPool[+el.dataset.level].level=Math.max(1,Math.min(100,Number(el.value)||1));saveParentPool();onParentDataChanged()}));
	  root.querySelectorAll('[data-power]').forEach(el=>el.addEventListener('change',()=>{parentPool[+el.dataset.power].powerStat=Number(el.value);saveParentPool();onParentDataChanged()}));
  root.querySelectorAll('[data-iv31]').forEach(el=>el.addEventListener('click',()=>{const p=parentPool[+el.dataset.iv31],stat=+el.dataset.stat;const on=p.ivs[stat]!==31;p.ivs[stat]=on?31:null;el.classList.toggle('on',on);el.setAttribute('aria-pressed',String(on));el.textContent=on?'31 ✓':'31';saveParentPool();onParentDataChanged()}));
  root.querySelectorAll('[data-iv-paste-btn]').forEach(el=>el.addEventListener('click',()=>{
    const i=+el.dataset.ivPasteBtn,input=root.querySelector(`[data-iv-paste="${i}"]`),note=root.querySelector(`[data-paste-note="${i}"]`);
    const tokens=input.value.replace(/\([^)]*\)/g,'').trim().split(/[\s/.,|·;:]+/).filter(Boolean);
    if(tokens.length!==6){note.textContent=tokens.length?'Μη έγκυρο — θέλεις ακριβώς 6 τιμές στη σειρά HP/Atk/Def/SpA/SpD/Spe, π.χ. 31/31/x/31/31/31.':'Επικόλλησε ένα IV string πρώτα.';return}
    const ivs=tokens.map(t=>{if(/^[xχ?]+$/i.test(t))return null;const n=Number(t);return n===31?31:null});
    if(ivs.some(v=>Number.isNaN(v))){note.textContent='Μη έγκυρο — μόνο 31 ή x (δεν με νοιάζει). Ό,τι άλλο αγνοείται.';return}
    const p=parentPool[i];p.ivs=ivs.slice();
    ivs.forEach((v,j)=>{const chip=root.querySelector(`[data-iv31="${i}"][data-stat="${j}"]`);if(chip){chip.classList.toggle('on',v===31);chip.setAttribute('aria-pressed',String(v===31));chip.textContent=v===31?'31 ✓':'31'}});
    note.textContent='✓ Επικολλήθηκαν τα IVs.';
    saveParentPool();onParentDataChanged();
  }));
  root.querySelectorAll('[data-nature-toggle]').forEach(el=>el.addEventListener('change',()=>{const p=parentPool[+el.dataset.natureToggle];p.nature=el.checked;saveParentPool();onParentDataChanged()}));
  root.querySelectorAll('[data-ha-toggle]').forEach(el=>el.addEventListener('change',()=>{const p=parentPool[+el.dataset.haToggle];p.ha=el.checked;saveParentPool();onParentDataChanged()}));
  updateParentSelectors();
}
function updateParentSelectors(){
  const editor=$('parentEditors');
  if(editor)editor.querySelectorAll('[data-species]').forEach(el=>{
    const index=+el.dataset.species,parent=parentPool[index];
    const search=editor.querySelector(`[data-species-search="${index}"]`)?.value.trim().toLocaleLowerCase()||'';
    const selected=parentPool.map((p,j)=>({p,j})).filter(x=>x.j!==index&&x.p.id!==null);
    const compatibleChoices=dexState.species.filter(species=>species.id<=493&&!isNoEgg(species)&&(species.id===parent.id||!selected.length||selected.some(({p})=>{
      const other=dexState.species.find(x=>x.id===p.id);return speciesCanBreedTogether(species,other);
    })));
    const choices=compatibleChoices.filter(species=>!search||species.name.toLocaleLowerCase().includes(search)||String(species.id).includes(search)||`#${String(species.id).padStart(3,'0')}`.includes(search));
    if(parent.id!==null&&!choices.some(s=>s.id===parent.id)){const current=dexState.species.find(s=>s.id===parent.id);if(current)choices.unshift(current)}
    el.innerHTML='<option value="">Επίλεξε συμβατό Pokémon…</option>'+choices.map(s=>`<option value="${s.id}">#${String(s.id).padStart(3,'0')} ${pretty(s.name)}</option>`).join('');
    el.value=parent.id===null?'':String(parent.id);
    const note=editor.querySelector(`[data-choice-note="${index}"]`);
    if(note)note.textContent=`${choices.length} από ${compatibleChoices.length} συμβατά Pokémon${search?' · αναζήτηση ενεργή':''}${selected.length?' · φίλτρο Egg Group και φύλου':''}.`;
  });
  for(const id of ['chosenA','chosenB']){
    const el=$(id),old=el.value;
    el.innerHTML=parentPool.map((p,i)=>`<option value="${i}" ${p.id===null?'disabled':''}>Parent ${String.fromCharCode(65+i)} — ${parentLabel(p)}</option>`).join('');
    if(old!==''&&parentPool[+old]?.id!==null)el.value=old;
  }
}
function applyQueuedBreedingPokemon(){
  const query=new URLSearchParams(location.search),id=Number(query.get('add'));
  if(!id)return;
  const target=dexState.species.find(s=>s.id===id);if(!target||target.id>493||isNoEgg(target))return;
  const asked=query.get('slot');
  let slot=asked===null||asked===''?parentPool.findIndex(p=>p.id===null):Number(asked);
  if(!Number.isInteger(slot)||slot<0)slot=parentPool.findIndex(p=>p.id===null);
  slot=Math.max(0,Math.min(parentPool.length-1,slot));
  try{const passed=JSON.parse(query.get('pool')||'null');if(Array.isArray(passed))passed.slice(0,16).forEach((p,i)=>{if(p)Object.assign(parentPool[i],p)})}catch{}
  const wasOccupied=parentPool[slot].id!==null;
  parentPool[slot].id=id;normalizeParentPool();renderParentEditors();saveParentPool();
  const editor=$(`parent-editor-${slot}`);
  if(editor&&wasOccupied){const warn=document.createElement('p');warn.className='parent-choice-note';warn.style.color='#ff8eb6';warn.textContent=`⚠ Το slot ήταν κατειλημμένο (όλα τα ${parentPool.length} γεμάτα;) — αντικαταστάθηκε. Έλεγξε ότι δεν χάνεις χρήσιμο γονέα πριν το breeding στο MMO.`;editor.prepend(warn);warn.scrollIntoView({behavior:'smooth',block:'center'});setTimeout(()=>warn.remove(),8000)}
  else editor?.scrollIntoView({behavior:'smooth',block:'center'});
  try{history.replaceState(null,'',location.pathname)}catch{}
}
function canBreedPair(a,b){
  const sa=dexState.species.find(s=>s.id===a.id),sb=dexState.species.find(s=>s.id===b.id);
  if(!sa||!sb||isNoEgg(sa)||isNoEgg(sb))return false;
  // Ditto is the exception: it can pair with a breedable genderless Pokémon too.
  if(sa.name==='ditto'||sb.name==='ditto')return sa.name!==sb.name;
  if(a.gender==='none'||b.gender==='none'||a.gender===b.gender)return false;
  return compatible(sa,sb);
}
function pairMetrics(a,b,goalIndexes=[]){
  const speciesA=dexState.species.find(s=>s.id===a.id),speciesB=dexState.species.find(s=>s.id===b.id);
  const heritable=(p,i)=>p.ivs[i]===31&&!p.capped[i];
  const guaranteed=statNames.filter((_,i)=>heritable(a,i)&&heritable(b,i));
  const possible=statNames.filter((_,i)=>heritable(a,i)||heritable(b,i));
  const oneSide=possible.filter(x=>!guaranteed.includes(x));
	  const powerLocks=[a,b].flatMap((p,index)=>p.powerStat>=0?[{parent:index===0?'A':'B',stat:p.powerStat,value:p.ivs[p.powerStat],capped:p.capped[p.powerStat]}]:[]);
	  const powerCounts=new Map(powerLocks.map(x=>[x.stat,powerLocks.filter(y=>y.stat===x.stat).length]));
	  const powerGuaranteed=powerLocks.filter(x=>x.value===31&&!x.capped&&powerCounts.get(x.stat)===1).map(x=>x.stat);
	  const duplicatePowerStats=[...powerCounts].filter(([,count])=>count>1).map(([stat])=>stat);
	  const guaranteedWithPower=[...new Set([...guaranteed,...powerGuaranteed])];
  const cappedStats=[...a.capped.flatMap((c,i)=>c?[`Parent A ${statNames[i]}`]:[]),...b.capped.flatMap((c,i)=>c?[`Parent B ${statNames[i]}`]:[])];
  const eggGroups=speciesA?.name==='ditto'?`Ditto + ${speciesB.groups.join(' / ')}`:speciesB?.name==='ditto'?`Ditto + ${speciesA.groups.join(' / ')}`:speciesA?.groups.filter(g=>speciesB?.groups.includes(g)&&g!=='Ditto'&&g!=='No Eggs Discovered').join(' / ')||'—';
	  const goalCoverage=goalIndexes.filter(i=>heritable(a,i)||heritable(b,i)||powerGuaranteed.includes(i));
	  const goalGuaranteed=goalIndexes.filter(i=>guaranteedWithPower.includes(i));
	  return {guaranteed,guaranteedWithPower,possible,oneSide,coverage:possible.length,knownIVs:a.ivs.filter(v=>v!==null).length+b.ivs.filter(v=>v!==null).length,cappedStats,eggGroups,goalCoverage,goalGuaranteed,goalCount:goalIndexes.length,powerLocks,duplicatePowerStats};
}
function pairHtml(i,j,m){
  const cost=breedingPairCost(parentPool[i],parentPool[j]);
  return `<div class="pair-row"><span style="font-weight:800;color:var(--gold)">${parentLabel(parentPool[i])}</span><b>+</b><span style="font-weight:800;color:var(--gold)">${parentLabel(parentPool[j])}</span></div>
	  <div class="iv-result"><div><b>${m.goalGuaranteed.length}/${m.goalCount||'—'}</b>Εγγυημένα IV στόχου</div><div><b>${m.goalCoverage.length}/${m.goalCount||'—'}</b>Στόχοι με διαθέσιμο 31</div><div><b>${m.coverage}/6</b>Κληρονομήσιμη κάλυψη</div><div><b>${m.guaranteed.length}</b>Κοινά φυσικά 31</div><div><b>${m.knownIVs}/12</b>Γνωστά φυσικά IV</div></div>
	  <p><b>Συμβατό Egg Group:</b> ${m.eggGroups}<br><b>IV στόχοι με διαθέσιμο 31:</b> ${m.goalCoverage.map(i=>statNames[i]).join(', ')||'κανένας'}<br><b>Εγγυημένα από δύο φυσικά IV ή Power item:</b> ${m.goalGuaranteed.map(i=>statNames[i]).join(', ')||'κανένα'}<br><b>Κοινά φυσικά 31:</b> ${m.guaranteed.join(', ')||'κανένα'}<br><b>31 από έναν γονέα:</b> ${m.oneSide.join(', ')||'κανένα'}${m.powerLocks.length?`<br><b>Power item locks (περνούν πάντα το φυσικό IV):</b> ${m.powerLocks.map(x=>`Parent ${x.parent} · ${statNames[x.stat]} IV ${x.value??'?'}${x.capped?' (το Καπάκι δεν κληρονομείται)':''}`).join(', ')}`:''}${m.duplicatePowerStats.length?`<br><b>Προσοχή:</b> και οι δύο γονείς έχουν Power item για ${m.duplicatePowerStats.map(i=>statNames[i]).join(', ')}· η διπλή δέσμευση του ίδιου stat δεν υπολογίζεται ως εγγυημένο 31.`:''}${m.cappedStats.length?`<br><b>31 από Καπάκι (δεν κληρονομούνται):</b> ${m.cappedStats.join(', ')}`:''}<br><b>Εκτιμώμενο συνολικό κόστος:</b> ${cost.total.toLocaleString('el-GR')} ₽ / ${cost.attempts} προσπάθει${cost.attempts===1?'α':'ες'} <span class="muted">(${cost.perAttempt.toLocaleString('el-GR')} ₽ ανά breeding)</span></p>`;
}
function breedingPairCost(a,b){
  const powerPrice=num('costIv'),breedFee=num('costBreed'),genderFee=num('costGender'),stonePrice=num('costEverstone');
  const powerItems=[a,b].filter(p=>p.powerStat>=0).length;
  const perAttempt=breedFee+powerItems*powerPrice+num('useGender')*genderFee+num('useEverstone')*stonePrice;
  const attempts=Math.max(1,num('breedCount'));
  return {powerItems,perAttempt,attempts,total:perAttempt*attempts};
}
let memoryBreedingHistory=[];
function renderBreedingHistory(){
  const root=$('breedingHistory');if(!root)return;
  let items=memoryBreedingHistory;try{items=JSON.parse(sessionStorage.getItem('primal-breeding-history')||'[]');memoryBreedingHistory=items}catch{}
  root.replaceChildren();
  if(!items.length){root.textContent='Δεν υπάρχουν υπολογισμοί σε αυτή τη συνεδρία.';return}
  [...items].reverse().forEach(item=>{
    const card=document.createElement('article');card.className='history-calculation';
    const title=document.createElement('b');title.textContent=`${item.time} · ${item.parents.join(' + ')}`;
    const detail=document.createElement('p');detail.textContent=`Egg Group: ${item.eggGroups} · Εγγυημένα 31: ${item.guaranteed.join(', ')||'—'} · IV στόχοι: ${item.goals.join(', ')||'—'}`;
    const input=document.createElement('small');input.textContent=item.input;
    card.append(title,detail,input);root.append(card);
  });
}
function recordBreedingCalculation(a,b,m,goals){
  const parentSummary=p=>`${parentLabel(p)} [${p.gender}; IV ${p.ivs.map(v=>v??'?').join('/')}; Καπάκι ${p.capped.map((v,i)=>v?statNames[i]:null).filter(Boolean).join(',')||'—'}; Power ${p.powerStat<0?'—':statNames[p.powerStat]}]`;
  const entry={time:new Date().toLocaleString('el-GR'),parents:[parentLabel(a),parentLabel(b)],eggGroups:m.eggGroups,guaranteed:m.guaranteedWithPower.map(i=>statNames[i]),goals:goals.map(i=>statNames[i]),input:`A: ${parentSummary(a)} · B: ${parentSummary(b)}`};
  memoryBreedingHistory.push(entry);memoryBreedingHistory=memoryBreedingHistory.slice(-25);
  try{const items=JSON.parse(sessionStorage.getItem('primal-breeding-history')||'[]');items.push(entry);memoryBreedingHistory=items.slice(-25);sessionStorage.setItem('primal-breeding-history',JSON.stringify(memoryBreedingHistory))}catch{}
  renderBreedingHistory();
}
function sanitizeBreedingSteps(steps){
  if(!Array.isArray(steps))return [];
  return steps.slice(-40).filter(step=>step&&Array.isArray(step.parents)&&step.parents.length===2&&step.parents.every(x=>typeof x==='string')&&Array.isArray(step.goals)&&typeof step.model==='string'&&Number.isFinite(Number(step.perAttempt))&&(step.probability===null||Number.isFinite(Number(step.probability))&&Number(step.probability)>=0&&Number(step.probability)<=1)).map(step=>({...step,perAttempt:Math.max(0,Number(step.perAttempt)),probability:step.probability===null?null:Number(step.probability),parents:step.parents.map(x=>x.slice(0,120)),goals:step.goals.filter(x=>typeof x==='string').slice(0,6),model:step.model.slice(0,240)}));
}
let breedingPlanSteps=[];
try{breedingPlanSteps=sanitizeBreedingSteps(JSON.parse(localStorage.getItem('primal-breeding-plan-steps')||'[]'))}catch{}
function saveBreedingPlanSteps(){try{localStorage.setItem('primal-breeding-plan-steps',JSON.stringify(breedingPlanSteps))}catch{}}
function estimateTargetProbability(a,b,goals){
  if(a.powerStat>=0||b.powerStat>=0)return null;
  if(!goals.length)return 1;
  let successful=0;
  for(let mask=0;mask<64;mask++){
    if(mask.toString(2).replaceAll('0','').length!==3)continue;
    for(let sources=0;sources<8;sources++){
      let works=true;
      for(const stat of goals){
        const inherited=(mask&(1<<stat))!==0;
        const inheritedValue=(sources&(1<<stat))===0?a.ivs[stat]:b.ivs[stat];
        const value31=inherited?inheritedValue===31:a.ivs[stat]===31&&b.ivs[stat]===31;
        if(!value31){works=false;break}
      }
      if(works)successful++;
    }
  }
  return successful/(20*8);
}
function planCostPerAttempt(a,b){
  const items=Number(a.powerStat>=0)+Number(b.powerStat>=0);
  return num('costBreed')+items*num('costIv')+num('useGender')*num('costGender')+num('useEverstone')*num('costEverstone');
}
function planInventory(){
  const stock=new Map(),eggs=new Map();
  parentPool.forEach(p=>{if(p.id&&p.gender)stock.set(p.id+'|'+p.gender,(stock.get(p.id+'|'+p.gender)||0)+1)});
  const take=pd=>{
    if(!pd||!pd.id)return {status:'unknown'};
    const key=pd.id+'|'+pd.gender;
    if((stock.get(key)||0)>0){stock.set(key,stock.get(key)-1);return {status:'stock',key}}
    const pool=eggs.get(pd.id);
    if(pool&&pool.length){const entry=pool.pop();if(!pool.length)eggs.delete(pd.id);return {status:'egg',key:pd.id,from:entry}}
    return {status:'missing'};
  };
  const giveBack=(pd,src)=>{
    if(!pd||!pd.id)return;
    if(src.status==='stock')stock.set(src.key,(stock.get(src.key)||0)+1);
    else if(src.status==='egg'){const pool=eggs.get(pd.id)||[];pool.push(src.from);eggs.set(pd.id,pool)}
  };
  return breedingPlanSteps.map((step,index)=>{
    const a=step.parentData?.[0],b=step.parentData?.[1];
    const mother=[a,b].find(pd=>pd&&pd.gender==='female')||null;
    const ca=take(a),cb=take(b);
    const feasible=(ca.status==='stock'||ca.status==='egg')&&(cb.status==='stock'||cb.status==='egg');
    if(feasible){
      const motherId=mother?mother.id:(a&&a.id)||(b&&b.id);
      if(motherId){const pool=eggs.get(motherId)||[];pool.push(index);eggs.set(motherId,pool)}
    }else{
      giveBack(a,ca);giveBack(b,cb);
    }
    return {feasible,ca,cb,motherId:mother?mother.id:null};
  });
}
let planTreeZoom=1;
function ensurePlanExtras(){
  const stepsRoot=$('breedingPlanSteps');if(!stepsRoot)return;
  let tools=$('planTools');
  if(!tools){
    tools=document.createElement('div');tools.id='planTools';tools.className='plan-tools';stepsRoot.after(tools);
    const mk=(id,label)=>{const b=document.createElement('button');b.type='button';b.className='action-btn secondary-btn';b.id=id;b.textContent=label;tools.append(b);return b};
    mk('copyPlanDiscord','Αντιγραφή για Discord');mk('copyPlanLink','Αντιγραφή συνδέσμου πλάνου');mk('printPlan','Εκτύπωση');
    $('copyPlanDiscord').addEventListener('click',copyPlanDiscord);
    $('copyPlanLink').addEventListener('click',copyPlanLink);
    $('printPlan').addEventListener('click',()=>window.print());
  }
  let tree=$('breedingPlanTree');
  if(!tree){tree=document.createElement('div');tree.id='breedingPlanTree';tools.after(tree)}
  let result=$('planResult');
  if(!result){result=document.createElement('div');result.id='planResult';result.className='card';result.style.display='none';tree.after(result)}
  let charts=$('planCharts');
  if(!charts){charts=document.createElement('div');charts.id='planCharts';charts.className='card';charts.style.display='none';result.after(charts)}
  let mc=$('monteCarloPanel');
  if(!mc){mc=document.createElement('div');mc.id='monteCarloPanel';mc.className='card';mc.innerHTML='<h3>🎲 Monte Carlo — «πόσο θα με κοστίσει;»</h3><p class="muted">Προσομοιώνει 10.000 πραγματικά κύκλους breeding για το ζευγάρι του σταδίου 3: 3 IVs κληρονομούνται τυχαία, τα υπόλοιπα βγαίνουν μέσος όρος, Power items και Everstone μπαίνουν στη μάχη. Σου δείχνει κατανομή, όχι μόνο μέση τιμή.</p><button type="button" class="action-btn" id="runMonteCarlo">🎲 Τρέξε 10.000 κύκλους</button><div id="mcResult" class="mc-result"></div>';charts.after(mc);$('runMonteCarlo').addEventListener('click',runMonteCarlo)}
  if(!tree.querySelector('.plan-tree-controls')){
    const ctl=document.createElement('div');ctl.className='plan-tree-controls';
    ctl.innerHTML='<h3>Δέντρο αναπαραγωγής</h3><div class="plan-tree-zoom"><button type="button" class="secondary-btn" id="treeZoomOut" aria-label="Zoom out">−</button><button type="button" class="secondary-btn" id="treeZoomReset">100%</button><button type="button" class="secondary-btn" id="treeZoomIn" aria-label="Zoom in">+</button></div>';
    const canvas=document.createElement('div');canvas.className='plan-tree-canvas';
    tree.append(ctl,canvas);
    ctl.querySelector('#treeZoomIn').addEventListener('click',()=>{planTreeZoom=Math.min(2,planTreeZoom+0.2);renderPlanTree()});
    ctl.querySelector('#treeZoomOut').addEventListener('click',()=>{planTreeZoom=Math.max(0.6,planTreeZoom-0.2);renderPlanTree()});
    ctl.querySelector('#treeZoomReset').addEventListener('click',()=>{planTreeZoom=1;renderPlanTree()});
  }
}
function planDiscordText(){
  const lines=['🔷 Πλάνο breeding · Project Empire (Primal Order Clan)'];
  const doneCount=breedingPlanSteps.filter(s=>s.done).length;
  lines.push('Βήματα: '+doneCount+'/'+breedingPlanSteps.length+' τελειωμένα · κανόνας: κάθε σύζευξη καταναλώνει και τους δύο γονείς');
  const validation=planInventory();
  breedingPlanSteps.forEach((step,i)=>{
    const prob=step.probability===null?'—':(step.probability*100).toLocaleString('el-GR',{maximumFractionDigits:2})+'%';
    lines.push((step.done?'✅':'⬜')+' Βήμα '+(i+1)+': '+step.parents.join(' + ')+' → αυγό · στόχοι: '+(step.goals.join(', ')||'—')+' · '+prob+' · '+Number(step.perAttempt).toLocaleString('el-GR')+' ₽/attempt'+(validation[i]&&!validation[i].feasible?' · ⚠ μη εφικτό με το απόθεμα':''));
  });
  return lines.join('\n');
}
async function copyPlanDiscord(){
  const text=planDiscordText();
  try{await navigator.clipboard.writeText(text);$('planTransferStatus').textContent='Το πλάνο αντιγράφηκε — έτοιμο για Discord.'}
  catch{$('planTransferStatus').textContent='Δεν μπόρεσε η αντιγραφή — χρησιμοποίησε την Εξαγωγή JSON.'}
}
async function copyPlanLink(){
  const payload={s:breedingPlanSteps,p:parentPool};
  const code=btoa(unescape(encodeURIComponent(JSON.stringify(payload)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  try{history.replaceState(null,'',location.pathname+location.search+'#plan='+code)}catch{}
  const url=location.origin+location.pathname+'#plan='+code;
  try{await navigator.clipboard.writeText(url);$('planTransferStatus').textContent='Ο σύνδεσμος του πλάνου αντιγράφηκε — μοιράστε τον στην clan.'}
  catch{$('planTransferStatus').textContent='Ο σύνδεσμος μπήκε στη διεύθυνση της σελίδας — αντέγραψέ τον από εκεί.'}
}
function importPlanFromHash(){
  const match=location.hash.match(/#plan=([A-Za-z0-9_-]+)/);if(!match)return;
  try{
    const data=JSON.parse(decodeURIComponent(escape(atob(match[1].replace(/-/g,'+').replace(/_/g,'/')))));
    if(Array.isArray(data?.s))breedingPlanSteps=sanitizeBreedingSteps(data.s);
    if(Array.isArray(data?.p)){data.p.slice(0,16).forEach((p,i)=>{if(p)Object.assign(parentPool[i],p)});normalizeParentPool()}
    saveBreedingPlanSteps();saveParentPool();
  }catch{}
  try{history.replaceState(null,'',location.pathname+location.search)}catch{}
}
function renderPlanTree(){
  const canvas=document.querySelector('#breedingPlanTree .plan-tree-canvas');if(!canvas)return;
  if(!breedingPlanSteps.length){canvas.innerHTML='<p class="muted">Πρόσθεσε βήματα για να δεις το δέντρο αναπαραγωγής.</p>';return}
  const checks=planInventory();
  const zoomLabel=document.getElementById('treeZoomReset');
  if(zoomLabel)zoomLabel.textContent=Math.round(planTreeZoom*100)+'%';
  const W=740,ROW=118,PAD=18,LEG=54,H=breedingPlanSteps.length*ROW+PAD+LEG;
  const parts=['<defs><marker id="treeArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#ffd27a"/></marker></defs>'];
  const edges=[];
  const genderSymbol=g=>g==='male'?'♂':g==='female'?'♀':'·';
  const ivChips=pd=>pd.ivs.map((v,j)=>v===31?`<tspan fill="#8ce5b0" font-weight="700">${statNames[j]}</tspan>`:null).filter(Boolean);
  const node=(x,y,o)=>{
    const skins={stock:['#1b2942','#263754','#69e0e8'],egg:['#241f10','#7a6420','#ffd27a'],missing:['#2a1420','#6e2a4a','#ff8eb6'],done:['#13251b','#2e6e4a','#8ce5b0'],final:['#0e2530','#2a7a86','#69e0e8']};
    const [fill,stroke,accent]=skins[o.kind]||skins.stock;
    let html=`<g class="plan-tree-node" data-step="${o.stepIndex??''}" style="cursor:pointer"><title>${o.tip||''}</title><rect x="${x}" y="${y}" rx="14" width="216" height="82" fill="${fill}" stroke="${o.missing?'#6e2a4a':stroke}" stroke-width="1.6" ${o.dashed?'stroke-dasharray="6 4"':''}/><rect x="${x}" y="${y}" rx="14" width="7" height="82" fill="${accent}"/>`;
    html+=`<text x="${x+16}" y="${y+24}" fill="#edf3ff" font-size="13.5" font-weight="700">${o.title}</text>`;
    if(o.chips)html+=`<text x="${x+16}" y="${y+45}" font-size="11">${o.chips}</text>`;
    html+=`<text x="${x+16}" y="${o.chips?y+66:y+45}" fill="${accent}" font-size="11.5" font-weight="600">${o.sub}</text></g>`;
    parts.push(html);
  };
  breedingPlanSteps.forEach((step,i)=>{
    const y=PAD+i*ROW,check=checks[i];
    const pa=step.parentData?.[0],pb=step.parentData?.[1];
    const labelOf=pd=>pd&&pd.id?('#'+String(pd.id).padStart(3,'0')+' '+pretty(String(dexState.species.find(x=>x.id===pd.id)?.name||''))+' '+genderSymbol(pd.gender)):'—';
    const chipsText=pd=>{const names=pd.ivs.map((v,j)=>v===31?statNames[j]:null).filter(Boolean);return names.length?'<tspan fill="#8ce5b0" font-weight="700">'+names.join(' ')+'</tspan>':'<tspan fill="#5d6f8c">χωρίς επιβεβαιωμένα 31</tspan>'};
    const sub1Of=pd=>[pd.nature?'Φύση ✓':'',pd.ha?'HA ✓':'',pd.powerStat>=0?'Power '+statNames[pd.powerStat]:''].filter(Boolean).join(' · ')||'—';
    const ivTip=pd=>pd&&pd.id?pd.ivs.map((v,j)=>v===31?'31':v===null?'x':String(v)).join('/')+(pd.level?' · Lv '+pd.level:''):'—';
    const kindOf=s=>s.status==='egg'?'egg':s.status==='missing'?'missing':'stock';
    const sub2Of=s=>s.status==='egg'?('αυγό από Βήμα '+(s.from+1)+' →'):s.status==='stock'?'από το απόθεμά σου':s.status==='missing'?'ΜΗ ΔΙΑΘΕΣΙΜΟΣ — πιάσε/παράγαγε πρώτα':'—';
    node(20,y,{stepIndex:i,tip:'IVs: '+ivTip(pa),title:escapeHtml(labelOf(pa)),chips:chipsText(pa),sub:escapeHtml(sub1Of(pa)+' — '+sub2Of(check.ca)),kind:kindOf(check.ca),dashed:check.ca.status==='egg',missing:check.ca.status==='missing'});
    parts.push('<text x="240" y="'+(y+48)+'" fill="#9aabc7" font-size="17" font-weight="700">+</text>');
    node(262,y,{stepIndex:i,tip:'IVs: '+ivTip(pb),title:escapeHtml(labelOf(pb)),chips:chipsText(pb),sub:escapeHtml(sub1Of(pb)+' — '+sub2Of(check.cb)),kind:kindOf(check.cb),dashed:check.cb.status==='egg',missing:check.cb.status==='missing'});
    parts.push('<text x="482" y="'+(y+48)+'" fill="#69e0e8" font-size="18" font-weight="700">→</text>');
    const isFinal=i===breedingPlanSteps.length-1;
    const eggLabel=(isFinal?'🎯 ':'🥚 ')+escapeHtml(labelOf({id:check.motherId,gender:'none'}));
    const eggSub='Βήμα '+(i+1)+' · '+(step.probability===null?'—':(step.probability*100).toLocaleString('el-GR',{maximumFractionDigits:2})+'% ανά αυγό')+' · '+Number(step.perAttempt).toLocaleString('el-GR')+' ₽'+(step.done?' · ✅':'');
    node(504,y,{stepIndex:i,tip:'Στόχοι: '+(step.goals.join(', ')||'—'),title:eggLabel,chips:'',sub:escapeHtml(eggSub)+(check.feasible?'':' · ⚠ ΜΗ ΕΦΙΚΤΟ'),kind:isFinal?'final':(step.done?'done':'stock'),dashed:!check.feasible,missing:!check.feasible});
    if(check.ca.status==='egg')edges.push('<path d="M 504 '+(PAD+check.ca.from*ROW+41)+' C 520 '+(PAD+check.ca.from*ROW+41)+', 4 '+(y+41)+', 20 '+(y+41)+'" fill="none" stroke="#ffd27a" stroke-width="1.8" stroke-dasharray="6 4" opacity="0.75" marker-end="url(#treeArrow)"/>');
    if(check.cb.status==='egg')edges.push('<path d="M 504 '+(PAD+check.cb.from*ROW+41)+' C 520 '+(PAD+check.cb.from*ROW+41)+', 246 '+(y+41)+', 262 '+(y+41)+'" fill="none" stroke="#ffd27a" stroke-width="1.8" stroke-dasharray="6 4" opacity="0.75" marker-end="url(#treeArrow)"/>');
  });
  parts.push(...edges);
  parts.push('<g><rect x="20" y="'+(H-LEG+18)+'" width="700" height="24" rx="8" fill="transparent"/><text x="20" y="'+(H-LEG+35)+'" font-size="11.5"><tspan fill="#69e0e8">■</tspan><tspan fill="#9aabc7"> απόθεμα   </tspan><tspan fill="#ffd27a">■</tspan><tspan fill="#9aabc7"> αυγό από προηγούμενο βήμα   </tspan><tspan fill="#ff8eb6">■</tspan><tspan fill="#9aabc7"> μη διαθέσιμος γονέας   </tspan><tspan fill="#8ce5b0">■</tspan><tspan fill="#9aabc7"> ολοκληρωμένο   </tspan><tspan fill="#69e0e8">🎯</tspan><tspan fill="#9aabc7"> τελικό Pokémon</tspan></text></g>');
  canvas.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' '+H+'" width="'+Math.round(W*planTreeZoom)+'" height="'+Math.round(H*planTreeZoom)+'" style="display:block;max-width:none">'+parts.join('')+'</svg>';
  canvas.querySelectorAll('.plan-tree-node[data-step]').forEach(g=>{
    g.addEventListener('click',()=>{
      const card=document.getElementById('plan-step-'+g.dataset.step);
      if(card){card.scrollIntoView({behavior:'smooth',block:'center'});card.classList.add('flash');setTimeout(()=>card.classList.remove('flash'),1200)}
    });
  });
}
function renderPlanResult(){
  const holder=$('planResult');if(!holder)return;
  if(!breedingPlanSteps.length){holder.innerHTML='';holder.style.display='none';return}
  holder.style.display='';
  const checks=planInventory();
  const last=checks[checks.length-1];
  const species=last&&last.motherId?('#'+String(last.motherId).padStart(3,'0')+' '+pretty(String(dexState.species.find(x=>x.id===last.motherId)?.name||''))):'—';
  const known=breedingPlanSteps.every(s=>s.probability!==null);
  const product=known?breedingPlanSteps.reduce((acc,s)=>acc*(s.probability||0),1):null;
  const onePass=breedingPlanSteps.reduce((sum,s)=>sum+Number(s.perAttempt||0),0);
  const attempts=product&&product>0?1/product:null;
  const infeasible=checks.filter(c=>!c.feasible).length;
  holder.innerHTML='<h3>🎯 Τελικό αποτέλεσμα</h3><div class="plan-result-grid">'
    +'<div class="plan-result-tile"><small>Τελικό Pokémon</small><b>'+escapeHtml(species)+'</b><small>'+(breedingPlanSteps.length)+' βήματα · '+(checks.filter(c=>c.feasible).length)+(checks.filter(c=>c.feasible).length===1?' εφικτό τώρα':' εφικτά τώρα')+'</small></div>'
    +'<div class="plan-result-tile"><small>Πιθανότητα ταυτόχρονης επιτυχίας</small><b class="num">'+(product===null?'—':(product*100).toLocaleString('el-GR',{maximumFractionDigits:3})+'%')+'</b><small>'+(known?'αν όλα τα βήματα γίνουν ένα-ένα':'χρειάζονται πλήρη στοιχεία IV σε όλα τα βήματα')+'</small></div>'
    +'<div class="plan-result-tile"><small>Μέσος όρος attempts κύκλου</small><b class="num">'+(attempts?attempts.toLocaleString('el-GR',{maximumFractionDigits:1}):'—')+'</b><small>προσπάθειες για το τέλος</small></div>'
    +'<div class="plan-result-tile"><small>Αναμενόμενο συνολικό κόστος</small><b class="num">'+(attempts?Math.round(attempts*onePass).toLocaleString('el-GR')+' ₽':'—')+'</b><small>συμπεριλαμβάνει fees, items και επιλογή φύλου</small></div>'
    +'</div>'+(infeasible?'<div class="callout" style="border-color:#6e2a4a">⚠ '+infeasible+' βήμα'+(infeasible===1?'':'τα')+' δεν '+(infeasible===1?'είναι':'είναι')+' εφικτά με το τρέχον απόθεμα — ο κανόνας «χάνονται και οι δύο γονείς» απαιτεί νέα πιασίματα ή αυγά από προηγούμενα βήματα.</div>':'');
}
function renderPlanCharts(){
  const holder=$('planCharts');if(!holder)return;
  if(!breedingPlanSteps.length){holder.style.display='none';holder.innerHTML='';return}
  holder.style.display='';
  const checks=planInventory();
  const known=breedingPlanSteps.every(s=>s.probability!==null&&s.probability>0);
  const product=known?breedingPlanSteps.reduce((a,s)=>a*s.probability,1):null;
  let donut;
  if(product===null){
    donut='<div class="chart-tile"><svg viewBox="0 0 120 120" width="128" height="128" role="img"><circle cx="60" cy="60" r="48" fill="none" stroke="#263754" stroke-width="12"/><text x="60" y="58" text-anchor="middle" fill="#9aabc7" font-size="13" font-weight="700">—</text><text x="60" y="74" text-anchor="middle" fill="#9aabc7" font-size="8">δεν υπολογίζεται</text></svg><b>Πιθανότητα κύκλου</b><small>θέλει πλήρη φυσικά IV και χωρίς Power item σε όλα τα βήματα</small></div>';
  }else{
    const pct=Math.min(1,product),C=2*Math.PI*48;
    const color=pct>0.1?'#8ce5b0':pct>0.01?'#ffd27a':'#ff8eb6';
    donut='<div class="chart-tile"><svg viewBox="0 0 120 120" width="128" height="128" role="img"><circle cx="60" cy="60" r="48" fill="none" stroke="#263754" stroke-width="12"/><circle cx="60" cy="60" r="48" fill="none" stroke="'+color+'" stroke-width="12" stroke-linecap="round" stroke-dasharray="'+(pct*C).toFixed(2)+' '+C.toFixed(2)+'" transform="rotate(-90 60 60)" style="transition:stroke-dasharray .5s ease"/><text x="60" y="57" text-anchor="middle" fill="#edf3ff" font-size="14.5" font-weight="850">'+(pct*100).toLocaleString('el-GR',{maximumFractionDigits:2})+'%</text><text x="60" y="74" text-anchor="middle" fill="#9aabc7" font-size="8">επιτυχία ανά κύκλο</text></svg><b>Πιθανότητα κύκλου</b><small>'+breedingPlanSteps.length+' βήματα × πιθανότητες βημάτων</small></div>';
  }
  const costs=breedingPlanSteps.map(s=>Number(s.perAttempt)||0);
  const maxCost=Math.max.apply(null,costs.concat([1]));
  const costBars='<div class="chart-tile chart-costs"><b>Κόστος ανά βήμα</b>'+breedingPlanSteps.map((s,i)=>{
    const w=Math.max(4,costs[i]/maxCost*100);
    return '<div class="chart-bar-row"><small>Β'+(i+1)+'</small><div class="chart-bar"><div class="chart-bar-fill'+(checks[i].feasible?'':' bad')+'" style="width:'+w+'%" title="'+costs[i].toLocaleString('el-GR')+' ₽"></div></div><small>'+costs[i].toLocaleString('el-GR')+' ₽</small></div>';
  }).join('')+'<small class="muted">κύκλος: '+costs.reduce((a,b)=>a+b,0).toLocaleString('el-GR')+' ₽ · ροζ = βήμα με μη διαθέσιμους γονείς</small></div>';
  const goalSet=[...new Set(breedingPlanSteps.flatMap(s=>s.goals))];
  const matrix=goalSet.length?'<div class="chart-tile chart-matrix"><b>Ποιο βήμα δουλεύει ποιον στόχο</b><table>'+goalSet.map(g=>'<tr><td>'+escapeHtml(g)+'</td>'+breedingPlanSteps.map((s,i)=>{const on=s.goals.includes(g);return '<td><span class="matrix-dot '+(on?(s.done?'done':'on'):'off')+'" title="Βήμα '+(i+1)+': '+(on?'δουλεύει τον στόχο':'άσχετο')+(s.done?' · τελείωσε':'')+'"></span></td>'}).join('')+'</tr>').join('')+'</table><small class="muted">Γραμμή = στόχος · στήλη = βήμα (Β1…)</small></div>':'';
  holder.innerHTML='<h3>📊 Ζωντανά γραφήματα</h3><div class="plan-charts">'+donut+costBars+matrix+'</div>';
}
function renderBreedingPlan(){
  const root=$('breedingPlanSteps'),summary=$('breedingPlanSummary');if(!root||!summary)return;
  ensurePlanExtras();
  root.replaceChildren();
  if(!breedingPlanSteps.length){summary.textContent='Δεν έχεις προσθέσει βήματα.';renderPlanTree();renderPlanCharts();return}
  let product=1,expectedCost=0,allKnown=true,onePassCost=breedingPlanSteps.reduce((sum,step)=>sum+Number(step.perAttempt||0),0);
  const validation=planInventory();
  let infeasible=0,doneCount=0;
  breedingPlanSteps.forEach((step,index)=>{
    const card=document.createElement('article');card.id='plan-step-'+index;card.className='breeding-plan-step';if(step.done){card.classList.add('done');doneCount++}
    const check=validation[index];if(check&&!check.feasible&&!step.done){card.classList.add('infeasible');infeasible++}
    const head=document.createElement('div');head.className='plan-step-head';
    const doneWrap=document.createElement('label');doneWrap.className='plan-done-toggle';
    const doneBox=document.createElement('input');doneBox.type='checkbox';doneBox.checked=!!step.done;
    doneBox.addEventListener('change',()=>{breedingPlanSteps[index].done=doneBox.checked;saveBreedingPlanSteps();if(doneBox.checked)poolJournalAdd(localStorage.getItem('primal-my-trainer')||'—','consume',breedingPlanSteps[index].parents.join(' × '));renderBreedingPlan()});
    doneWrap.append(doneBox,document.createTextNode('Τελείωσε'));
    const title=document.createElement('b');title.textContent='Βήμα '+(index+1)+' · '+step.parents[0]+' + '+step.parents[1];
    const remove=document.createElement('button');remove.type='button';remove.className='action-btn secondary-btn';remove.textContent='Αφαίρεση';remove.setAttribute('aria-label','Αφαίρεση βήματος '+(index+1));remove.addEventListener('click',()=>{breedingPlanSteps.splice(index,1);saveBreedingPlanSteps();renderBreedingPlan()});
    const numChip=document.createElement('span');numChip.className='plan-step-num';numChip.textContent=index+1;head.append(doneWrap,numChip,title,remove);
    const details=document.createElement('p');details.textContent='Στόχος: '+(step.goals.join(', ')||'χωρίς συγκεκριμένο IV στόχο')+' · Κόστος/attempt: '+Number(step.perAttempt).toLocaleString('el-GR')+' ₽ · '+step.model;
    const estimate=document.createElement('p');
    if(step.probability===null){estimate.textContent='Πιθανότητα: δεν υπολογίζεται (χρειάζονται όλα τα φυσικά IV και χωρίς Power Item).';allKnown=false}
    else if(step.probability===0){estimate.textContent='Πιθανότητα στόχου: 0% με αυτά τα δεδομένα.';product=0;expectedCost=Infinity}
    else{estimate.textContent='Εκτίμηση ανά αυγό: '+(step.probability*100).toLocaleString('el-GR',{maximumFractionDigits:2})+'% · κατά μέσο όρο '+(1/step.probability).toLocaleString('el-GR',{maximumFractionDigits:1})+' attempts · αναμενόμενο κόστος '+(step.perAttempt/step.probability).toLocaleString('el-GR',{maximumFractionDigits:0})+' ₽';product*=step.probability;expectedCost+=step.perAttempt/step.probability}
    card.append(head,details,estimate);
    if(check){
      const srcText=s=>s.status==='stock'?'από το απόθεμά σου':s.status==='egg'?('αυγό από Βήμα '+(s.from+1)):'— ΔΕΝ είναι διαθέσιμος';
      const eggLabel=check.motherId?('αυγό '+parentLabel({id:check.motherId})+' (είδος μητέρας)'):'αυγό';
      const consume=document.createElement('p');consume.className='plan-consumption';
      consume.innerHTML=(check.feasible?'✓ Εφικτό':'⚠ Μη εφικτό')+' · Καταναλώνει: '+escapeHtml(step.parents[0])+' ('+srcText(check.ca)+') + '+escapeHtml(step.parents[1])+' ('+srcText(check.cb)+') → παράγει '+escapeHtml(eggLabel);
      card.append(consume);
    }
    root.append(card);
  });
  const progressNote='Πρόοδος: '+doneCount+'/'+breedingPlanSteps.length+' βήματα τελειωμένα · ';
  const consumptionNote='Κανόνας MMO: κάθε σύζευξη καταναλώνει και τους δύο γονείς'+(infeasible?(' — ⚠ '+infeasible+' βήμα'+(infeasible===1?'':'τα')+' δεν είναι εφικτά με το τρέχον απόθεμα (οι 16 γονείς του pool + τα αυγά από προηγούμενα βήματα). Αναδιοργάνωσε τη σειρά ή πιάσε περισσότερους γονείς.'):' — τα βήματα ελέγχθηκαν με σειρά και απόθεμα.');
  summary.textContent=(allKnown?('Πιθανότητα να πετύχουν με την πρώτη και τα '+breedingPlanSteps.length+' βήματα: '+(product*100).toLocaleString('el-GR',{maximumFractionDigits:2})+'% · Κόστος για 1 προσπάθεια ανά βήμα: '+Math.round(onePassCost).toLocaleString('el-GR')+' ₽ · Αναμενόμενο κόστος μέχρι επιτυχία: '+(Number.isFinite(expectedCost)?Math.round(expectedCost).toLocaleString('el-GR'):'— (μη εφικτός στόχος)')+' ₽ · '):('Πιθανότητα και κόστος επανάληψης εμφανίζονται μερικώς όταν κάποιο βήμα δεν έχει διαθέσιμη εκτίμηση. Κόστος για 1 προσπάθεια ανά βήμα: '+Math.round(onePassCost).toLocaleString('el-GR')+' ₽ · '))+progressNote+consumptionNote;
  renderPlanTree();
  renderPlanResult();
  renderPlanCharts();
}
function addCurrentBreedingStep(){
  if(dexState.species.length<493){$('planTransferStatus').textContent='Περίμενε να φορτωθούν τα δεδομένα Pokédex πριν προσθέσεις βήμα.';return}
  const ia=Number($('chosenA').value),ib=Number($('chosenB').value),a=parentPool[ia],b=parentPool[ib];
  if(!a||!b||a.id===null||b.id===null||!canBreedPair(a,b)){$('planTransferStatus').textContent='Επίλεξε έγκυρο συμβατό ζευγάρι πριν προσθέσεις βήμα.';return}
  const goals=[...document.querySelectorAll('[data-goal-stat]:checked')].map(el=>Number(el.dataset.goalStat)),probability=estimateTargetProbability(a,b,goals),snapshot=p=>({id:p.id,gender:p.gender,level:p.level,ivs:[...p.ivs],capped:[...p.capped],powerStat:p.powerStat,nature:!!p.nature,ha:!!p.ha});
  breedingPlanSteps.push({parents:[parentLabel(a),parentLabel(b)],parentData:[snapshot(a),snapshot(b)],goals:goals.map(i=>statNames[i]),probability,perAttempt:planCostPerAttempt(a,b),model:probability===null?'Ελλιπή στοιχεία ή Power Item — χωρίς εκτίμηση':'3 τυχαία διαφορετικά IV · επιλογή γονέα 50/50 · μη επιβεβαιωμένο MMO'});
  breedingPlanSteps=breedingPlanSteps.slice(-40);saveBreedingPlanSteps();renderBreedingPlan();$('planTransferStatus').textContent='Το βήμα προστέθηκε και αποθηκεύτηκε σε αυτόν τον browser.';
}
function exportBreedingPlan(){
  let history=[];try{history=JSON.parse(sessionStorage.getItem('primal-breeding-history')||'[]')}catch{}
  const payload={app:'primal-order-breeding-plan',schemaVersion:1,exportedAt:new Date().toISOString(),parents:parentPool,goals:[...document.querySelectorAll('[data-goal-stat]:checked')].map(el=>Number(el.dataset.goalStat)),costs:Object.fromEntries(['costIv','costBreed','costGender','costEverstone','qtyIv','useGender','useEverstone','breedCount'].map(id=>[id,$(id)?.value??''])),steps:breedingPlanSteps,history};
  const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download=`primal-breeding-plan-${new Date().toISOString().slice(0,10)}.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('planTransferStatus').textContent='Το πλάνο και το ιστορικό εξήχθησαν σε JSON.';
}
async function importBreedingPlan(file){
  const status=$('planTransferStatus');
  try{
    const data=JSON.parse(await file.text());
    if(data?.app!=='primal-order-breeding-plan'||data.schemaVersion!==1||!Array.isArray(data.parents)||data.parents.length>4||!Array.isArray(data.steps)||data.steps.length>40||sanitizeBreedingSteps(data.steps).length!==data.steps.length||(data.history!==undefined&&(!Array.isArray(data.history)||data.history.length>25||data.history.some(x=>!x||typeof x.time!=='string'||!Array.isArray(x.parents)||!Array.isArray(x.guaranteed)||!Array.isArray(x.goals)))))throw new Error('Το αρχείο δεν είναι πλάνο συμβατό με αυτή την έκδοση.');
    if(dexState.species.length<493)throw new Error('Περίμενε να φορτωθούν τα δεδομένα Pokémon και δοκίμασε ξανά.');
    data.parents.forEach((p,i)=>{if(p&&i<4)Object.assign(parentPool[i],p)});normalizeParentPool();
    document.querySelectorAll('[data-goal-stat]').forEach(el=>el.checked=Array.isArray(data.goals)&&data.goals.includes(Number(el.dataset.goalStat)));
    if(data.costs&&typeof data.costs==='object')for(const id of ['costIv','costBreed','costGender','costEverstone','qtyIv','useGender','useEverstone','breedCount'])if(data.costs[id]!==undefined&&$(id))$(id).value=String(data.costs[id]);
    if(Array.isArray(data.history)){memoryBreedingHistory=data.history.slice(-25).map(x=>({time:x.time.slice(0,80),parents:x.parents.filter(v=>typeof v==='string').slice(0,2),eggGroups:String(x.eggGroups||'').slice(0,120),guaranteed:x.guaranteed.filter(v=>typeof v==='string').slice(0,6),goals:x.goals.filter(v=>typeof v==='string').slice(0,6),input:String(x.input||'').slice(0,1000)}));sessionStorage.setItem('primal-breeding-history',JSON.stringify(memoryBreedingHistory))}
    breedingPlanSteps=sanitizeBreedingSteps(data.steps);saveBreedingPlanSteps();renderParentEditors();renderBreedingHistory();renderBreedingPlan();updateCosts();onParentDataChanged();status.textContent='Το πλάνο, οι γονείς, οι στόχοι και το ιστορικό επαναφέρθηκαν.';
  }catch(error){status.textContent=error?.message||'Δεν ήταν δυνατή η εισαγωγή του αρχείου.'}
}
renderBreedingPlan();
$('addBreedingStep')?.addEventListener('click',addCurrentBreedingStep);
$('clearBreedingPlan')?.addEventListener('click',()=>{breedingPlanSteps=[];saveBreedingPlanSteps();renderBreedingPlan();$('planTransferStatus').textContent='Τα βήματα του πλάνου καθαρίστηκαν.'});
$('exportBreedingPlan')?.addEventListener('click',exportBreedingPlan);
$('importBreedingPlan')?.addEventListener('change',e=>{const file=e.target.files?.[0];if(file)importBreedingPlan(file);e.target.value=''});
function runOptimizer(record=true){
  const goalIndexes=[...document.querySelectorAll('[data-goal-stat]:checked')].map(el=>Number(el.dataset.goalStat));
  const candidates=parentPool.map((p,i)=>({...p,index:i})).filter(p=>p.id!==null);
  const pairs=[];
  for(let i=0;i<candidates.length;i++)for(let j=i+1;j<candidates.length;j++){
    const a=candidates[i],b=candidates[j];if(!canBreedPair(a,b))continue;
    pairs.push({a,b,m:pairMetrics(a,b,goalIndexes)});
  }
	  pairs.sort((x,y)=>y.m.goalGuaranteed.length-x.m.goalGuaranteed.length||y.m.goalCoverage.length-x.m.goalCoverage.length||y.m.coverage-x.m.coverage||y.m.guaranteed.length-x.m.guaranteed.length||breedingPairCost(x.a,x.b).total-breedingPairCost(y.a,y.b).total);
  if(!pairs.length){$('optimizerResult').innerHTML='<b>Δεν βρέθηκε συμβατό ζευγάρι.</b> Έλεγξε Egg Groups, το επιλεγμένο φύλο και αν τα Pokémon μπορούν να αναπαραχθούν.';$('ivAnalysis').textContent='Δεν υπάρχει αυτή τη στιγμή συμβατό ζευγάρι στους επιλεγμένους parents.';return}
  const best=pairs[0];
  $('optimizerResult').innerHTML=`<span class="tag">ΠΡΟΤΕΙΝΟΜΕΝΟ PAIRING</span>${pairHtml(best.a.index,best.b.index,best.m)}
  <p class="muted">Προτεραιότητα: IV στόχοι, γνωστά 31άρια και κάλυψη. Άγνωστα IV δεν μετρώνται ως 31. Σε ισοβαθμία προτιμάται το φθηνότερο ζευγάρι. Τα κόστη ακολουθούν τις τιμές της ενότητας Budget. Συμβατά ζευγάρια: ${pairs.length}.</p>
  ${pairs.slice(1).map((x,k)=>{const c=breedingPairCost(x.a,x.b);return `<details><summary>Εναλλακτικό #${k+2} — ${parentLabel(x.a)} + ${parentLabel(x.b)} · ${x.m.coverage}/6 · ${c.total.toLocaleString('el-GR')} ₽ συνολικά</summary>${pairHtml(x.a.index,x.b.index,x.m)}</details>`}).join('')}`;
  $('chosenA').value=String(best.a.index);$('chosenB').value=String(best.b.index);
  runCalculator(record);
}
function runCalculator(record=true){
  const ia=+$('chosenA').value,ib=+$('chosenB').value,a=parentPool[ia],b=parentPool[ib];
  if(!a||!b||a.id===null||b.id===null){$('ivAnalysis').innerHTML='Επίλεξε δύο parents με καταχωρισμένα Pokémon.';return}
  if(!canBreedPair(a,b)){$('ivAnalysis').innerHTML='<b>Μη συμβατό ζευγάρι.</b> Χρειάζονται συμβατά Egg Groups, αντίθετα φύλα και Pokémon που μπορούν να αναπαραχθούν.';return}
  const goals=[...document.querySelectorAll('[data-goal-stat]:checked')].map(el=>Number(el.dataset.goalStat)),metrics=pairMetrics(a,b,goals);
	  $('ivAnalysis').innerHTML=pairHtml(ia,ib,metrics)+`<div class="callout">Το αυγό παίρνει 3 IV από τους γονείς· τα άλλα 3 είναι ο μέσος όρος των IV τους. Άγνωστα IV δεν θεωρούνται 31. Τα Καπάκια δεν κληρονομούνται· το Power item κλειδώνει το φυσικό IV του stat.</div><div class="callout"><b>Φύση:</b> το Everstone περνάει 100% τη φύση του γονέα που το κρατάει (MMO rule) — βάλε το στον γονέα με τη φύση που θες. <b>Hidden Ability:</b> η κληρονόμηση HA στο MMO δεν είναι επιβεβαιωμένη — έλεγξε στο in-game Dex πριν ξοδέψεις γονείς (που χάνονται).</div>`;
  if(record)recordBreedingCalculation(a,b,metrics,goals);
}
function refreshBreedingResults(){
  if($('optimizerResult')?.querySelector('.tag'))runOptimizer(false);
  else if($('ivAnalysis')?.textContent.includes('Συμβατό Egg Group'))runCalculator(false);
  if(currentPage==='breeding')renderBreedingPlan();
}
function onParentDataChanged(){
  const ack=$('lossAck'),button=$('finalCheck'),result=$('finalCheckResult');
  if(ack)ack.checked=false;if(button)button.disabled=true;if(result)result.textContent='Τα στοιχεία άλλαξαν. Έλεγξέ τα ξανά και επιβεβαίωσε το checklist.';
  refreshBreedingResults();
}
$('runOptimizer').addEventListener('click',runOptimizer);
$('autoPlanBtn')?.addEventListener('click',buildAutoPlan);
$('runCalculator').addEventListener('click',runCalculator);
['costIv','costBreed','costGender','costEverstone','useGender','useEverstone','breedCount'].forEach(id=>$(id)?.addEventListener('input',()=>{if($('optimizerResult')?.querySelector('.tag'))runOptimizer(false);else if($('ivAnalysis')?.textContent.includes('Συμβατό Egg Group'))runCalculator(false)}));
$('clearBreedingHistory')?.addEventListener('click',()=>{memoryBreedingHistory=[];try{sessionStorage.removeItem('primal-breeding-history')}catch{}renderBreedingHistory()});
$('retryBreedingData')?.addEventListener('click',loadDex);
$('lossAck').addEventListener('change',e=>$('finalCheck').disabled=!e.target.checked);
$('finalCheck').addEventListener('click',()=>{
  const a=parentPool[+$('chosenA').value],b=parentPool[+$('chosenB').value];
  if(!a||!b||!canBreedPair(a,b)){$('finalCheckResult').textContent='Δεν υπάρχει έγκυρο συμβατό ζευγάρι. Διόρθωσε τις επιλογές.';return}
  $('finalCheckResult').innerHTML='✓ Checklist acknowledged. <b>Δεν εκτελέστηκε breeding.</b> Οι δύο γονείς θα χαθούν μόνο όταν επιβεβαιώσεις τη διαδικασία μέσα στο ίδιο το MMO.';
});



const menuButton=document.getElementById('mobileMenuBtn');
const sideBar=document.getElementById('sidebar');
const menuBackdrop=document.getElementById('mobileBackdrop');
function setMobileMenu(open){
  sideBar?.classList.toggle('open',open);
  menuBackdrop?.classList.toggle('visible',open);
  document.body.classList.toggle('menu-open',open);
  menuButton?.setAttribute('aria-expanded',String(open));
  menuButton?.setAttribute('aria-label',open?'Κλείσιμο μενού':'Άνοιγμα μενού');
  if(menuBackdrop)menuBackdrop.setAttribute('aria-hidden',String(!open));
  if(menuButton) menuButton.textContent=open?'×':'☰';
  if(open)sideBar?.querySelector('.side-nav a')?.focus();
  else menuButton?.focus({preventScroll:true});
}
menuButton?.addEventListener('click',()=>setMobileMenu(!sideBar?.classList.contains('open')));
menuBackdrop?.addEventListener('click',()=>setMobileMenu(false));
document.addEventListener('keydown',e=>{if(e.key==='Escape')setMobileMenu(false)});
const currentPage=document.body.dataset.page;
if(currentPage==='breeding'){importPlanFromHash();renderBreedingHistory();}
setupLabWizard();
initInstallApp();
initEventReminders();initDesktopBanner();
initProfileBackup();

initPoolRegistry();
document.querySelectorAll('.side-nav a[data-page]').forEach(link=>{
  if(link.dataset.page===currentPage){link.classList.add('active');const group=link.closest('.nav-group');if(group)group.open=true;}
  link.addEventListener('click',()=>setMobileMenu(false));
});
document.addEventListener('click',e=>{if(e.target.closest('.mobile-menu-btn')||e.target.closest('#sidebar'))return;if(sideBar?.classList.contains('open'))setMobileMenu(false)});
// Initialize only after every const/let dependency above has been initialized.
if(currentPage==='dex'||currentPage==='breeding')loadDex();
function setupLabWizard(){
  if(document.body.dataset.page!=='breeding'||!$('labStepper'))return;
  const stages=[...document.querySelectorAll('.lab-stage')];
  if(!stages.length)return;
  const chips=[...$('labStepper').querySelectorAll('.lab-step-chip')];
  stages.forEach((stage,i)=>{
    const nav=document.createElement('div');nav.className='lab-nav';
    const prev=document.createElement('button');prev.type='button';prev.className='action-btn secondary-btn';prev.textContent='← Πίσω';
    const pos=document.createElement('span');pos.className='lab-nav-pos muted';pos.textContent=(i+1)+' / '+stages.length;
    const next=document.createElement('button');next.type='button';next.className='action-btn';next.textContent=i===stages.length-1?'Πήγαινε στο Checklist ✅':'Επόμενο →';
    prev.disabled=i===0;next.disabled=i===stages.length-1;
    prev.addEventListener('click',()=>stages[i-1].scrollIntoView({behavior:'smooth',block:'start'}));
    next.addEventListener('click',()=>stages[i+1].scrollIntoView({behavior:'smooth',block:'start'}));
    nav.append(prev,pos,next);stage.append(nav);
  });
  const bar=document.createElement('div');bar.className='lab-wizard-bar';bar.id='labWizardBar';
  const bp=document.createElement('button');bp.type='button';bp.className='wiz-btn';bp.textContent='‹';bp.setAttribute('aria-label','Προηγούμενο βήμα');
  const label=document.createElement('span');label.id='labWizardPos';
  const bn=document.createElement('button');bn.type='button';bn.className='wiz-btn';bn.textContent='›';bn.setAttribute('aria-label','Επόμενο βήμα');
  bar.append(bp,label,bn);document.body.append(bar);
  let current=0;
  const setCurrent=i=>{
    current=Math.max(0,Math.min(stages.length-1,i));
    const name=chips[current].querySelector('span').textContent;
    label.innerHTML=(current+1)+' / '+stages.length+' · <small>'+name+'</small>';
    chips.forEach((c,j)=>c.classList.toggle('active',j===current));
    bp.disabled=current===0;bn.disabled=current===stages.length-1;
  };
  const go=d=>{const t=Math.max(0,Math.min(stages.length-1,current+d));setCurrent(t);stages[t].scrollIntoView({behavior:'smooth',block:'start'})};
  bp.addEventListener('click',()=>go(-1));bn.addEventListener('click',()=>go(1));
  const io=new IntersectionObserver(entries=>{
    entries.forEach(e=>{if(e.isIntersecting){const idx=stages.indexOf(e.target);if(idx>=0)setCurrent(idx)}});
  },{rootMargin:'-25% 0px -60% 0px'});
  stages.forEach(s=>io.observe(s));
  setCurrent(0);
  document.body.classList.add('has-wizard');
}

let installPromptEvent=null;
function initInstallApp(){
  const btn=$('installAppBtn');if(!btn)return;
  const standalone=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  if(standalone||localStorage.getItem('primal-install-dismissed')==='1'){btn.hidden=true;return}
  const show=()=>{btn.hidden=false};
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPromptEvent=e;show()});
  window.addEventListener('appinstalled',()=>{btn.hidden=true;installPromptEvent=null});
  // No beforeinstallprompt (iOS/Firefox): still offer manual instructions after a moment.
  setTimeout(show,2500);
  btn.addEventListener('click',async()=>{
    if(installPromptEvent){installPromptEvent.prompt();const {outcome}=await installPromptEvent.userChoice.catch(()=>({outcome:'dismissed'}));if(outcome==='accepted')btn.hidden=true;return}
    const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    openInstallModal(isIOS);
  });
}
function openInstallModal(isIOS){
  document.getElementById('installModal')?.remove();
  const m=document.createElement('div');m.id='installModal';m.className='install-modal-backdrop';
  m.innerHTML=`<div class="install-modal" role="dialog" aria-label="Εγκατάσταση εφαρμογής">
    <button type="button" class="install-close" aria-label="Κλείσιμο">×</button>
    <h3>📲 Εγκατάσταση ως εφαρμογή</h3>
    <p>Το Breeding Compendium γίνεται app στο κινητό σου — πλήρης οθόνη, offline δεδομένα, εικονίδιο στην οθόνη αρχικής.</p>
    ${isIOS?`<ol><li>Πάτα το κουμπί <b>Κοινοποίηση</b> ⎋ (τετραγωνάκι με βέλος) της Safari</li><li>Σκρόλαρε και διάλεξε <b>«Προσθήκη στην Οθόνη Αρχικής»</b></li><li>Πάτα <b>Προσθήκη</b> — τέλος!</li></ol>`:`<ol><li>Άνοιξε το μενού του browser (⋮ ή ☰)</li><li>Διάλεξε <b>«Εγκατάσταση εφαρμογής»</b> ή <b>«Προσθήκη στην Οθόνη Αρχικής»</b></li><li>Επιβεβαίωσε — τέλος!</li></ol>`}
    <p class="muted">Tip: μετά την εγκατάσταση ανοίγει κατευθείαν σαν app — ιδανικό για τα Route Boss και τα events.</p>
  </div>`;
  m.addEventListener('click',e=>{if(e.target===m||e.target.classList.contains('install-close'))m.remove()});
  document.body.append(m);
}
function runMonteCarlo(){
  const box=$('mcResult');if(!box)return;
  const a=parentPool[+$('chosenA').value],b=parentPool[+$('chosenB').value];
  if(!a||!b||!canBreedPair(a,b)){box.innerHTML='<p class="muted">Διάλεξε έγκυρο ζευγάρι στο στάδιο 3 πρώτα.</p>';return}
  const goals=[...document.querySelectorAll('[data-goal-stat]:checked')].map(el=>Number(el.dataset.goalStat));
  if(!goals.length){box.innerHTML='<p class="muted">Διάλεξε τουλάχιστον έναν στόχο-IV στο στάδιο 1.</p>';return}
  for(const st of goals){
    const forced=a.powerStat===st?a:b.powerStat===st?b:null;
    const can=forced?(forced.ivs[st]===31):(a.ivs[st]===31||b.ivs[st]===31);
    if(!can){box.innerHTML='<p class="warning">Αδύνατο: κανένας γονέας δεν έχει 31 στο <b>'+statNames[st]+'</b>. Χωρίς 31 σε γονέα (ή Power item με 31), το αυγό δεν μπορεί να το αποκτήσει.</p>';return}
  }
  const needNature=a.nature||b.nature;
  const natureP=!needNature?1:(num('useEverstone')?1:0.5);
  const perAttempt=planCostPerAttempt(a,b);
  const TRIALS=10000,MAX_ATTEMPTS=2000;
  const withPower=a.powerStat>=0||b.powerStat>=0;
  const ivOf=(p,j)=>p.ivs[j]??0;
  const results=new Array(TRIALS);let failed=0;
  for(let t=0;t<TRIALS;t++){
    let attempts=0,ok=false;
    while(attempts<MAX_ATTEMPTS){
      attempts++;
      const stats=[0,1,2,3,4,5];
      for(let j=5;j>0;j--){const k=Math.floor(Math.random()*(j+1));const tmp=stats[j];stats[j]=stats[k];stats[k]=tmp}
      const inherited=stats.slice(0,3);
      const egg=new Array(6);
      for(let j=0;j<6;j++){
        if(a.powerStat===j)egg[j]=ivOf(a,j);
        else if(b.powerStat===j)egg[j]=ivOf(b,j);
        else if(inherited.includes(j))egg[j]=Math.random()<0.5?ivOf(a,j):ivOf(b,j);
        else egg[j]=Math.floor((ivOf(a,j)+ivOf(b,j))/2);
      }
      const natureOk=!needNature||Math.random()<natureP;
      if(natureOk&&goals.every(st=>egg[st]===31)){ok=true;break}
    }
    if(ok)results[t]=attempts;else{results[t]=MAX_ATTEMPTS;failed++}
  }
  if(failed>TRIALS/100){box.innerHTML='<p class="warning">Με αυτούς τους γονείς σχεδόν κανένα αυγό δεν τα καταφέρνει (απέτυχαν '+failed+' από '+TRIALS+' προσομοιώσεις — μάλλον κάποιον στόχο τον εξυπηρετεί μόνο ο μέσος όρος με μη-31 γονέα). Στήσε 31s στους στόχους.</p>';return}
  const sorted=results.slice().sort((x,y)=>x-y);
  const q=p=>sorted[Math.min(TRIALS-1,Math.floor(p*TRIALS))];
  const mean=sorted.reduce((s2,v)=>s2+v,0)/TRIALS;
  const buckets=[['1',v=>v===1],['2',v=>v===2],['3',v=>v===3],['4',v=>v===4],['5',v=>v===5],['6–10',v=>v>=6&&v<=10],['11–20',v=>v>=11&&v<=20],['21–50',v=>v>=21&&v<=50],['51–100',v=>v>=51&&v<=100],['100+',v=>v>100]];
  const counts=buckets.map(([,f])=>results.filter(f).length);
  const maxCount=Math.max.apply(null,counts.concat([1]));
  const pAttempt=1/mean;
  const hist='<div class="mc-hist">'+buckets.map(([label],i)=>'<div class="mc-col"><div class="mc-bar" style="height:'+Math.max(4,Math.round(counts[i]/maxCount*110))+'px" title="'+counts[i]+' από '+TRIALS+' ('+(counts[i]/100).toFixed(1)+'%)"></div><small>'+label+'</small></div>').join('')+'</div>';
  const tiles='<div class="plan-stat-tiles">'
    +'<div class="stat-tile"><b>'+q(0.5).toLocaleString('el-GR')+'</b><small>κύκλοι (median)</small></div>'
    +'<div class="stat-tile"><b>'+Math.round(mean).toLocaleString('el-GR')+'</b><small>κύκλοι (μέσος όρος)</small></div>'
    +'<div class="stat-tile"><b>'+q(0.9).toLocaleString('el-GR')+'</b><small>p90 κύκλοι</small></div>'
    +'<div class="stat-tile"><b>'+Math.round(mean*perAttempt).toLocaleString('el-GR')+' ₽</b><small>αναμενόμενο κόστος</small></div>'
    +'<div class="stat-tile"><b>'+Math.round(q(0.9)*perAttempt).toLocaleString('el-GR')+' ₽</b><small>p90 κόστος</small></div></div>';
  const luck=sorted[Math.floor(0.1*TRIALS)];
  box.innerHTML='<p><b>'+TRIALS.toLocaleString('el-GR')+'</b> προσομοιώσεις'+(needNature?' · Nature '+(natureP===1?'εγγυημένο (Everstone)': '50% χωρίς Everstone'):'')+(withPower?' · <span class="tag">με Power item — η αναλυτική πιθανότητα δεν υπολογίζει εδώ, το MC ναι</span>':'')+'</p>'
    +tiles+hist
    +'<p class="muted">Πιθανότητα επιτυχίας ανά κύκλο: ~'+(pAttempt*100).toFixed(1)+'% · στο 10% της τύχης τα καταφέρνεις σε '+luck+' κύκλους ('+(luck*perAttempt).toLocaleString('el-GR')+' ₽). Κόστος/κύκλος: '+perAttempt.toLocaleString('el-GR')+' ₽. Η κατανομή δείχνει πόσο «λαχτάρα» έχει το breeding — τα p90/p95 σου λένε πόσα να έχεις έτοιμα.</p>';
}

/* ---------- Clan Parent Registry ---------- */
const GENDER_BITS={male:0,female:1,none:2,unknown:3};
const GENDER_NAMES={male:'male',female:'female',none:'none',unknown:'none'};
function poolJournalLoad(){try{const j=JSON.parse(localStorage.getItem('primal-clan-journal')||'[]');return Array.isArray(j)?j.slice(-200):[]}catch{return[]}}
function poolJournalSave(j){try{localStorage.setItem('primal-clan-journal',JSON.stringify(j.slice(-200)))}catch{}}
function poolJournalAdd(who,action,what,quiet){
  if(!who&&!what)return;
  const j=poolJournalLoad();
  j.push({t:new Date().toISOString(),who:String(who||'—').slice(0,40),action:String(action).slice(0,20),what:String(what||'').slice(0,80)});
  poolJournalSave(j);renderPoolJournal();
}
function renderPoolJournal(){
  const root=$('poolJournal');if(!root)return;
  const j=poolJournalLoad();
  if(!j.length){root.innerHTML='<p class="muted">Κανένα γεγονός ακόμα. Τσέκαρε «Τελείωσε» σε βήμα πλάνου ή γράψε χειροκίνητα.</p>';return}
  root.innerHTML='<ul class="journal-list">'+j.slice(-12).reverse().map(e=>{
    const when=new Date(e.t).toLocaleString('el-GR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
    const act={lend:'δανείστηκε το',consume:'κατανάλωσε το',return:'επέστρεψε το',import:'φόρτωσε pool από clan mate',export:'μοιράστηκε το pool του'}[e.action]||e.action;
    return '<li><b>'+poolEsc(e.who)+'</b> <span class="muted">'+act+'</span> '+poolEsc(e.what)+' <small class="muted">'+when+'</small></li>';
  }).join('')+'</ul>';
}
function encodePool(pool){
  const bytes=[];let acc=0,nbits=0;
  const put=(val,len)=>{acc=(acc<<len)|val;nbits+=len;while(nbits>=8){nbits-=8;bytes.push((acc>>nbits)&255)}acc&=(1<<nbits)-1};
  for(const p of pool){
    if(!p||!p.id){put(0,1);continue}
    put(1,1);
    put(p.id,9);
    put(GENDER_BITS[p.gender]!==undefined?GENDER_BITS[p.gender]:2,2);
    put(Math.max(1,Math.min(100,Number(p.level)||50))-1,7);
    for(let j=0;j<6;j++)put(p.ivs[j]===31?1:0,1);
    put(p.powerStat>=0&&p.powerStat<=5?p.powerStat:7,3);
    put(p.nature?1:0,1);
    put(p.ha?1:0,1);
  }
  if(nbits>0){acc<<=(8-nbits);bytes.push(acc&255)}
  let bin='';for(const b of bytes)bin+=String.fromCharCode(b);
  return 'PPOOL1-'+btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function decodePool(code){
  if(typeof code!=='string')return null;
  code=code.trim();
  const hash=code.match(/#pool=([A-Za-z0-9_-]+)/);
  if(hash)code=hash[1];
  const m=code.match(/PPOOL1-([A-Za-z0-9_-]+)/);
  if(!m)return null;
  let bin;
  try{bin=atob(m[1].replace(/-/g,'+').replace(/_/g,'/'))}catch{return null}
  const bytes=[...bin].map(c=>c.charCodeAt(0));
  let pos=0;
  const read=len=>{
    let val=0;
    for(let i=0;i<len;i++){
      const byte=bytes[pos>>3];
      if(byte===undefined)return null;
      const bit=(byte>>(7-(pos&7)))&1;
      val=(val<<1)|bit;pos++;
    }
    return val;
  };
  const genders=['male','female','none','none'];
  const out=[];
  for(let i=0;i<16;i++){
    const present=read(1);
    if(present===null)return null;
    if(!present){out.push({id:null,gender:'none',level:50,ivs:[null,null,null,null,null,null],capped:[false,false,false,false,false,false],powerStat:-1,nature:false,ha:false});continue}
    const id=read(9);
    const gender=read(2);
    const level=read(7);
    const ivs=[];for(let j=0;j<6;j++)ivs.push(read(1)===1?31:null);
    const power=read(3);
    const nature=read(1)===1;
    const ha=read(1)===1;
    if(id===null||gender===null||level===null||power===null)return null;
    out.push({id,gender:genders[gender],level:level+1,ivs,capped:[false,false,false,false,false,false],powerStat:power===7?-1:power,nature,ha});
  }
  return out;
}
function applyImportedPool(imported,mode){
  if(!Array.isArray(imported))return 0;
  let count=0;
  for(let i=0;i<parentPool.length&&i<imported.length;i++){
    const src=imported[i];if(!src)continue;
    if(mode==='merge'&&parentPool[i].id!==null)continue;
    Object.assign(parentPool[i],{id:src.id,gender:src.gender,level:src.level,ivs:src.ivs.slice(),capped:[false,false,false,false,false,false],powerStat:src.powerStat,nature:src.nature,ha:src.ha});
    count++;
  }
  normalizeParentPool();renderParentEditors();saveParentPool();
  return count;
}
function initPoolRegistry(){
  if(document.body.dataset.page!=='breeding'||!$('clanRegistry'))return;
  const myName=$('myTrainerName');
  if(myName){myName.value=localStorage.getItem('primal-my-trainer')||'';myName.addEventListener('input',()=>{try{localStorage.setItem('primal-my-trainer',myName.value.trim().slice(0,40))}catch{}})}
  $('journalForm')?.addEventListener('submit',e=>{
    e.preventDefault();
    poolJournalAdd($('journalWho').value,$('journalAction').value,$('journalWhat').value);
    $('journalWho').value='';$('journalWhat').value='';
  });
  $('poolShareBtn').addEventListener('click',()=>{
    const code=encodePool(parentPool);
    const out=$('poolCodeOut');out.value=code;out.hidden=false;out.select();
    let copied='';
    try{copied=code;navigator.clipboard?.writeText(code).catch(()=>{})}catch{}
    poolJournalAdd('—','export','pool (16 slots)');
    $('poolImportNote').textContent='Κωδικός αντιγράφηκε στο clipboard — στείλτε τον στο Discord. Φοράει και ως σύνδεσμος πιο κάτω.';
  });
  $('poolCopyLinkBtn').addEventListener('click',()=>{
    const url=location.origin+location.pathname+'#pool='+encodeURIComponent(encodePool(parentPool));
    try{navigator.clipboard?.writeText(url).catch(()=>{})}catch{}
    $('poolCodeOut').hidden=false;$('poolCodeOut').value=url;
    $('poolImportNote').textContent='Ο σύνδεσμος αντιγράφηκε — ανοίγοντάς τον φορτώνει αυτόματα το pool.';
  });
  const doImport=()=>{
    const raw=$('poolCodeIn').value;
    const imported=decodePool(raw);
    if(!imported){$('poolImportNote').textContent='Μη έγκυρος κωδικός — ζήτα νέο αντίγραφο.';return}
    const occupied=imported.filter(p=>p.id!==null).length;
    if(!occupied){$('poolImportNote').textContent='Ο κωδικός περιέχει κενό pool.';return}
    const mergeMode=confirm('Pool με '+occupied+' Pokémon.\n\nOK = Συμπλήρωση κενών slots (ασφαλές)\nCancel = Αντικατάσταση όλων των 16');
    if(mergeMode){
      applyImportedPool(imported,'merge');
      poolJournalAdd('—','import',occupied+' Pokémon (merge σε κενά)');
      $('poolImportNote').textContent='Φορτώθηκαν '+occupied+' Pokémon σε κενά slots.';
    }else if(confirm('Σίγουρα; Οι τρέχοντες 16 γονείς σου θα χαθούν.')){
      applyImportedPool(imported,'replace');
      poolJournalAdd('—','import',occupied+' Pokémon (πλήρης αντικατάσταση)');
      $('poolImportNote').textContent='Το pool αντικαταστάθηκε.';
    }
  };
  $('poolImportBtn').addEventListener('click',doImport);
  $('poolQrBtn')?.addEventListener('click',()=>{
    document.getElementById('poolQrModal')?.remove();
    if(!window.qrcode){showEventToast('📱 QR','Το QR module φορτώνει… δοκίμασε ξανά σε μια στιγμή.');return}
    const url=location.origin+location.pathname+'#pool='+encodeURIComponent(encodePool(parentPool));
    const qr=window.qrcode(0,'M');qr.addData(url);qr.make();
    const n=qr.getModuleCount(),cell=6,pad=4*cell;
    const m=document.createElement('div');m.id='poolQrModal';m.className='install-modal-backdrop';
    m.innerHTML='<div class="install-modal" style="text-align:center" role="dialog" aria-label="QR pool"><button type="button" class="install-close" aria-label="Κλείσιμο">×</button><h3>📱 Σκάναρε για το pool</h3><p class="muted">Η κάμερα του clan mate το πιάνει απευθείας — ανοίγει το Lab με φορτωμένο το pool σου.</p></div>';
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=n*cell+pad*2;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='#0b1220';
    for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(qr.isDark(r,c))ctx.fillRect(pad+c*cell,pad+r*cell,cell,cell);
    canvas.style.cssText='width:240px;height:240px;image-rendering:pixelated;background:#fff;border-radius:10px;margin:10px auto';
    m.querySelector('.install-modal').insertBefore(canvas,m.querySelector('p'));
    m.addEventListener('click',e=>{if(e.target===m||e.target.classList.contains('install-close'))m.remove()});
    document.body.append(m);
  });
  renderPoolJournal();
  // deep link #pool=
  const match=location.hash.match(/#pool=([A-Za-z0-9_-]+)/);
  if(match){const imported=decodePool(match[1]);if(imported){const occupied=imported.filter(p=>p.id!==null).length;applyImportedPool(imported,'merge');poolJournalAdd('—','import',occupied+' Pokémon από σύνδεσμο');history.replaceState(null,'',location.pathname+location.search)}}
}
function poolEsc(x){return String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}

/* ---------- PvP Team Builder ---------- */
function PVP_TEAM_SIZE(){return 6}
function pvpTeamLoad(){try{const t=JSON.parse(localStorage.getItem('primal-pvp-team')||'[]');return Array.isArray(t)?t.slice(0,PVP_TEAM_SIZE()):[]}catch{return[]}}
function pvpTeamSave(team){try{localStorage.setItem('primal-pvp-team',JSON.stringify(team))}catch{}}
function typeMultiplier(attackType,defTypes){
  const row=window.PVP_REFERENCE?.typeChart?.[attackType];if(!row)return 1;
  let m=1;
  for(const d of defTypes){
    if(row.none.includes(d))m*=0;
    else if(row.half.includes(d))m*=0.5;
    else if(row.double.includes(d))m*=2;
  }
  return m;
}
function addToPvpTeam(id){
  const team=pvpTeamLoad();
  if(team.includes(id)){renderPvpTeamPanel();return}
  const slot=team.findIndex(x=>!x);
  if(slot<0){if($('pvpTeamPanel')){$('pvpTeamPanel').scrollIntoView({behavior:'smooth',block:'center'})}return}
  team[slot]=id;pvpTeamSave(team);renderPvpTeamPanel();
  const panel=$('pvpTeamPanel');
  if(panel)panel.scrollIntoView({behavior:'smooth',block:'center'});
}
function pvpTeamAnalysis(team){
  const R=window.PVP_REFERENCE,chart=R?.typeChart||{};
  const members=team.filter(x=>x).map(id=>R.roster[id-1]).filter(Boolean);
  const attackTypes=Object.keys(chart);
  // offensive: for each defending type D, threatened if some member has a STAB type T with 2x on D
  const threatened=new Set();
  for(const A of attackTypes)for(const m of members)for(const T of m.types){
    const row=chart[T];
    if(row&&(row.double.includes(A)))threatened.add(A);
  }
  // defensive: attack types hitting >=2 members at 2x+
  const hotspots=[],gaps=[];
  for(const A of attackTypes){
    const weak=members.filter(m=>typeMultiplier(A,m.types)>=2).length;
    if(weak>=3)hotspots.push({type:A,count:weak});
    if(!threatened.has(A))gaps.push(A);
  }
  return {members,threatenedCount:threatened.size,attackTypes:attackTypes.length,hotspots,gaps};
}
function renderPvpTeamPanel(){
  const panel=$('pvpTeamPanel');if(!panel||document.body.dataset.page!=='dex')return;
  if(!window.PVP_REFERENCE?.typeChart){panel.innerHTML='<h3>🛡️ Η ομάδα μου</h3><p class="muted">Τα PvP δεδομένα φορτώνουν…</p>';return}
  const team=pvpTeamLoad();
  const an=pvpTeamAnalysis(team);
  const R=window.PVP_REFERENCE;
  const typeNameG={normal:'Κανονικός',fire:'Φωτιά',water:'Νερό',electric:'Ηλεκτρικό',grass:'Χόρτο',ice:'Πάγος',fighting:'Μαχητική',poison:'Δηλητήριο',ground:'Έδαφος',flying:'Πτήση',psychic:'Ψυχικής',bug:'Έντομο',rock:'Βράχος',ghost:'Φαντάσματος',dragon:'Δράκος',dark:'Σκοταδιού',steel:'Ατσάλι',fairy:'Νεράιδας'};
  const slots=Array.from({length:PVP_TEAM_SIZE()},(_,i)=>{
    const id=team[i];
    if(!id)return '<div class="team-slot empty"><small>κενή θέση</small><small class="muted">πρόσθεσέ από το detail</small></div>';
    const m=R.roster[id-1];
    return `<div class="team-slot"><b>#${String(id).padStart(3,'0')} ${pretty(m.name)}</b><div>${m.types.map(t=>`<span class="tag">${typeNameG[t]||t}</span>`).join('')}</div><button type="button" class="team-remove" data-team-remove="${i}" aria-label="Αφαίρεση">×</button></div>`;
  }).join('');
  const covPct=Math.round(an.threatenedCount/an.attackTypes*100);
  const hot=an.hotspots.length?an.hotspots.map(h=>`<span class="tag">${typeNameG[h.type]||h.type} ×${h.count}</span>`).join(' '):'<span class="muted">κανένα — καλή αμυντική ισορροπία ✅</span>';
  const gaps=an.gaps.length?an.gaps.map(g=>typeNameG[g]||g).join(' · '):'—';
  panel.innerHTML=`<h3>🛡️ Η ομάδα μου <small class="muted">(${an.members.length}/6 — πρόσθεσε από το detail κάθε Pokémon)</small></h3>
    <div class="team-grid">${slots}</div>
    ${an.members.length?`<div class="team-coverage">
      <div class="team-cov-row"><span>Επιθετική κάλυψη</span><div class="chart-bar"><div class="chart-bar-fill" style="width:${covPct}%"></div></div><span>${an.threatenedCount}/${an.attackTypes} τύπους απειλείς 2×</span></div>
      <p><b>Αδύναμα σημεία (3+ μέλη ευάλωτα):</b> ${hot}</p>
      <p><b>Κενά κάλυψης (κανένα μέλος δεν απειλεί 2×):</b> ${gaps}</p>
    </div>`:''}
    <div class="registry-actions"><button type="button" class="action-btn" id="teamExportBtn" ${an.members.length?'':'disabled'}>📋 Αντιγραφή για Discord</button><button type="button" class="action-btn secondary-btn" id="teamClearBtn" ${an.members.length?'':''}>Καθαρισμός</button></div>`;
  panel.querySelectorAll('[data-team-remove]').forEach(btn=>btn.addEventListener('click',()=>{const t2=pvpTeamLoad();t2[+btn.dataset.teamRemove]=null;pvpTeamSave(t2);renderPvpTeamPanel()}));
  $('teamExportBtn')?.addEventListener('click',()=>{
    const lines=['🛡️ **Η ομάδα μου — Primal Order**',''];
    team.forEach((id,i)=>{if(!id)return;const m=R.roster[id-1];lines.push((i+1)+'. **'+pretty(m.name)+'** ('+m.types.join(' / ')+')')});
    lines.push('');
    lines.push('Επιθετική κάλυψη: '+an.threatenedCount+'/'+an.attackTypes+' τύπους (2×)');
    if(an.hotspots.length)lines.push('⚠️ Αδύναμα σημεία: '+an.hotspots.map(h=>(typeNameG[h.type]||h.type)+' ('+h.count+' μέλη)').join(', '));
    if(an.gaps.length)lines.push('🚫 Χωρίς 2× απειλή: '+an.gaps.map(g=>typeNameG[g]||g).join(', '));
    lines.push('');
    lines.push('_Φτιαγμένο με το Breeding Compendium του clan_');
    try{navigator.clipboard?.writeText(lines.join('\n')).catch(()=>{})}catch{}
    $('teamExportBtn').textContent='✓ Αντιγράφηκε';
    setTimeout(()=>{const b=$('teamExportBtn');if(b)b.textContent='📋 Αντιγραφή για Discord'},2000);
  });
  $('teamClearBtn')?.addEventListener('click',()=>{if(confirm('Καθαρισμός όλης της ομάδας;')){pvpTeamSave(Array(PVP_TEAM_SIZE()).fill(null));renderPvpTeamPanel()}});
}

/* ---------- Offline sprites downloader ---------- */
function spriteUrls(){
  const urls=[];
  for(let id=1;id<=493;id++)urls.push(artUrl(id));
  for(let id=1;id<=493;id++)urls.push('https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/'+id+'.png');
  try{const forms=window.GEN4_FORM_REFERENCE?.forms||{};for(const k of Object.keys(forms))for(const f of forms[k])if(f?.sprite)urls.push(f.sprite)}catch{}
  return [...new Set(urls)];
}
function initOfflineSprites(){
  if(document.body.dataset.page!=='dex'||!$('downloadSpritesBtn'))return;
  const btn=$('downloadSpritesBtn'),prog=$('spritesProgress');
  const key='primal-sprites-downloaded';
  if(localStorage.getItem(key)==='1'){btn.textContent='✓ Σε cache — offline έτοιμο';btn.disabled=true;prog.textContent='Τα sprites αποθηκεύτηκαν νωρίτερα.';return}
  const total0=spriteUrls().length;btn.textContent='⬇️ Λήψη '+total0+' εικόνων';
  btn.addEventListener('click',async()=>{
    btn.disabled=true;
    const urls=spriteUrls(),cache=await caches.open('primal-sprites');
    let done=0,failed=0;const total=urls.length;
    const tick=()=>{prog.textContent=done+' / '+total+(failed?' ('+failed+' απέτυχαν — θα ξαναδοκιμάσουν next visit)':'')};
    const BATCH=10;
    for(let i=0;i<urls.length;i+=BATCH){
      await Promise.allSettled(urls.slice(i,i+BATCH).map(async u=>{
        try{const hit=await cache.match(u);if(hit){done++;return}
          const res=await fetch(u,{mode:'cors'});
          if(res.ok){await cache.put(u,res.clone())}else failed++;
        }catch{failed++}
        done++;tick();
      }));
      if(i%100===0)tick();
    }
    tick();
    if(failed<total*0.02){try{localStorage.setItem(key,'1')}catch{}}
    btn.textContent=failed?'⟳ Ξαναδοκίμασε ('+failed+' αποτυχίες)':'✓ Σε cache — offline έτοιμο';
    btn.disabled=!failed;
  });
}

/* ---------- Event reminder engine (toasts + Notifications) ---------- */
const EVENT_LABELS={boss:'Route Boss',dexp:'Διπλό EXP',bug:'Διαγωνισμός Εντόμων',fish:'Διαγωνισμός Ψαρέματος',lms:'Last Man Standing',kop:'Ο Βασιλιάς του Plateau',rare:'Πιάσε τα Starters!',tour:'Τουρνουά PvP'};
function todaysEvents(){
  const S=window.EVENT_SCHEDULE;if(!S)return[];
  const now=new Date();const dow=now.getDay();
  const day=S.days.find(x=>x.dow===dow);if(!day)return[];
  const mm=now.getHours()*60+now.getMinutes();
  const toMin=t=>{const[h,m]=t.split(':').map(Number);return h*60+m};
  return day.ev.map(e=>({...e,start:toMin(e.s),end:e.e?toMin(e.e):null})).filter(e=>e.start>=mm&&e.start-mm<=240)
    .sort((a,b)=>a.start-b.start);
}
function hhmm(min){return String(Math.floor(min/60)%24).padStart(2,'0')+':'+String(min%60).padStart(2,'0')}
function showEventToast(title,body){
  const wrap=document.getElementById('eventToasts')||(()=>{const w=document.createElement('div');w.id='eventToasts';w.className='event-toast-wrap';document.body.append(w);return w})();
  const el=document.createElement('div');el.className='event-toast';
  el.innerHTML='<b>'+poolEsc(title)+'</b><span>'+poolEsc(body)+'</span>';
  el.addEventListener('click',()=>{location.href='empire-trainers.html#event-schedule';el.remove()});
  wrap.append(el);
  setTimeout(()=>{el.classList.add('out');setTimeout(()=>el.remove(),400)},14000);
  while(wrap.children.length>3)wrap.firstChild.remove();
}
function fireEventAlert(ev,minutesLeft){
  const when=minutesLeft===0?'Ξεκινά ΤΩΡΑ ('+ev.s+')':'σε '+minutesLeft+' λεπτά ('+ev.s+')';
  const body=(ev.name&&EVENT_LABELS[ev.k]!==ev.name?ev.name+' · ':'')+when+(ev.where?' · '+ev.where:'');
  showEventToast('⏰ '+ev.label,body);
  try{if('Notification'in window&&Notification.permission==='granted')new Notification('⏰ '+ev.label+' — Project Empire',{body,tag:'pe-'+ev.k+'-'+ev.s+'-'+minutesLeft})}catch{}
}
function checkEventAlerts(){
  const now=new Date();const key=now.toISOString().slice(0,13); // hour bucket
  const fired=JSON.parse(sessionStorage.getItem('pe-fired-alerts')||'{}');
  for(const ev of todaysEvents()){
    const mm=now.getHours()*60+now.getMinutes();
    const left=ev.start-mm;
    for(const m of [15,0]){
      if(left!==m)continue;
      const k=key+'|'+ev.k+'|'+ev.s+'|'+m;
      if(!fired[k]){fired[k]=1;sessionStorage.setItem('pe-fired-alerts',JSON.stringify(fired));fireEventAlert(ev,m)}
    }
  }
  // update bell label with next event
  const bell=$('notifBellBtn');
  if(bell&&window.EVENT_SCHEDULE){
    const evs=todaysEvents();
    const mm=now.getHours()*60+now.getMinutes();
    const next=evs.find(e=>e.start>=mm);
    const perm='Notification'in window?Notification.permission:'unsupported';
    bell.hidden=false;
    bell.textContent=next?('🔔 Επόμενο: '+next.label+' '+hhmm(next.start)):'🔔 Κανένα event σύντομα';
    bell.title=perm==='granted'?'Οι ειδοποιήσεις browser είναι ενεργές':'Κλικ για άδεια ειδοποιήσεων browser';
  }
}
function initEventReminders(){
  if(!window.EVENT_SCHEDULE)return;
  const bell=$('notifBellBtn');
  if(bell)bell.addEventListener('click',async()=>{
    if(!('Notification'in window)){showEventToast('🔔 Ειδοποιήσεις','Ο browser σου δεν υποστηρίζει Notifications — τα in-page pop-ups δουλεύουν κανονικά.');return}
    let perm=Notification.permission;
    if(perm==='default')perm=await Notification.requestPermission();
    showEventToast(perm==='granted'?'✅ Ειδοποιήσεις ενεργές':'🔔 Άδεια: '+perm,perm==='granted'?'Θα χτυπούν 15 λεπτά πριν από κάθε event και στην ώρα του.':'Δεν δόθηκε άδεια — τα in-page pop-ups συνεχίζουν.');
    checkEventAlerts();
  });
  checkEventAlerts();
  setInterval(checkEventAlerts,20000);
  // Try live schedule refresh (works only if the official site adds CORS headers; bundled data is the fallback)
  setTimeout(()=>{
    const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),4000);
    fetch('https://empiretrainers.com/wiki/data/daily.json',{signal:ctl.signal}).then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{
      if(!d||!Array.isArray(d.base))return;
      const tx=d.tx||{},t=i=>(tx[String(i)]||{}).el||'?';
      const KL={boss:'Route Boss',dexp:'Διπλό EXP',bug:'Διαγωνισμός Εντόμων',fish:'Διαγωνισμός Ψαρέματος',lms:'Last Man Standing',kop:'Ο Βασιλιάς του Plateau',rare:'Πιάσε τα Starters!',tour:'Τουρνουά PvP'};
      window.EVENT_SCHEDULE={tz:'Ελλάδα',note:(d.note||{}).el||'',days:d.base.map(day=>({dow:day.dow,ev:(day.ev||[]).map(ev=>({k:ev.k,label:KL[ev.k]||ev.k,s:ev.s,e:ev.e||'',name:t(ev.n),where:t(ev.w),reg:ev.reg||''}))}))};
      if($('todayNextEvents'))renderTodayNextEvents();
      checkEventAlerts();
    }).catch(()=>{}).finally(()=>clearTimeout(to));
  },2500);
}
/* ---------- Desktop install banner (PC) ---------- */
function initDesktopBanner(){
  const DISMISS='primal-desktop-banner-dismissed';
  const show=()=>{
    if(localStorage.getItem(DISMISS)&&Date.now()-Number(localStorage.getItem(DISMISS))<7*864e5)return;
    if(document.getElementById('desktopBanner'))return;
    const b=document.createElement('div');b.id='desktopBanner';b.className='desktop-banner';
    b.innerHTML='<div><b>📲 Εγκατάστασέ το σαν εφαρμογή στο PC</b><span>Πλήρης οθόνη, offline δεδομένα, εικονίδιο στο taskbar</span></div>';
    const install=document.createElement('button');install.type='button';install.className='action-btn';install.textContent='Εγκατάσταση';
    const close=document.createElement('button');close.type='button';close.className='desktop-banner-close';close.textContent='×';close.setAttribute('aria-label','Κλείσιμο');
    install.addEventListener('click',()=>{
      if(installPromptEvent){installPromptEvent.prompt();installPromptEvent.userChoice.then(()=>{b.remove()}).catch(()=>{})}
      else showInstallInstructions();
    });
    close.addEventListener('click',()=>{try{localStorage.setItem(DISMISS,String(Date.now()))}catch{}b.remove()});
    b.append(install,close);document.body.append(b);
  };
  window.addEventListener('beforeinstallprompt',()=>setTimeout(show,4000));
  // fallback: show after 20s on desktop for browsers without the event (manual path)
  setTimeout(()=>{if(!document.getElementById('desktopBanner')&&window.matchMedia('(min-width: 901px)').matches&&!window.matchMedia('(display-mode: standalone)').matches&&!navigator.standalone)show()},20000);
}
function showInstallInstructions(){openInstallModal(false)}
function buildAutoPlan(){
  const status=$('autoPlanStatus');
  if(dexState.species.length<493){status.textContent='Περίμενε να φορτώσουν τα δεδομένα Pokédex.';return}
  const goals=[...document.querySelectorAll('[data-goal-stat]:checked')].map(el=>Number(el.dataset.goalStat));
  if(!goals.length){status.textContent='Διάλεξε τουλάχιστον έναν στόχο-IV στο στάδιο 1.';return}
  const avail=parentPool.map((p,i)=>({...p,index:i})).filter(p=>p.id!==null);
  if(avail.length<2){status.textContent='Θέλει τουλάχιστον 2 Pokémon στο pool (στάδιο 2).';return}
  const snap=p=>({id:p.id,gender:p.gender,level:p.level,ivs:[...p.ivs],capped:[...p.capped],powerStat:p.powerStat,nature:!!p.nature,ha:!!p.ha});
  const cover=p=>goals.filter(j=>p.ivs[j]===31);
  const flip=g=>g==='male'?'female':'male';
  const tryChain=startObj=>{
    let work={...startObj},accumulated=cover(startObj).slice();
    const used=new Set([startObj.index]);
    const steps=[];
    const missing=()=>goals.filter(j=>!accumulated.includes(j));
    let guard=0;
    while(missing().length&&guard++<8){
      const need=missing();
      let best=null;
      for(const cand of avail){
        if(used.has(cand.index))continue;
        let cand2=cand,genderFee=0;
        if(!canBreedPair(work,cand)){
          const wM=canBreedPair({...work,gender:'male'},{...cand,gender:'female'});
          const wF=canBreedPair({...work,gender:'female'},{...cand,gender:'male'});
          if(wM){cand2={...cand,gender:'female'};genderFee=12000}
          else if(wF){cand2={...cand,gender:'male'};genderFee=12000}
          else continue;
        }
        const newStats=need.filter(j=>cand2.ivs[j]===31);
        if(!newStats.length)continue;
        const allStats=[...accumulated,...newStats];
        for(const powerMode of [0,1]){
          const donor={...cand2,powerStat:powerMode?newStats[0]:-1};
          const p=estimateTargetProbability({...work,powerStat:-1},donor,allStats);
          if(!p||p<=0)continue;
          const cost=planCostPerAttempt({...work,powerStat:-1},donor);
          const score=(1/p)*cost+(powerMode?40000:0)+genderFee;
          if(!best||score<best.score)best={cand,donor,newStats,allStats,p,cost,score,powerMode,genderFee};
        }
      }
      if(!best)return null;
      const workLabel=steps.length?parentLabel(work)+' (ενδιάμεσο αυγό)':parentLabel(work);
      steps.push({parents:[workLabel,parentLabel(best.donor)],parentData:[snap(work),snap(best.donor)],goals:best.newStats.map(j=>statNames[j]),probability:best.p,perAttempt:best.cost,model:'Auto-plan · '+(best.powerMode?'Power item στο '+statNames[best.newStats[0]]:'χωρίς Power item')+(best.genderFee?' · αγορά φύλου ₽12.000':'')});
      used.add(best.cand.index);
      const eggSpecies=work.id===132?best.cand.id:work.id;
      work={...work,id:eggSpecies,gender:flip(best.donor.gender),powerStat:-1,ivs:work.ivs.map((v,j)=>best.allStats.includes(j)?31:v)};
      accumulated=best.allStats.slice();
    }
    return {steps,total:steps.reduce((a,st)=>a+(1/(st.probability||1))*st.perAttempt,0)};
  };
  const starts=avail.slice().sort((a,b)=>cover(b).length-cover(a).length);
  let result=null;
  for(const st of starts){
    if(!cover(st).length)continue;
    const r=tryChain(st);
    if(r&&(!result||r.total<result.total)){result=r}
  }
  if(!result){
    const uncovered=goals.filter(j=>!avail.some(p=>p.ivs[j]===31));
    if(uncovered.length){status.innerHTML='⚠️ Κανένα Pokémon στο pool δεν έχει 31 σε <b>'+uncovered.map(j=>statNames[j]).join(', ')+'</b> — ο μέσος όρος (avg 31+0=15) δεν δίνει ποτέ 31. Πιάσε/δάνεισέ το (Clan Registry, στάδιο 2).';return}
    status.innerHTML='⚠️ Δεν βρέθηκε αλυσίδα με τους τρέχοντες γονείς: κάθε βήμα κληρονομεί μόνο 3 IVs, και ο μέσος όρος σκοτώνει όσα δεν κληρονομούνται (avg 31+0=15). Χρειάζεσαι επιπλέον γονέα με 31 στους στόχους (π.χ. δεύτερο Ditto) ή Power items — δοκίμασε και χειροκίνητα βήματα στο στάδιο 4.';return;
  }
  if(!result.steps.length){status.innerHTML='✅ Το <b>'+poolEsc(parentLabel(avail.find(p=>cover(p).length===goals.length)||avail[0]))+'</b> καλύπτει ήδη όλους τους στόχους — δεν χρειάζεται breeding!';return}
  breedingPlanSteps.push(...result.steps);
  breedingPlanSteps=breedingPlanSteps.slice(-40);saveBreedingPlanSteps();renderBreedingPlan();
  status.innerHTML='✅ Auto-πλάνο: <b>'+result.steps.length+' βήματα</b> ('+goals.map(j=>statNames[j]).join(', ')+') — επιλεγμένο ως το φθηνότερο από όλες τις αλυσίδες του pool. Δες το στο στάδιο 4.';
}

/* ---------- Profile backup / restore ---------- */
function BACKUP_KEYS(){return ['primal-breeding-plan-steps','primal-breeding-plan-parents','primal-clan-journal','primal-pvp-team','primal-my-trainer','primal-seen-version','primal-ev-tracker']}
function initProfileBackup(){
  const ex=$('backupExportBtn'),im=$('backupImportBtn'),file=$('backupFileInput');
  if(!ex||!im||!file)return;
  const hasData=BACKUP_KEYS().some(k=>{try{return localStorage.getItem(k)||sessionStorage.getItem(k)}catch{return null}});
  if(hasData)im.hidden=false;
  ex.addEventListener('click',()=>{
    const data={app:'primal-order-breeding-compendium',version:1,exported:new Date().toISOString(),data:{}};
    for(const k of BACKUP_KEYS()){
      let v=null;
      try{v=localStorage.getItem(k)||sessionStorage.getItem(k)}catch{}
      if(v!==null)data.data[k]=v;
    }
    if(!Object.keys(data.data).length){showEventToast('💾 Backup','Δεν υπάρχουν αποθηκευμένα δεδομένα ακόμα.');return}
    const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);
    a.download='primal-order-backup-'+new Date().toISOString().slice(0,10)+'.json';
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
    showEventToast('💾 Backup','Κατέβηκε το αρχείο backup — φύλαξέ το ή στείλε το στον νέο σου συσκευή.');
  });
  im.addEventListener('click',()=>file.click());
  file.addEventListener('change',()=>{
    const f=file.files[0];if(!f)return;
    const reader=new FileReader();
    reader.onload=()=>{
      try{
        const parsed=JSON.parse(reader.result);
        if(parsed.app!=='primal-order-breeding-compendium'||!parsed.data)throw new Error('μη αναγνωρίσιμο αρχείο');
        let applied=0;
        for(const [k,v] of Object.entries(parsed.data)){
          if(!BACKUP_KEYS().includes(k))continue;
          try{localStorage.setItem(k,v);applied++}catch{}
        }
        if(!applied)throw new Error('κανένα έγκυρο δεδομένο');
        if(confirm('Επαναφέρθηκαν '+applied+' κατηγορίες δεδομένων.\n\nOK: Φόρτωση ξανά της σελίδας για να ενεργοποιηθούν\nCancel: Άκυρο'))location.reload();
      }catch(e){showEventToast('↩️ Επαναφορά','Σφάλμα: '+e.message)}
      file.value='';
    };
    reader.readAsText(f);
  });
}
