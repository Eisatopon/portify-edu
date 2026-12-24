import allBooks from '@/src/data/books.json';
import { bookSlug, findBookBySlug, subjectSlug } from '@/src/lib/slug';
import { LEVEL_BADGE } from '@/src/lib/constants';
import { getPsmaForBook } from '@/src/lib/psma';
import { previewSrc } from '@/src/lib/cover';
import bookTagsData from '@/src/data/bookTags.json';
import { notFound } from 'next/navigation';
import BookViewerClient from './BookViewerClient';
import { bookKey } from '@/src/lib/bookKey';
import { typeDetail } from '@/src/lib/bookType';

const SITE_URL = 'https://www.portify.gr';

export async function generateStaticParams() {
  return allBooks.map(b => ({ slug: bookSlug(b) }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const book = findBookBySlug(allBooks, slug);
  if (!book) return { title: 'Δεν βρέθηκε — Portify' };

  // Many books share title and publisher; the kind and volume tell them apart.
  // Some titles are typed with a Latin A or B before the Greek numeral sign.
  const name = book.title.replace(' - Γενικής Παιδείας', '').replace(/A΄/g, 'Α΄').replace(/B΄/g, 'Β΄');
  const pageTitle = `${name}: ${typeDetail(book.type)} — ${book.publisher.replace(/^Εκδόσεις /i, '')}`; // layout template appends " · Portify"
  const title = `${pageTitle} · Portify`;
  const titleHasGrade = /(Δημοτικού|Γυμνασίου|Λυκείου)/.test(book.title);
  const description = `${name}${titleHasGrade ? '' : ` (${book.gradeLabel})`}, ${typeDetail(book.type)} — ${book.publisher}. Κατέβασέ το δωρεάν σε PDF.`;

  return {
    title: pageTitle,
    description,
    alternates: { canonical: `/book/${slug}` },
    openGraph: {
      title,
      description,
      type: 'book',
      url: `${SITE_URL}/book/${slug}`,
    },
    twitter: { card: 'summary_large_image', title, description },
  };
}

async function fetchRatings(bookId) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  try {
    const res = await fetch(`${url}/rest/v1/ratings?book_id=eq.${encodeURIComponent(bookId)}&select=stars`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    const rows = await res.json();
    if (!rows.length) return null;
    const avg = rows.reduce((s, r) => s + r.stars, 0) / rows.length;
    return { count: rows.length, avg: Math.round(avg * 10) / 10 };
  } catch {
    return null;
  }
}

export default async function BookPage({ params }) {
  const { slug } = await params;
  const book = findBookBySlug(allBooks, slug);
  if (!book) notFound();

  const ratings = await fetchRatings(bookKey(book));
  const psma = getPsmaForBook(book);
  // Only the books the page can actually show (same level + subject: covers both
  // "same package" and "other editions"), instead of shipping all 437 to the browser.
  const relatedBooks = allBooks
    .filter(b => b.level === book.level && b.subject === book.subject)
    .map(b => ({ ...b, psmaCount: getPsmaForBook(b).length }));
  const lvlLabel = LEVEL_BADGE[book.level]?.label || book.level;

  const bookJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Book',
    name: `${book.title}: ${typeDetail(book.type)}`,
    bookFormat: 'https://schema.org/EBook',
    inLanguage: 'el',
    publisher: { '@type': 'Organization', name: book.publisher },
    about: book.subject,
    educationalLevel: lvlLabel,
    audience: { '@type': 'EducationalAudience', educationalRole: 'student' },
    image: previewSrc(book) ? `${SITE_URL}${previewSrc(book)}` : undefined,
    url: `${SITE_URL}/book/${slug}`,
    isAccessibleForFree: true,
    ...(ratings && ratings.count >= 3 ? {
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: ratings.avg,
        ratingCount: ratings.count,
        bestRating: 5,
        worstRating: 1,
      }
    } : {}),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Αρχική', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: lvlLabel, item: `${SITE_URL}/${book.level}` },
      { '@type': 'ListItem', position: 3, name: book.subject, item: `${SITE_URL}/${book.level}/${subjectSlug(book.subject)}` },
      { '@type': 'ListItem', position: 4, name: book.title, item: `${SITE_URL}/book/${slug}` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(bookJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <BookViewerClient book={book} psma={psma} tags={bookTagsData[bookKey(book)] || []} relatedBooks={relatedBooks} />
    </>
  );
}
