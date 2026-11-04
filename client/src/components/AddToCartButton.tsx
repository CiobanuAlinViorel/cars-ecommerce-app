'use client';

import { useEffect, useState } from 'react';
import { Check, ShoppingBag } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import type { Product } from '@/lib/api';

export default function AddToCartButton({ product }: { product: Product }) {
  const { add, items, hydrated } = useCart();
  const [added, setAdded] = useState(false);
  const quantity = items.find((item) => item.productId === product._id)?.quantity ?? 0;
  const atLimit = quantity >= product.stock;

  useEffect(() => {
    if (!added) return;
    const timeout = setTimeout(() => setAdded(false), 1800);
    return () => clearTimeout(timeout);
  }, [added]);

  return (
    <>
    <button
      type="button"
      disabled={!hydrated || product.stock <= 0 || atLimit || added}
      onClick={() => {
        add({
          productId: product._id,
          name: `${product.brand} ${product.name}`,
          price: product.price,
          image: product.image,
          stock: product.stock,
        });
        setAdded(true);
      }}
      className="button button-dark w-full"
    >
      {added ? <Check size={16} aria-hidden="true" /> : <ShoppingBag size={16} aria-hidden="true" />}
      {product.stock <= 0 ? 'Out of stock' : added ? 'Added to cart' : atLimit ? 'All available cars in cart' : 'Add to cart'}
    </button>
    <span className="sr-only" role="status">{added ? `${product.brand} ${product.name} added to your cart.` : ''}</span>
    </>
  );
}
