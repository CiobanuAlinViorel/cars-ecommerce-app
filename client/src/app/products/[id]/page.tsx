import Link from 'next/link';
import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpRight, CalendarDays, CarFront, Check, ChevronRight, Fuel, Gauge, Info, PackageCheck, ShieldCheck } from 'lucide-react';
import { API_URL, carPrice, fuelLabel, type Product, type ProductList } from '@/lib/api';
import AddToCartButton from '@/components/AddToCartButton';
import VehicleImage from '@/components/VehicleImage';

// Static rendering with revalidation (per spec): product detail pages are
// generated at build time from generateStaticParams and refreshed every 60s.
// Unknown ids are rendered on demand and cached (dynamicParams default: true).
export const revalidate = 60;

export async function generateStaticParams() {
  try {
    const res = await fetch(`${API_URL}/api/products?limit=50`, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return [];
    const data: ProductList = await res.json();
    return (data.items ?? []).map((p: Product) => ({ id: p._id }));
  } catch {
    return []; // API offline at build time -> pages render on demand
  }
}

const getProduct = cache(async (id: string): Promise<Product | null> => {
  const res = await fetch(`${API_URL}/api/products/${encodeURIComponent(id)}`, {
    next: { revalidate: 60 },
    signal: AbortSignal.timeout(10000),
  });
  if (res.status === 400 || res.status === 404) return null;
  if (!res.ok) throw new Error('Unable to load this vehicle');
  const data = await res.json();
  return data.product ?? null;
});

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const product = await getProduct((await params).id);
  return product
    ? { title: `${product.brand} ${product.name}`, description: product.description }
    : { title: 'Car not found' };
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) notFound();

  return (
    <div className="site-container page-section">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link><ChevronRight size={12} aria-hidden="true" /><Link href="/products">Our collection</Link><ChevronRight size={12} aria-hidden="true" /><span>{product.brand} {product.name}</span>
      </nav>
      <div className="detail-layout">
        <div className="detail-main">
          <VehicleImage key={product.image} className="detail-image">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={product.image} alt={`${product.brand} ${product.name}`} width={1000} height={700} fetchPriority="high" />
          </VehicleImage>
          <p className="photo-note">Listing photography is illustrative. Confirm the vehicle&apos;s condition and specification before purchase.</p>
          <section className="panel detail-section" aria-labelledby="specifications-title">
            <p className="eyebrow">Get to know your next drive</p>
            <h2 id="specifications-title">The essentials.</h2>
            <dl className="spec-grid">
              <div><dt><CalendarDays size={18} aria-hidden="true" /> Model year</dt><dd>{product.year ?? 'Not provided'}</dd></div>
              <div><dt><Gauge size={18} aria-hidden="true" /> Mileage</dt><dd>{product.mileage == null ? 'Not provided' : `${product.mileage.toLocaleString('en-IE')} km`}</dd></div>
              <div><dt><Fuel size={18} aria-hidden="true" /> Fuel type</dt><dd>{fuelLabel(product.fuel)}</dd></div>
              <div><dt><CarFront size={18} aria-hidden="true" /> Body style</dt><dd>{product.category}</dd></div>
              <div><dt><ShieldCheck size={18} aria-hidden="true" /> Make</dt><dd>{product.brand}</dd></div>
              <div><dt><PackageCheck size={18} aria-hidden="true" /> Availability</dt><dd>{product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}</dd></div>
            </dl>
          </section>
          <section className="panel detail-section">
            <h2>A little more about this car.</h2>
            <p className="vehicle-description">{product.description}</p>
          </section>
          <section className="buying-checklist">
            <h2>Make your next move an informed one.</h2>
            <p>Before purchasing any car, confirm its service history, condition and exact specification. The listing is your starting point, not a substitute for an inspection.</p>
            <Link href="/#faq" className="text-link">Read our buying FAQs <ArrowUpRight size={15} aria-hidden="true" /></Link>
          </section>
        </div>
        <aside className="detail-sidebar">
          <div className="panel purchase-panel">
            <div className="flex flex-wrap gap-2 mb-5">
              <span className={`badge ${product.stock > 0 ? 'badge-green' : 'badge-neutral'}`}>{product.stock > 0 ? 'Available now' : 'Out of stock'}</span>
              {product.mileage != null && <span className="badge badge-neutral">{product.mileage === 0 ? 'New' : 'Pre-owned'}</span>}
            </div>
            <p className="product-brand">{product.brand} / {product.category}</p>
            <h1>{product.name}</h1>
            <p className="detail-price">{carPrice(product.price)}</p>
            <p className="price-caption">Listed price in EUR</p>
            <div className="purchase-divider" />
            <p className="stock-description"><span className={`stock-dot${product.stock <= 0 ? ' unavailable' : ''}`} />{product.stock > 0 ? `${product.stock} ${product.stock === 1 ? 'vehicle' : 'vehicles'} currently in stock` : 'This car is currently unavailable'}</p>
            <AddToCartButton product={product} />
            <Link href="/cart" className="button button-outline w-full mt-3">View your cart <ArrowUpRight size={16} aria-hidden="true" /></Link>
            <div className="purchase-notes">
              <p><Check size={15} aria-hidden="true" /> No account needed to build your cart</p>
              <p><Check size={15} aria-hidden="true" /> Price and stock checked at checkout</p>
              <p><Check size={15} aria-hidden="true" /> Follow your order from your account</p>
            </div>
            <p className="info-message"><Info size={15} aria-hidden="true" />Adding to your cart does not reserve a car. You pay securely through Stripe at checkout.</p>
          </div>
          <Link href="/products" className="text-link detail-back"><ArrowLeft size={15} aria-hidden="true" /> Back to the collection</Link>
        </aside>
      </div>
      <div className="detail-next panel">
        <div><p className="eyebrow">Keep exploring</p><h2>There&apos;s more than one way to go.</h2><p>Find another {product.category.toLowerCase()} or see the whole collection.</p></div>
        <Link href={`/products?category=${encodeURIComponent(product.category)}`} className="button button-outline">More {product.category === 'SUV' ? 'SUVs' : `${product.category.toLowerCase()}s`}<ArrowUpRight size={17} aria-hidden="true" /></Link>
      </div>
    </div>
  );
}
