'use client';
import { useEffect, useState } from 'react';
import BookCard from '@/src/components/BookCard';
import { bookKey } from '@/src/lib/bookKey';

const FAVS_KEY = 'portify_favs_v2';

function readFavs() {
  try { return JSON.parse(localStorage.getItem(FAVS_KEY) || '[]'); } catch { return []; }
}
function writeFavs(next) {
  try { localStorage.setItem(FAVS_KEY, JSON.stringify(next)); } catch {}
}

export default function SharedListClient({ books }) {
  const [favs, setFavs] = useState([]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- favourites live in the browser only
  useEffect(() => { setFavs(readFavs()); }, []);

  const keys = books.map(bookKey);
  const missing = keys.filter(k => !favs.includes(k));

  function toggle(key) {
    const next = favs.includes(key) ? favs.filter(k => k !== key) : [...favs, key];
    setFavs(next); writeFavs(next);
  }
  function saveAll() {
    const next = [...favs, ...missing];
    setFavs(next); writeFavs(next);
  }

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', margin: '0 0 20px' }}>
        <button className="btn-reset" data-testid="list-save-all" onClick={saveAll} disabled={missing.length === 0}
          style={missing.length === 0 ? { opacity: 0.6, cursor: 'default' } : undefined}>
          {missing.length === 0 ? '❤️ Είναι όλα στα αγαπημένα σου' : '❤️ Αποθήκευσε όλα στα αγαπημένα μου'}
        </button>
        <span style={{ fontSize: 13, color: 'var(--text-3)' }}>Τα αγαπημένα μένουν σε αυτή τη συσκευή.</span>
      </div>
      <div className="books-grid" data-testid="list-books">
        {books.map(book => (
          <BookCard key={bookKey(book)} book={book} isFav={favs.includes(bookKey(book))} onToggleFav={() => toggle(bookKey(book))} />
        ))}
      </div>
    </>
  );
}
