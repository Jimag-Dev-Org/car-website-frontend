import { NextRequest, NextResponse } from 'next/server';

// A strict CSP with a fresh nonce per request: only scripts Next.js renders
// with that nonce run, so injected markup can't execute. Origins come from
// runtime env, so one image serves every environment.
export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const dev = process.env.NODE_ENV === 'development';
  const images = process.env.IMAGE_ORIGIN ?? '';
  // Only the admin upload page talks to S3 directly from the browser.
  const uploads = process.env.ADMIN_ENABLED === 'true' ? process.env.UPLOAD_ORIGIN ?? '' : '';

  const csp = [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? ` 'unsafe-eval'` : ''}`,
    `style-src 'self' 'nonce-${nonce}'`,
    // React renders style={{...}} as attributes. Inline style attributes can't
    // run code; the alternative is moving every style to CSS files first.
    `style-src-attr 'unsafe-inline'`,
    `img-src 'self' data: blob: ${images}`,
    `connect-src 'self' ${uploads}`,
    `font-src 'self'`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
    dev ? '' : 'upgrade-insecure-requests',
  ].filter(Boolean).join('; ').replace(/\s{2,}/g, ' ');

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set('Content-Security-Policy', csp);
  return response;
}

export const config = {
  matcher: [
    {
      source: '/((?!api|_next/static|_next/image|favicon.ico).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
};
