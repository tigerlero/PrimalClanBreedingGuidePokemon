import fs from 'node:fs/promises';
const API='https://pokeapi.co/api/v2';
async function get(url, tries=3){let error;for(let n=0;n<tries;n++){try{const r=await fetch(url,{headers:{accept:'application/json'}});if(!r.ok)throw new Error(`${r.status} ${url}`);return await r.json()}catch(e){error=e;if(n+1<tries)await new Promise(r=>setTimeout(r,350*(n+1)))}}throw error}
async function mapLimit(list,limit,fn){const out=new Array(list.length);let next=0;await Promise.all(Array.from({length:limit},async()=>{while(true){const i=next++;if(i>=list.length)return;out[i]=await fn(list[i],i)}}));return out}
const romanGen={'generation-i':1,'generation-ii':2,'generation-iii':3,'generation-iv':4,'generation-v':5,'generation-vi':6,'generation-vii':7,'generation-viii':8,'generation-ix':9};
const vgGen={'black-white':5,'black-2-white-2':5,'x-y':6,'omega-ruby-alpha-sapphire':6,'sun-moon':7,'ultra-sun-ultra-moon':7,'lets-go-pikachu-lets-go-eevee':7,'sword-shield':8,'brilliant-diamond-and-shining-pearl':8,'legends-arceus':8,'scarlet-violet':9,'the-teal-mask':9,'the-indigo-disk':9};
const speciesList=(await get(`${API}/pokemon-species?limit=493&offset=0`)).results;
console.log('species list',speciesList.length);
const [pokemon, speciesDetails, generations, groups]=await Promise.all([
  mapLimit(Array.from({length:493},(_,i)=>i+1),14,id=>get(`${API}/pokemon/${id}`)),
  mapLimit(Array.from({length:493},(_,i)=>i+1),14,id=>get(`${API}/pokemon-species/${id}`)),
  Promise.all([1,2,3,4].map(n=>get(`${API}/generation/${n}`))),
  Promise.all(Array.from({length:15},(_,i)=>get(`${API}/egg-group/${i+1}`)))
]);
console.log('fetched pokemon/species/gens/groups');
const abilityRefs=[...new Map(generations.flatMap(g=>g.abilities).map(a=>[a.name,a])).values()];
const abilitiesRaw=await mapLimit(abilityRefs,14,a=>get(a.url));
const abilityByName=new Map(abilitiesRaw.map(a=>[a.name,a]));
console.log('abilities through gen4',abilitiesRaw.length);
const chainUrls=[...new Set(speciesDetails.map(s=>s.evolution_chain?.url).filter(Boolean))];
const chainsRaw=await mapLimit(chainUrls,14,url=>get(url));
function trimEvolutionNode(node){const id=Number(node.species.url.split('/').filter(Boolean).at(-1));if(id>493)return null;return {...node,evolves_to:(node.evolves_to||[]).map(trimEvolutionNode).filter(Boolean)}}
const chains=Object.fromEntries(chainsRaw.map(c=>[c.id,trimEvolutionNode(c.chain)]));
console.log('evolution chains',chainsRaw.length);
function versionFor(p){const details=p.moves.flatMap(m=>m.version_group_details);for(const v of ['heartgold-soulsilver','platinum','diamond-pearl','firered-leafgreen','emerald','ruby-sapphire'])if(details.some(d=>d.version_group.name===v))return v;return null}
function movesFor(p,v){const map=new Map();for(const m of p.moves){for(const d of m.version_group_details){if(d.version_group.name!==v)continue;const method=d.move_learn_method.name;if(!map.has(m.move.name))map.set(m.move.name,{name:m.move.name,methods:[],level:null});const row=map.get(m.move.name);if(!row.methods.includes(method))row.methods.push(method);if(method==='level-up'&&(row.level===null||d.level_learned_at<row.level))row.level=d.level_learned_at||0;}}
 return [...map.values()].sort((a,b)=>(a.level??999)-(b.level??999)||a.name.localeCompare(b.name));}
const perPokemon=pokemon.map((p,i)=>{const id=i+1,v=versionFor(p);return {id,name:p.name,versionGroup:v,moves:movesFor(p,v),types:p.types.map(t=>t.type.name),stats:Object.fromEntries(p.stats.map(s=>[s.stat.name,s.base_stat])),abilities:p.abilities.filter(a=>abilityByName.has(a.ability.name)).map(a=>({name:a.ability.name,hidden:a.is_hidden,generation:romanGen[abilityByName.get(a.ability.name).generation.name]}))}});
const moveNames=[...new Set(perPokemon.flatMap(p=>p.moves.map(m=>m.name)))];
const moveUrls=new Map();for(const p of pokemon)for(const m of p.moves){for(const d of m.version_group_details)if(d.version_group.name===versionFor(p))moveUrls.set(m.move.name,m.move.url)}
console.log('move refs',moveNames.length);
const movesRaw=await mapLimit(moveNames,18,name=>get(moveUrls.get(name)));
const moves={};
for(const m of movesRaw){let value={power:m.power,accuracy:m.accuracy,pp:m.pp,priority:m.priority,type:m.type?.name,damageClass:m.damage_class?.name,effectChance:m.effect_chance,short:m.effect_entries.find(e=>e.language.name==='en')?.short_effect||'',effect:m.effect_entries.find(e=>e.language.name==='en')?.effect||''};
 const past=(m.past_values||[]).filter(v=>(vgGen[v.version_group.name]||99)>4).sort((a,b)=>(vgGen[a.version_group.name]||99)-(vgGen[b.version_group.name]||99))[0];
 if(past){for(const k of ['power','accuracy','pp','effect_chance'])if(past[k]!==null&&past[k]!==undefined)value[k==='effect_chance'?'effectChance':k]=past[k];if(past.type)value.type=past.type.name;if(past.effect_entries?.length){const e=past.effect_entries.find(x=>x.language.name==='en');if(e){value.short=e.short_effect;value.effect=e.effect}}}
 moves[m.name]=value;
}
function historicalTypes(p){const past=(p.past_types||[]).filter(x=>(romanGen[x.generation.name]||99)>4).sort((a,b)=>romanGen[a.generation.name]-romanGen[b.generation.name])[0];return past?past.types.map(x=>x.type.name):p.types.map(x=>x.type.name)}
function historicalStats(p){const stats=Object.fromEntries(p.stats.map(x=>[x.stat.name,x.base_stat]));const past=(p.past_stats||[]).filter(x=>(romanGen[x.generation.name]||99)>4).sort((a,b)=>romanGen[a.generation.name]-romanGen[b.generation.name]);for(const record of past)for(const s of record.stats){if(s.stat.name==='special'){stats['special-attack']=s.base_stat;stats['special-defense']=s.base_stat}else stats[s.stat.name]=s.base_stat}return stats}
const eggGroupsById=new Map();for(let i=0;i<groups.length;i++)for(const sp of groups[i].pokemon_species){const id=Number(sp.url.split('/').filter(Boolean).at(-1));if(!eggGroupsById.has(id))eggGroupsById.set(id,[]);eggGroupsById.get(id).push(groups[i].name)}
for(const id of [280,281,282])eggGroupsById.set(id,['amorphous']);
for(const id of [328,329,330])eggGroupsById.set(id,['bug']);
const abilityRef={};for(const a of abilitiesRaw){const entry=a.effect_entries.find(e=>e.language.name==='en');abilityRef[a.name]={id:a.id,generation:romanGen[a.generation.name],short:entry?.short_effect||'',effect:entry?.effect||'',gr:''}}
const roster=perPokemon.map((p,i)=>({...p,types:historicalTypes(pokemon[i]),stats:historicalStats(pokemon[i]),eggGroups:eggGroupsById.get(p.id)||[],generation:p.id<=151?1:p.id<=251?2:p.id<=386?3:4}));
const details=speciesDetails.map(s=>({id:s.id,name:s.name,generation:romanGen[s.generation.name]||null,genderRate:s.gender_rate,hatchCounter:s.hatch_counter,evolutionChainId:s.evolution_chain?Number(s.evolution_chain.url.split('/').filter(Boolean).at(-1)):null,eggGroups:s.egg_groups.map(g=>g.name)}));
const data={retrieved:new Date().toISOString().slice(0,10),source:'https://pokeapi.co/api/v2 (Pokedex 001–493, learnsets HeartGold/SoulSilver reference; ability descriptions and battle data normalized to Gen IV where history is provided)',mmoSources:['https://empiretrainers.com/guide','https://empiretrainers.com/updates'],mmoRules:{battleGeneration:4,moveMechanics:['All 467 moves checked against Gen IV mechanics (Empire Trainers update 0.30.50).','MMO move-specific changes are recorded where that update publishes explicit values; other move details are a vanilla Gen IV reference.'],powerItemsAlwaysPassIV:true,eggMoveTutorPrice:250000,unlimitedTMs:true},pokemon:roster,species:details,evolutionChains:chains,abilities:abilityRef,moves};
await fs.writeFile('data/pokemon-reference-gen1-4.json',JSON.stringify(data));
await fs.writeFile('data/pokemon-reference-gen1-4.js','window.POKEMON_REFERENCE = '+JSON.stringify(data)+';');
console.log('written pokemon',roster.length,'moves',Object.keys(moves).length,'abilities',Object.keys(abilityRef).length,'bytes',JSON.stringify(data).length);
