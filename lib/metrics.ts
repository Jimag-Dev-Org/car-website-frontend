import {
  Counter,
  Histogram,
  Registry,
  collectDefaultMetrics,
} from 'prom-client';

// Next.js re-evaluates modules on hot reload in development, and prom-client
// throws if a metric name is registered twice. Hanging the registry off
// globalThis makes it a true singleton per process.
const globalForMetrics = globalThis as unknown as {
  jimagRegistry?: Registry;
  jimagHttpRequests?: Counter<'method' | 'route' | 'status_code'>;
  jimagHttpDuration?: Histogram<'method' | 'route' | 'status_code'>;
};

export const register =
  globalForMetrics.jimagRegistry ?? new Registry();

if (!globalForMetrics.jimagRegistry) {
  globalForMetrics.jimagRegistry = register;
  collectDefaultMetrics({ register });
}

// Names and labels match inventory-svc exactly, so one AnalysisTemplate and one
// set of SLO rules work for both services.
export const httpRequestsTotal =
  globalForMetrics.jimagHttpRequests ??
  new Counter({
    name: 'http_requests_total',
    help: 'Total number of HTTP requests',
    labelNames: ['method', 'route', 'status_code'] as const,
    registers: [register],
  });
globalForMetrics.jimagHttpRequests = httpRequestsTotal;

export const httpRequestDurationSeconds =
  globalForMetrics.jimagHttpDuration ??
  new Histogram({
    name: 'http_request_duration_seconds',
    help: 'HTTP request duration in seconds',
    labelNames: ['method', 'route', 'status_code'] as const,
    buckets: [0.05, 0.1, 0.3, 0.5, 1, 2, 5],
    registers: [register],
  });
globalForMetrics.jimagHttpDuration = httpRequestDurationSeconds;

/**
 * Wraps a server component's data fetching so it is counted and timed.
 *
 * Next.js 14.2 middleware runs on the Edge runtime, where prom-client cannot
 * run, and `instrumentation.ts` fires once at startup rather than per request.
 * Explicit instrumentation at the render boundary is the mechanism that works
 * without an experimental flag.
 *
 * It measures server render time, not the browser's view of the request — close
 * enough for canary analysis, which is looking for a version that got suddenly
 * worse rather than an exact user-facing number.
 */
export async function observed<T>(
  route: string,
  fn: () => Promise<T>,
): Promise<T> {
  const done = httpRequestDurationSeconds.startTimer({ method: 'GET', route });
  try {
    const result = await fn();
    httpRequestsTotal.inc({ method: 'GET', route, status_code: '200' });
    done({ status_code: '200' });
    return result;
  } catch (error) {
    httpRequestsTotal.inc({ method: 'GET', route, status_code: '500' });
    done({ status_code: '500' });
    throw error;
  }
}
