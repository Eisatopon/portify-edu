// Greek-aware book search. A query is read as: school class («γ γυμνασίου»),
// volume («τεύχος β») and words. Every part has to match.

function safeStrip(str) {
  if (typeof str !== 'string' || !str) return '';
  try {
    return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ς/g, 'σ');
  } catch {
    return String(str).toLowerCase();
  }
}

// Greek numeral signs, quotes and punctuation become spaces; «Τ.Π.Ε.» becomes «τπε».
function clean(str) {
  return safeStrip(str)
    .replace(/(^|[^α-ωa-z])((?:[α-ω]\.){2,})/g, (_, pre, dotted) => pre + dotted.replace(/\./g, '') + ' ')
    .replace(/[^α-ωa-z0-9]+/g, ' ')
    .trim();
}

const LETTERS = { α: 1, a: 1, β: 2, b: 2, γ: 3, δ: 4, ε: 5, e: 5, στ: 6 };
const LEVEL_WORDS = [
  [/^δημ(ο(τ.*)?)?$/, 'dimotiko'],
  [/^γυμν(α(σ(ι.*)?)?)?$/, 'gymnasio'],
  [/^λυκ(ε.*)?$/, 'lykeio'],
];
const FIRST_GRADE = { dimotiko: 1, gymnasio: 7, lykeio: 10 };
const LEVEL_SIZE = { dimotiko: 6, gymnasio: 3, lykeio: 3 };
const IGNORED = new Set(['η', 'ο', 'το', 'τα', 'οι', 'του', 'τησ', 'των', 'τη', 'την', 'τον', 'στη', 'στην', 'στο', 'για', 'και', 'σε', 'με', 'ταξη', 'ταξησ', 'pdf', 'βιβλιο', 'βιβλια', 'σχολικο', 'σχολικα']);

const levelOf = t => LEVEL_WORDS.find(([rx]) => rx.test(t))?.[1] || null;
const isVolume = t => /^τευχ/.test(t || '');

/** Splits a query into { level, letters, volumes, words }. */
export function parseQuery(query) {
  const tokens = clean(query).split(' ').filter(Boolean);
  const out = { level: null, letters: [], volumes: [], words: [] };
  let volumeWord = false;
  tokens.forEach((t, i) => {
    const level = levelOf(t);
    if (level) { out.level = level; return; }
    if (isVolume(t)) { volumeWord = true; return; }
    if (LETTERS[t]) {
      const next = tokens[i + 1];
      const volume = !levelOf(next || '') && (isVolume(tokens[i - 1]) || isVolume(next));
      (volume ? out.volumes : out.letters).push(LETTERS[t]);
      return;
    }
    out.words.push(t);
  });
  const useful = out.words.filter(w => !IGNORED.has(w));
  if (useful.length || out.level || out.letters.length || out.volumes.length) out.words = useful;
  if (volumeWord && !out.volumes.length) out.words.push('τευχοσ');
  return out;
}

/** True when the query names a class or school level. */
export function namesClass(query) {
  const { level, letters } = parseQuery(query);
  return Boolean(level || letters.length);
}

/** The class a query names, as a grade number (1-12), when it names exactly one. */
export function gradeInQuery(query) {
  const { level, letters } = parseQuery(query);
  if (!level || letters.length !== 1 || letters[0] > LEVEL_SIZE[level]) return null;
  return FIRST_GRADE[level] + letters[0] - 1;
}

// A book can serve more classes than its `grade`: «Θεατρική Αγωγή (Γ΄, Δ΄ Δημοτικού)».
function lettersOf(book) {
  const inTitle = clean(String(book.title || '').match(/\(([^()]*(?:Δημοτικού|Γυμνασίου|Λυκείου)[^()]*)\)/)?.[1]);
  const found = inTitle.split(' ').map(t => LETTERS[t]).filter(Boolean);
  return new Set([...found, Number(book.grade) - FIRST_GRADE[book.level] + 1]);
}

const indexCache = new WeakMap();
function indexOf(book) {
  let x = indexCache.get(book);
  if (!x) {
    const type = clean(book.type);
    x = {
      sub: clean(book.subject),
      t: clean(book.title),
      type,
      p: clean(book.publisher),
      letters: lettersOf(book),
      volume: LETTERS[type.match(/τευχοσ (\S+)/)?.[1]] || null,
    };
    indexCache.set(book, x);
  }
  return x;
}

// One or two letters only count at the start of a word.
const has = (text, w) => (w.length < 3 ? (' ' + text).includes(' ' + w) : text.includes(w));

function wordScore(x, w) {
  let s = 0;
  if (x.sub === w) s += 100;
  if (x.sub.startsWith(w)) s += 50;
  if (has(x.sub, w)) s += 30;
  if (has(x.type, w)) s += 20;
  if (has(x.t, w)) s += 15;
  if (has(x.p, w)) s += 5;
  return s;
}

// «μαθηματικών», «φυσικής»: without the ending they find «μαθηματικά», «φυσική».
const stem = w => w.replace(/^(.{4,}?)(ουσ|ων|ασ|ησ|οσ|ου|εσ|οι|εισ|εωσ|[αηοιε])$/, '$1');

export function filterBooks(books, filters) {
  if (!Array.isArray(books)) return [];
  const { level, grade, subject, query, publisher } = filters || {};

  const pool = books.filter(b => b
    && (!level || b.level === level)
    && (!grade || Number(b.grade) === Number(grade))
    && (!subject || b.subject === subject)
    && (!publisher || b.publisher === publisher));
  if (!query || !clean(query)) return pool;

  const q = parseQuery(query);
  // A word no book has is tried without its ending, and is dropped if the other
  // words are enough («μαθηματικά γ γυμνασίου λύσεις»).
  const known = w => books.some(b => b && wordScore(indexOf(b), w) > 0);
  const words = q.words.map(w => (known(w) ? w : known(stem(w)) ? stem(w) : null));
  const usable = words.filter(Boolean);
  if (words.length && !usable.length) return [];
  const phrase = usable.join(' ');

  const out = [];
  for (const b of pool) {
    const x = indexOf(b);
    if (q.level && b.level !== q.level) continue;
    if (q.letters.length && !q.letters.some(l => x.letters.has(l))) continue;
    if (q.volumes.length && !q.volumes.includes(x.volume)) continue;
    let s = phrase && x.sub === phrase ? 200 : 0;
    let all = true;
    for (const w of usable) {
      const ws = wordScore(x, w);
      if (!ws) { all = false; break; }
      s += ws;
    }
    if (all) out.push({ b, s });
  }
  return out.sort((a, b) => b.s - a.s).map(x => x.b);
}

export { safeStrip as normalizeGreek };
