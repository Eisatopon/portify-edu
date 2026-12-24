'use client';
// The page itself is a static file, so the address is read in the browser.
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { booksFromParam, cleanListTitle } from '@/src/lib/shareList';
import SharedListClient from './SharedListClient';

export default function SharedList() {
  const sp = useSearchParams();
  const [allBooks, setAllBooks] = useState(null);
  useEffect(() => {
    import('@/src/data/books.json').then(m => setAllBooks(m.default));
  }, []);

  const title = cleanListTitle(sp.get('t'));
  const books = allBooks ? booksFromParam(sp.get('b'), allBooks) : [];

  return (
    <>
      <h1 data-testid="list-title" style={{ fontSize: 'clamp(24px, 5vw, 34px)', lineHeight: 1.2, margin: '0 0 8px', color: 'var(--text)' }}>
        {title || 'Λίστα βιβλίων'}
      </h1>
      {!allBooks && <p style={{ fontSize: 15, color: 'var(--text-2)' }}>Φόρτωση…</p>}
      {allBooks && books.length > 0 && (
        <>
          <p style={{ fontSize: 15, color: 'var(--text-2)', margin: '0 0 24px' }}>
            Κάποιος μοιράστηκε μαζί σου {books.length === 1 ? 'ένα βιβλίο' : `${books.length} βιβλία`}. Κάθε βιβλίο κατεβαίνει δωρεάν σε PDF.
          </p>
          <SharedListClient books={books} />
        </>
      )}
      {allBooks && books.length === 0 && (
        <div data-testid="list-empty">
          <p style={{ fontSize: 15, color: 'var(--text-2)', margin: '0 0 20px' }}>
            Αυτός ο σύνδεσμος δεν περιέχει βιβλία. Ίσως κόπηκε κατά την αντιγραφή.
          </p>
          <Link href="/" className="btn-reset" style={{ textDecoration: 'none', display: 'inline-block' }}>Δες όλα τα βιβλία</Link>
        </div>
      )}
    </>
  );
}
