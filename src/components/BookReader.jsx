'use client';
// src/components/BookReader.jsx
// Shows the page-1 preview image (a small static JPEG) with a download button.
// The source library does not allow its PDFs to be displayed inside another
// site, so the book is downloaded and opened on the visitor's device instead
// of being rendered in the page.
import { useState } from 'react';
import Image from 'next/image';

export default function BookReader({ pdfUrl, title, previewSrc }) {
  const [imgOk, setImgOk] = useState(Boolean(previewSrc));

  return (
    <div
      data-testid="book-reader-preview"
      style={{
        position: 'relative', width: '100%', minHeight: 480,
        height: 'calc(100vh - 240px)', background: '#475569',
        borderRadius: 8, overflow: 'hidden',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}
    >
      {imgOk ? (
        <Image
          src={previewSrc}
          alt={`Εξώφυλλο: ${title}`}
          onError={() => setImgOk(false)}
          fill
          priority
          sizes="(max-width: 768px) 100vw, 700px"
          style={{ objectFit: 'contain', filter: 'drop-shadow(0 4px 24px rgba(0,0,0,0.35))' }}
        />
      ) : (
        <div style={{ color: '#e2e8f0', textAlign: 'center', padding: 24 }}>
          <div aria-hidden="true" style={{ fontSize: 40, marginBottom: 8 }}>📖</div>
          <p style={{ fontSize: 14 }}>{title}</p>
        </div>
      )}

      {/* CTA overlay */}
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(15,23,42,0) 55%, rgba(15,23,42,0.78) 100%)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', padding: 24, pointerEvents: 'none' }}>
        <div style={{ textAlign: 'center', pointerEvents: 'auto' }}>
          <a
            href={pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            download
            data-testid="download-book-btn"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: '#1a4fa8', color: '#fff', padding: '12px 26px', borderRadius: 999, fontWeight: 700, fontSize: 15, textDecoration: 'none', boxShadow: '0 6px 20px rgba(0,0,0,0.35)' }}
          >
            <span aria-hidden="true">⬇</span> Κατέβασε το βιβλίο (PDF)
          </a>
          <p style={{ color: '#cbd5e1', fontSize: 12, marginTop: 10 }}>Εξώφυλλο · το PDF κατεβαίνει από την Ψηφιακή Βιβλιοθήκη «Μελίσπη»</p>
        </div>
      </div>
    </div>
  );
}
