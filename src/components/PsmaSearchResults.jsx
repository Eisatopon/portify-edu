'use client';
// src/components/PsmaSearchResults.jsx — "found inside the digital material":
// books whose Digital Learning Objects (ΨΜΑ) match the search, so a topic such
// as «φωτοσύνθεση» finds something even when no book title contains it.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { bookSlug } from '@/src/lib/slug';
import { searchPsma, queryWords } from '@/src/lib/psmaSearch';

export default function PsmaSearchResults({ query, books, level = null }) {
  const [state, setState] = useState({ status: 'idle', results: [] });

  useEffect(() => {
    if (queryWords(query).join('').length < 3) { setState({ status: 'idle', results: [] }); return; }
    let cancelled = false;
    setState(s => ({ status: 'loading', results: s.results }));
    searchPsma(query, books, { level })
      .then(results => { if (!cancelled) setState({ status: 'done', results }); })
      .catch(() => { if (!cancelled) setState({ status: 'error', results: [] }); });
    return () => { cancelled = true; };
  }, [query, books, level]);

  if (state.status === 'idle' || state.status === 'error') return null;
  if (state.status === 'loading' && !state.results.length) {
    return <p data-testid="psma-search-loading" style={{ fontSize: 13, color: 'var(--text-3)', margin: '0 0 18px' }}>Αναζήτηση και στο ψηφιακό υλικό…</p>;
  }
  if (!state.results.length) return null;

  return (
    <section data-testid="psma-search-results" aria-label="Αποτελέσματα στο ψηφιακό υλικό" style={{ margin: '0 0 26px' }}>
      <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)', margin: '0 0 4px' }}>
        🔎 Βρέθηκε στο ψηφιακό υλικό των βιβλίων
      </h2>
      <p style={{ fontSize: 13, color: 'var(--text-2)', margin: '0 0 12px' }}>
        Ψηφιακά Μαθησιακά Αντικείμενα (βίντεο, ασκήσεις, διαδραστικά) που ταιριάζουν με «{query}».
      </p>
      <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
        {state.results.map(({ book, total, hits }, i) => (
          // book.id is not unique across editions, so the position is part of the key
          <li key={`${book.id}-${i}`}>
            <Link href={`/book/${bookSlug(book)}`} data-testid="psma-search-book"
              style={{ display: 'block', height: '100%', padding: 12, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--white)', textDecoration: 'none' }}>
              <span style={{ display: 'block', fontSize: 14, fontWeight: 700, color: 'var(--text)', lineHeight: 1.3 }}>{book.title}</span>
              <span style={{ display: 'block', fontSize: 12, color: 'var(--text-3)', margin: '2px 0 8px' }}>
                {book.publisher}{book.type ? ` · ${book.type}` : ''}
              </span>
              {hits.map((h, i) => (
                <span key={i} style={{ display: 'block', fontSize: 13, color: 'var(--text-2)', lineHeight: 1.45 }}>
                  • {h.title}{h.page ? <span style={{ color: 'var(--text-3)' }}> (σελ. {h.page})</span> : null}
                </span>
              ))}
              {total > hits.length && (
                <span style={{ display: 'block', fontSize: 12, color: 'var(--blue)', fontWeight: 600, marginTop: 6 }}>
                  και {total - hits.length} ακόμα →
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
