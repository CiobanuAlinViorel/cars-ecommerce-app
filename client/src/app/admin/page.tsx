'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowUpRight, Boxes, CarFront, Check, ChevronLeft, ChevronRight, CircleAlert, Clock3, LoaderCircle, PackageOpen, Pencil, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react';
import { euro, type Product, type ProductList } from '@/lib/api';
import { requestJson } from '@/lib/http';
import { ORDER_STATUSES, orderDate, orderStatus, type Order } from '@/lib/orders';
import ConfirmDialog from '@/components/ConfirmDialog';
import EmptyState from '@/components/EmptyState';
import VehicleImage from '@/components/VehicleImage';
import { StatusBadge } from '@/components/OrderStatus';

// Admin dashboard: product management (add/edit/delete) and all customer orders.
function AdminDashboard() {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [reload, setReload] = useState(0);
  const [tab, setTab] = useState('inventory');
  const [search, setSearch] = useState('');
  const [stock, setStock] = useState('all');
  const [page, setPage] = useState(1);
  const [orderFilter, setOrderFilter] = useState('all');
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [updating, setUpdating] = useState('');
  const [message, setMessage] = useState('');
  const [dismissedNotice, setDismissedNotice] = useState(false);
  const params = useSearchParams();

  useEffect(() => {
    // Products are fetched through the public /api/products route handler proxy
    // and orders through the admin proxy - both forward the httpOnly JWT cookie.
    const controller = new AbortController();
    (async () => {
      const [first, orderData] = await Promise.all([
        requestJson<ProductList>('/api/products?limit=50', { signal: controller.signal }),
        requestJson<{ orders: Order[] }>('/api/admin/orders', { signal: controller.signal }),
      ]);
      const remaining = await Promise.all(Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, i) =>
        requestJson<ProductList>(`/api/products?limit=50&page=${i + 2}`, { signal: controller.signal })));
      if (controller.signal.aborted) return;
      setProducts([...first.items, ...remaining.flatMap((list) => list.items)]);
      setOrders(orderData.orders);
      setLoaded(true);
    })().catch((err) => {
      if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Could not load the dashboard.');
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [reload]);

  const del = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setDeleteError('');
    try {
      const response = await fetch(`/api/admin/products/${deleteTarget._id}`, { method: 'DELETE', signal: AbortSignal.timeout(15000) });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.message || 'Could not delete this listing. Please try again.');
      }
      setProducts((current) => current.filter((product) => product._id !== deleteTarget._id));
      setMessage(`${deleteTarget.brand} ${deleteTarget.name} was removed from the catalogue.`);
      setDeleteTarget(null);
      setPage(1);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Could not delete this listing. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  const setStatus = async (id: string, status: string) => {
    if (updating) return;
    setUpdating(id);
    setError('');
    setMessage('');
    try {
      await requestJson(`/api/admin/orders/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      setOrders((current) => current.map((order) => order._id === id ? { ...order, status } : order));
      setMessage(`Order #${id.slice(-8).toUpperCase()} updated to ${orderStatus(status).label.toLowerCase()}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update this order. Please try again.');
    } finally {
      setUpdating('');
    }
  };

  const refresh = () => {
    setLoading(true);
    setError('');
    setMessage('');
    setPage(1);
    setReload((value) => value + 1);
  };
  const filtered = products.filter((product) => {
    const match = `${product.brand} ${product.name} ${product.category}`.toLowerCase().includes(search.toLowerCase().trim());
    return match && (stock === 'all' || (stock === 'available' && product.stock > 0) || (stock === 'low' && product.stock <= 2) || (stock === 'out' && product.stock === 0));
  });
  const pageCount = Math.max(1, Math.ceil(filtered.length / 10));
  const visibleOrders = orders.filter((order) => orderFilter === 'all' || order.status === orderFilter);
  const notice = !dismissedNotice && ['created', 'updated'].includes(params.get('notice') || '') ? `Listing ${params.get('notice') === 'created' ? 'created' : 'updated'} successfully. Your catalogue is up to date.` : '';
  const successMessage = message || notice;

  return (
    <div className="site-container page-section">
      <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><ChevronRight size={12} aria-hidden="true" /><span>Admin dashboard</span></nav>
      <div className="page-heading">
        <div><p className="eyebrow">Behind the wheel</p><h1>Your showroom, at a glance.</h1><p>Manage the collection, keep stock in check, and move orders forward.</p></div>
        <Link href="/admin/add-product" className="button button-dark"><Plus size={17} aria-hidden="true" /> Add a car</Link>
      </div>
      {successMessage && <div className="success-message admin-notice" role="status"><Check size={17} aria-hidden="true" /><span>{successMessage}</span><button className="icon-button" aria-label="Dismiss notification" onClick={() => { setMessage(''); setDismissedNotice(true); }}><X size={15} aria-hidden="true" /></button></div>}
      {error && <div className="error-message admin-notice" role="alert"><CircleAlert size={17} aria-hidden="true" /><span>{error}</span><button className="text-link" onClick={refresh}>Try again</button></div>}
      {loading ? (
        <div role="status" aria-label="Loading dashboard"><div className="stats-grid admin-stats">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-28 rounded-2xl" />)}</div><div className="skeleton h-96 rounded-2xl mt-8" /></div>
      ) : !loaded ? (
        <div className="panel"><EmptyState icon={CircleAlert} title="We couldn’t open the dashboard" description="Please check your connection and make sure you are signed in with an administrator account."><div className="flex flex-wrap justify-center gap-3"><button onClick={refresh} className="button button-dark">Try again</button><Link href="/login?next=%2Fadmin" className="button button-outline">Check your account</Link></div></EmptyState></div>
      ) : (
        <>
          <div className="stats-grid admin-stats">
            <div className="stat-card panel"><CarFront size={22} aria-hidden="true" /><div><span>Vehicle listings</span><strong>{products.length}</strong></div></div>
            <div className="stat-card panel"><Boxes size={22} aria-hidden="true" /><div><span>Available vehicles</span><strong>{products.reduce((sum, product) => sum + product.stock, 0)}</strong></div></div>
            <div className="stat-card panel"><CircleAlert size={22} aria-hidden="true" /><div><span>Low-stock listings</span><strong>{products.filter((product) => product.stock <= 2).length}</strong></div></div>
            <div className="stat-card panel"><Clock3 size={22} aria-hidden="true" /><div><span>Pending orders</span><strong>{orders.filter((order) => order.status === 'pending').length}</strong></div></div>
          </div>
          <div className="order-toolbar">
            <div className="pill-tabs" aria-label="Dashboard sections">
              <button aria-pressed={tab === 'inventory'} onClick={() => setTab('inventory')}>Inventory <span>{products.length}</span></button>
              <button aria-pressed={tab === 'orders'} onClick={() => setTab('orders')}>Customer orders <span>{orders.length}</span></button>
            </div>
            <button onClick={refresh} className="text-link" disabled={deleting || !!updating}><RotateCcw size={14} aria-hidden="true" /> Refresh</button>
          </div>
          {tab === 'inventory' ? (
            <section className="panel inventory-section" aria-label="Vehicle inventory">
              <div className="inventory-toolbar">
                <label className="search-input"><span className="sr-only">Search inventory</span><Search size={16} aria-hidden="true" /><input className="input" type="search" placeholder="Search make, model or body style…" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></label>
                <label className="field"><span className="sr-only">Stock status</span><select className="input" value={stock} onChange={(event) => { setStock(event.target.value); setPage(1); }}><option value="all">All stock levels</option><option value="available">In stock</option><option value="low">Low stock (2 or fewer)</option><option value="out">Out of stock</option></select></label>
              </div>
              {filtered.length === 0 ? <EmptyState icon={CarFront} title={products.length ? 'No matching listings' : 'Your showroom starts here.'} description={products.length ? 'Try a different search or stock filter to find the car you’re looking for.' : 'Add your first car with its price, specifications and a great photo.'} href={products.length ? undefined : '/admin/add-product'} action="Add your first car" /> : (
                <>
                  <div className="table-scroll" tabIndex={0} role="region" aria-label="Inventory table">
                    <table className="inventory-table">
                      <thead><tr><th scope="col">Vehicle</th><th scope="col">Body style</th><th scope="col">Price</th><th scope="col">Stock</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
                      <tbody>
                        {filtered.slice((page - 1) * 10, page * 10).map((product) => (
                          <tr key={product._id}>
                            <td><Link href={`/products/${product._id}`} className="inventory-vehicle"><VehicleImage key={product.image} className="inventory-image"><Image src={product.image} alt="" width={120} height={90} unoptimized /></VehicleImage><span><strong>{product.name}</strong><span>{product.brand} · {product.year ?? 'Year not listed'}</span></span></Link></td>
                            <td>{product.category}</td><td className="inventory-price">{euro(product.price)}</td>
                            <td><span className={`badge ${product.stock === 0 ? 'badge-red' : product.stock <= 2 ? 'badge-amber' : 'badge-green'}`}>{product.stock === 0 ? 'Out of stock' : `${product.stock} available`}</span></td>
                            <td><div className="table-actions"><Link href={`/admin/edit-product/${product._id}`} className="icon-button" aria-label={`Edit ${product.name}`}><Pencil size={15} aria-hidden="true" /></Link><button className="icon-button delete-action" aria-label={`Delete ${product.name}`} onClick={() => { setDeleteError(''); setDeleteTarget(product); }}><Trash2 size={15} aria-hidden="true" /></button></div></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="inventory-pagination"><p>Showing {(page - 1) * 10 + 1}–{Math.min(page * 10, filtered.length)} of {filtered.length} listings</p><div><button className="icon-button" aria-label="Previous inventory page" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}><ChevronLeft size={16} aria-hidden="true" /></button><span>{page} / {pageCount}</span><button className="icon-button" aria-label="Next inventory page" disabled={page >= pageCount} onClick={() => setPage((value) => value + 1)}><ChevronRight size={16} aria-hidden="true" /></button></div></div>
                </>
              )}
            </section>
          ) : (
            <section aria-label="Customer orders">
              <div className="admin-orders-heading"><div><h2>Keep every journey moving.</h2><p>Status changes update order tracking. Stripe payments mark orders as paid automatically; refunds are made in Stripe.</p></div><label className="field"><span className="sr-only">Order status filter</span><select value={orderFilter} onChange={(event) => setOrderFilter(event.target.value)} className="input"><option value="all">All order statuses</option>{ORDER_STATUSES.map((status) => <option key={status} value={status}>{orderStatus(status).label}</option>)}</select></label></div>
              {visibleOrders.length === 0 ? <div className="panel"><EmptyState icon={PackageOpen} title="No orders to show" description={orders.length ? 'No orders match this status. Try another filter.' : 'When a customer places an order, you’ll see the details and manage its progress here.'} /></div> : (
                <div className="orders-list">
                  {visibleOrders.map((order) => (
                    <article key={order._id} className="panel admin-order">
                      <div className="order-head"><div><h3>Order #{order._id.slice(-8).toUpperCase()}</h3><time dateTime={order.createdAt}>{orderDate(order.createdAt)}</time></div><StatusBadge status={order.status} /></div>
                      <div className="admin-order-body"><div><p className="admin-customer">{order.user?.name ?? 'Customer'}</p><p className="admin-email">{order.user?.email ?? 'Email unavailable'}</p><ul>{order.items.map((item, i) => <li key={i}>{item.name} <span>× {item.quantity}</span></li>)}</ul></div><div className="admin-order-update"><strong>{euro(order.total)}</strong><label className="field">Update status<select aria-label={`Status for order ${order._id.slice(-8).toUpperCase()}`} value={order.status} onChange={(event) => setStatus(order._id, event.target.value)} className="input" disabled={!!updating}>{ORDER_STATUSES.map((status) => <option key={status} value={status}>{orderStatus(status).label}</option>)}</select></label>{updating === order._id && <span className="status-saving" role="status"><LoaderCircle size={13} className="spinner" aria-hidden="true" /> Saving update…</span>}</div></div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}
          <div className="admin-bottom-note"><span>Changes to listings appear in the live catalogue. Vehicle details may take up to a minute to refresh.</span><Link href="/products" className="text-link">View storefront <ArrowUpRight size={14} aria-hidden="true" /></Link></div>
        </>
      )}
      <ConfirmDialog open={!!deleteTarget} title="Remove this listing?" description={`This permanently deletes ${deleteTarget?.brand ?? ''} ${deleteTarget?.name ?? ''} from the catalogue. Existing orders keep their original details.`} busy={deleting} error={deleteError} onCancel={() => setDeleteTarget(null)} onConfirm={del} />
    </div>
  );
}

export default function AdminPage() {
  return <Suspense fallback={<div className="site-container page-section" role="status" aria-label="Loading dashboard"><div className="skeleton h-96 rounded-2xl" /></div>}><AdminDashboard /></Suspense>;
}
