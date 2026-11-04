import Link from 'next/link';
import { Search, SlidersHorizontal } from 'lucide-react';

// Server-rendered <form method="GET"> - submitting it simply navigates to
// /products?search=...&category=..., which the Server Component then filters
// server-side via the Express API. No client JS needed for filtering.
export default function ProductFilters({ categories, values }: {
  categories: string[];
  values: Record<string, string>;
}) {
  return (
    <form
      method="GET"
      action="/products"
      className="catalogue-filters panel"
      aria-label="Filter cars"
    >
      <div className="filter-heading"><h2><SlidersHorizontal size={16} aria-hidden="true" /> Refine your search</h2><Link href="/products">Reset all</Link></div>
      <label className="field">
        Search make or model
        <span className="search-input">
          <Search size={16} aria-hidden="true" />
          <input name="search" type="search" placeholder="e.g. BMW, Golf…" className="input" defaultValue={values.search} maxLength={120} />
        </span>
      </label>
      <label className="field">
        Body style
        <select name="category" className="input" defaultValue={values.category || ''}>
          <option value="">All body styles</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>
      <fieldset className="price-fields">
        <legend>Price range (EUR)</legend>
        <div>
          <label className="field"><span className="sr-only">Minimum price in euros</span><input name="minPrice" type="number" min="0" step="0.01" placeholder="From" defaultValue={values.minPrice} className="input" /></label>
          <span aria-hidden="true">–</span>
          <label className="field"><span className="sr-only">Maximum price in euros</span><input name="maxPrice" type="number" min="0" step="0.01" placeholder="To" defaultValue={values.maxPrice} className="input" /></label>
        </div>
      </fieldset>
      <label className="checkbox-label filter-stock">
        <input name="inStock" type="checkbox" value="true" defaultChecked={values.inStock === 'true'} /> In stock only
      </label>
      <button type="submit" className="button button-dark">
        <Search size={16} aria-hidden="true" /> Show results
      </button>
    </form>
  );
}
