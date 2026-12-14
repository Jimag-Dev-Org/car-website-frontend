'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createCar } from '../../../../lib/api';

// This is the path real listings take into production. The seed script is
// dev-only — it truncates the table before inserting — so without this form
// there is no way to add a car to a live environment.
export default function NewCar() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const form = new FormData(e.currentTarget);
    const priceDollars = Number(form.get('price'));

    try {
      const car = await createCar({
        vin: String(form.get('vin')).toUpperCase().trim(),
        make: String(form.get('make')).trim(),
        model: String(form.get('model')).trim(),
        year: Number(form.get('year')),
        // The API stores cents. Converting here keeps the integer-money rule in
        // one place and lets the form show a normal price field.
        priceCents: Math.round(priceDollars * 100),
        mileage: Number(form.get('mileage')),
        color: String(form.get('color') || '') || undefined,
        condition: String(form.get('condition') || '') || undefined,
        description: String(form.get('description') || '') || undefined,
      });
      // Straight to photos: a listing without images is not finished, and this
      // is the only path to add them.
      router.push(`/admin/cars/${car.id}/images`);
    } catch (err) {
      // The API returns class-validator messages; showing them beats a generic
      // failure the user cannot act on.
      setError(err instanceof Error ? err.message : 'Could not save the listing');
      setSaving(false);
    }
  }

  return (
    <main style={{ padding: 24, maxWidth: 640 }}>
      <h1>New listing</h1>

      {error && (
        <p role="alert" style={{ color: '#b00020', marginBottom: 16 }}>
          {error}
        </p>
      )}

      <form onSubmit={onSubmit}>
        <Field label="VIN" name="vin" required minLength={17} maxLength={17}
               hint="17 characters. I, O and Q are not valid in a VIN." />
        <Field label="Make" name="make" required />
        <Field label="Model" name="model" required />
        <Field label="Year" name="year" type="number" required
               min={1900} max={new Date().getFullYear() + 2} />
        <Field label="Price (USD)" name="price" type="number" required min={0} step="0.01" />
        <Field label="Mileage" name="mileage" type="number" required min={0} />
        <Field label="Colour" name="color" />

        <label style={{ display: 'block', marginBottom: 12 }}>
          <span style={{ display: 'block', marginBottom: 4 }}>Condition</span>
          <select name="condition" defaultValue="used" style={inputStyle}>
            <option value="new">New</option>
            <option value="used">Used</option>
            <option value="certified">Certified</option>
          </select>
        </label>

        <label style={{ display: 'block', marginBottom: 16 }}>
          <span style={{ display: 'block', marginBottom: 4 }}>Description</span>
          <textarea name="description" rows={4} maxLength={5000} style={inputStyle} />
        </label>

        <button type="submit" disabled={saving} style={buttonStyle}>
          {saving ? 'Saving…' : 'Create listing'}
        </button>
      </form>
    </main>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%', padding: 8, border: '1px solid #ccc', borderRadius: 4,
};

const buttonStyle: React.CSSProperties = {
  padding: '10px 20px', border: 0, borderRadius: 4,
  background: '#111', color: '#fff', cursor: 'pointer',
};

function Field({
  label, name, hint, ...rest
}: { label: string; name: string; hint?: string } &
   React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label style={{ display: 'block', marginBottom: 12 }}>
      <span style={{ display: 'block', marginBottom: 4 }}>{label}</span>
      <input name={name} style={inputStyle} {...rest} />
      {hint && (
        <small style={{ color: '#666', display: 'block', marginTop: 4 }}>{hint}</small>
      )}
    </label>
  );
}
