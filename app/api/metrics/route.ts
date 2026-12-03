import { register } from '../../../lib/metrics';

// Must run on Node: prom-client uses Node APIs that do not exist on the Edge
// runtime, which is where Next.js 14.2 puts middleware.
export const runtime = 'nodejs';

// Prometheus needs the current value on every scrape, not a cached one.
export const dynamic = 'force-dynamic';

export async function GET() {
  return new Response(await register.metrics(), {
    status: 200,
    headers: {
      'Content-Type': register.contentType,
      'Cache-Control': 'no-store',
    },
  });
}
