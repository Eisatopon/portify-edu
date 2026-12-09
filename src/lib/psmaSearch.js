// src/lib/psmaSearch.js — client-side search inside the titles of the Digital
// Learning Objects (ΨΜΑ). The index (public/psma-index.json, ~320KB gzipped) is
// fetched once, on the first search, and kept in memory.
import { getBitstreamId } from '@/src/lib/bitstream';

let indexPromise = null;

function norm(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/ς/g, 'σ');
}

function loadIndex() {
  if (!indexPromise) {
    indexPromise = fetch('/psma-index.json')
      .then(r => { if (!r.ok) throw new Error('index ' + r.status); return r.json(); })
      .then(raw => raw.map(([bsid, rows]) => ({
        bsid,
        rows: rows.map(([page, title]) => ({ page, title, n: norm(title) })),
      })))
      .catch(err => { indexPromise = null; throw err; });
  }
  return indexPromise;
}

/** Words of the query that are worth matching (2+ characters). */
export function queryWords(query) {
  return norm(query).split(/[^a-zα-ω0-9]+/).filter(w => w.length >= 2);
}

/**
 * Books whose learning objects match every word of the query.
 * Returns [{ book, total, hits: [{ page, title }] }], best first.
 */
export async function searchPsma(query, books, { level = null, maxBooks = 12, maxHits = 3 } = {}) {
  const words = queryWords(query);
  if (!words.length || words.join('').length < 3) return [];
  const index = await loadIndex();

  const byBsid = new Map();
  for (const b of books || []) {
    if (level && b.level !== level) continue;
    const id = getBitstreamId(b.pdfUrl);
    if (id) byBsid.set(id, b);
  }

  const out = [];
  for (const entry of index) {
    const book = byBsid.get(entry.bsid);
    if (!book) continue;
    const hits = entry.rows.filter(r => words.every(w => r.n.includes(w)));
    if (hits.length) {
      out.push({ book, total: hits.length, hits: hits.slice(0, maxHits).map(h => ({ page: h.page, title: h.title })) });
    }
  }
  out.sort((a, b) => b.total - a.total);
  return out.slice(0, maxBooks);
}
