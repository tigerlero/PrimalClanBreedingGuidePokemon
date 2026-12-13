import fs from 'node:fs/promises';

const file = 'data/pokemon-reference-gen1-4.json';
const data = JSON.parse(await fs.readFile(file, 'utf8'));
const separator = '[[[MOVEDESC]]]';
const queue = [];

for (const [name, ability] of Object.entries(data.abilities)) {
  if (!ability.grDetailed && ability.effect) queue.push({ kind: 'ability', name, text: ability.effect });
}
for (const [name, move] of Object.entries(data.moves)) {
  if (!move.grShort || !move.grEffect) {
    queue.push({ kind: 'move', name, text: `${move.short || ''}\n${separator}\n${move.effect || move.short || ''}` });
  }
}

let completed = 0;
let failed = 0;
let cursor = 0;
async function worker() {
  while (true) {
    const index = cursor++;
    if (index >= queue.length) return;
    const item = queue[index];
    let translated = '';
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=el&dt=t&q=${encodeURIComponent(item.text)}`;
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const body = await response.json();
        translated = (body[0] || []).map(segment => segment[0] || '').join('').trim();
        if (!translated) throw new Error('Empty translation');
        break;
      } catch (error) {
        if (attempt === 3) {
          failed++;
          console.warn(`Skipped ${item.kind} ${item.name}: ${error.message}`);
        } else {
          await new Promise(resolve => setTimeout(resolve, 600 * (attempt + 1)));
        }
      }
    }
    if (!translated) continue;
    if (item.kind === 'ability') {
      data.abilities[item.name].grDetailed = translated;
    } else {
      const parts = translated.split(separator);
      data.moves[item.name].grShort = (parts[0] || '').trim();
      data.moves[item.name].grEffect = (parts[1] || parts[0] || '').trim();
    }
    completed++;
    if (completed % 50 === 0) {
      data.translation = {
        ...data.translation,
        source: 'Google Translate machine translation (English → Greek)',
        progress: `${completed}/${queue.length}`,
        note: 'Greek ability and move descriptions are bundled offline; original English text is retained alongside them.'
      };
      const json = JSON.stringify(data);
      await fs.writeFile(file, json);
      await fs.writeFile('data/pokemon-reference-gen1-4.js', `window.POKEMON_REFERENCE = ${json};`);
      console.log(`Translated ${completed}/${queue.length}; ${failed} failed.`);
    }
    await new Promise(resolve => setTimeout(resolve, 120));
  }
}

await Promise.all(Array.from({ length: 5 }, worker));
data.translation = {
  source: 'Google Translate machine translation (English → Greek)',
  abilityGreekSummaries: Object.values(data.abilities).filter(ability => ability.gr).length,
  abilityFullGreekTranslations: Object.values(data.abilities).filter(ability => ability.grDetailed).length,
  moveGreekShortTranslations: Object.values(data.moves).filter(move => move.grShort).length,
  moveGreekFullTranslations: Object.values(data.moves).filter(move => move.grEffect).length,
  failedTranslations: failed,
  note: 'Greek ability and move descriptions are bundled offline; original English text is retained alongside them.'
};
const json = JSON.stringify(data);
await fs.writeFile(file, json);
await fs.writeFile('data/pokemon-reference-gen1-4.js', `window.POKEMON_REFERENCE = ${json};`);
console.log(JSON.stringify(data.translation));
