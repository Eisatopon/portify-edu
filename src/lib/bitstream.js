// src/lib/bitstream.js — tiny, dependency-free helper so client components can
// read a book's bitstream id without importing the ΨΜΑ dataset (src/lib/psma.js).
const BSID_RE = /\/bitstream\/20\.500\.14040\/(\d+)\//;

export function getBitstreamId(pdfUrl) {
  if (!pdfUrl) return null;
  const m = String(pdfUrl).match(BSID_RE);
  return m ? m[1] : null;
}
