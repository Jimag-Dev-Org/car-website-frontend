import { notFound } from 'next/navigation';

// Admin pages exist only where ADMIN_ENABLED=true (dev). In prod they 404 until
// v0.2.0 puts them behind Cognito sign-in and the admins group. The API also
// refuses writes there, so this hides the UI rather than being the only guard.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  if (process.env.ADMIN_ENABLED !== 'true') notFound();
  return <>{children}</>;
}
