/** @type {import('next').NextConfig} */
const nextConfig = {
  // All images are small local static files (public/covers, public/previews),
  // so serve them as-is. This keeps the site off Vercel's Image Optimization
  // quota — when it ran out, every cover answered 402 and showed blank.
  images: { unoptimized: true },
  // Ship only the psma-shards directory with the ai-chat function's deployment
  // bundle — it reads shard files with fs at request time (see app/api/ai-chat/route.js),
  // which Next's default static-import tracing can't discover on its own.
  outputFileTracingIncludes: {
    'app/api/ai-chat/route': ['./src/data/psma-shards/**/*.json'],
  },
};
export default nextConfig;
