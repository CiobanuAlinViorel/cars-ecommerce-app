import Link from 'next/link';
import { ArrowUpRight, LockKeyhole } from 'lucide-react';
import Brand from './Brand';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-container">
        <div className="footer-grid">
          <div className="footer-about">
            <Brand light />
            <p>Good cars. Clear choices.<br />A new way to find your next chapter.</p>
            <span className="footer-note"><LockKeyhole size={15} aria-hidden="true" /> Secure sign-in. A simpler journey.</span>
          </div>
          <div>
            <h2>Find your car</h2>
            <Link href="/products">Browse all cars</Link>
            <Link href="/products?category=SUV">SUVs</Link>
            <Link href="/products?category=Sedan">Sedans</Link>
            <Link href="/products?category=Hatchback">Hatchbacks</Link>
          </div>
          <div>
            <h2>Your CarShop</h2>
            <Link href="/cart">Your cart</Link>
            <Link href="/orders">Your orders</Link>
            <Link href="/login">Sign in</Link>
            <Link href="/register">Create an account <ArrowUpRight size={13} aria-hidden="true" /></Link>
          </div>
          <div>
            <h2>A little guidance</h2>
            <Link href="/#how-it-works">How it works</Link>
            <Link href="/#why-carshop">Why CarShop</Link>
            <Link href="/#faq">Common questions</Link>
            <p className="footer-disclaimer">An educational storefront. Checkout creates an order; no online payment is collected.</p>
          </div>
        </div>
        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} CarShop. Built for the road ahead.</p>
          <span>Prices in EUR <span aria-hidden="true">·</span> New & used cars</span>
        </div>
      </div>
    </footer>
  );
}
