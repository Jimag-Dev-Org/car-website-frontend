// The browser and the server reach the API differently. The server calls
// inventory-svc over cluster DNS (runtime env); the browser uses the same
// origin, because the Ingress routes /api to inventory-svc.
//
// Nothing here is NEXT_PUBLIC_*: those are baked into the bundle at build time,
// which would make the dev image different from the prod image. Image URLs come
// from the API instead, already resolved against the CDN.
const isServer = typeof window === 'undefined';
export const API_BASE = isServer
  ? process.env.INTERNAL_API_BASE ?? 'http://localhost:3001/api'
  : '/api';

export type CarImage = { id: string; s3KeyOriginal: string; altText?: string | null; order: number; url?: string };

export type Car = {
  id: string; vin: string; make: string; model: string; year: number;
  priceCents: number; mileage: number; color?: string | null; condition?: string | null;
  description?: string | null; images: CarImage[]; primaryImageUrl?: string;
};

export type CarsResponse = { items: Car[]; page: number; pageSize: number; total: number };

function qs(params: Record<string, unknown>) {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') s.append(k, String(v));
  }
  return s.toString();
}

export async function getCars(params: Record<string, string | number | undefined> = {}) {
  const query = qs(params);
  const res = await fetch(`${API_BASE}/cars${query ? `?${query}` : ''}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Failed to fetch cars (${res.status})`);
  return res.json() as Promise<CarsResponse>;
}

export async function getCar(id: string) {
  const res = await fetch(`${API_BASE}/cars/${encodeURIComponent(id)}`, { cache: 'no-store' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Failed to fetch car (${res.status})`);
  return res.json() as Promise<Car>;
}

export function dollars(cents: number) {
  return (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
}

export type CarInput = {
  vin: string; make: string; model: string; year: number; priceCents: number;
  mileage: number; color?: string; condition?: string; description?: string;
};

async function writeJson<T>(path: string, method: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
  });
  if (!res.ok) {
    // class-validator returns an array of messages; show them, not "Bad Request".
    let detail = res.statusText;
    try {
      const parsed = await res.json();
      detail = Array.isArray(parsed.message) ? parsed.message.join(', ') : parsed.message ?? detail;
    } catch { /* not JSON */ }
    throw new Error(detail);
  }
  return (res.status === 204 ? null : await res.json()) as T;
}

export const createCar = (input: CarInput) => writeJson<Car>('/cars', 'POST', input);
export const updateCar = (id: string, input: Partial<Omit<CarInput, 'vin'>>) =>
  writeJson<Car>(`/cars/${id}`, 'PATCH', input);
export const deleteCar = (id: string) => writeJson<null>(`/cars/${id}`, 'DELETE');

// Upload a photo: the API returns a presigned POST policy, the browser sends
// the file straight to S3, then the API records it against the listing.
export async function uploadImage(carId: string, file: File, altText?: string) {
  const sig = await writeJson<{ url: string; fields: Record<string, string>; key: string; maxBytes: number }>(
    `/cars/${carId}/images/presign`, 'POST', { contentType: file.type },
  );
  if (file.size > sig.maxBytes) throw new Error(`File is larger than ${sig.maxBytes / 1024 / 1024}MB`);

  const form = new FormData();
  for (const [k, v] of Object.entries(sig.fields)) form.append(k, v);
  form.append('file', file); // must be the last field in an S3 POST
  const s3 = await fetch(sig.url, { method: 'POST', body: form });
  if (!s3.ok) throw new Error(`Upload rejected by storage (${s3.status})`);

  return writeJson<CarImage>(`/cars/${carId}/images`, 'POST', { key: sig.key, altText });
}
