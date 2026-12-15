import tagRedirects from './src/data/tagRedirects.json' with { type: 'json' };

/** @type {import('next').NextConfig} */
const nextConfig = {
  // All images are small local static files (public/covers, public/previews),
  // so serve them as-is. This keeps the site off Vercel's Image Optimization
  // quota — when it ran out, every cover answered 402 and showed blank.
  images: { unoptimized: true },
  // Tag pages used to be one per word form ("τριγωνο", "τριγωνων"); each old
  // address now leads to the topic that replaced it.
  async redirects() {
    return Object.entries(tagRedirects).map(([from, to]) => ({
      source: `/tag/${from}`, destination: `/tag/${to}`, permanent: true,
    }));
  },
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      ],
    }];
  },
  // Ship only the psma-shards directory with the ai-chat function's deployment
  // bundle — it reads shard files with fs at request time (see app/api/ai-chat/route.js),
  // which Next's default static-import tracing can't discover on its own.
  outputFileTracingIncludes: {
    'app/api/ai-chat/route': ['./src/data/psma-shards/**/*.json'],
  },
};
export default nextConfig;
