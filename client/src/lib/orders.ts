export type Order = {
  _id: string;
  user?: { name: string; email: string };
  items: { product?: string; name: string; price: number; quantity: number }[];
  total: number;
  status: string;
  createdAt: string;
};

export const ORDER_STATUSES = ['pending', 'paid', 'shipped', 'delivered', 'cancelled'] as const;
export const ORDER_STEPS = ['pending', 'paid', 'shipped', 'delivered'] as const;

const details = {
  pending: { label: 'Pending', tone: 'amber', step: 'Order placed', description: 'Your order is recorded and awaiting review. No online payment has been collected.' },
  paid: { label: 'Paid', tone: 'green', step: 'Payment recorded', description: 'Your order has been marked as paid by the store.' },
  shipped: { label: 'Shipped', tone: 'green', step: 'Dispatched', description: 'Your order has been marked as dispatched by the store.' },
  delivered: { label: 'Delivered', tone: 'green', step: 'Delivered', description: 'Your order has been marked as delivered. Here’s to your next chapter.' },
  cancelled: { label: 'Cancelled', tone: 'neutral', step: 'Cancelled', description: 'This order has been marked as cancelled by the store.' },
};

export function orderStatus(status: string) {
  return details[status as keyof typeof details] ?? { label: status, tone: 'neutral', step: status, description: 'Check back for the latest update on your order.' };
}

export function orderDate(date: string) {
  return new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
