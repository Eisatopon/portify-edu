// src/lib/cover.js — Local cover thumbnails.
// Covers are small static JPEGs in /public/covers (240px wide, built from the
// page-1 previews by scripts/buildCovers.py). They are served as plain static
// files, so they never depend on the Image Optimization quota or on the
// source library being reachable.
import coverIds from '@/src/data/coverIds.json';
import { getBitstreamId } from '@/src/lib/bitstream';

const HAVE = new Set(coverIds);

/** Path of the small cover for a book, or null when none exists. */
export function coverSrc(book) {
  const id = getBitstreamId(book?.pdfUrl);
  return id && HAVE.has(id) ? `/covers/${id}.jpg` : null;
}

/** Path of the 120px-wide cover used in rows and search results, or null.
 *  The files are made at build time by scripts/prepareStatic.cjs. */
export function smallCoverSrc(book) {
  const src = coverSrc(book);
  return src && process.env.NODE_ENV === 'production' ? src.replace('/covers/', '/covers/s/') : src;
}

/** Path of the larger page-1 preview (567px wide), or null. */
export function previewSrc(book) {
  const id = getBitstreamId(book?.pdfUrl);
  return id && HAVE.has(id) ? `/previews/${id}.jpg` : null;
}
