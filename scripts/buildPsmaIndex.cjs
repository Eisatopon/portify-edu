// scripts/buildPsmaIndex.cjs — builds public/psma-index.json, the compact index
// the home-page search uses to look inside the Digital Learning Objects (ΨΜΑ).
// Shape: [[bitstreamId, [[page, title], ...]], ...]  (no URLs: results link to
// the book page, which already lists the objects with their links).
// Run from the repo root after src/data/psma.json changes:
//   node scripts/buildPsmaIndex.cjs
const fs = require('fs');
const path = require('path');

const src = path.join(__dirname, '..', 'src', 'data', 'psma.json');
const out = path.join(__dirname, '..', 'public', 'psma-index.json');

const data = JSON.parse(fs.readFileSync(src, 'utf8'));
const index = [];
let count = 0;
for (const [bitstreamId, items] of Object.entries(data)) {
  const seen = new Set();
  const rows = [];
  for (const it of items || []) {
    const title = typeof it.title === 'string' ? it.title.trim() : '';
    if (!title) continue;
    const page = Number.isFinite(it.page) ? it.page : 0;
    const key = `${page}|${title}`;
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push([page, title]);
  }
  if (rows.length) { index.push([bitstreamId, rows]); count += rows.length; }
}
fs.writeFileSync(out, JSON.stringify(index));
console.log(`${count} objects in ${index.length} books → ${path.relative(process.cwd(), out)}`);
