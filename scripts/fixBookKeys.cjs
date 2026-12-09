// Gives every book a unique key for favourites, ratings, comments and history.
//
// Several books share the same `id` (different editions or volumes of one
// subject and grade). The `id` cannot simply be changed: page addresses are
// derived from it, and existing ratings are stored under it. So the first book
// of each group keeps the plain id (and with it the existing data), and every
// other book of the group gets `key` = id + "~" + its repository file number.
// Two books whose page address was identical get an explicit `slug`, so that
// both can be opened.
//
// Safe to run again: node scripts/fixBookKeys.cjs
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'src', 'data', 'books.json');
const books = JSON.parse(fs.readFileSync(file, 'utf8'));

const GREEK_MAP = {
  'α':'a','ά':'a','β':'v','γ':'g','δ':'d','ε':'e','έ':'e','ζ':'z','η':'i','ή':'i',
  'θ':'th','ι':'i','ί':'i','ϊ':'i','ΐ':'i','κ':'k','λ':'l','μ':'m','ν':'n','ξ':'x',
  'ο':'o','ό':'o','π':'p','ρ':'r','σ':'s','ς':'s','τ':'t','υ':'y','ύ':'y','ϋ':'y',
  'ΰ':'y','φ':'f','χ':'ch','ψ':'ps','ω':'o','ώ':'o',
};
function defaultSlug(book) {
  const base = `${book.subject}-${book.gradeLabel}-${book.publisher}-${book.id?.slice(-4) || ''}`;
  return base.toLowerCase().split('').map(ch => GREEK_MAP[ch] ?? ch).join('')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
}
function fileNumber(book) {
  const m = /\/bitstream\/[^/]+\/(\d+)\//.exec(book.pdfUrl || '');
  if (!m) throw new Error(`No repository file number in ${book.pdfUrl}`);
  return m[1];
}

const seenIds = new Set();
const seenSlugs = new Set();
let keys = 0, slugs = 0;
for (const book of books) {
  delete book.key;
  delete book.slug;
  if (seenIds.has(book.id)) { book.key = `${book.id}~${fileNumber(book)}`; keys++; }
  seenIds.add(book.id);

  const slug = defaultSlug(book);
  if (seenSlugs.has(slug)) {
    book.slug = `${slug.slice(0, 80 - 1 - fileNumber(book).length)}-${fileNumber(book)}`;
    slugs++;
  }
  seenSlugs.add(book.slug || slug);
}

const allKeys = new Set(books.map(b => b.key || b.id));
const allSlugs = new Set(books.map(b => b.slug || defaultSlug(b)));
if (allKeys.size !== books.length) throw new Error('Keys are still not unique');
if (allSlugs.size !== books.length) throw new Error('Page addresses are still not unique');

fs.writeFileSync(file, JSON.stringify(books, null, 2) + (fs.readFileSync(file, 'utf8').endsWith('\n') ? '\n' : ''));
console.log(`${books.length} books: ${keys} got their own key, ${slugs} got their own page address`);
