'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';

// The cart is stored in localStorage (per spec) and synced with the Express API
// only at checkout - prices/totals are recomputed on the server.
export type CartItem = {
  productId: string;
  name: string;
  price: number; // cents, display only
  image: string;
  quantity: number;
  stock: number;
};

type CartContextType = {
  items: CartItem[];
  hydrated: boolean;
  add: (item: Omit<CartItem, 'quantity'>, qty?: number) => void;
  setQuantity: (productId: string, qty: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
  count: number;
  subtotal: number;
};

const CartContext = createContext<CartContextType | null>(null);
const KEY = 'cart-v1';

function restoreCart(value: unknown): CartItem[] {
  if (!Array.isArray(value)) return [];
  const unique = new Map<string, CartItem>();
  for (const item of value) {
    if (!item || typeof item.productId !== 'string' || !/^[a-f\d]{24}$/i.test(item.productId) ||
      typeof item.name !== 'string' || typeof item.image !== 'string' ||
      !Number.isSafeInteger(item.price) || item.price < 0 ||
      !Number.isSafeInteger(item.stock) || item.stock < 1 ||
      !Number.isFinite(item.quantity) || item.quantity < 1) continue;
    unique.set(item.productId, { ...item, quantity: Math.min(item.stock, Math.trunc(item.quantity)) });
  }
  return [...unique.values()];
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    // Hydrate the persisted cart once on mount (client only), then enable
    // the write-back effect below. One-shot hydration pattern.
    try {
      const raw = localStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setItems(restoreCart(JSON.parse(raw)));
    } catch {
      /* ignore corrupted cart */
    }
    setHydrated(true);
    const syncCart = (event: StorageEvent) => {
      if (event.key !== KEY && event.key !== null) return;
      try {
        setItems(event.newValue ? restoreCart(JSON.parse(event.newValue)) : []);
      } catch {
        setItems([]);
      }
    };
    window.addEventListener('storage', syncCart);
    return () => window.removeEventListener('storage', syncCart);
  }, []);

  useEffect(() => {
    try {
      if (hydrated) localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      return;
    }
  }, [items, hydrated]);

  const api = useMemo<CartContextType>(
    () => ({
      items,
      hydrated,
      add: (item, qty = 1) => {
        if (!Number.isFinite(qty) || qty < 1 || item.stock < 1) return;
        setItems((prev) => {
          const existing = prev.find((i) => i.productId === item.productId);
          if (existing) {
            return prev.map((i) =>
              i.productId === item.productId
                ? { ...i, ...item, quantity: Math.min(item.stock, i.quantity + Math.trunc(qty)) }
                : i
            );
          }
          return [...prev, { ...item, quantity: Math.min(item.stock, Math.trunc(qty)) }];
        });
      },
      setQuantity: (productId, qty) =>
        setItems((prev) =>
          prev
            .map((i) =>
              i.productId === productId
                ? { ...i, quantity: Number.isFinite(qty) ? Math.max(1, Math.min(i.stock, Math.trunc(qty))) : i.quantity }
                : i
            )
            .filter((i) => i.quantity > 0)
        ),
      remove: (productId) => setItems((prev) => prev.filter((i) => i.productId !== productId)),
      clear: () => setItems([]),
      count: items.reduce((n, i) => n + i.quantity, 0),
      subtotal: items.reduce((n, i) => n + i.price * i.quantity, 0),
    }),
    [items, hydrated]
  );

  return <CartContext.Provider value={api}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
