// A compact book row for the level, subject and topic pages.
import Image from 'next/image';
import Link from 'next/link';
import Icon from './Icon';
import { smallCoverSrc } from '@/src/lib/cover';
import { bookSlug } from '@/src/lib/slug';

/** Book title without its class, for lists that already sit under the class name. */
export function titleWithoutGrade(title) {
  return title.replace(/\s*\([^()]{1,3}΄ (Δημοτικού|Γυμνασίου|Λυκείου)( - Γενικής Παιδείας)?\)$/, '');
}

export function BookThumb({ book }) {
  const cover = smallCoverSrc(book);
  return cover
    ? <Image src={cover} alt="" width={52} height={72} className="book-row-cover" />
    : <span className="book-row-cover"><Icon name="book" size={24} /></span>;
}

export default function BookRow({ book, title, detail, testId }) {
  return (
    <Link href={`/book/${bookSlug(book)}`} className="book-row" data-testid={testId}>
      <BookThumb book={book} />
      <span className="book-row-text">
        <span className="book-row-title">{title}</span>
        {book.type ? <span className="book-row-type">{book.type}</span> : null}
        {detail ? <span className="book-row-detail">{detail}</span> : null}
      </span>
    </Link>
  );
}
