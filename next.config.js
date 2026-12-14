/** @type {import('next').NextConfig} */
const securityHeaders = [
  // The ALB terminates TLS; this tells browsers never to try plain HTTP.
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
];

module.exports = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Self-contained server with only the modules it imports: no npm, no
  // devDependencies in the runtime image.
  output: 'standalone',
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};
