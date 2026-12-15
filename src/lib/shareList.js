// A shared book list is just its address: /lista?b=35302-37230&t=Τίτλος.
// Each number is a book's file number in the source repository (unique per
// book), so a list needs no account and nothing stored on a server.
import { getBitstreamId } from '@/src/lib/bitstream';

export const MAX_LIST_BOOKS = 60;
export const MAX_LIST_TITLE = 60;

/** Address of the list page for these books (and an optional title). */
export function listPath(books, title = '') {
  const ids = books.map(b => getBitstreamId(b.pdfUrl)).filter(Boolean).slice(0, MAX_LIST_BOOKS);
  const params = new URLSearchParams({ b: ids.join('-') });
  const t = cleanListTitle(title);
  if (t) params.set('t', t);
  return `/lista?${params}`;
}

/** Books named by the `b` parameter, in order, ignoring anything unknown. */
export function booksFromParam(param, allBooks) {
  const byId = new Map(allBooks.map(b => [getBitstreamId(b.pdfUrl), b]));
  const seen = new Set();
  const out = [];
  for (const id of String(param || '').split('-')) {
    if (!/^\d{1,8}$/.test(id) || seen.has(id) || !byId.has(id)) continue;
    seen.add(id);
    out.push(byId.get(id));
    if (out.length >= MAX_LIST_BOOKS) break;
  }
  return out;
}

/** A list title is shown as plain text; keep it short and on one line. */
export function cleanListTitle(title) {
  return String(title || '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX_LIST_TITLE);
}
