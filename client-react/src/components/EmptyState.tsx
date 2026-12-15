import { Link } from '@/lib/router';
import { ArrowUpRight, Search, type LucideIcon } from 'lucide-react';

export default function EmptyState({
  icon: Icon = Search,
  title,
  description,
  href,
  action,
  children,
}: {
  icon?: LucideIcon;
  title: string;
  description: string;
  href?: string;
  action?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="empty-state">
      <span className="empty-state-icon"><Icon size={30} strokeWidth={1.5} aria-hidden="true" /></span>
      <h2>{title}</h2>
      <p>{description}</p>
      {href && action && <Link href={href} className="button button-dark">{action}<ArrowUpRight size={17} aria-hidden="true" /></Link>}
      {children}
    </div>
  );
}
