'use client';

import { use, useState } from 'react';
import { uploadImage } from '../../../../../lib/api';

const ACCEPT = 'image/jpeg,image/png,image/webp,image/avif';

// Files go straight from the browser to S3 under a presigned POST policy; the
// bytes never pass through this app or the API. Buyers see them via CloudFront.
export default function UploadImages(props: { params: Promise<{ id: string }> }) {
  const { id } = use(props.params);
  const [status, setStatus] = useState('');
  const [done, setDone] = useState(false);

  async function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files?.length) return;

    for (const file of Array.from(files)) {
      try {
        setStatus(`Uploading ${file.name}...`);
        await uploadImage(id, file, file.name);
      } catch (err) {
        setStatus(`${file.name}: ${err instanceof Error ? err.message : 'upload failed'}`);
        return;
      }
    }
    setStatus('Done.');
    setDone(true);
  }

  return (
    <main style={{ padding: 24, maxWidth: 720, margin: '0 auto' }}>
      <h1>Photos</h1>
      <p style={{ color: '#666' }}>Listing {id}. JPEG, PNG, WebP or AVIF, up to 10MB each.</p>
      <input type="file" multiple accept={ACCEPT} onChange={onFiles} />
      <p style={{ marginTop: 12 }} role="status">{status}</p>
      <p style={{ marginTop: 16 }}>
        <a href={`/cars/${id}`}>{done ? '→ View the listing' : '→ Skip for now'}</a>
      </p>
    </main>
  );
}
