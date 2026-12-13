import fs from 'node:fs/promises';
const file='data/pokemon-reference-gen1-4.json';
const data=JSON.parse(await fs.readFile(file,'utf8'));
function trimEvolutionNode(node){const id=Number(node.species.url.split('/').filter(Boolean).at(-1));if(id>493)return null;return {...node,evolves_to:(node.evolves_to||[]).map(trimEvolutionNode).filter(Boolean)}}
for(const id of Object.keys(data.evolutionChains))data.evolutionChains[id]=trimEvolutionNode(data.evolutionChains[id]);
data.abilities.pickup.short='May find an item after a win if it is not already holding one.';
data.abilities.pickup.effect='In the MMO, this Pokémon may find an item after a win if it is not already holding one.';
data.abilities.pickup.gr='Μπορεί να βρει ένα αντικείμενο μετά από νίκη, αν δεν κρατά ήδη κάποιο.';
data.abilities.pickup.grDetailed='Στο MMO, αυτό το Pokémon μπορεί να βρει ένα αντικείμενο μετά από νίκη, αν δεν κρατά ήδη κάποιο.';
data.abilities.pickup.mmoNote='Στο MMO, το Pickup μπορεί να βρίσκει αντικείμενα μετά από νίκες.';
data.abilities.pickup.mmoNoteEn='In the MMO, Pickup can find items after wins.';
data.translation={source:'Google Translate machine translation (English → Greek)',abilityGreekSummaries:Object.values(data.abilities).filter(x=>x.gr).length,abilityFullGreekTranslations:Object.values(data.abilities).filter(x=>x.grDetailed).length,moveGreekShortTranslations:Object.values(data.moves).filter(x=>x.grShort).length,moveGreekFullTranslations:Object.values(data.moves).filter(x=>x.grEffect).length,failedTranslations:0,note:'Greek ability and move descriptions are bundled offline; original English text is retained alongside them.'};
await fs.writeFile(file,JSON.stringify(data));
await fs.writeFile('data/pokemon-reference-gen1-4.js','window.POKEMON_REFERENCE = '+JSON.stringify(data)+';');
console.log(JSON.stringify(data.translation));
