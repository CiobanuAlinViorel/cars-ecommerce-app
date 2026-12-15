import Link from 'next/link';
import type { Metadata } from 'next';
import { ChevronLeft, ChevronRight, CircleAlert, Search, X } from 'lucide-react';
import { API_URL, carPrice, type ProductList } from '@/lib/api';
import ProductCard from '@/components/ProductCard';
import ProductFilters from '@/components/ProductFilters';
import EmptyState from '@/components/EmptyState';

// Dynamic rendering: the list is fetched from the Express API on every request
// so stock levels are always fresh.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Explore the collection', description: 'Browse new and used cars by make, model, body style and budget. Find current prices, specifications and availability.' };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const qs = new URLSearchParams();
  for (const key of ['search', 'category']) {
    const v = sp[key];
    if (typeof v === 'string' && v.trim()) qs.set(key, v.trim().slice(0, 120));
  }
  for (const key of ['minPrice', 'maxPrice']) {
    const v = sp[key];
    if (typeof v === 'string' && v.trim() && Number.isFinite(Number(v)) && Number(v) >= 0) qs.set(key, String(Number(v)));
  }
  if (typeof sp.sort === 'string' && ['price_asc', 'price_desc', 'mileage_asc'].includes(sp.sort)) qs.set('sort', sp.sort);
  if (sp.inStock === 'true') qs.set('inStock', 'true');
  const page = typeof sp.page === 'string' ? Number(sp.page) : 1;
  if (Number.isSafeInteger(page) && page > 1) qs.set('page', String(page));
  const values = Object.fromEntries(qs);
  const invalidRange = !!(values.minPrice && values.maxPrice && Number(values.minPrice) > Number(values.maxPrice));

  let data: ProductList | null = null;
  let categories: string[] = ['Coupe', 'Estate', 'Hatchback', 'SUV', 'Sedan'];
  try {
    const [listRes, catRes] = await Promise.all([
      fetch(`${API_URL}/api/products?${qs.toString()}&limit=12`, { cache: 'no-store', signal: AbortSignal.timeout(10000) }),
      fetch(`${API_URL}/api/products/categories`, { next: { revalidate: 300 }, signal: AbortSignal.timeout(10000) }),
    ]);
    if (listRes.ok) data = await listRes.json();
    if (catRes.ok) {
      const result = await catRes.json();
      if (result.categories?.length) categories = result.categories;
    }
  } catch {
    data = null;
  }
  if (values.category && !categories.includes(values.category)) categories = [...categories, values.category];

  const pageLink = (page: number) => {
    const p = new URLSearchParams(qs);
    p.set('page', String(page));
    return `/products?${p.toString()}`;
  };

  const filterLabels: Record<string, string> = {
    search: `Search: ${values.search}`,
    category: values.category,
    minPrice: `From ${carPrice(Number(values.minPrice) * 100)}`,
    maxPrice: `Up to ${carPrice(Number(values.maxPrice) * 100)}`,
    inStock: 'In stock',
  };
  const activeFilters = Object.keys(values).filter((key) => !['page', 'sort'].includes(key));
  const firstPage = Math.max(1, Math.min((data?.page ?? 1) - 2, (data?.totalPages ?? 1) - 4));

  return (
    <div className="site-container page-section">
      <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><ChevronRight size={12} aria-hidden="true" /><span>Our collection</span></nav>
      <div className="page-heading">
        <div><p className="eyebrow">A good drive starts here</p><h1>Find your next car.</h1><p>Big plans or everyday journeys. There&apos;s a car for that.</p></div>
        <span className="catalogue-note">New possibilities. One collection.</span>
      </div>
      <div className="catalogue-layout">
        <aside>
          <ProductFilters key={qs.toString()} categories={categories} values={values} />
          <div className="filter-tip"><span className="eyebrow">A little tip</span><p>Keep an open mind. A different body style or a little room in your budget might lead to a great find.</p><Link href="/#faq" className="text-link">Questions? Start here <ChevronRight size={13} aria-hidden="true" /></Link></div>
        </aside>
        <div className="catalogue-results">
          <div className="results-heading">
            <h2>{data && !invalidRange ? <><strong>{data.total}</strong> {data.total === 1 ? 'car' : 'cars'} {activeFilters.length ? 'match your search' : 'in the collection'}</> : 'The collection'}</h2>
            <span>Prices in EUR</span>
          </div>
          <p className="catalogue-photo-note">Demo listing photos are illustrative and may not show the exact model.</p>
          {activeFilters.length > 0 && (
            <div className="filter-chips" aria-label="Active filters">
              {activeFilters.map((key) => {
                const query = new URLSearchParams(qs);
                query.delete(key);
                query.delete('page');
                return <Link key={key} href={`/products?${query.toString()}`} className="filter-chip" aria-label={`Remove filter: ${filterLabels[key]}`}>{filterLabels[key]}<X size={12} aria-hidden="true" /></Link>;
              })}
            </div>
          )}
          {invalidRange ? (
            <div className="panel"><EmptyState icon={CircleAlert} title="Let’s check that price range" description="The minimum price needs to be lower than the maximum. Adjust your budget in the filters and try again." /></div>
          ) : !data ? (
            <div className="panel"><EmptyState icon={CircleAlert} title="We couldn’t load the collection" description="The showroom is temporarily unavailable. Please try again in a moment; your filters are still here."><a href={`/products?${qs.toString()}`} className="button button-dark">Try again</a></EmptyState></div>
          ) : data.items?.length ? (
            <div className="product-grid catalogue-grid">{data.items.map((p) => <ProductCard key={p._id} product={p} />)}</div>
          ) : (
            <div className="panel"><EmptyState icon={Search} title={data.page > 1 ? 'You’ve reached the end of the road' : 'No cars found. More possibilities ahead.'}
              description={data.page > 1 ? 'There are no cars on this page. Head back to the first page to explore the collection.' : 'Try another make or model, widen your budget, or clear a filter to see more of the collection.'}
              href={data.page > 1 ? pageLink(1) : '/products'} action={data.page > 1 ? 'Back to the first page' : 'Clear all filters'} /></div>
          )}
          {data && data.items?.length > 0 && !invalidRange && (
            <div className="pagination-row">
              <p>Showing {(data.page - 1) * data.limit + 1}–{Math.min(data.page * data.limit, data.total)} of {data.total} cars</p>
              {data.totalPages > 1 && (
                <nav className="pagination" aria-label="Catalogue pages">
                  {data.page > 1 && <Link href={pageLink(data.page - 1)} className="icon-button" aria-label="Previous page"><ChevronLeft size={17} aria-hidden="true" /></Link>}
                  {Array.from({ length: Math.min(5, data.totalPages) }, (_, i) => firstPage + i).map((p) => (
                    <Link key={p} href={pageLink(p)} aria-label={`Page ${p}`} aria-current={p === data.page ? 'page' : undefined}>{p}</Link>
                  ))}
                  {data.page < data.totalPages && <Link href={pageLink(data.page + 1)} className="icon-button" aria-label="Next page"><ChevronRight size={17} aria-hidden="true" /></Link>}
                </nav>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
