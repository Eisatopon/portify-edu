'use client';
import { useState, useEffect } from 'react';
import { LEVEL_BADGE } from '@/src/lib/constants';
import AiChatPanel from '@/src/components/AiChatPanel';
import SimilarBooks from '@/src/components/SimilarBooks';
import PackageSiblings from '@/src/components/PackageSiblings';
import SupplementaryMaterial from '@/src/components/SupplementaryMaterial';
import Icon from '@/src/components/Icon';
import SiteHeader from '@/src/components/SiteHeader';
import { subjectSlug } from '@/src/lib/slug';
import Image from 'next/image';
import { getBitstreamId } from '@/src/lib/bitstream';
import { previewSrc as bookPreviewSrc } from '@/src/lib/cover';
import { recordVisit, getBookStats, timeAgoGreek } from '@/src/lib/readingHistory';
import Link from 'next/link';
import { bookKey } from '@/src/lib/bookKey';

export default function BookViewerClient({ book, psma = [], tags = [], relatedBooks = [] }) {
  const [aiOpen, setAiOpen] = useState(false);
  const [fav, setFav] = useState(false);
  const [stats, setStats] = useState(null);
  const [streakInfo, setStreakInfo] = useState(null);
  const bid = bookKey(book);
  const lc = LEVEL_BADGE[book.level];
  const bsid = getBitstreamId(book.pdfUrl);
  const previewSrc = bookPreviewSrc(book);
  const [imgOk, setImgOk] = useState(Boolean(previewSrc));

  useEffect(() => {
    try {
      const favs = JSON.parse(localStorage.getItem('portify_favs_v2') || '[]');
      setFav(favs.includes(bid));
    } catch {}
  }, [bid]);

  // Recently viewed
  useEffect(() => {
    try {
      const prev = JSON.parse(localStorage.getItem('portify_recent_v1') || '[]');
      const next = [bid, ...prev.filter(i => i !== bid)].slice(0, 12);
      localStorage.setItem('portify_recent_v1', JSON.stringify(next));
    } catch {}
  }, [bid]);

  // Track visit + streak
  useEffect(() => {
    const prev = getBookStats(bid); // count BEFORE incrementing
    const info = recordVisit(bid);
    setStats(prev);
    setStreakInfo(info);
  }, [bid]);

  function toggleFav() {
    try {
      const favs = JSON.parse(localStorage.getItem('portify_favs_v2') || '[]');
      const next = favs.includes(bid) ? favs.filter(i => i !== bid) : [...favs, bid];
      localStorage.setItem('portify_favs_v2', JSON.stringify(next));
      setFav(!fav);
    } catch {}
  }

  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape' && aiOpen) setAiOpen(false); }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [aiOpen]);

  async function shareBook() {
    const url = window.location.href;
    if (navigator.share) {
      try { await navigator.share({ title: book.title, url }); } catch {}
    } else {
      try {
        await navigator.clipboard.writeText(url);
        alert('Αντιγράφηκε ο σύνδεσμος!');
      } catch {}
    }
  }

  return (
    <>
    <SiteHeader />
    <main id="main" style={{ maxWidth: 1120, margin: '0 auto', padding: '24px 20px 60px' }}>
      <nav aria-label="breadcrumb" style={{ fontSize: 13, color: 'var(--text-3)', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <Link href="/" style={{ color: 'inherit', textDecoration: 'none' }}>Αρχική</Link>
        <span aria-hidden="true">›</span>
        <Link href={`/${book.level}`} style={{ color: 'inherit', textDecoration: 'none' }}>{lc?.label}</Link>
        <span aria-hidden="true">›</span>
        <Link href={`/${book.level}/${subjectSlug(book.subject)}`} style={{ color: 'var(--text-2)', textDecoration: 'none' }}>{book.subject}</Link>
      </nav>

      <div className="book-top">
        <div className="book-top-cover" data-testid="book-cover">
          {imgOk
            ? <Image src={previewSrc} alt={`Εξώφυλλο: ${book.title}`} onError={() => setImgOk(false)} fill priority sizes="(max-width: 760px) 116px, 300px" style={{ objectFit: 'cover' }} />
            : <Icon name="book" size={56} />}
        </div>
        <div className="book-top-info">
          <span style={{ display: 'inline-block', background: lc?.bg, color: lc?.text, fontSize: 12, fontWeight: 600, padding: '4px 11px', borderRadius: 20 }}>{lc?.label}</span>
          <h1>{book.title}</h1>
          <p className="book-facts">
            {book.type ? <><strong>{book.type}</strong><br /></> : null}
            {book.publisher}
          </p>
        </div>
        <div className="book-top-actions">
          <a href={book.pdfUrl} target="_blank" rel="noopener noreferrer" download data-testid="download-book-btn" className="book-download">
            <Icon name="download" /> Κατέβασε το βιβλίο (PDF)
          </a>
          <p className="book-source">Από την Ψηφιακή Βιβλιοθήκη «Μελίσπη»</p>
          <div className="book-tools">
            <button type="button" onClick={() => setAiOpen(true)} className="book-ask"><Icon name="chat" size={18} /> AI Βοηθός</button>
            <button type="button" onClick={toggleFav} aria-pressed={fav}>
              <Icon name="heart" size={18} fill={fav ? 'currentColor' : 'none'} style={{ color: fav ? '#dc2626' : undefined }} /> {fav ? 'Αποθηκεύτηκε' : 'Αποθήκευση'}
            </button>
            <button type="button" onClick={shareBook} aria-label="Κοινοποίηση"><Icon name="share" size={18} /></button>
          </div>
        </div>
      </div>

      {/* Reading stats banner */}
      {stats && stats.count > 0 && (
        <div style={{ background: 'var(--blue-light)', border: '1px solid var(--border)', borderRadius: 10, padding: '10px 14px', marginTop: 24, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ fontSize: 13, color: 'var(--text-2)' }}>
            <strong style={{ color: 'var(--blue)' }}>Καλώς ήρθες πίσω!</strong> Έχεις ανοίξει αυτό το βιβλίο {stats.count} φορ{stats.count === 1 ? 'ά' : 'ές'}.
            {stats.lastAt && <> Τελευταία φορά: <em>{timeAgoGreek(stats.lastAt)}</em></>}
          </div>
          {streakInfo && streakInfo.streak >= 2 && (
            <div style={{ background: '#fff7ed', color: '#c2410c', padding: '4px 10px', borderRadius: 20, fontSize: 12, fontWeight: 600 }}>
              {streakInfo.streak} μέρες στη σειρά!
            </div>
          )}
        </div>
      )}

      <SupplementaryMaterial items={psma} />

      {tags.length > 0 && (
        <div style={{ margin: '18px 0' }} data-testid="book-tags">
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-2)', marginBottom: 10 }}>Σχετικές ετικέτες</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {tags.map((t) => (
              <Link key={t.slug} href={`/tag/${t.slug}`} data-testid={`book-tag-${t.slug}`}
                style={{ padding: '6px 13px', borderRadius: 999, border: '1px solid var(--border, #e5e7eb)', background: 'var(--card, #fff)', color: 'var(--blue, #1a4fa8)', textDecoration: 'none', fontSize: 13, fontWeight: 500 }}>
                #{t.label}
              </Link>
            ))}
          </div>
        </div>
      )}

      <PackageSiblings book={book} allBooks={relatedBooks} />

      <SimilarBooks currentBook={book} allBooks={relatedBooks} />

      {aiOpen && (
        <AiChatPanel
          bookTitle={book.title}
          bookSubject={book.subject}
          bookLevel={book.level}
          bitstreamId={bsid}
          onClose={() => setAiOpen(false)}
        />
      )}
    </main>
    </>
  );
}
