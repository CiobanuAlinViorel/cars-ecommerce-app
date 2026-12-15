import { Link } from '@/lib/router';
import { CircleAlert, RotateCcw } from 'lucide-react';
import EmptyState from '@/components/EmptyState';

export function LoadError({ retry }: { retry: () => void }) {
  return (
    <div className="site-container page-section">
      <h1 className="sr-only">Unable to load this page</h1>
      <EmptyState icon={CircleAlert} title="A small bump in the road." description="We couldn’t load this page right now. Please try again in a moment. Your cart is still saved in this browser.">
        <div className="flex flex-wrap justify-center gap-3">
          <button className="button button-dark" onClick={retry}><RotateCcw size={16} aria-hidden="true" /> Try again</button>
          <Link className="button button-outline" href="/products">Back to the collection</Link>
        </div>
      </EmptyState>
    </div>
  );
}

export function Loading() {
  return (
    <div className="site-container page-section" role="status" aria-label="Loading page">
      <div className="skeleton h-4 w-28 rounded mb-9" />
      <div className="skeleton h-12 w-64 max-w-full rounded-lg mb-5" />
      <div className="skeleton h-4 w-96 max-w-full rounded mb-10" />
      <div className="product-grid">{[0, 1, 2].map((i) => <div key={i} className="skeleton loading-card" />)}</div>
      <span className="sr-only">Finding your next chapter…</span>
    </div>
  );
}
