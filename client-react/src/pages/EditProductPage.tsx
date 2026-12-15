import { Link, useParams, useTitle } from '@/lib/router';
import { ChevronRight } from 'lucide-react';
import type { Product } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import ProductForm from '@/components/ProductForm';
import { LoadError, Loading } from '@/components/PageStatus';
import NotFoundPage from './NotFoundPage';

export default function EditProductPage() {
  useTitle('Edit a car');
  const { id = '' } = useParams();
  const { data, loading, status, reload } = useApi<{ product: Product }>(`/api/products/${encodeURIComponent(id)}`);

  if (loading) return <Loading />;
  if (status === 400 || status === 404) return <NotFoundPage />;
  if (!data) return <LoadError retry={reload} />;
  const { product } = data;

  return (
    <div className="site-container page-section">
      <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/admin">Dashboard</Link><ChevronRight size={12} aria-hidden="true" /><span>Edit {product.name}</span></nav>
      <div className="page-heading"><div><p className="eyebrow">Keep the details in good shape</p><h1>Edit your listing.</h1><p>Update {product.brand} {product.name} and keep the collection accurate.</p></div></div>
      <ProductForm product={product} />
    </div>
  );
}
