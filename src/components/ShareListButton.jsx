'use client';
import { useState } from 'react';
import { listPath, MAX_LIST_BOOKS, MAX_LIST_TITLE } from '@/src/lib/shareList';

// Turns the visitor's favourites into a link anyone can open — e.g. a teacher
// sending the books of a class to students or colleagues.
export default function ShareListButton({ books }) {
  const [title, setTitle] = useState('');
  const [status, setStatus] = useState('');

  async function share() {
    const url = window.location.origin + listPath(books, title);
    if (navigator.share) {
      try { await navigator.share({ title: title || 'Λίστα βιβλίων — Portify', url }); return; } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setStatus('Ο σύνδεσμος αντιγράφηκε. Επικόλλησέ τον σε μήνυμα ή email.');
    } catch {
      setStatus(url);
    }
  }

  return (
    <div data-testid="share-list" style={{ background: 'var(--white)', border: '1px solid var(--border)', borderRadius: 12, padding: 14, margin: '0 0 16px' }}>
      <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', marginBottom: 4 }}>🔗 Μοίρασε τη λίστα σου</div>
      <p style={{ fontSize: 13, color: 'var(--text-2)', margin: '0 0 10px' }}>
        Φτιάξε έναν σύνδεσμο με τα αγαπημένα σου, για μαθητές ή συναδέλφους. Δεν χρειάζεται εγγραφή.
      </p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <input
          data-testid="share-list-title"
          aria-label="Τίτλος λίστας (προαιρετικός)"
          placeholder="Τίτλος, π.χ. Βιβλία Β΄ τάξης (προαιρετικό)"
          value={title}
          maxLength={MAX_LIST_TITLE}
          onChange={e => setTitle(e.target.value)}
          style={{ flex: '1 1 220px', minWidth: 0, padding: '9px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--white)', color: 'var(--text)', fontSize: 14, fontFamily: 'inherit' }}
        />
        <button className="btn-reset" data-testid="share-list-btn" onClick={share}>Δημιουργία συνδέσμου</button>
      </div>
      {books.length > MAX_LIST_BOOKS && (
        <p style={{ fontSize: 12, color: 'var(--text-3)', margin: '8px 0 0' }}>Ο σύνδεσμος θα περιέχει τα πρώτα {MAX_LIST_BOOKS} βιβλία.</p>
      )}
      {status && <p role="status" data-testid="share-list-status" style={{ fontSize: 13, color: 'var(--text-2)', margin: '10px 0 0', wordBreak: 'break-all' }}>{status}</p>}
    </div>
  );
}
