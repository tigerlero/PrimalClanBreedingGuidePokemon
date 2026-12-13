import fs from 'node:fs/promises';

const API = 'https://pokeapi.co/api/v2';
const source = JSON.parse(await fs.readFile('data/pokemon-reference-gen1-4.json', 'utf8'));
const families = new Map([
  [201, 'unown'], [351, 'castform'], [386, 'deoxys'], [412, 'burmy'],
  [413, 'wormadam'], [421, 'cherrim'], [422, 'shellos'], [423, 'gastrodon'],
  [479, 'rotom'], [487, 'giratina'], [492, 'shaymin'], [493, 'arceus']
]);
const oldVersionGroups = new Set([
  'red-blue', 'yellow', 'gold-silver', 'crystal', 'ruby-sapphire', 'emerald',
  'firered-leafgreen', 'diamond-pearl', 'platinum', 'heartgold-soulsilver'
]);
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
const allForms = (await get(`${API}/pokemon-form?limit=2000`)).results;
const relevant = allForms.filter(({ name }) => [...families.values()].some(base => name === base || name.startsWith(`${base}-`)));
const details = await mapLimit(relevant, 12, form => get(form.url));
const gen4 = details.filter(form => oldVersionGroups.has(form.version_group?.name) && form.name !== 'arceus-unknown');
const pokemonIds = [...new Set(gen4.map(form => Number(form.pokemon.url.split('/').filter(Boolean).at(-1))))];
const pokemon = new Map((await mapLimit(pokemonIds, 12, id => get(`${API}/pokemon/${id}`))).map(entry => [entry.id, entry]));
const result = {};
for (const form of gen4) {
  const family = [...families.entries()].find(([, base]) => form.name === base || form.name.startsWith(`${base}-`));
  if (!family) continue;
  const [speciesId, base] = family;
  const monId = Number(form.pokemon.url.split('/').filter(Boolean).at(-1));
  const mon = pokemon.get(monId);
  if (!mon) continue;
  let types = mon.types.sort((a, b) => a.slot - b.slot).map(row => row.type.name);
  let stats = Object.fromEntries(mon.stats.map(stat => [stat.stat.name, stat.base_stat]));
  // In Gen IV, appliance Rotom forms retained the original typing and base stats.
  // PokéAPI's current form records use the Gen V+ Electric/secondary typing and stats.
  if (speciesId === 479) {
    types = ['electric', 'ghost'];
    stats = source.pokemon[478].stats;
  }
  // Arceus's type is selected by its held Plate; PokeAPI's separate form records
  // link to the base Pokémon, so derive the Gen IV type from the form name.
  if (speciesId === 493 && form.form_name && form.form_name !== 'unknown') types = [form.form_name];
  const abilities = mon.abilities.map(slot => {
    const ref = source.abilities[slot.ability.name];
    return ref ? { name: slot.ability.name, hidden: slot.is_hidden, generation: ref.generation } : null;
  }).filter(Boolean);
  const row = {
    key: form.name, label: form.form_name ? form.form_name.split('-').map(x => x[0].toUpperCase() + x.slice(1)).join(' ') : 'Normal',
    default: [base, `${base}-normal`, `${base}-plant`, `${base}-altered`, `${base}-land`, `${base}-overcast`, `${base}-west`, `${base}-a`].includes(form.name),
    battleOnly: form.is_battle_only, versionGroup: form.version_group.name,
    spriteId: monId, sprite: form.sprites?.front_default || mon.sprites?.front_default || '',
    types, stats, abilities,
    extraMoves: monId === speciesId ? [] : mon.moves.filter(move => !source.pokemon[speciesId - 1].moves.some(baseMove => baseMove.name === move.move.name)).map(move => {
      const details = move.version_group_details.filter(detail => detail.version_group.name === 'heartgold-soulsilver');
      return details.length ? { name: move.move.name, methods: [...new Set(details.map(detail => detail.move_learn_method.name))], level: details.find(detail => detail.move_learn_method.name === 'level-up')?.level_learned_at ?? null } : null;
    }).filter(Boolean)
  };
  (result[speciesId] ||= []).push(row);
}
for (const forms of Object.values(result)) forms.sort((a, b) => Number(b.default) - Number(a.default) || a.label.localeCompare(b.label));
const payload = { source: 'PokéAPI Pokémon forms, filtered to forms present through Gen IV', generationScope: 'Gen I–IV forms; later-generation forms excluded', forms: result };
const json = JSON.stringify(payload);
await fs.writeFile('data/gen4-forms.json', json);
await fs.writeFile('data/gen4-forms.js', `window.GEN4_FORM_REFERENCE = ${json};`);
console.log(`Saved Gen I–IV forms for ${Object.keys(result).length} species (${Object.values(result).reduce((n, rows) => n + rows.length, 0)} form records).`);
