import { useEffect, type FormEvent } from 'react';
import { Link as RouterLink, useLocation, useNavigate, useSearchParams as useRouterSearchParams, type LinkProps } from 'react-router';

export { useParams } from 'react-router';

// Small helpers over React Router, so links use a normal `href`.
export function Link({ href, ...props }: Omit<LinkProps, 'to'> & { href: string }) {
  return <RouterLink to={href} {...props} />;
}

export function useRouter() {
  const navigate = useNavigate();
  return { push: (path: string) => void navigate(path) };
}

export const usePathname = () => useLocation().pathname;
export const useSearchParams = () => useRouterSearchParams()[0];

// Submit handler for the search forms: opens /products with the filled fields.
export function useProductSearch() {
  const navigate = useNavigate();
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = new URLSearchParams();
    for (const [key, value] of new FormData(event.currentTarget))
      if (typeof value === 'string' && value.trim()) query.set(key, value.trim());
    void navigate(`/products?${query}`);
  };
}

export function useTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} | CarShop` : 'CarShop — Find your next chapter';
  }, [title]);
}
