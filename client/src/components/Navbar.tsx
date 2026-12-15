'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { ArrowUpRight, LayoutDashboard, LogOut, Menu, ShoppingBag, UserRound, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import Brand from './Brand';

export default function Navbar() {
  const { user, loading, logout } = useAuth();
  const { count } = useCart();
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState('');
  const menuButton = useRef<HTMLButtonElement>(null);

  const signOut = async () => {
    setSigningOut(true);
    setError('');
    try {
      await logout();
      setMenuOpen(false);
      router.push('/');
      router.refresh();
    } catch {
      setError('Could not sign out. Please try again.');
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <header className="site-header" onKeyDown={(event) => {
      if (event.key === 'Escape' && menuOpen) {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    }}>
      <div className="site-container header-inner">
        <Brand />
        <nav className="desktop-nav" aria-label="Main navigation">
          <Link href="/products" aria-current={pathname.startsWith('/products') ? 'page' : undefined}>Browse cars</Link>
          <Link href="/#how-it-works">How it works</Link>
          <Link href="/#faq">FAQs</Link>
        </nav>
        <div className="header-actions">
          <Link href="/cart" className={`cart-link${pathname === '/cart' ? ' active' : ''}`} aria-current={pathname === '/cart' ? 'page' : undefined} aria-label={`Cart, ${count} ${count === 1 ? 'car' : 'cars'}`}>
            <ShoppingBag size={19} aria-hidden="true" />
            <span className="cart-label">Cart</span>
            <span className="cart-count">{count}</span>
          </Link>
          {loading ? (
            <span className="account-skeleton skeleton" aria-label="Loading account" />
          ) : user ? (
            <div className="desktop-account">
              {user.role === 'admin' && <Link className="admin-link" href="/admin" aria-label="Admin dashboard" aria-current={pathname.startsWith('/admin') ? 'page' : undefined}><LayoutDashboard size={17} aria-hidden="true" />Admin</Link>}
              <Link href="/orders" className="account-link" aria-current={pathname === '/orders' ? 'page' : undefined}><span className="avatar">{user.name.charAt(0).toUpperCase()}</span><span>My orders</span></Link>
              <button className="icon-button" onClick={signOut} disabled={signingOut} aria-label="Sign out" title="Sign out"><LogOut size={17} aria-hidden="true" /></button>
            </div>
          ) : (
            <Link href="/login" className="button button-dark desktop-signin">Sign in <ArrowUpRight size={16} aria-hidden="true" /></Link>
          )}
          <button ref={menuButton} className="icon-button mobile-menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} aria-controls="mobile-navigation" aria-label={menuOpen ? 'Close menu' : 'Open menu'}>
            {menuOpen ? <X size={23} aria-hidden="true" /> : <Menu size={23} aria-hidden="true" />}
          </button>
        </div>
      </div>
      {menuOpen && (
        <nav id="mobile-navigation" className="mobile-nav site-container" aria-label="Mobile navigation" onClick={(event) => {
          if ((event.target as HTMLElement).closest('a')) setMenuOpen(false);
        }}>
          <Link href="/products" aria-current={pathname.startsWith('/products') ? 'page' : undefined}>Browse cars <ArrowUpRight size={17} aria-hidden="true" /></Link>
          <Link href="/#how-it-works">How it works</Link>
          <Link href="/#faq">Common questions</Link>
          {user ? (
            <>
              <Link href="/orders"><UserRound size={17} aria-hidden="true" /> {user.name}&apos;s orders</Link>
              {user.role === 'admin' && <Link href="/admin">Admin dashboard</Link>}
              <button onClick={signOut} disabled={signingOut}>{signingOut ? 'Signing out…' : 'Sign out'}<LogOut size={17} aria-hidden="true" /></button>
            </>
          ) : !loading && <Link href="/login">Sign in <UserRound size={17} aria-hidden="true" /></Link>}
        </nav>
      )}
      {error && <p className="site-container header-error" role="alert">{error}</p>}
    </header>
  );
}
