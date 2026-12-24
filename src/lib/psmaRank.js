// src/lib/psmaRank.js — lightweight Greek keyword retrieval over ΨΜΑ titles (no embeddings).
const STOP = new Set([
  'και','της','του','των','στο','στη','στον','στην','στις','στους','για','με','να','το','η','ο','οι','τα',
  'ενα','μια','ενας','πως','τι','ποιο','ποια','ποιος','ειναι','σε','απο','ως','πιο','που','αυτο','αυτη','αυτα',
  'ολα','ολο','ολη','καθε','μου','σου','της','τον','την','θα','δεν','κ','αν','η','ή','δυο',
].map((w) => w.replace(/ς/g, 'σ'))); // tokens are normalised the same way

export function normalizeGreek(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // strip accents
    .replace(/ς/g, 'σ');
}

export function tokenize(s) {
  return normalizeGreek(s)
    .split(/[^a-zα-ω0-9]+/)
    .filter((t) => t.length >= 3 && !STOP.has(t));
}

// Words students use to ask, which say nothing about the topic.
const ASKING = new Set([
  'λεει','λενε','δωσε','δωσ','πεσ','πειτε','εξηγησε','εξηγησεισ','εξηγηση','παραδειγμα','παραδειγματα','ασκηση','ασκησεισ','ασκησησ',
  'λυσε','λυσεισ','λυση','λυνω','λυνεται','βοηθησε','βοηθεια','βοηθησεισ','μπορεισ','θελω','ξερω','καταλαβαινω','κανω','κανουμε','βρω','βρισκω',
  'σελιδα','σελιδασ','βιβλιο','βιβλιου','κεφαλαιο','κεφαλαιου','ενοτητα','ενοτητασ','μαθημα','μαθηματοσ','περιληψη','θεωρημα','ορισμοσ','σημαινει',
  'απλα','απλο','ακομη','ενασ','οταν','γιατι','ποτε','εχει','εχω','ειμαι','υπαρχει','υπαρχουν','συντομα','μαθητη','μαθητεσ','δραστηριοτητα','ερωτησεισ',
]);

// Greek words change ending (τρίγωνο, τριγώνου, τρίγωνα), so two words are the
// same when they share all but the last few letters.
function sameWord(a, b) {
  if (a === b) return true;
  const short = Math.min(a.length, b.length);
  if (short < 4 || Math.abs(a.length - b.length) > 3) return false;
  const need = short === 4 ? 3 : Math.max(4, short - 2);
  return a.slice(0, need) === b.slice(0, need);
}

// The ΨΜΑ items whose title shares a topic word with the question, best first.
// Nothing in common → empty list: unrelated material is worse than none.
export function rankPsma(list, question, limit = 8) {
  if (!Array.isArray(list) || list.length === 0) return [];
  const words = [...new Set(tokenize(question))].filter((t) => !ASKING.has(t));
  if (!words.length) return [];
  return list
    .map((item) => {
      const title = tokenize(item.title);
      return { item, score: words.filter((w) => title.some((t) => sameWord(w, t))).length };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.item);
}
