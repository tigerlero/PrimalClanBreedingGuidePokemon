import fs from 'node:fs/promises';

const file = 'data/pokemon-reference-gen1-4.json';
const data = JSON.parse(await fs.readFile(file, 'utf8'));
const API = 'https://pokeapi.co/api/v2';
async function get(url) {
  const response = await fetch(url, { headers: { accept: 'application/json' } });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.json();
}
async function mapLimit(values, limit, fn) {
  const out = new Array(values.length); let cursor = 0;
  await Promise.all(Array.from({ length: limit }, async () => {
    while (true) { const i = cursor++; if (i >= values.length) return; out[i] = await fn(values[i]); }
  }));
  return out;
}
const pokemon = await mapLimit(data.pokemon.map(row => row.id), 14, id => get(`${API}/pokemon/${id}`));
const abilityRefs = [...new Map(pokemon.flatMap(mon => mon.abilities.map(slot => [slot.ability.name, slot.ability])).map(([name, ref]) => [name, ref])).values()];
const missingRefs = abilityRefs.filter(ref => !data.abilities[ref.name]);
const details = await mapLimit(missingRefs, 12, ref => get(ref.url));
for (const ability of details) {
  const effect = ability.effect_entries.find(entry => entry.language.name === 'en');
  data.abilities[ability.name] = {
    id: ability.id, generation: ({ i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9 })[ability.generation?.name?.slice('generation-'.length)] || 0,
    short: effect?.short_effect || '', effect: effect?.effect || '', gr: '', grDetailed: ''
  };
}
for (let i = 0; i < pokemon.length; i++) {
  data.pokemon[i].abilities = pokemon[i].abilities.map(slot => ({
    name: slot.ability.name, hidden: slot.is_hidden, generation: data.abilities[slot.ability.name].generation
  }));
}
data.abilityScope = {
  source: 'PokéAPI current ability slots for National Dex 001–493',
  note: 'Abilities introduced after Gen IV are included as later-generation Hidden Ability/reference slots where listed by PokéAPI. Their availability and behavior in Empire Trainers are unverified; the in-game Dex is authoritative.'
};
const json = JSON.stringify(data);
await fs.writeFile(file, json);
await fs.writeFile('data/pokemon-reference-gen1-4.js', `window.POKEMON_REFERENCE = ${json};`);
console.log(`Saved ${pokemon.length} species with ${Object.keys(data.abilities).length} ability definitions.`);
