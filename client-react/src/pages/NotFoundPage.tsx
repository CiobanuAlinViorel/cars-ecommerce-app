import { Link, useTitle } from '@/lib/router';
import { ArrowLeft, Compass } from 'lucide-react';
import EmptyState from '@/components/EmptyState';

export default function NotFoundPage() {
  useTitle('Page not found');
  return (
    <div className="site-container page-section">
      <p className="eyebrow justify-center mt-8">404 / A little off the map</p>
      <h1 className="sr-only">Page not found</h1>
      <EmptyState icon={Compass} title="Looks like a different road." description="This page or car isn’t available. It may have moved or left the collection, but there are more possibilities to explore." href="/products" action="Explore the collection">
        <Link className="text-link mt-6" href="/"><ArrowLeft size={15} aria-hidden="true" /> Back to home</Link>
      </EmptyState>
    </div>
  );
}
