import { Link } from '@/lib/router';
import { MoveUpRight } from 'lucide-react';

export default function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className={`brand${light ? ' brand-light' : ''}`} aria-label="CarShop home">
      <span className="brand-mark"><MoveUpRight size={22} strokeWidth={2.5} aria-hidden="true" /></span>
      CarShop<span className="brand-dot">.</span>
    </Link>
  );
}
