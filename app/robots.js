// app/robots.js — robots.txt (www canonical)
export const dynamic = 'force-static';

export default function robots() {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/api/'] }],
    sitemap: 'https://www.portify.gr/sitemap.xml',
    host: 'https://www.portify.gr',
  };
}
