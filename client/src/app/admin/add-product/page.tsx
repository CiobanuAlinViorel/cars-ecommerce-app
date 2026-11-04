import Link from 'next/link';
import type { Metadata } from 'next';
import { ChevronRight } from 'lucide-react';
import ProductForm from '@/components/ProductForm';

export const metadata: Metadata = { title: 'Add a car' };

export default function AddProductPage() {
  return (
    <div className="site-container page-section">
      <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/admin">Dashboard</Link><ChevronRight size={12} aria-hidden="true" /><span>Add a car</span></nav>
      <div className="page-heading"><div><p className="eyebrow">Make room for the next great drive</p><h1>Add a car.</h1><p>Give customers the details they need to find their next favourite.</p></div></div>
      <ProductForm />
    </div>
  );
}
