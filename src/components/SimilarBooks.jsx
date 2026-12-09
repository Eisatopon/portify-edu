'use client';
import Image from 'next/image';
import { coverSrc } from '@/src/lib/cover';
import Link from 'next/link';
import { bookSlug } from '@/src/lib/slug';
import { LEVEL_BADGE } from '@/src/lib/constants';
import { bookKey } from '@/src/lib/bookKey';

export default function SimilarBooks({ currentBook, allBooks, max = 6 }) {
  // ONLY same subject + same level. No subject mixing.
  const pool = allBooks
    .filter(b =>
      bookKey(b) !== bookKey(currentBook) &&
      b.level === currentBook.level &&
      b.subject === currentBook.subject
    )
    .slice(0, max);

  if (!pool.length) return null;

  return (
    <section style={{ marginTop: 32, paddingTop: 24, borderTop: '1px solid var(--border)' }} aria-label="Άλλες εκδόσεις">
      <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text)', marginBottom: 14 }}>
        📚 Άλλες εκδόσεις — {currentBook.subject}
      </h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 12 }}>
        {pool.map(book => {
          const lc = LEVEL_BADGE[book.level];
          return (
            <Link key={bookKey(book)} href={`/book/${bookSlug(book)}`} style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>
              <div style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 10, padding: 8, transition: 'transform 0.15s, box-shadow 0.15s' }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = 'var(--t-shadow-lg)'; }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none'; }}>
                {coverSrc(book)
                  ? (
                    <div style={{ position: 'relative', width: '100%', aspectRatio: '5/7', borderRadius: 6, overflow: 'hidden' }}>
                      <Image src={coverSrc(book)} alt="" fill sizes="(max-width: 560px) 40vw, 140px" style={{ objectFit: 'cover' }} />
                    </div>
                  )
                  : <div style={{ width: '100%', aspectRatio: '5/7', background: 'var(--bg)', borderRadius: 6 }} />}
                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text)', marginTop: 6, overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', minHeight: 28 }}>
                  {book.publisher}
                </div>
                <div style={{ fontSize: 10, color: lc?.text, marginTop: 2 }}>{lc?.label} · {book.gradeLabel}</div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
