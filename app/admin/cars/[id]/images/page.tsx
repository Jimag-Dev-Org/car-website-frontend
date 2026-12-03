'use client';

import { useState } from 'react';
import { presignUpload, registerImage } from '../../../../../lib/api';

// Uploads go straight from the browser to S3 with a presigned URL — the bytes
// never pass through this app or through inventory-svc. Reads come back through
// CloudFront, since the bucket itself blocks all public access.
//
// Previously gated behind NEXT_PUBLIC_ENABLE_LOCAL_UPLOADS, which meant a
// freshly created listing had no route to add photos at all.
export default function UploadImages({ params }: { params: { id: string } }) {
  const [status, setStatus] = useState<string>('');
  const [done, setDone] = useState(false);

  async function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || !files.length) return;

    for (const file of Array.from(files)) {
      try {
        setStatus(`Presigning ${file.name}...`);
        const sig = await presignUpload(params.id, file);

        setStatus(`Uploading ${file.name} to S3...`);
        const put = await fetch(sig.url, { method: 'PUT', headers: sig.headers, body: file });
        if (!put.ok) { setStatus(`Upload failed (${put.status}): ${file.name}`); return; }

        setStatus(`Registering ${file.name}...`);
        await registerImage(params.id, sig.key, file.name);

        setStatus(`Uploaded ${file.name}`);
      } catch (err: any) {
        setStatus(`Error: ${err?.message || 'unknown error'}`);
        return;
      }
    }
    setStatus('Done.');
    setDone(true);
  }

  return (
    <main style={{ padding: 24, maxWidth: 720, margin: '0 auto' }}>
      <h1>Photos</h1>
      <p style={{ color: '#666' }}>Listing {params.id}</p>

      <input type="file" multiple accept="image/*" onChange={onFiles} />
      <p style={{ marginTop: 12 }} role="status">{status}</p>

      <p style={{ marginTop: 16 }}>
        <a href={`/cars/${params.id}`}>
          {done ? '→ View the listing' : '→ Skip for now'}
        </a>
      </p>
    </main>
  );
}
