'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, ChevronRight, CircleAlert, Info, LoaderCircle, LockKeyhole, Minus, Plus, ShoppingBag, Trash2, Undo2 } from 'lucide-react';
import { useCart, type CartItem } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { euro } from '@/lib/api';
import { ApiError, requestJson } from '@/lib/http';
import { CHECKOUT_KEY } from '@/lib/orders';
import EmptyState from '@/components/EmptyState';
import VehicleImage from '@/components/VehicleImage';

export default function CartPage() {
  const { items, add, setQuantity, remove, subtotal, count, hydrated } = useCart();
  const { user, loading, refresh } = useAuth();
  const router = useRouter();
  const [error, setError] = useState('');
  const [placing, setPlacing] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [notice, setNotice] = useState('');
  const [removed, setRemoved] = useState<CartItem | null>(null);
  const submitting = useRef(false);

  // Stripe sends customers back to /cart?cancelled=<order id> when they leave
  // the payment page. Cancelling the order puts the cars back in stock.
  useEffect(() => {
    const orderId = new URLSearchParams(window.location.search).get('cancelled');
    if (!orderId) return;
    window.history.replaceState(null, '', '/cart');
    requestJson(`/api/orders/${encodeURIComponent(orderId)}/cancel`, { method: 'POST' })
      .then(() => setNotice('Payment cancelled. You have not been charged and your cart is still here.'))
      .catch(() => setNotice('We could not confirm the cancellation. Check My orders for the latest status.'));
  }, []);

  // The browser's back button can restore this page exactly as it was left.
  useEffect(() => {
    const restore = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      setPlacing(false);
      submitting.current = false;
    };
    window.addEventListener('pageshow', restore);
    return () => window.removeEventListener('pageshow', restore);
  }, []);

  const checkout = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting.current || !items.length) return;
    if (!user) {
      router.push('/login?next=/cart');
      return;
    }
    if (!reviewed) return;
    submitting.current = true;
    setPlacing(true);
    setError('');
    setNotice('');
    try {
      const data = await requestJson<{ order: { _id: string }; checkoutUrl: string }>('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        }),
      });
      if (!data.checkoutUrl) throw new Error('We could not open the payment page. Please try again.');
      localStorage.setItem(CHECKOUT_KEY, data.order._id);
      window.location.assign(data.checkoutUrl);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        await refresh();
        router.push('/login?next=/cart');
      } else {
        setError(e instanceof Error ? e.message : 'We could not place your order. Please try again.');
      }
      setPlacing(false);
      submitting.current = false;
    }
  };

  if (!hydrated) return <div className="site-container page-section" role="status" aria-label="Loading your cart"><div className="skeleton h-10 w-48 rounded-lg mb-8" /><div className="skeleton h-72 rounded-2xl" /></div>;

  return (
    <div className="site-container page-section">
      <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><ChevronRight size={12} aria-hidden="true" /><span>Your cart</span></nav>
      <div className="page-heading">
        <div><p className="eyebrow">One step closer</p><h1>Your cart<span className="heading-count">{count}</span></h1><p>Your next chapter is looking good. Review your choices below.</p></div>
        <Link href="/products" className="text-link"><ArrowLeft size={15} aria-hidden="true" /> Keep exploring</Link>
      </div>
      {notice && <div className="info-message mb-4" role="status"><Info size={16} aria-hidden="true" />{notice}</div>}
      {removed && <div className="info-message cart-undo" role="status"><span>{removed.name} removed from your cart.</span><button className="text-link" onClick={() => { add(removed, removed.quantity); setRemoved(null); setReviewed(false); }} disabled={placing}><Undo2 size={14} aria-hidden="true" /> Undo</button></div>}
      {!items.length ? (
        <div className="panel"><EmptyState icon={ShoppingBag} title="Your cart is empty" description="Every great journey starts with a little exploring. Find a car you love and we’ll keep it here while you decide." href="/products" action="Browse cars" /></div>
      ) : (
        <div className="cart-layout">
          <div>
            <div className="cart-items panel">
              {items.map((i) => (
                <article key={i.productId} className="cart-item">
                  <Link href={`/products/${i.productId}`} className="cart-image-link">
                    <VehicleImage key={i.image} className="cart-image">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={i.image} alt={i.name} width={280} height={200} />
                    </VehicleImage>
                  </Link>
                  <div className="cart-item-info">
                    <Link href={`/products/${i.productId}`} className="cart-item-title">{i.name}</Link>
                    <p>{euro(i.price)} per vehicle</p>
                    <span className="cart-stock">{i.stock} available when added</span>
                    <button className="remove-button" disabled={placing} aria-label={`Remove ${i.name}`} onClick={() => { setRemoved(i); remove(i.productId); setError(''); setReviewed(false); }}><Trash2 size={13} aria-hidden="true" /> Remove</button>
                  </div>
                  <div className="cart-item-controls">
                    <p className="cart-item-total">{euro(i.price * i.quantity)}</p>
                    <div className="quantity-control">
                      <button aria-label={`Decrease quantity of ${i.name}`} disabled={placing || i.quantity <= 1} onClick={() => { setQuantity(i.productId, i.quantity - 1); setReviewed(false); setError(''); }}><Minus size={14} aria-hidden="true" /></button>
                      <input aria-label={`Quantity of ${i.name}`} type="number" min={1} max={i.stock} step={1} disabled={placing} value={i.quantity} onChange={(event) => { setQuantity(i.productId, parseInt(event.target.value, 10) || 1); setReviewed(false); setError(''); }} />
                      <button aria-label={`Increase quantity of ${i.name}`} disabled={placing || i.quantity >= i.stock} onClick={() => { setQuantity(i.productId, i.quantity + 1); setReviewed(false); setError(''); }}><Plus size={14} aria-hidden="true" /></button>
                    </div>
                    {i.quantity >= i.stock && <span className="quantity-limit">Stock limit reached</span>}
                  </div>
                </article>
              ))}
            </div>
            <div className="cart-guidance"><Info size={17} aria-hidden="true" /><p>Your cart is saved in this browser, but cars aren&apos;t reserved. Prices and availability are confirmed again when you place your order.</p></div>
          </div>
          <aside>
            <form className="panel order-summary" onSubmit={checkout} aria-busy={placing}>
              <h2>Order summary</h2>
              <p className="summary-subtitle">A little closer to your next drive.</p>
              <dl className="summary-lines">
                <div><dt>Vehicles</dt><dd>{count}</dd></div>
                <div><dt>Subtotal</dt><dd>{euro(subtotal)}</dd></div>
                <div><dt>Online payment</dt><dd>Secured by Stripe</dd></div>
              </dl>
              <div className="summary-total"><span>Order total</span><output aria-live="polite">{euro(subtotal)}</output></div>
              {user && <label className="checkbox-label checkout-review"><input type="checkbox" checked={reviewed} onChange={(event) => setReviewed(event.target.checked)} disabled={placing} required />I have reviewed the vehicles and order total.</label>}
              {error && <div className="error-message mb-4" role="alert"><CircleAlert size={16} aria-hidden="true" />{error}</div>}
              <button type="submit" className="button button-dark w-full" disabled={placing || loading || (!!user && !reviewed)}>
                {placing ? <LoaderCircle size={17} className="spinner" aria-hidden="true" /> : <LockKeyhole size={16} aria-hidden="true" />}
                {placing ? 'Opening secure payment…' : loading ? 'Checking your account…' : user ? 'Continue to payment' : 'Sign in to continue'}
                {!placing && !loading && <ArrowRight size={16} aria-hidden="true" />}
              </button>
              {!user && !loading && <p className="checkout-register">New here? <Link href="/register?next=%2Fcart">Create an account</Link></p>}
              <p className="checkout-note">You will enter your payment details on Stripe’s secure page. Your cars are reserved for about 30 minutes while you pay.</p>
            </form>
            <div className="checkout-help"><p>Questions before you order?</p><Link href="/#faq" className="text-link">We&apos;ve got straight answers <ArrowRight size={14} aria-hidden="true" /></Link></div>
          </aside>
        </div>
      )}
    </div>
  );
}
