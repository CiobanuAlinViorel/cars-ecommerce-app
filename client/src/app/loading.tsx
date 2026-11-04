export default function Loading() {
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
