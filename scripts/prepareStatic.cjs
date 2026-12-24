// scripts/prepareStatic.cjs — runs after `next build` and adds to out/ what
// Cloudflare needs next to the static pages:
//   _redirects  old /tag/ addresses → the topic that replaced them
//   _headers    security headers, content type of the per-book share images
//   covers/s/   120px covers for the book rows
//   psma/*.json the ΨΜΑ list of each book, read by the AI assistant
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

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
// Next names its preload files like «__next.$d$slug.txt», and Cloudflare answers
// addresses with a «$» with an endless redirect. Use «_» in the names, both on
// disk and in the script that asks for them.
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const chunks = walk(path.join(out, '_next', 'static')).filter(f => f.endsWith('.js'));
const maker = /return`__next\$\{(\w+)\.replace\(\/\\\/\/g,"\."\)\}\.txt`/;
const hit = chunks.filter(f => maker.test(fs.readFileSync(f, 'utf8')));
let renamed = 0;
if (hit.length) {
  // The changed scripts also get a new name: browsers keep the old ones for a year.
  const names = hit.map(f => {
    const name = path.basename(f);
    const fresh = name.replace(/\.js$/, '-p1.js');
    fs.writeFileSync(path.join(path.dirname(f), fresh), fs.readFileSync(f, 'utf8').replace(maker, 'return`__next${$1.replace(/\\//g,".").replace(/\\$/g,"_")}.txt`'));
    fs.unlinkSync(f);
    return [name, fresh];
  });
  for (const f of walk(out)) {
    if (!/\.(html|txt|js|json)$/.test(f)) continue;
    const before = fs.readFileSync(f, 'utf8');
    const after = names.reduce((text, [name, fresh]) => text.replaceAll(name, fresh), before);
    if (after !== before) fs.writeFileSync(f, after);
  }
  for (const f of walk(out)) {
    const base = path.basename(f);
    if (base.startsWith('__next.') && base.includes('$')) {
      fs.renameSync(f, path.join(path.dirname(f), base.replace(/\$/g, '_')));
      renamed++;
    }
  }
} else {
  console.warn('prepareStatic: Next no longer builds preload names this way; pages still open, only without preloading.');
}

async function smallCovers() {
  const from = path.join(root, 'public', 'covers');
  const to = path.join(out, 'covers', 's');
  fs.mkdirSync(to, { recursive: true });
  const files = fs.readdirSync(from).filter(f => f.endsWith('.jpg'));
  await Promise.all(files.map(f => sharp(path.join(from, f)).resize({ width: 120 }).jpeg({ quality: 72, mozjpeg: true }).toFile(path.join(to, f))));
  return files.length;
}

smallCovers().then(covers => {
  console.log(`out/: ${redirects.length} redirects, ${shards} ΨΜΑ files, ${covers} small covers, ${renamed} preload files renamed`);
}).catch(e => { console.error(e); process.exit(1); });
