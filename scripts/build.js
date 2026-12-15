#!/usr/bin/env node
/**
 * Single-source build: generates the six twin pages from templates/page.template.html.
 *
 * The six pages (index, breeding-lab, guide, pokedex, mmo-tools, 404) share one
 * <body> — CSS `data-page` shows only the sections each page needs. Only the
 * <title>, og tags, meta description, body[data-page] and extra <script> tags
 * differ. Edit templates/page.template.html, then run:  node scripts/build.js
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const template = fs.readFileSync(path.join(root, 'templates', 'page.template.html'), 'utf8');
const pages = JSON.parse(fs.readFileSync(path.join(root, 'templates', 'pages.json'), 'utf8'));

// Guard: placeholders must exist in template
for (const ph of ['{{TITLE}}', '{{DESC}}', '{{PAGE}}', '{{EXTRA_SCRIPTS}}']) {
  if (!template.includes(ph)) throw new Error(`Template is missing placeholder ${ph}`);
}

let failed = false;
for (const cfg of pages) {
  const extra = (cfg.scripts || []).map(src => {
    const exists = fs.existsSync(path.join(root, src));
    if (!exists) { console.error(`  ✗ ${cfg.file}: script not found on disk: ${src}`); failed = true; }
    return `<script src="${src}" defer></script>\n`;
  }).join('');

  let html = template
    .replaceAll('{{TITLE}}', cfg.title)
    .replaceAll('{{DESC}}', cfg.desc)
    .replaceAll('{{PAGE}}', cfg.page)
    .replace('{{EXTRA_SCRIPTS}}', extra); // replace-last: extra may itself contain '{{'… no, but keep order deterministic

  if (html.includes('{{')) { console.error(`  ✗ ${cfg.file}: unresolved placeholder left`); failed = true; }

  fs.writeFileSync(path.join(root, cfg.file), html, 'utf8');
  const okChecks = [
    [`<title>${cfg.title}</title>`, 'title'],
    [`data-page="${cfg.page}"`, 'body page'],
    ['assets/js/app.js', 'app.js'],
    ['serviceWorker', 'sw registration']
  ].every(([needle]) => html.includes(needle));
  console.log(`  ${okChecks && !failed ? '✓' : '?'} ${cfg.file} → data-page=${cfg.page}, ${cfg.scripts?.length || 0} extra script(s)`);
}

if (failed) { console.error('BUILD FAILED'); process.exit(1); }
console.log(`Built ${pages.length} pages from single template.`);
