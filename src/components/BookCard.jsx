'use client';
import { useState } from 'react';
import Image from 'next/image';
import Icon from './Icon';
import { coverSrc } from '@/src/lib/cover';
import Link from 'next/link';
import { SUBJECT_ICONS, LEVEL_BADGE } from '@/src/lib/constants';
import { shortTypeLabel, typeDetail } from '@/src/lib/bookType';
import { bookSlug } from '@/src/lib/slug';
import StarRating from '@/src/components/StarRating';
import { bookKey } from '@/src/lib/bookKey';

export default function BookCard({ book, isFav, onToggleFav }) {
  const [imgError, setImgError] = useState(false);
  const lc = LEVEL_BADGE[book.level];
  const icon = SUBJECT_ICONS[book.subject] || SUBJECT_ICONS.default;
  const typeBadge = shortTypeLabel(book.type);
  const slug = bookSlug(book);

  return (
    <div className="book-card">
      <Link href={`/book/${slug}`} className="book-cover" style={{ position: 'relative', textDecoration: 'none' }} aria-label={`Άνοιγμα: ${book.title}, ${typeDetail(book.type)}`}>
        {coverSrc(book) && !imgError ? (
          <Image
            src={coverSrc(book)}
            alt={`Εξώφυλλο: ${book.title}`}
            onError={() => setImgError(true)}
            fill
            sizes="(max-width: 480px) 45vw, (max-width: 900px) 25vw, 162px"
            style={{ objectFit: 'cover' }}
          />
        ) : (
          <div className="cover-placeholder">
            <span className="cover-icon" aria-hidden="true">{icon}</span>
            <span className="cover-subject">{book.subject}</span>
          </div>
        )}
        <span className="level-badge" style={{ background: lc.bg, color: lc.text }}>{lc.label}</span>
        {typeBadge && <span className="type-badge">{typeBadge}</span>}
      </Link>
      <button
        type="button"
        onClick={e => { e.stopPropagation(); onToggleFav && onToggleFav(); }}
        aria-label={isFav ? 'Αφαίρεση από αγαπημένα' : 'Προσθήκη στα αγαπημένα'}
        aria-pressed={isFav}
        style={{ position: 'absolute', top: 8, right: 8, background: 'rgba(255,255,255,0.92)', border: 'none', borderRadius: '50%', width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 17, boxShadow: '0 2px 8px rgba(0,0,0,0.18)', transition: 'transform 0.15s', zIndex: 2 }}
        onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.2)'}
        onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}>
        <Icon name="heart" size={17} fill={isFav ? 'currentColor' : 'none'} style={{ color: isFav ? '#dc2626' : '#475569' }} />
      </button>
      <div className="book-info">
        <Link href={`/book/${slug}`} style={{ textDecoration: 'none', color: 'inherit' }}>
          <p className="book-title">{book.title}</p>
        </Link>
        <p className="book-publisher">{book.publisher}</p>
      </div>
      <StarRating bookId={bookKey(book)} />
      <div className="book-actions" style={{ display: 'flex', gap: 8 }}>
        <Link
          href={`/book/${slug}`}
          className="btn-pdf"
          style={{ flex: 1, textDecoration: 'none', textAlign: 'center', display: 'block' }}
          aria-label={`Άνοιξε: ${book.title}, ${typeDetail(book.type)}`}
        >
          Άνοιξε
        </Link>
        {book.pdfUrl && (
          <a
            href={book.pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            download
            className="btn-download"
            data-testid="card-download-btn"
            aria-label={`Λήψη PDF: ${book.title}, ${typeDetail(book.type)}`}
            onClick={e => e.stopPropagation()}
            style={{ flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minWidth: 44, padding: '0 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--white)', color: 'var(--blue)', fontSize: 16, fontWeight: 700, textDecoration: 'none', cursor: 'pointer' }}
          >
            <Icon name="download" size={16} />
          </a>
        )}
      </div>
    </div>
  );
}
