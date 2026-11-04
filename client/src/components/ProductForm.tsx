'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Check, CircleAlert, ImagePlus, Info, LoaderCircle, Save } from 'lucide-react';
import { fuelLabel, type Product } from '@/lib/api';
import { requestJson } from '@/lib/http';
import VehicleImage from './VehicleImage';

const input = 'input';

function validImage(value: string) {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password;
  } catch {
    return false;
  }
}

// Shared form used by /admin/add-product and /admin/edit-product/[id].
// Client-side validation mirrors the server-side rules (name, price as EUR
// -> sent as cents, description, image URL, stock, category).
export default function ProductForm({ product }: { product?: Product }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(product?.image ?? '');
  const [descriptionLength, setDescriptionLength] = useState(product?.description.length ?? 0);
  const submitting = useRef(false);
  const errorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting.current) return;
    setError('');
    const fd = new FormData(e.currentTarget);
    const image = String(fd.get('image')).trim();
    if (!validImage(image)) {
      setError('Please use a valid HTTP or HTTPS image URL without embedded credentials.');
      return;
    }
    const body = {
      name: String(fd.get('name')).trim(),
      brand: String(fd.get('brand')).trim(),
      price: Math.round(parseFloat(String(fd.get('price'))) * 100),
      description: String(fd.get('description')).trim(),
      image,
      stock: Number(fd.get('stock')),
      category: String(fd.get('category')).trim(),
      year: fd.get('year') ? Number(fd.get('year')) : undefined,
      fuel: String(fd.get('fuel')),
      mileage: Number(fd.get('mileage')),
    };
    if (!body.name || !body.brand || !body.description || !body.category) {
      setError('Name, brand, description and category are required');
      return;
    }
    if (!Number.isSafeInteger(body.price) || body.price < 0) {
      setError('Please enter a valid price of zero or more.');
      return;
    }
    if (!Number.isSafeInteger(body.stock) || body.stock < 0 || !Number.isSafeInteger(body.mileage) || body.mileage < 0) {
      setError('Stock and mileage must be whole numbers of zero or more.');
      return;
    }
    if (body.year !== undefined && (!Number.isInteger(body.year) || body.year < 1900 || body.year > 2100)) {
      setError('Please enter a model year between 1900 and 2100.');
      return;
    }

    submitting.current = true;
    setBusy(true);
    try {
      await requestJson(
        product ? `/api/admin/products/${product._id}` : '/api/admin/products',
        {
          method: product ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      );
      router.push(`/admin?notice=${product ? 'updated' : 'created'}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setBusy(false);
      submitting.current = false;
    }
  };

  return (
    <form onSubmit={submit} className="product-editor" aria-busy={busy}>
      <fieldset disabled={busy} className="editor-fields" aria-label="Vehicle listing details">
        <section className="panel editor-section">
          <p className="eyebrow">01 / The basics</p><h2>Introduce the car.</h2><p className="editor-intro">A clear name and the right category make a good first impression.</p>
          <div className="editor-grid">
            <label className="field">Model name *<input name="name" required maxLength={120} defaultValue={product?.name} placeholder="e.g. Golf 8 GTI" className={input} /></label>
            <label className="field">Make *<input name="brand" required maxLength={60} defaultValue={product?.brand} placeholder="e.g. Volkswagen" className={input} /></label>
            <label className="field">Body style *<input name="category" list="body-styles" required maxLength={60} defaultValue={product?.category} placeholder="Choose or enter a style" className={input} /><datalist id="body-styles">{['Sedan', 'SUV', 'Hatchback', 'Estate', 'Coupe'].map((category) => <option key={category} value={category} />)}</datalist></label>
            <label className="field">Model year<input name="year" type="number" min="1900" max="2100" step="1" defaultValue={product?.year} placeholder="e.g. 2024" className={input} /></label>
          </div>
        </section>
        <section className="panel editor-section">
          <p className="eyebrow">02 / The details</p><h2>Price it. Specify it.</h2><p className="editor-intro">Enter the full price in euros. Stock determines availability in the collection.</p>
          <div className="editor-grid">
            <label className="field">Price (EUR) *<input name="price" type="number" step="0.01" min="0" required defaultValue={product ? product.price / 100 : ''} placeholder="e.g. 38900.00" className={input} /><span className="field-hint">Stored in cents automatically. Use up to two decimal places.</span></label>
            <label className="field">Available stock *<input name="stock" type="number" min="0" step="1" required defaultValue={product?.stock ?? 0} className={input} /><span className="field-hint">Set to 0 to show the car as out of stock.</span></label>
            <label className="field">Fuel type<select name="fuel" defaultValue={product?.fuel ?? 'petrol'} className={input}>{['petrol', 'diesel', 'electric', 'hybrid', 'lpg'].map((fuel) => <option key={fuel} value={fuel}>{fuelLabel(fuel)}</option>)}</select></label>
            <label className="field">Mileage (km)<input name="mileage" type="number" min="0" step="1" defaultValue={product?.mileage ?? 0} className={input} /><span className="field-hint">Enter 0 for a new vehicle.</span></label>
          </div>
        </section>
        <section className="panel editor-section">
          <p className="eyebrow">03 / The full picture</p><h2>Bring the listing to life.</h2><p className="editor-intro">Use an accurate photograph and a useful description of the car.</p>
          <div className="editor-grid">
            <label className="field editor-full">Image URL *<input name="image" type="url" required placeholder="Paste a direct HTTPS image URL" defaultValue={product?.image} onBlur={(event) => setPreview(validImage(event.target.value.trim()) ? event.target.value.trim() : '')} className={input} /><span className="field-hint">The preview updates when you leave this field. Use a publicly accessible image you have permission to display.</span></label>
            <label className="field editor-full">Description *<textarea name="description" required rows={5} maxLength={2000} defaultValue={product?.description} onChange={(event) => setDescriptionLength(event.target.value.length)} placeholder="Describe the specification, key equipment and condition. Keep it factual and helpful." className={input} /><span className="field-hint description-count">{descriptionLength.toLocaleString('en-IE')} / 2,000 characters</span></label>
          </div>
        </section>
        {error && <div ref={errorRef} tabIndex={-1} className="error-message" role="alert"><CircleAlert size={17} aria-hidden="true" />{error}</div>}
        <div className="editor-actions"><p>* Required fields</p><button type="button" className="button button-outline" onClick={() => router.push('/admin')}>Cancel</button><button type="submit" className="button button-dark">{busy ? <LoaderCircle size={16} className="spinner" aria-hidden="true" /> : <Save size={16} aria-hidden="true" />}{busy ? 'Saving your listing…' : product ? 'Save changes' : 'Publish listing'}</button></div>
      </fieldset>
      <aside className="editor-sidebar">
        <div className="panel editor-preview"><h2>Photo preview</h2>{preview ? <VehicleImage key={preview} className="editor-preview-image"><Image src={preview} alt="Vehicle listing preview" width={600} height={420} unoptimized /></VehicleImage> : <div className="editor-image-placeholder"><ImagePlus size={32} strokeWidth={1.5} aria-hidden="true" /><p>Your car&apos;s first impression.</p><span>Add an image URL to see a preview.</span></div>}</div>
        <div className="editor-tips"><p className="eyebrow">A great listing starts with</p><ul><li><Check size={15} aria-hidden="true" /> The exact model and trim</li><li><Check size={15} aria-hidden="true" /> An accurate price and stock count</li><li><Check size={15} aria-hidden="true" /> Clear, representative photography</li><li><Check size={15} aria-hidden="true" /> A helpful, honest description</li></ul><p className="info-message"><Info size={15} aria-hidden="true" />{product ? 'Saving publishes your changes to the catalogue. Detail pages refresh within about a minute.' : 'Publishing adds this car to the live catalogue. Double-check the details before you save.'}</p></div>
      </aside>
    </form>
  );
}
