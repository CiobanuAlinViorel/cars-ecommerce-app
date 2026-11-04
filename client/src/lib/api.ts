// Shared types/helpers used by both Server and Client Components.
// Anything that touches next/headers or Node APIs lives in server-api.ts.

export const API_URL = process.env.API_URL || 'http://localhost:4000';

export type Product = {
  _id: string;
  name: string;
  brand: string;
  price: number; // cents
  description: string;
  image: string;
  stock: number;
  category: string;
  year?: number;
  fuel?: string;
  mileage?: number;
};

export type ProductList = {
  items: Product[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export function euro(cents: number) {
  return (cents / 100).toLocaleString('en-IE', { style: 'currency', currency: 'EUR' });
}

export function carPrice(cents: number) {
  return (cents / 100).toLocaleString('en-IE', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: cents % 100 === 0 ? 0 : 2,
  });
}

export function fuelLabel(fuel?: string) {
  if (!fuel) return 'Not specified';
  return fuel === 'lpg' ? 'LPG' : fuel.charAt(0).toUpperCase() + fuel.slice(1);
}

export function safeReturnPath(value: string | null) {
  return value && /^\/(?!\/)/.test(value) && !/[\\\u0000-\u0020]/.test(value)
    ? value
    : '/products';
}
