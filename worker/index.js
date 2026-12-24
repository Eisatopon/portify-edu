// Cloudflare Worker for portify.gr. The site is static files (out/), which
// Cloudflare serves directly; only /api/* and the Google file reach this code (see wrangler.jsonc).
import { handleAiChat } from './aiChat.js';

// Search Console ownership file. Served here because the asset server would
// redirect the .html address, and Google expects a direct answer.
const GOOGLE_FILE = '/google77acd5241529399d.html';

export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url);
    if (pathname === '/api/ai-chat') {
      if (req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { Allow: 'POST' } });
      return handleAiChat(req, env);
    }
    if (pathname === GOOGLE_FILE) {
      return new Response(`google-site-verification: ${GOOGLE_FILE.slice(1)}`, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    }
    if (pathname.startsWith('/api/')) return new Response('Not found', { status: 404 });
    return env.ASSETS.fetch(req);
  },
};
