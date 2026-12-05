import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCar, dollars } from '../../../lib/api';
import { observed } from '../../../lib/metrics';

export default async function CarDetail(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const car = await observed('/cars/:id', () => getCar(id));
  if (!car) notFound();
  // The detail response includes every image with its CDN URL.
  const images = car.images.filter((im) => im.url);
  const adminEnabled = process.env.ADMIN_ENABLED === 'true';

  return (
    <main style={{ padding: 24, maxWidth: 900, margin: '0 auto' }}>
      <Link href="/" style={{ textDecoration: 'none' }}>← Back</Link>

      {/* simple gallery */}
      {images.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12, marginTop: 12 }}>
          <img
            src={images[0].url}
            alt={images[0].altText || ''}
            style={{ width: '100%', height: 360, objectFit: 'cover', borderRadius: 8 }}
          />
          <div style={{ display: 'grid', gridTemplateRows: 'repeat(3, 1fr)', gap: 8 }}>
            {images.slice(1, 4).map((im) => (
              <img
                key={im.id}
                src={im.url}
                alt={im.altText || ''}
                style={{ width: '100%', height: 110, objectFit: 'cover', borderRadius: 8 }}
              />
            ))}
          </div>
        </div>
      )}

      <h1 style={{ marginTop: 12 }}>{car.year} {car.make} {car.model}</h1>
      <div style={{ marginTop: 8, fontSize: 18, fontWeight: 700 }}>{dollars(car.priceCents)}</div>
      <ul style={{ marginTop: 12, color: '#444' }}>
        <li>VIN: {car.vin}</li>
        <li>Mileage: {car.mileage.toLocaleString()} miles</li>
        {car.color && <li>Color: {car.color}</li>}
        {car.condition && <li>Condition: {car.condition}</li>}
      </ul>
      {car.description && <p style={{ marginTop: 12 }}>{car.description}</p>}
      {adminEnabled && (
        <p style={{ marginTop: 24 }}>
          <a href={`/admin/cars/${id}/images`}>Edit photos</a>
        </p>
      )}
    </main>
  );
}
