import Link from 'next/link';
import type { Metadata } from 'next';
import { ChevronRight } from 'lucide-react';
import { notFound } from 'next/navigation';
import { API_URL, type Product } from '@/lib/api';
import ProductForm from '@/components/ProductForm';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Edit a car' };

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const res = await fetch(`${API_URL}/api/products/${encodeURIComponent(id)}`, { cache: 'no-store', signal: AbortSignal.timeout(10000) });
  if (res.status === 400 || res.status === 404) notFound();
  if (!res.ok) throw new Error('Unable to load this listing');
  const { product }: { product: Product } = await res.json();

  return (
    <div className="site-container page-section">
      <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/admin">Dashboard</Link><ChevronRight size={12} aria-hidden="true" /><span>Edit {product.name}</span></nav>
      <div className="page-heading"><div><p className="eyebrow">Keep the details in good shape</p><h1>Edit your listing.</h1><p>Update {product.brand} {product.name} and keep the collection accurate.</p></div></div>
      <ProductForm product={product} />
    </div>
  );
}
