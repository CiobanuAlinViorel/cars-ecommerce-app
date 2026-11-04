'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowUpRight, Check, ChevronRight, CircleAlert, Clock3, PackageCheck, ReceiptText, RotateCcw, Search, ShoppingBag } from 'lucide-react';
import { euro } from '@/lib/api';
import { ApiError, requestJson } from '@/lib/http';
import { orderDate, type Order } from '@/lib/orders';
import { OrderProgress, StatusBadge } from '@/components/OrderStatus';
import EmptyState from '@/components/EmptyState';
import { useAuth } from '@/context/AuthContext';

function OrderHistory() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState('');
  const [expired, setExpired] = useState(false);
  const [reload, setReload] = useState(0);
  const [filter, setFilter] = useState('all');
  const [limit, setLimit] = useState(6);
  const params = useSearchParams();
  const { refresh: refreshSession } = useAuth();

  useEffect(() => {
    const controller = new AbortController();
    requestJson<{ orders: Order[] }>('/api/orders', { signal: controller.signal })
      .then((data) => { if (!controller.signal.aborted) setOrders(data.orders); })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : 'We couldn’t load your orders.');
        setExpired(err instanceof ApiError && err.status === 401);
        if (err instanceof ApiError && err.status === 401) void refreshSession();
      });
    return () => controller.abort();
  }, [reload, refreshSession]);

  const refresh = () => {
    setError('');
    setExpired(false);
    setOrders(null);
    setReload((value) => value + 1);
  };
  const active = orders?.filter((order) => !['delivered', 'cancelled'].includes(order.status)).length ?? 0;
  const delivered = orders?.filter((order) => order.status === 'delivered').length ?? 0;
  const filtered = orders?.filter((order) => filter === 'all' || (filter === 'active' ? !['delivered', 'cancelled'].includes(order.status) : order.status === filter)) ?? [];
  const placed = orders?.find((order) => order._id === params.get('placed'));

  return (
    <div className="site-container page-section orders-page">
      <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><ChevronRight size={12} aria-hidden="true" /><span>My orders</span></nav>
      <div className="page-heading">
        <div><p className="eyebrow">Your journey, all together</p><h1>My orders.</h1><p>Every choice, every update. Keep an eye on what&apos;s next.</p></div>
        <Link href="/products" className="button button-outline">Explore more cars <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </div>
      {placed && <div className="success-message order-confirmation" role="status"><Check size={20} aria-hidden="true" /><div><strong>Your order is in. Here&apos;s to what&apos;s next.</strong><p>Order #{placed._id.slice(-8).toUpperCase()} has been placed. You can follow its progress below. No online payment was collected.</p></div></div>}
      {error ? (
        <div className="panel"><EmptyState icon={CircleAlert} title={expired ? 'Let’s get you signed back in' : 'Your orders are taking a moment'} description={error}>
          {expired ? <Link href="/login?next=%2Forders" className="button button-dark">Sign in again</Link> : <button onClick={refresh} className="button button-dark"><RotateCcw size={16} aria-hidden="true" /> Try again</button>}
        </EmptyState></div>
      ) : orders === null ? (
        <div role="status" aria-label="Loading your orders" className="space-y-5"><div className="stats-grid">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-28 rounded-2xl" />)}</div><div className="skeleton h-64 rounded-2xl" /><span className="sr-only">Loading your orders…</span></div>
      ) : orders.length === 0 ? (
        <div className="panel"><EmptyState icon={ShoppingBag} title="Your next chapter is still unwritten." description="You haven’t placed any orders yet. Find a car that feels like you, and we’ll keep all the details here." href="/products" action="Find your next car" /></div>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-card panel"><ReceiptText size={21} aria-hidden="true" /><div><span>Total orders</span><strong>{orders.length}</strong></div></div>
            <div className="stat-card panel"><Clock3 size={21} aria-hidden="true" /><div><span>In progress</span><strong>{active}</strong></div></div>
            <div className="stat-card panel"><PackageCheck size={21} aria-hidden="true" /><div><span>Completed</span><strong>{delivered}</strong></div></div>
          </div>
          <div className="order-toolbar">
            <div className="pill-tabs" aria-label="Filter orders">
              {[['all', 'All orders'], ['active', 'In progress'], ['delivered', 'Completed'], ['cancelled', 'Cancelled']].map(([value, label]) => (
                <button key={value} aria-pressed={filter === value} onClick={() => { setFilter(value); setLimit(6); }}>{label}</button>
              ))}
            </div>
            <button onClick={refresh} className="text-link"><RotateCcw size={14} aria-hidden="true" /> Refresh</button>
          </div>
          {filtered.length === 0 ? (
            <div className="panel"><EmptyState icon={Search} title="Nothing here just yet." description="There are no orders with this status. Your other orders are just a click away."><button onClick={() => setFilter('all')} className="button button-outline">Show all orders</button></EmptyState></div>
          ) : (
            <div className="orders-list">
              {filtered.slice(0, limit).map((order) => (
                <article key={order._id} className="order-card panel">
                  <div className="order-head"><div><h2>Order #{order._id.slice(-8).toUpperCase()}</h2><time dateTime={order.createdAt}>Placed on {orderDate(order.createdAt)}</time></div><StatusBadge status={order.status} /></div>
                  <ul className="order-items">
                    {order.items.map((item, index) => (
                      <li key={`${item.product}-${index}`}>
                        <span className="order-item-icon"><ShoppingBag size={18} aria-hidden="true" /></span>
                        <div>{item.product ? <Link href={`/products/${item.product}`}>{item.name}</Link> : <strong>{item.name}</strong>}<p>Quantity {item.quantity} <span aria-hidden="true">·</span> {euro(item.price)} each</p></div>
                        <strong>{euro(item.price * item.quantity)}</strong>
                      </li>
                    ))}
                  </ul>
                  <OrderProgress status={order.status} />
                  <div className="order-foot"><span>Order total <span className="order-currency">EUR</span></span><strong>{euro(order.total)}</strong></div>
                </article>
              ))}
              {filtered.length > limit && <button className="button button-outline mx-auto" onClick={() => setLimit((value) => value + 6)}>Show more orders</button>}
            </div>
          )}
        </>
      )}
      <p className="orders-help">A question about how ordering works? <Link href="/#faq">Read the FAQs <ArrowUpRight size={12} aria-hidden="true" /></Link></p>
    </div>
  );
}

export default function OrdersPage() {
  return <Suspense fallback={<div className="site-container page-section" role="status" aria-label="Loading your orders"><div className="skeleton h-80 rounded-2xl" /></div>}><OrderHistory /></Suspense>;
}
