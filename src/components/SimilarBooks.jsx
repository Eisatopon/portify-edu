'use client';
import Image from 'next/image';
import { coverSrc } from '@/src/lib/cover';
import Link from 'next/link';
import { bookSlug } from '@/src/lib/slug';
import { isStudentBook } from '@/src/lib/bookType';
import { bookKey } from '@/src/lib/bookKey';

const H2 = { fontSize: 18, fontWeight: 700, color: 'var(--text)', marginBottom: 6 };
const SUB = { fontSize: 13, color: 'var(--text-2)', marginBottom: 14 };
const GRID = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 12 };
const CARD = { background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 10, padding: 8, height: '100%' };

function Cover({ book }) {
  const src = coverSrc(book);
  if (!src) return <div style={{ width: '100%', aspectRatio: '5/7', background: 'var(--bg)', borderRadius: 6 }} />;
  return (
    <div style={{ position: 'relative', width: '100%', aspectRatio: '5/7', borderRadius: 6, overflow: 'hidden' }}>
      <Image src={src} alt="" fill sizes="(max-width: 560px) 40vw, 140px" style={{ objectFit: 'cover' }} />
    </div>
  );
}

function plural(n, one, many) {
  return `${n} ${n === 1 ? one : many}`;
}

// One entry per publisher for the same subject and grade: its main book,
// how many books the publisher offers and how much digital material they carry.
function editionsOf(currentBook, allBooks) {
  const byPublisher = new Map();
  for (const b of allBooks) {
    if (b.subject !== currentBook.subject || b.grade !== currentBook.grade || b.level !== currentBook.level) continue;
    if (!byPublisher.has(b.publisher)) byPublisher.set(b.publisher, []);
    byPublisher.get(b.publisher).push(b);
  }
  return [...byPublisher.entries()].map(([publisher, books]) => ({
    publisher,
    main: books.find(b => isStudentBook(b.type)) || books[0],
    count: books.length,
    psma: books.reduce((s, b) => s + (b.psmaCount || 0), 0),
    current: publisher === currentBook.publisher,
  })).sort((a, b) => (b.current - a.current) || a.publisher.localeCompare(b.publisher, 'el'));
}

export default function SimilarBooks({ currentBook, allBooks, max = 6 }) {
  const editions = editionsOf(currentBook, allBooks);
  const otherGrades = allBooks
    .filter(b => b.subject === currentBook.subject && b.level === currentBook.level && b.grade !== currentBook.grade && isStudentBook(b.type))
    .sort((a, b) => (a.grade - b.grade) || a.publisher.localeCompare(b.publisher, 'el'))
    .slice(0, max);

  if (editions.length < 2 && !otherGrades.length) return null;

  return (
    <>
      {editions.length > 1 && (
        <section data-testid="editions" style={{ marginTop: 32, paddingTop: 24, borderTop: '1px solid var(--border)' }} aria-label="Σύγκριση εκδόσεων">
          <h2 style={H2}>📚 Σύγκρινε τις εκδόσεις — {currentBook.subject}, {currentBook.gradeLabel}</h2>
          <p style={SUB}>{plural(editions.length, 'εκδότης', 'εκδότες')} έχουν βιβλίο για αυτό το μάθημα και την τάξη.</p>
          <div style={GRID}>
            {editions.map(e => {
              const body = (
                <div style={{ ...CARD, borderColor: e.current ? 'var(--blue)' : 'var(--border)' }}>
                  <Cover book={e.main} />
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text)', marginTop: 6 }}>{e.publisher}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-2)', marginTop: 2 }}>
                    {plural(e.count, 'βιβλίο', 'βιβλία')}
                    {e.psma > 0 ? ` · ${plural(e.psma, 'ψηφιακό αντικείμενο', 'ψηφιακά αντικείμενα')}` : ''}
                  </div>
                  {e.current && <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--blue)', marginTop: 4 }}>Αυτή βλέπεις τώρα</div>}
                </div>
              );
              return e.current
                ? <div key={e.publisher} data-testid="edition-current">{body}</div>
                : (
                  <Link key={e.publisher} data-testid="edition-other" href={`/book/${bookSlug(e.main)}`} style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>
                    {body}
                  </Link>
                );
            })}
          </div>
        </section>
      )}

      {otherGrades.length > 0 && (
        <section data-testid="other-grades" style={{ marginTop: 32, paddingTop: 24, borderTop: '1px solid var(--border)' }} aria-label="Το ίδιο μάθημα σε άλλες τάξεις">
          <h2 style={{ ...H2, marginBottom: 14 }}>🎓 {currentBook.subject} σε άλλες τάξεις</h2>
          <div style={GRID}>
            {otherGrades.map(book => (
              <Link key={bookKey(book)} href={`/book/${bookSlug(book)}`} style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>
                <div style={CARD}>
                  <Cover book={book} />
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text)', marginTop: 6 }}>{book.gradeLabel}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-2)', marginTop: 2 }}>{book.publisher}</div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
