// scripts/prepareStatic.cjs — runs after `next build` and adds to out/ what
// Cloudflare needs next to the static pages:
//   _redirects  old /tag/ addresses → the topic that replaced them
//   _headers    security headers, content type of the per-book share images
//   psma/*.json the ΨΜΑ list of each book, read by the AI assistant
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const out = path.join(root, 'out');
const read = f => JSON.parse(fs.readFileSync(path.join(root, 'src', 'data', f), 'utf8'));

const redirects = Object.entries(read('tagRedirects.json'));
fs.writeFileSync(path.join(out, '_redirects'), redirects.map(([a, b]) => `/tag/${a} /tag/${b} 308`).join('\n') + '\n');

fs.writeFileSync(path.join(out, '_headers'), `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
/_next/static/*
  Cache-Control: public, max-age=31536000, immutable
/book/:slug/opengraph-image*
  Content-Type: image/png
/psma/*
  X-Robots-Tag: noindex
`);

const dir = path.join(out, 'psma');
fs.mkdirSync(dir, { recursive: true });
let shards = 0;
for (const [id, items] of Object.entries(read('psma.json'))) {
  if (!/^\d+$/.test(id)) continue;
  fs.writeFileSync(path.join(dir, `${id}.json`), JSON.stringify(items));
  shards++;
}
console.log(`out/: ${redirects.length} redirects, ${shards} ΨΜΑ files`);
