import { headers } from 'next/headers';

export const metadata = {
  title: process.env.SITE_NAME ?? 'Jimag Autos Marketplace',
  description: 'Browse and inquire. No payments online yet.',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Reading headers makes every page render per request, which the CSP nonce
  // requires: Next.js stamps it onto its own scripts.
  await headers();
  return <html lang="en"><body>{children}</body></html>;
}
