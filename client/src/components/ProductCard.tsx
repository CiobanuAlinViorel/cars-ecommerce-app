import Link from 'next/link';
import { ArrowUpRight, CalendarDays, Fuel, Gauge } from 'lucide-react';
import type { Product } from '@/lib/api';
import { carPrice, fuelLabel } from '@/lib/api';
import AddToCartButton from './AddToCartButton';
import VehicleImage from './VehicleImage';

export default function ProductCard({ product }: { product: Product }) {
  const condition = product.mileage === 0 ? 'New' : product.mileage == null ? '' : 'Pre-owned';
  return (
    <article className="product-card">
      <Link href={`/products/${product._id}`} className="product-image-link" aria-label={`View ${product.brand} ${product.name}`}>
        <VehicleImage key={product.image} className="product-image">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={product.image} alt={`${product.brand} ${product.name}`} width={600} height={400} loading="lazy" />
        </VehicleImage>
        <span className="badge">
          {product.stock <= 0 ? 'Out of stock' : `${condition ? `${condition} · ` : ''}Available`}
        </span>
      </Link>
      <div className="product-card-body">
        <p className="product-brand">{product.brand} <span aria-hidden="true">/</span> {product.category}</p>
        <Link href={`/products/${product._id}`} className="product-name">
          {product.name}
        </Link>
        <div className="product-specs">
          <span><CalendarDays size={13} aria-hidden="true" />{product.year ?? 'Year not listed'}</span>
          <span><Gauge size={13} aria-hidden="true" />{product.mileage == null ? 'Not listed' : `${product.mileage.toLocaleString('en-IE')} km`}</span>
          <span><Fuel size={13} aria-hidden="true" />{fuelLabel(product.fuel)}</span>
        </div>
        <div className="product-card-bottom">
          <div><p className="product-price">{carPrice(product.price)}</p><p className="product-price-note">Listed price · EUR</p></div>
          <Link href={`/products/${product._id}`} className="text-link" aria-label={`View details for ${product.name}`}>View car <ArrowUpRight size={15} aria-hidden="true" /></Link>
        </div>
        <div className="product-card-action">
          <AddToCartButton product={product} />
        </div>
      </div>
    </article>
  );
}
