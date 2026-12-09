'use client';
import { useState, useEffect } from 'react';
import { LEVEL_BADGE } from '@/src/lib/constants';
import AiChatPanel from '@/src/components/AiChatPanel';
import SimilarBooks from '@/src/components/SimilarBooks';
import PackageSiblings from '@/src/components/PackageSiblings';
import SupplementaryMaterial from '@/src/components/SupplementaryMaterial';
import BookReader from '@/src/components/BookReader';
import BookComments from '@/src/components/BookComments';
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
        alert('Αντιγράφηκε ο σύνδεσμος! 📋');
      } catch {}
    }
  }

  return (
    <main style={{ maxWidth: 1400, margin: '0 auto', padding: '20px 16px' }}>
      <nav aria-label="breadcrumb" style={{ fontSize: 14, color: 'var(--text-2)', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        <Link href="/" style={{ color: 'var(--blue)', textDecoration: 'none', fontWeight: 500 }}>← Αρχική</Link>
        <span aria-hidden="true" style={{ color: 'var(--text-3)' }}>·</span>
        <Link href={`/?level=${book.level}`} style={{ color: 'var(--blue)', textDecoration: 'none', fontWeight: 500 }}>
          {lc?.label}
        </Link>
        <span aria-hidden="true" style={{ color: 'var(--text-3)' }}>·</span>
        <span style={{ color: 'var(--text-2)' }}>{book.subject}</span>
      </nav>

      <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', marginBottom: 14, flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 300px', minWidth: 0 }}>
          <span style={{ display: 'inline-block', background: lc?.bg, color: lc?.text, fontSize: 11, fontWeight: 600, padding: '3px 9px', borderRadius: 20, marginBottom: 6 }}>{lc?.label}</span>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text)', lineHeight: 1.25, marginBottom: 4 }}>{book.title}</h1>
          <p style={{ fontSize: 13, color: 'var(--text-2)' }}>{book.subject} · {book.gradeLabel} · {book.publisher}{book.type ? ` · ${book.type}` : ''}</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexShrink: 0, flexWrap: 'wrap' }}>
          <button onClick={() => setAiOpen(true)} aria-label="Άνοιξε τον AI βοηθό"
            style={{ background: 'var(--blue-light)', color: 'var(--blue)', border: '1px solid var(--border)', padding: '9px 16px', borderRadius: 8, fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>
            AI Βοηθός
          </button>
          <button onClick={shareBook} aria-label="Κοινοποίηση"
            style={{ background: 'var(--white)', color: 'var(--text-2)', border: '1px solid var(--border)', padding: '9px 14px', borderRadius: 8, fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>
            🔗 Κοινοποίηση
          </button>
          <button onClick={toggleFav} aria-label={fav ? 'Αφαίρεση' : 'Αποθήκευση'} aria-pressed={fav}
            style={{ background: fav ? 'var(--blue-light)' : 'var(--white)', color: fav ? 'var(--blue)' : 'var(--text-2)', border: `1px solid var(--border)`, padding: '9px 14px', borderRadius: 8, fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>
            <span aria-hidden="true">{fav ? '❤️' : '🤍'}</span>
          </button>
          <a href={book.pdfUrl} target="_blank" rel="noopener noreferrer" download
            style={{ background: 'var(--white)', color: 'var(--text-2)', border: '1px solid var(--border)', padding: '9px 14px', borderRadius: 8, fontWeight: 600, fontSize: 14, textDecoration: 'none' }}
            aria-label="Κατέβασμα">
            ⬇
          </a>
        </div>
      </div>

      {/* Reading stats banner */}
      {stats && stats.count > 0 && (
        <div style={{ background: 'var(--blue-light)', border: '1px solid var(--border)', borderRadius: 10, padding: '10px 14px', marginBottom: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ fontSize: 13, color: 'var(--text-2)' }}>
            👋 <strong style={{ color: 'var(--blue)' }}>Καλώς ήρθες πίσω!</strong> Έχεις ανοίξει αυτό το βιβλίο {stats.count} φορ{stats.count === 1 ? 'ά' : 'ές'}.
            {stats.lastAt && <> Τελευταία φορά: <em>{timeAgoGreek(stats.lastAt)}</em></>}
          </div>
          {streakInfo && streakInfo.streak >= 2 && (
            <div style={{ background: '#fff7ed', color: '#c2410c', padding: '4px 10px', borderRadius: 20, fontSize: 12, fontWeight: 600 }}>
              🔥 {streakInfo.streak} μέρες στη σειρά!
            </div>
          )}
        </div>
      )}

      {/* Cover preview with a download button */}
      <BookReader pdfUrl={book.pdfUrl} title={book.title} previewSrc={previewSrc} />

      <SupplementaryMaterial items={psma} />

      {tags.length > 0 && (
        <div style={{ margin: '18px 0' }} data-testid="book-tags">
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-2)', marginBottom: 10 }}>🏷️ Σχετικές ετικέτες</div>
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

      <BookComments bookId={bid} />

      <style jsx>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>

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
  );
}
