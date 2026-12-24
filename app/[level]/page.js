// app/[level]/page.js — real, indexable per-level landing pages: /dimotiko, /gymnasio, /lykeio
import Link from 'next/link';
import BookRow, { BookThumb, titleWithoutGrade } from '@/src/components/BookRow';
import Icon from '@/src/components/Icon';
import SiteHeader from '@/src/components/SiteHeader';
import { coverSrc } from '@/src/lib/cover';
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

export function generateStaticParams() {
  return Object.keys(LEVELS).map((level) => ({ level }));
}

export async function generateMetadata({ params }) {
  const { level } = await params;
  const cfg = LEVELS[level];
  if (!cfg) return { title: 'Δεν βρέθηκε' };
  const count = allBooks.filter((b) => b.level === level).length;
  const title = `Σχολικά Βιβλία ${cfg.genitive} σε PDF — ${count} βιβλία δωρεάν`;
  const description = `Όλα τα σχολικά βιβλία ${cfg.genitive} σε PDF, δωρεάν. ${count} βιβλία μαθητή με λήψη PDF, αναζήτηση ανά τάξη & μάθημα και χιλιάδες Ψηφιακά Μαθησιακά Αντικείμενα.`;
  return {
    title,
    description,
    alternates: { canonical: `/${level}` },
    openGraph: { title, description, url: `${SITE_URL}/${level}`, images: ['/og-image.png'] },
    twitter: { card: 'summary_large_image', title, description },
  };
}

function bySubject(books) {
  const groups = new Map();
  for (const b of books) groups.set(b.subject, [...(groups.get(b.subject) || []), b]);
  return [...groups].map(([subject, list]) => ({ subject, books: list }));
}

export default async function LevelPage({ params }) {
  const { level } = await params;
  const cfg = LEVELS[level];
  if (!cfg) notFound();

  const books = allBooks.filter((b) => b.level === level);
  const byGrade = cfg.grades
    .map((g) => ({ grade: g, label: GRADE_LABELS[g], books: books.filter((b) => b.grade === g) }))
    .filter((x) => x.books.length > 0);

  // Unique subjects (for internal linking to subject pages)
  const subjectMap = new Map();
  for (const b of books) {
    const s = subjectSlug(b.subject);
    if (!s) continue;
    if (!subjectMap.has(s)) subjectMap.set(s, { name: b.subject, slug: s, count: 0 });
    subjectMap.get(s).count++;
  }
  const subjects = [...subjectMap.values()].sort((a, b) => a.name.localeCompare(b.name, 'el'));

  const faqItems = [
    {
      q: `Πού μπορώ να βρω όλα τα σχολικά βιβλία ${cfg.genitive} σε PDF;`,
      a: `Στο Portify θα βρεις ${books.length} σχολικά βιβλία ${cfg.genitive}, οργανωμένα ανά τάξη και μάθημα. Κάθε βιβλίο κατεβαίνει σε PDF, εντελώς δωρεάν.`,
    },
    {
      q: `Είναι δωρεάν τα σχολικά βιβλία ${cfg.genitive};`,
      a: `Ναι, όλα τα βιβλία είναι εντελώς δωρεάν. Προέρχονται από την επίσημη Ψηφιακή Βιβλιοθήκη «Μελίσπη» του ΙΤΥΕ Διόφαντος.`,
    },
    {
      q: `Πώς διαβάζω ένα βιβλίο;`,
      a: `Στη σελίδα κάθε βιβλίου πατάς «Κατέβασε το βιβλίο (PDF)» και το ανοίγεις στη συσκευή σου, σε υπολογιστή ή κινητό.`,
    },
    {
      q: `Τι είναι τα Ψηφιακά Μαθησιακά Αντικείμενα (ΨΜΑ);`,
      a: `Είναι διαδραστικό εκπαιδευτικό υλικό — βίντεο, ασκήσεις, εικόνες και προσομοιώσεις — συνδεδεμένο με τα κεφάλαια των βιβλίων. Στο Portify υπάρχουν χιλιάδες ΨΜΑ για ${cfg.genitive}.`,
    },
  ];

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `Σχολικά Βιβλία ${cfg.genitive}`,
    numberOfItems: books.length,
    itemListElement: books.map((b, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: `${SITE_URL}/book/${bookSlug(b)}`,
      name: b.title,
    })),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Αρχική', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: cfg.label, item: `${SITE_URL}/${level}` },
    ],
  };

  return (
    <>
      <SiteHeader />
    <main id="main" style={{ maxWidth: 1120, margin: '0 auto', padding: '32px 20px 80px' }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />

      <nav aria-label="breadcrumb" style={{ fontSize: 13, color: 'var(--text-3)', marginBottom: 18 }}>
        <Link href="/" style={{ color: 'var(--text-3)', textDecoration: 'none' }} data-testid="level-breadcrumb-home">Αρχική</Link>
        <span style={{ margin: '0 8px' }}>›</span>
        <span style={{ color: 'var(--text-2)' }}>{cfg.label}</span>
      </nav>

      <header style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 'clamp(28px, 5vw, 40px)', lineHeight: 1.15, margin: '0 0 12px', color: 'var(--text-1)' }} data-testid="level-h1">
          Σχολικά Βιβλία {cfg.genitive} σε PDF
        </h1>
        <p style={{ fontSize: 16, lineHeight: 1.6, color: 'var(--text-2)', maxWidth: 720, margin: 0 }}>
          {books.length} σχολικά βιβλία {cfg.genitive} διαθέσιμα δωρεάν. Κατέβασέ τα σε PDF,
          με γρήγορη αναζήτηση ανά τάξη και μάθημα και χιλιάδες Ψηφιακά Μαθησιακά Αντικείμενα (βίντεο, ασκήσεις, διαδραστικά).
          {level === 'lykeio' && ' Για τη Β΄ και τη Γ΄ Λυκείου δεν έχουμε ακόμη βιβλία.'}
        </p>
        <nav className="grade-jump" aria-label="Τάξεις">
          {byGrade.map(({ grade, label, books: g }) => (
            <a key={grade} href={`#taxi-${grade}`} style={{ '--accent': cfg.accent }}>{label} <span>{g.length}</span></a>
          ))}
          <Link href={`/?level=${level}`} data-testid="level-interactive-cta" className="grade-jump-filter"><Icon name="filter" size={16} /> Φίλτρα</Link>
        </nav>
      </header>

      {subjects.length > 0 && (
        <section style={{ marginBottom: 36 }}>
          <h2 style={{ fontSize: 20, margin: '0 0 14px', color: 'var(--text-1)', borderLeft: `3px solid ${cfg.accent}`, paddingLeft: 10 }}>
            Μαθήματα
          </h2>
          <div className="subject-pills">
            {subjects.map((s) => (
              <Link
                key={s.slug}
                href={`/${level}/${s.slug}`}
                data-testid={`level-subject-link-${s.slug}`}
                style={{
                  padding: '8px 14px', borderRadius: 999, border: '1px solid var(--border, #e5e7eb)',
                  textDecoration: 'none', fontSize: 14, fontWeight: 500, color: 'var(--text-1)', background: 'var(--card, #fff)',
                }}
              >
                {s.name} <span style={{ color: 'var(--text-3)', fontWeight: 400 }}>({s.count})</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {byGrade.map(({ grade, label, books: gradeBooks }) => (
        <section key={grade} id={`taxi-${grade}`} className="grade-section" style={{ marginBottom: 36 }}>
          <h2 style={{ fontSize: 20, margin: '0 0 14px', color: 'var(--text-1)', borderLeft: `3px solid ${cfg.accent}`, paddingLeft: 10 }}>
            {label} <span style={{ color: 'var(--text-3)', fontWeight: 400, fontSize: 15 }}>({gradeBooks.length})</span>
          </h2>
          <div className="subject-groups">
            {bySubject(gradeBooks).map(({ subject, books: group }) => (group.length === 1
              ? <BookRow key={subject} book={group[0]} title={titleWithoutGrade(group[0].title)} detail={group[0].publisher} testId={`level-book-link-${bookSlug(group[0])}`} />
              : (
                <details key={subject} className="subject-group" data-testid="subject-group">
                  <summary>
                    <BookThumb book={group.find((b) => coverSrc(b)) || group[0]} />
                    <span className="book-row-text">
                      <span className="book-row-title">{subject}</span>
                      <span className="book-row-type">{group.length} βιβλία</span>
                    </span>
                    <Icon name="down" size={20} />
                  </summary>
                  <ul className="subject-group-books">
                    {group.map((b) => (
                      <li key={bookKey(b)}>
                        <BookRow book={b} title={b.publisher} detail={null} testId={`level-book-link-${bookSlug(b)}`} />
                      </li>
                    ))}
                  </ul>
                </details>
              )
            ))}
          </div>
        </section>
      ))}

      <FaqSection items={faqItems} accent={cfg.accent} />
    </main>
    </>
  );
}
