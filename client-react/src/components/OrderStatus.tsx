import { Check } from 'lucide-react';
import { ORDER_STEPS, orderStatus } from '@/lib/orders';

export function StatusBadge({ status }: { status: string }) {
  const details = orderStatus(status);
  return <span className={`badge badge-${details.tone}`}>{details.label}</span>;
}

export function OrderProgress({ status }: { status: string }) {
  const current = ORDER_STEPS.indexOf(status as typeof ORDER_STEPS[number]);
  if (current < 0) return <p className="order-status-description">{orderStatus(status).description}</p>;

  return (
    <div className="order-progress">
      <ol aria-label="Order progress">
        {ORDER_STEPS.map((step, index) => (
          <li key={step} className={index <= current ? 'step-complete' : ''} aria-current={index === current ? 'step' : undefined}>
            <span className="progress-dot">{index < current ? <Check size={11} aria-hidden="true" /> : <span />}</span>
            <span>{orderStatus(step).step}</span>
          </li>
        ))}
      </ol>
      <p className="order-status-description">{orderStatus(status).description}</p>
    </div>
  );
}
