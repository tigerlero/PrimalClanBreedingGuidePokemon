import fs from 'node:fs/promises';

const file = 'data/pokemon-reference-gen1-4.json';
const data = JSON.parse(await fs.readFile(file, 'utf8'));
const wanted = ['defog', 'struggle'];

async function fetchMove(name) {
  const response = await fetch(`https://pokeapi.co/api/v2/move/${name}`);
  if (!response.ok) throw new Error(`Could not load ${name}: HTTP ${response.status}`);
  const move = await response.json();
  const past = (move.past_values || []).find(value => value.version_group?.name === 'black-white');
  const result = {
    power: move.power,
    accuracy: move.accuracy,
    pp: move.pp,
    priority: move.priority,
    type: move.type?.name,
    damageClass: move.damage_class?.name,
    effectChance: move.effect_chance,
    short: move.effect_entries.find(entry => entry.language.name === 'en')?.short_effect || '',
    effect: move.effect_entries.find(entry => entry.language.name === 'en')?.effect || ''
  };
  if (past) {
    for (const key of ['power', 'accuracy', 'pp', 'effect_chance']) {
      if (past[key] !== null && past[key] !== undefined) result[key === 'effect_chance' ? 'effectChance' : key] = past[key];
    }
    if (past.type) result.type = past.type.name;
    const english = past.effect_entries?.find(entry => entry.language.name === 'en');
    if (english) {
      result.short = english.short_effect || result.short;
      result.effect = english.effect || result.effect;
    }
  }
  return [name, result];
}

for (const name of wanted) {
  if (!data.moves[name]) data.moves[name] = await fetchMove(name).then(([, move]) => move);
}

const overrides = data.mmoRules.moveOverrides;
for (const [name, patch] of Object.entries(overrides)) {
  if (data.moves[name]) Object.assign(data.moves[name], patch);
}
data.mmoRules.note = 'All 467 standard Gen I–IV moves have bundled details. Species learnsets are vanilla HeartGold/SoulSilver references; MMO-specific values above come from official update 0.30.50 and yield to the in-game Dex.';
data.translation = {
  ...data.translation,
  moveGreekShortTranslations: Object.values(data.moves).filter(move => move.grShort).length,
  note: 'Greek ability summaries and English full ability/move effects are bundled offline; additional full Greek ability translations are cached per device when online.'
};

const json = JSON.stringify(data);
await fs.writeFile(file, json);
await fs.writeFile('data/pokemon-reference-gen1-4.js', `window.POKEMON_REFERENCE = ${json};`);
console.log(`Bundled ${Object.keys(data.moves).length} Gen I–IV moves; ${data.translation.abilityFullGreekTranslations} full Greek ability translations.`);
