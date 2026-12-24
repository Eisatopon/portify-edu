/** @type {import('next').NextConfig} */
const nextConfig = {
  // The whole site is built to static files in out/ and served by Cloudflare
  // (wrangler.jsonc). Redirects and security headers live in
  // scripts/prepareStatic.cjs, the AI assistant in worker/.
  output: 'export',
  images: { unoptimized: true },
};
export default nextConfig;
