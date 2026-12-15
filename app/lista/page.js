import Link from 'next/link';
import allBooks from '@/src/data/books.json';
import GuideTopBar from '@/src/components/GuideTopBar';
import { booksFromParam, cleanListTitle } from '@/src/lib/shareList';
import SharedListClient from './SharedListClient';

// Lists are made by visitors and live only in their address, so they are not
// for search engines.
export const metadata = {
  title: 'Λίστα βιβλίων | Portify',
  description: 'Μια λίστα σχολικών βιβλίων που μοιράστηκε κάποιος μαζί σου στο Portify.',
  robots: { index: false, follow: true },
};

export default async function ListPage({ searchParams }) {
  const sp = await searchParams;
  const one = v => (Array.isArray(v) ? v[0] : v);
  const books = booksFromParam(one(sp?.b), allBooks);
  const title = cleanListTitle(one(sp?.t));

  return (
    <>
      <GuideTopBar />
      <main style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 20px 80px' }}>
        <h1 data-testid="list-title" style={{ fontSize: 'clamp(24px, 5vw, 34px)', lineHeight: 1.2, margin: '0 0 8px', color: 'var(--text)' }}>
          {title || 'Λίστα βιβλίων'}
        </h1>
        {books.length > 0 ? (
          <>
            <p style={{ fontSize: 15, color: 'var(--text-2)', margin: '0 0 24px' }}>
              Κάποιος μοιράστηκε μαζί σου {books.length === 1 ? 'ένα βιβλίο' : `${books.length} βιβλία`}. Κάθε βιβλίο κατεβαίνει δωρεάν σε PDF.
            </p>
            <SharedListClient books={books} />
          </>
        ) : (
          <div data-testid="list-empty">
            <p style={{ fontSize: 15, color: 'var(--text-2)', margin: '0 0 20px' }}>
              Αυτός ο σύνδεσμος δεν περιέχει βιβλία. Ίσως κόπηκε κατά την αντιγραφή.
            </p>
            <Link href="/" className="btn-reset" style={{ textDecoration: 'none', display: 'inline-block' }}>Δες όλα τα βιβλία</Link>
          </div>
        )}
      </main>
    </>
  );
}
