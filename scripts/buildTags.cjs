// scripts/buildTags.cjs — tag pages from books + ΨΜΑ, limited to the curated
// topics in scripts/tagTopics.cjs. Writes src/data/tags.json, bookTags.json and
// tagRedirects.json (old one-word tag addresses → the topic that replaced them).
const fs = require('fs');
const path = require('path');
const books = require('../src/data/books.json');
const psma = require('../src/data/psma.json');

function greeklish(s) {
  const map = { α:'a',ά:'a',β:'v',γ:'g',δ:'d',ε:'e',έ:'e',ζ:'z',η:'i',ή:'i',θ:'th',ι:'i',ί:'i',ϊ:'i',ΐ:'i',κ:'k',λ:'l',μ:'m',ν:'n',ξ:'x',ο:'o',ό:'o',π:'p',ρ:'r',σ:'s',ς:'s',τ:'t',υ:'y',ύ:'y',ϋ:'y',ΰ:'y',φ:'f',χ:'ch',ψ:'ps',ω:'o',ώ:'o' };
  return String(s || '').toLowerCase().split('').map(c => map[c] ?? c).join('');
}
const slugify = (s) => greeklish(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const bookSlug = (b) => slugify(`${b.title} ${b.publisher || ''} ${b.grade || ''}`);
function getBitstreamId(url) {
  const m = String(url || '').match(/\/bitstream\/[^/]+\/(\d+)\//) || String(url || '').match(/\/(\d+)\/\d+\//);
  return m ? m[1] : null;
}
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ς/g, 'σ');

const TOPICS = require('./tagTopics.cjs');
const bookKey = (b) => b.key || b.id;
const MAX_BOOKS = 24, MAX_PSMA = 30, MAX_TAGS_PER_BOOK = 8;

// form → topic
const topics = TOPICS.map(([label, ...forms]) => ({ label, slug: slugify(label), forms, books: new Map(), psma: [] }));
const byForm = new Map();
for (const t of topics) {
  for (const f of t.forms) {
    if (f !== norm(f)) throw new Error(`Form "${f}" of "${t.label}" is not normalised (expected "${norm(f)}")`);
    if (byForm.has(f)) throw new Error(`Form "${f}" is listed under both "${byForm.get(f).label}" and "${t.label}"`);
    byForm.set(f, t);
  }
}
if (new Set(topics.map(t => t.slug)).size !== topics.length) throw new Error('Two topics share an address');

// "Εννοιολογικός χάρτης" is a concept map, not a map.
const MAPS = topics.find(t => t.label === 'Χάρτες');
const CONCEPT_MAPS = topics.find(t => t.label === 'Εννοιολογικοί χάρτες');
const topicsIn = (text) => {
  const found = new Set(norm(text).split(/[^a-zα-ω0-9]+/).map(w => byForm.get(w)).filter(Boolean));
  if (found.has(CONCEPT_MAPS)) found.delete(MAPS);
  return found;
};

const bsToBook = {};
for (const b of books) { const bs = getBitstreamId(b.pdfUrl); if (bs) bsToBook[bs] = b; }

for (const b of books) {
  for (const t of topicsIn(`${b.title} ${b.subject}`)) t.books.set(bookKey(b), (t.books.get(bookKey(b)) || 0) + 5);
}
for (const [bs, list] of Object.entries(psma)) {
  const book = bsToBook[bs];
  for (const item of list) {
    if (!item || !item.title || !item.url) continue;
    for (const t of topicsIn(item.title)) {
      if (book) t.books.set(bookKey(book), (t.books.get(bookKey(book)) || 0) + 1);
      t.psma.push({ t: item.title, u: item.url, p: item.page ?? null, bt: book ? book.title : null, k: book ? bookKey(book) : '' });
    }
  }
}

const tags = {};
const bookTags = {};
const kept = [];
for (const t of topics) {
  if (t.books.size + t.psma.length < 3) continue;
  kept.push(t);
  // Books with the most related material first.
  const ranked = [...t.books.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
  // Spread the material across books instead of listing one book's items only.
  const perBook = new Map();
  for (const p of t.psma) { if (!perBook.has(p.k)) perBook.set(p.k, []); perBook.get(p.k).push(p); }
  const spread = [];
  for (let i = 0; spread.length < MAX_PSMA && i < 50; i++) {
    for (const list of perBook.values()) if (list[i] && spread.length < MAX_PSMA) spread.push(list[i]);
  }
  tags[t.slug] = {
    label: t.label,
    books: ranked.slice(0, MAX_BOOKS),
    bookCount: ranked.length,
    psmaCount: t.psma.length,
    psma: spread.map(({ t: title, u, p, bt }) => ({ t: title, u, p, bt })),
  };
}
// Per book: the topics it has the most material on.
const perBookTopics = {};
for (const t of kept) for (const [k, score] of t.books) (perBookTopics[k] || (perBookTopics[k] = [])).push([score, t]);
for (const [k, list] of Object.entries(perBookTopics)) {
  list.sort((a, b) => (b[0] - a[0]) || (a[1].books.size - b[1].books.size));
  bookTags[k] = list.slice(0, MAX_TAGS_PER_BOOK).map(([, t]) => ({ slug: t.slug, label: t.label }));
}
// Old addresses were one word form each (see git history); send them to their topic.
const redirects = {};
for (const t of kept) for (const f of t.forms) { const old = slugify(f); if (old !== t.slug && old.length >= 4) redirects[old] = t.slug; }
for (const t of kept) delete redirects[t.slug];

const out = (name, data) => fs.writeFileSync(path.join(__dirname, '../src/data', name), JSON.stringify(data));
out('tags.json', tags);
out('bookTags.json', bookTags);
out('tagRedirects.json', redirects);
console.log('topics:', kept.length, 'of', topics.length, '| books with tags:', Object.keys(bookTags).length, '| redirects:', Object.keys(redirects).length);
const dropped = topics.filter(t => !kept.includes(t)).map(t => t.label);
if (dropped.length) console.log('no material found for:', dropped.join(', '));
