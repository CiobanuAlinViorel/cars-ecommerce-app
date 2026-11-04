'use client';

import Link from 'next/link';
import { CircleAlert, RotateCcw } from 'lucide-react';
import EmptyState from '@/components/EmptyState';

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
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
