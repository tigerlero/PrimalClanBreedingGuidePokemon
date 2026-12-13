import fs from 'node:fs/promises';
const ref=JSON.parse(await fs.readFile('data/pokemon-reference-gen1-4.json','utf8'));
const base=JSON.parse(await fs.readFile('data/pvp-reference.json','utf8'));
for(const type of Object.keys(base.typeChart)){
  if(type==='fairy')continue;
  for(const relation of ['none','half','double'])base.typeChart[type][relation]=base.typeChart[type][relation].filter(x=>x!=='fairy');
}
delete base.typeChart.fairy;
const roster=ref.pokemon.map(p=>({id:p.id,name:p.name,types:p.types,stats:p.stats,abilities:p.abilities.map(a=>a.name)}));
const result={retrieved:ref.retrieved,source:ref.source,ruleset:'Gen IV types and historical base stats, National Dex 001–493',roster,typeChart:base.typeChart};
await fs.writeFile('data/pvp-reference.json',JSON.stringify(result));
await fs.writeFile('data/pvp-reference.js','window.PVP_REFERENCE = '+JSON.stringify(result)+';');
const overrides={
  'outrage':{power:120},'high-jump-kick':{power:100},'fly':{power:90},'dig':{power:80},'leaf-blade':{power:90},'zap-cannon':{power:120},
  'waterfall':{effectChance:20,mmoNote:'20% chance to make the target flinch.',mmoNoteEl:'20% πιθανότητα να κάνει τον στόχο να δειλιάσει.'},
  'volt-tackle':{effectChance:10,mmoNote:'10% chance to paralyze the target.',mmoNoteEl:'10% πιθανότητα να παραλύσει τον στόχο.'},
  'disable':{mmoNote:'Disables the target’s last move for 4–7 turns.',mmoNoteEl:'Απενεργοποιεί την τελευταία κίνηση του στόχου για 4–7 γύρους.'},
  'encore':{mmoNote:'Forces the target to repeat its last move for 4–8 turns.',mmoNoteEl:'Αναγκάζει τον στόχο να επαναλαμβάνει την τελευταία του κίνηση για 4–8 γύρους.'},
  'taunt':{mmoNote:'Prevents status moves for 3–5 turns.',mmoNoteEl:'Εμποδίζει τις κινήσεις κατάστασης για 3–5 γύρους.'},
  'struggle':{mmoNote:'Recoil is 1/4 of the user’s maximum HP.',mmoNoteEl:'Η ζημιά υποχώρησης είναι το 1/4 των μέγιστων HP του χρήστη.'},
  'recover':{pp:10},'soft-boiled':{pp:10},'milk-drink':{pp:10}
};
for(const [name,patch] of Object.entries(overrides)){if(ref.moves[name])Object.assign(ref.moves[name],patch)}
ref.mmoRules.moveOverrides=overrides;
ref.mmoRules.note='All 467 standard Gen I–IV moves include offline English/Greek descriptions. Species learnsets are vanilla HeartGold/SoulSilver references; MMO-specific values above come from Empire Trainers update 0.30.50 and yield to the in-game Dex.';
await fs.writeFile('data/pokemon-reference-gen1-4.json',JSON.stringify(ref));
await fs.writeFile('data/pokemon-reference-gen1-4.js','window.POKEMON_REFERENCE = '+JSON.stringify(ref)+';');
console.log(`PVP roster ${roster.length}, type chart ${Object.keys(base.typeChart).length}, reference ${JSON.stringify(ref).length} bytes`);
