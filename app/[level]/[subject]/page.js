// app/[level]/[subject]/page.js — per-subject SEO landing pages, e.g. /lykeio/mathimatika
import Link from 'next/link';
import BookRow from '@/src/components/BookRow';
import SiteHeader from '@/src/components/SiteHeader';
import { notFound } from 'next/navigation';
import allBooks from '@/src/data/books.json';
import { GRADE_LABELS } from '@/src/lib/constants';
import { bookSlug, subjectSlug } from '@/src/lib/slug';
import FaqSection from '@/src/components/FaqSection';
import { bookKey } from '@/src/lib/bookKey';

const SITE_URL = 'https://www.portify.gr';

const LEVELS = {
  dimotiko: { label: 'Δημοτικό', genitive: 'Δημοτικού', grades: [1, 2, 3, 4, 5, 6], accent: 'var(--green)' },
  gymnasio: { label: 'Γυμνάσιο', genitive: 'Γυμνασίου', grades: [7, 8, 9], accent: 'var(--amber)' },
  lykeio: { label: 'Λύκειο', genitive: 'Α΄ Λυκείου', grades: [10, 11, 12], accent: '#7c3aed' },
};

// Resolve a subject slug back to its books within a level
function booksForSubject(level, slug) {
  return allBooks.filter((b) => b.level === level && subjectSlug(b.subject) === slug);
}

export function generateStaticParams() {
  const params = [];
  for (const level of Object.keys(LEVELS)) {
    const seen = new Set();
    for (const b of allBooks) {
      if (b.level !== level) continue;
      const s = subjectSlug(b.subject);
      if (!s || seen.has(s)) continue;
      seen.add(s);
      params.push({ level, subject: s });
    }
  }
  return params;
}

export async function generateMetadata({ params }) {
  const { level, subject } = await params;
  const cfg = LEVELS[level];
  if (!cfg) return { title: 'Δεν βρέθηκε' };
  const books = booksForSubject(level, subject);
  if (!books.length) return { title: 'Δεν βρέθηκε' };
  const subjName = books[0].subject;
  const title = `${subjName} ${cfg.genitive} — Σχολικά Βιβλία σε PDF`;
  const description = `Όλα τα βιβλία για ${subjName} ${cfg.genitive} σε PDF, δωρεάν. ${books.length} βιβλία μαθητή με λήψη PDF και Ψηφιακά Μαθησιακά Αντικείμενα.`;
  return {
    title,
    description,
    alternates: { canonical: `/${level}/${subject}` },
    openGraph: { title, description, url: `${SITE_URL}/${level}/${subject}`, images: ['/og-image.png'] },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function SubjectPage({ params }) {
  const { level, subject } = await params;
  const cfg = LEVELS[level];
  if (!cfg) notFound();
  const books = booksForSubject(level, subject);
  if (!books.length) notFound();

  const subjName = books[0].subject;
  const byGrade = cfg.grades
    .map((g) => ({ grade: g, label: GRADE_LABELS[g], books: books.filter((b) => b.grade === g) }))
    .filter((x) => x.books.length > 0);

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${subjName} ${cfg.genitive}`,
    numberOfItems: books.length,
    itemListElement: books.map((b, i) => ({
      '@type': 'ListItem', position: i + 1, url: `${SITE_URL}/book/${bookSlug(b)}`, name: b.title,
    })),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Αρχική', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: cfg.label, item: `${SITE_URL}/${level}` },
      { '@type': 'ListItem', position: 3, name: subjName, item: `${SITE_URL}/${level}/${subject}` },
    ],
  };

  const faqItems = [
    {
      q: `Πού θα βρω τα βιβλία ${subjName} ${cfg.genitive};`,
      a: `Σε αυτή τη σελίδα του Portify υπάρχουν ${books.length} ${books.length === 1 ? 'βιβλίο' : 'βιβλία'} για ${subjName} ${cfg.genitive}, οργανωμένα ανά τάξη. Κατεβαίνουν σε PDF, δωρεάν.`,
    },
    {
      q: `Είναι δωρεάν τα βιβλία ${subjName};`,
      a: `Ναι, όλα είναι εντελώς δωρεάν. Προέρχονται από την επίσημη Ψηφιακή Βιβλιοθήκη «Μελίσπη» του ΙΤΥΕ Διόφαντος.`,
    },
    {
      q: `Μπορώ να κατεβάσω το βιβλίο ${subjName} σε PDF;`,
      a: `Ναι. Κάθε βιβλίο κατεβαίνει δωρεάν σε PDF με ένα πάτημα, για μελέτη σε υπολογιστή ή κινητό.`,
    },
  ];

  return (
    <>
      <SiteHeader />
      <main id="main" style={{ maxWidth: 1120, margin: '0 auto', padding: '32px 20px 80px' }}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />

        <nav aria-label="breadcrumb" style={{ fontSize: 13, color: 'var(--text-3)', marginBottom: 18 }}>
          <Link href="/" style={{ color: 'var(--text-3)', textDecoration: 'none' }} data-testid="subject-breadcrumb-home">Αρχική</Link>
          <span style={{ margin: '0 8px' }}>›</span>
          <Link href={`/${level}`} style={{ color: 'var(--text-3)', textDecoration: 'none' }} data-testid="subject-breadcrumb-level">{cfg.label}</Link>
          <span style={{ margin: '0 8px' }}>›</span>
          <span style={{ color: 'var(--text-2)' }}>{subjName}</span>
        </nav>

        <header style={{ marginBottom: 28 }}>
          <h1 style={{ fontSize: 'clamp(26px, 5vw, 38px)', lineHeight: 1.15, margin: '0 0 12px', color: 'var(--text-1)' }} data-testid="subject-h1">
            {subjName} {cfg.genitive} — Βιβλία σε PDF
          </h1>
          <p style={{ fontSize: 16, lineHeight: 1.6, color: 'var(--text-2)', maxWidth: 720, margin: 0 }}>
            {books.length} {books.length === 1 ? 'βιβλίο' : 'βιβλία'} για {subjName} {cfg.genitive}, δωρεάν.
            Κατέβασέ τα σε PDF, με Ψηφιακά Μαθησιακά Αντικείμενα (βίντεο, ασκήσεις, διαδραστικά).
          </p>
          <Link href={`/${level}`} data-testid="subject-back-level" className="back-level" style={{ '--accent': cfg.accent, display: 'inline-block', marginTop: 16, padding: '10px 18px', borderRadius: 999, color: '#fff', textDecoration: 'none', fontWeight: 600, fontSize: 14 }}>
            ← Όλα τα βιβλία {cfg.genitive}
          </Link>
        </header>

        {byGrade.map(({ grade, label, books: gradeBooks }) => (
          <section key={grade} style={{ marginBottom: 36 }}>
            <h2 style={{ fontSize: 20, margin: '0 0 14px', color: 'var(--text-1)', borderLeft: `3px solid ${cfg.accent}`, paddingLeft: 10 }}>
              {label} <span style={{ color: 'var(--text-3)', fontWeight: 400, fontSize: 15 }}>({gradeBooks.length})</span>
            </h2>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
              {gradeBooks.map((b) => (
                <li key={bookKey(b)}>
                  <BookRow book={b} title={b.publisher} testId={`subject-book-link-${bookSlug(b)}`} />
                </li>
              ))}
            </ul>
          </section>
        ))}

        <FaqSection items={faqItems} accent={cfg.accent} />
      </main>
    </>
  );
}
