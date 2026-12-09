// Fast PDF proxy with Range support + AGGRESSIVE Vercel Edge Cache.
// After first visitor loads a PDF, all next visitors get it from Vercel CDN instantly.

export const runtime = 'edge';

const ALLOWED_HOST = 'ebooksdl.cti.gr';

// Only https PDFs under /bitstream/ on the source library are proxied. The host
// is compared exactly — a substring test would also accept
// "https://evil.example/?x=ebooksdl.cti.gr" and turn this route into an open proxy.
function parseSourceUrl(raw) {
  if (!raw) return null;
  let u;
  try { u = new URL(raw); } catch { return null; }
  if (u.protocol !== 'https:' || u.hostname !== ALLOWED_HOST) return null;
  if (u.port || u.username || u.password) return null;
  if (!u.pathname.startsWith('/bitstream/') || !u.pathname.toLowerCase().endsWith('.pdf')) return null;
  return u.toString();
}

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const url = parseSourceUrl(searchParams.get('url'));
  if (!url) {
    return new Response('Invalid URL', { status: 400 });
  }
  const wantsDownload = searchParams.get('dl') === '1';
  const rawName = (searchParams.get('name') || 'portify-vivlio').replace(/[^\w.\-]+/g, '_').slice(0, 80);
  const fileName = rawName.toLowerCase().endsWith('.pdf') ? rawName : `${rawName}.pdf`;

  const range = req.headers.get('range');

  // Use Next.js fetch cache — Vercel Data Cache stores upstream response
  let upstream;
  try {
    upstream = await fetch(url, {
      headers: range ? { Range: range } : {},
      redirect: 'error', // never follow the source to another host
      // Range requests can't be cached as a single entry, so only cache full requests
      cache: range ? 'no-store' : 'force-cache',
      next: range ? undefined : { revalidate: 604800 }, // 7 days
    });
  } catch {
    return new Response('Upstream error', { status: 502 });
  }

  if (!upstream.ok && upstream.status !== 206) {
    return new Response('Upstream error', { status: 502 });
  }

  const headers = new Headers({
    'Content-Type': 'application/pdf',
    'Content-Disposition': wantsDownload ? `attachment; filename="${fileName}"` : 'inline',
    'Accept-Ranges': 'bytes',
    // Browser cache: 7 days
    'Cache-Control': 'public, max-age=604800, immutable',
    // Vercel Edge CDN cache: 7 days (this is the key!)
    'CDN-Cache-Control': 'public, s-maxage=604800, max-age=604800',
    'Vercel-CDN-Cache-Control': 'public, s-maxage=604800, max-age=604800',
  });

  for (const h of ['content-length', 'content-range', 'etag', 'last-modified']) {
    const v = upstream.headers.get(h);
    if (v) headers.set(h, v);
  }

  return new Response(upstream.body, { status: upstream.status, headers });
}
