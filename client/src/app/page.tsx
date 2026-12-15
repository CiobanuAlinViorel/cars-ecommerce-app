import { Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ArrowUpRight, Car, CarFront, Check, CircleHelp, ClipboardList, Compass, Gauge, KeyRound, Layers3, MoveUpRight, Plus, Search, ShieldCheck, SlidersHorizontal, Wallet } from 'lucide-react';
import { API_URL, type ProductList } from '@/lib/api';
import ProductCard from '@/components/ProductCard';
import EmptyState from '@/components/EmptyState';

const categories = [
  { name: 'SUV', description: 'Room for every adventure', icon: Compass },
  { name: 'Sedan', description: 'Make every day a good drive', icon: CarFront },
  { name: 'Hatchback', description: 'Small footprint. Big personality.', icon: Car },
  { name: 'Estate', description: 'Bring a little more along', icon: Layers3 },
  { name: 'Coupe', description: 'For the love of the road', icon: Gauge },
];

const questions = [
  {
    question: 'How does buying a car here work?',
    answer: 'Explore the catalogue, open a car to review its price and specifications, and add it to your cart. Sign in or create an account when you are ready to place an order. You can follow its status in My orders.',
  },
  {
    question: 'Are the prices and availability up to date?',
    answer: 'The catalogue checks current inventory whenever you browse. Vehicle detail pages refresh periodically, and both prices and stock are checked again when you place an order. Adding a car to your cart does not reserve it.',
  },
  {
    question: 'Do I need an account to browse?',
    answer: 'No. You can explore cars and build your cart without an account. Your cart is saved in this browser. You only need to sign in when you place an order or want to see your order history.',
  },
  {
    question: 'Will I be charged at checkout?',
    answer: 'Yes. You pay the order total in euros on a secure page hosted by Stripe, and this store never sees your card details. If you leave that page without paying, the order is cancelled and you are not charged. Finance and delivery booking are not offered here.',
  },
  {
    question: 'Can I change my cart before ordering?',
    answer: 'Absolutely. Open your cart to update quantities or remove a car at any time before placing your order. Quantities are limited to the listed stock, and your total updates as you make changes.',
  },
  {
    question: 'Where can I see my order status?',
    answer: 'Sign in and open My orders to see your order details, the total at the time of purchase, and the latest status. Orders are pending until your payment is confirmed; an administrator then updates them as they progress.',
  },
];

async function FeaturedCars() {
  let data: ProductList | null = null;
  try {
    const response = await fetch(`${API_URL}/api/products?inStock=true&limit=3`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(8000),
    });
    if (response.ok) data = await response.json();
  } catch {
    data = null;
  }

  if (!data?.items?.length) {
    return (
      <div className="panel">
        <EmptyState icon={CarFront} title={data ? 'A new chapter is on its way' : 'The showroom is taking a moment'}
          description={data ? 'There are no available cars right now. Check the full catalogue for the latest listings.' : 'We could not load the latest cars. You can still explore the catalogue and try again.'}
          href="/products" action="Browse the catalogue" />
      </div>
    );
  }

  return <div className="product-grid">{data.items.map((product) => <ProductCard key={product._id} product={product} />)}</div>;
}

export default function Home() {
  return (
    <>
      <section className="site-container hero-section" aria-labelledby="hero-title">
        <div className="hero">
          <Image src="/showroom.jpg" alt="An Audi sports car on an open mountain road at sunset" fill preload sizes="(max-width: 1304px) 100vw, 1240px" className="hero-image" />
          <div className="hero-content">
            <p className="eyebrow"><span className="eyebrow-dot" /> Good cars. A great next chapter.</p>
            <h1 id="hero-title">Life moves.<br />Find your <span>drive.</span></h1>
            <p className="hero-copy">The daily commute. The long way home. The next big adventure. Find a car that feels like you.</p>
            <div className="hero-cta">
              <Link href="/products" className="button button-lime">Explore the collection <ArrowUpRight size={18} aria-hidden="true" /></Link>
            </div>
          </div>
          <span className="hero-caption"><MoveUpRight size={15} aria-hidden="true" /> For the roads you haven&apos;t taken.</span>
        </div>
        <form action="/products" method="GET" className="hero-search" role="search" aria-label="Find your next car">
          <label className="field">What are you looking for?
            <input className="input" name="search" type="search" placeholder="Try BMW, Golf or hybrid…" maxLength={120} />
          </label>
          <label className="field">Body style
            <select name="category" className="input" defaultValue="">
              <option value="">All body styles</option>
              {categories.map(({ name }) => <option key={name} value={name}>{name}</option>)}
            </select>
          </label>
          <label className="field">Your budget
            <select name="maxPrice" className="input" defaultValue="">
              <option value="">Any budget</option>
              <option value="25000">Up to €25,000</option>
              <option value="40000">Up to €40,000</option>
              <option value="60000">Up to €60,000</option>
              <option value="100000">Up to €100,000</option>
            </select>
          </label>
          <button className="button button-dark" type="submit"><Search size={17} aria-hidden="true" /> Find my car</button>
        </form>
        <div className="brand-strip">
          <p>Different badges.<br /> The same love of driving.</p>
          <div className="brand-names" aria-label="Brands in our catalogue">
            <span>Volkswagen</span><span>BMW</span><span>Audi</span><span>Mercedes-Benz</span><span>Tesla</span><span>Ford</span>
          </div>
        </div>
      </section>

      <section className="site-container section-space" aria-labelledby="body-styles-title">
        <div className="section-heading">
          <div><p className="eyebrow">Your life. Your kind of car.</p><h2 className="section-title" id="body-styles-title">What moves you?</h2></div>
          <p className="section-description">City streets or open roads.<br />Start with a shape that fits your everyday.</p>
        </div>
        <div className="category-grid">
          {categories.map(({ name, description, icon: Icon }) => (
            <Link key={name} href={`/products?category=${name}`} className="category-card">
              <Icon size={35} strokeWidth={1.35} aria-hidden="true" />
              <span className="category-arrow"><ArrowUpRight size={14} aria-hidden="true" /></span>
              <h3>{name === 'SUV' ? 'SUVs' : `${name}s`}</h3><p>{description}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="site-container section-space featured-section" aria-labelledby="featured-title">
        <div className="section-heading">
          <div><p className="eyebrow">Meet your next favourite</p><h2 className="section-title" id="featured-title">Worth a closer look.</h2></div>
          <Link href="/products" className="text-link">Explore all cars <ArrowUpRight size={17} aria-hidden="true" /></Link>
        </div>
        <Suspense fallback={<div className="product-grid" role="status" aria-label="Loading featured cars">{[0, 1, 2].map((i) => <div key={i} className="loading-card skeleton" />)}</div>}>
          <FeaturedCars />
        </Suspense>
      </section>

      <section className="benefits-band" id="why-carshop" aria-label="Why choose CarShop">
        <div className="site-container benefits-grid">
          <div className="benefit"><span className="benefit-icon"><Wallet size={21} aria-hidden="true" /></span><div><h3>Clear prices. Clear choices.</h3><p>See the listed price in euros from the start. Your order total is checked again at checkout.</p></div></div>
          <div className="benefit"><span className="benefit-icon"><SlidersHorizontal size={21} aria-hidden="true" /></span><div><h3>The details that matter.</h3><p>Compare model year, fuel type, mileage and availability. Make a choice that works for you.</p></div></div>
          <div className="benefit"><span className="benefit-icon"><ShieldCheck size={21} aria-hidden="true" /></span><div><h3>Your journey, in one place.</h3><p>A cart that remembers your choices and an account that keeps your orders together.</p></div></div>
        </div>
      </section>

      <section className="site-container section-space" id="how-it-works" aria-labelledby="steps-title">
        <div className="section-heading">
          <div><p className="eyebrow">Less guesswork. More going places.</p><h2 className="section-title" id="steps-title">A simpler road to your next car.</h2></div>
          <Link href="/products" className="text-link">Let&apos;s get started <ArrowRight size={17} aria-hidden="true" /></Link>
        </div>
        <div className="steps-grid">
          <article className="step-card"><span className="step-number">01 / DISCOVER</span><Search size={23} className="mb-4" aria-hidden="true" /><h3>Find your kind of drive.</h3><p>Search your favourite makes and models. Narrow things down by body style, budget and what&apos;s in stock.</p></article>
          <article className="step-card"><span className="step-number">02 / MAKE IT YOURS</span><ClipboardList size={23} className="mb-4" aria-hidden="true" /><h3>Get to know the details.</h3><p>Explore the specifications, review the description, and add your choice to your cart. Take your time.</p></article>
          <article className="step-card"><span className="step-number">03 / NEXT CHAPTER</span><KeyRound size={23} className="mb-4" aria-hidden="true" /><h3>One place to follow along.</h3><p>Sign in, review your cart and place an order. See your confirmation and track the latest status in your account.</p></article>
        </div>
      </section>

      <section className="site-container section-space faq-section" id="faq" aria-labelledby="faq-title">
        <div className="faq-intro">
          <p className="eyebrow"><CircleHelp size={14} aria-hidden="true" /> A little guidance</p>
          <h2 className="section-title" id="faq-title">Good questions.<br />Straight answers.</h2>
          <p className="section-description">A few things you might be wondering before you find your next car.</p>
          <Link href="/products" className="text-link">Ready to have a look? <ArrowUpRight size={17} aria-hidden="true" /></Link>
        </div>
        <div className="faq-list">
          {questions.map(({ question, answer }) => (
            <details key={question} className="faq-item" name="carshop-faq">
              <summary>{question}<Plus size={18} aria-hidden="true" /></summary><p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="site-container closing-banner">
        <div><p className="eyebrow mb-3"><Check size={14} aria-hidden="true" /> Your next chapter starts here</p><h2>Somewhere to go.<br />Something to get you there.</h2><p>Find the car that fits the life you want to drive.</p></div>
        <Link href="/products" className="button button-dark">Find your next car <ArrowUpRight size={18} aria-hidden="true" /></Link>
      </section>
    </>
  );
}
