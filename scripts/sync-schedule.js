#!/usr/bin/env node
/**
 * Syncs live data from the official Project Empire site into the bundled data files.
 * Runs server-side (GitHub Actions / locally) — no CORS restrictions there.
 * Commits and pushes only when something actually changed.
 *
 * Usage: node scripts/sync-schedule.js [--no-push]
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const push = !process.argv.includes('--no-push');

function fetch(url) {
  return new Promise((resolve, reject) => {
    const mod = url.startsWith('https:') ? require('https') : require('http');
    const req = mod.get(url, { headers: { 'User-Agent': 'primal-order-clan-sync/1.0' }, timeout: 20000 }, res => {
      if (res.statusCode !== 200) return reject(new Error(`HTTP ${res.statusCode} for ${url}`));
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => resolve(body));
    });
    req.on('timeout', () => { req.destroy(); reject(new Error('timeout ' + url)); });
    req.on('error', reject);
  });
}

const KLABEL = { boss:'Route Boss', dexp:'Διπλό EXP', bug:'Διαγωνισμός Εντόμων', fish:'Διαγωνισμός Ψαρέματος', lms:'Last Man Standing', kop:'Ο Βασιλιάς του Plateau', rare:'Πιάσε τα Starters!', tour:'Τουρνουά PvP', ctf:'Capture the Flag (Σημαία)', duo:'Τουρνουά 2v2' };

async function main() {
  const daily = JSON.parse(await fetch('https://empiretrainers.com/wiki/data/daily.json'));
  const tx = daily.tx || {};
  const t = i => (tx[String(i)] || {}).el || '?';
  const days = (daily.base || []).map(day => ({
    dow: day.dow,
    ev: (day.ev || []).map(ev => ({ k: ev.k, label: KLABEL[ev.k] || ev.k, s: ev.s, e: ev.e || '', name: t(ev.n), where: t(ev.w), reg: ev.reg || '' }))
  }));
  const schedule = { tz: 'Ελλάδα', ref: daily.ref || null, note: (daily.note || {}).el || '', days };
  const scheduleJs = 'window.EVENT_SCHEDULE = ' + JSON.stringify(schedule) + ';\n';

  // updates archive: keep existing metadata, refresh versions list when the API responds
  const archivePath = path.join(root, 'data', 'empire-trainers-updates.json');
  const jsPath = path.join(root, 'assets', 'js', 'empire-updates-data.js');
  let archive = null;
  try { archive = JSON.parse(fs.readFileSync(archivePath, 'utf8')); } catch {}
  try {
    const updates = JSON.parse(await fetch('https://empiretrainers.com/api/updates'));
    if (archive && Array.isArray(updates.list)) {
      archive.retrieved = new Date().toISOString().slice(0, 10);
      archive.latest = updates.latest;
      archive.versions = updates.list;
    }
  } catch (e) { console.error('updates fetch failed (keeping archive):', e.message); }

  const changes = [];
  const schedPath = path.join(root, 'data', 'event-schedule.js');
  if (fs.readFileSync(schedPath, 'utf8') !== scheduleJs) { fs.writeFileSync(schedPath, scheduleJs); changes.push('event-schedule.js'); }
  if (archive) {
    const jsonOut = JSON.stringify(archive);
    if (fs.readFileSync(archivePath, 'utf8') !== jsonOut) {
      fs.writeFileSync(archivePath, jsonOut);
      fs.writeFileSync(jsPath, 'window.EMPIRE_TRAINERS_UPDATES = ' + jsonOut + ';\n');
      changes.push('updates archive → ' + archive.latest);
    }
  }
  console.log(changes.length ? 'Changed: ' + changes.join(', ') : 'No changes — data identical.');

  if (push && changes.length) {
    const { execSync } = require('child_process');
    execSync('git add data/event-schedule.js data/empire-trainers-updates.json assets/js/empire-updates-data.js', { cwd: root, stdio: 'inherit' });
    execSync('git -c user.name=github-actions -c user.email=actions@github.com commit -m "chore(sync): auto-refresh schedule + updates (' + archive?.latest + ')" || echo nothing-to-commit', { cwd: root, stdio: 'inherit' });
    execSync('git push origin main', { cwd: root, stdio: 'inherit' });
    console.log('Pushed — GitHub Pages will redeploy.');
  }
}

main().catch(e => { console.error('SYNC FAILED:', e.message); process.exit(1); });
