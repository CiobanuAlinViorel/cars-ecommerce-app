'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Search, SlidersHorizontal } from 'lucide-react';

// Plain <form method="GET"> - submitting it simply navigates to
// /products?search=...&category=..., which the Server Component then filters
// server-side via the Express API. On phones only the search field shows at
// first, so the cars are not pushed down the page.
export default function ProductFilters({ categories, values }: {
  categories: string[];
  values: Record<string, string>;
}) {
  const [open, setOpen] = useState(false);

  return (
    <form
      method="GET"
      action="/products"
      className={`catalogue-filters panel${open ? ' filters-open' : ''}`}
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
        Sort by
        <select name="sort" className="input" defaultValue={values.sort || ''}>
          <option value="">{values.search ? 'Best match' : 'Newest listings'}</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
          <option value="mileage_asc">Lowest mileage</option>
        </select>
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
      <button type="button" className="button button-outline filter-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
        <SlidersHorizontal size={16} aria-hidden="true" /> {open ? 'Fewer filters' : 'More filters'}
      </button>
      <button type="submit" className="button button-dark">
        <Search size={16} aria-hidden="true" /> Show results
      </button>
    </form>
  );
}
