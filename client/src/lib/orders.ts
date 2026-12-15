export type Order = {
  _id: string;
  user?: { name: string; email: string };
  items: { product?: string; name: string; price: number; quantity: number }[];
  total: number;
  status: string;
  createdAt: string;
};

// Remembers which order the cart was sent to Stripe with, so the cart is only
// emptied once the customer returns from that payment.
export const CHECKOUT_KEY = 'checkout-order';

export const ORDER_STATUSES = ['pending', 'paid', 'shipped', 'delivered', 'cancelled'] as const;
export const ORDER_STEPS = ['pending', 'paid', 'shipped', 'delivered'] as const;

const details = {
  pending: { label: 'Pending', tone: 'amber', step: 'Order placed', description: 'Your order is waiting for payment confirmation.' },
  paid: { label: 'Paid', tone: 'green', step: 'Payment received', description: 'Your payment has been received. We will update you when your order is on its way.' },
  shipped: { label: 'Shipped', tone: 'green', step: 'Dispatched', description: 'Your order has been marked as dispatched by the store.' },
  delivered: { label: 'Delivered', tone: 'green', step: 'Delivered', description: 'Your order has been marked as delivered. Here’s to your next chapter.' },
  cancelled: { label: 'Cancelled', tone: 'neutral', step: 'Cancelled', description: 'This order was cancelled.' },
};

export function orderStatus(status: string) {
  return details[status as keyof typeof details] ?? { label: status, tone: 'neutral', step: status, description: 'Check back for the latest update on your order.' };
}

export function orderDate(date: string) {
  return new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
