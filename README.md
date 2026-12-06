# car-website-frontend (Jimag Autos Marketplace)

Next.js 16 (App Router) on Node 24. Public listing and detail pages, plus admin pages that only exist in dev for now.

## Routes

- `/`: listings with filters, sort and pagination. Cover photos come from the API's `primaryImageUrl`.
- `/cars/[id]`: detail page and gallery.
- `/admin/cars/new`, `/admin/cars/[id]/images`: **404 unless `ADMIN_ENABLED=true`**. In v0.2.0 they move behind Cognito sign-in.
- `/api/healthz`, `/api/metrics`: probes and Prometheus. The Ingress sends public `/api` to inventory-svc, so these are reachable only inside the cluster.

## Configuration

Runtime env only. There are no `NEXT_PUBLIC_*` values, so the same image runs in dev and prod.

| Variable | Purpose |
| --- | --- |
| `INTERNAL_API_BASE` | Server-side API URL (cluster DNS), e.g. `http://inventory-svc/api` |
| `IMAGE_ORIGIN` | CDN origin, allowed in the CSP `img-src` |
| `SITE_NAME` | Page title |
| `ADMIN_ENABLED`, `UPLOAD_ORIGIN` | Dev only: admin pages, and the S3 origin the browser uploads to |

The browser always calls the same-origin `/api`.

## Security

`proxy.ts` sets a strict Content Security Policy with a new nonce on every request, so only scripts Next.js rendered can run. `next.config.js` adds HSTS, `X-Frame-Options: DENY`, nosniff, and referrer and permissions policies.
Inline style *attributes* are allowed (`style-src-attr`) because React renders `style={{}}`; inline scripts are not.

## Running locally

```bash
nvm use && npm ci
INTERNAL_API_BASE=http://localhost:3001/api ADMIN_ENABLED=true npm run dev
```

## Pipeline

Same trunk-based flow as inventory-svc: PR checks, build, Trivy (blocking), and a container smoke test. On merge to main: push `sha-<commit>`, sign, SBOM, then auto-deploy to dev through a GitOps PR. A release tags the same digest and opens a prod PR that needs approval. Details and required repo settings are in the inventory-svc README.
