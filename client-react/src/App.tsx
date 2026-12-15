import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router';
import Footer from '@/components/Footer';
import Navbar from '@/components/Navbar';
import { Loading } from '@/components/PageStatus';
import { useAuth } from '@/context/AuthContext';
import HomePage from '@/pages/HomePage';
import NotFoundPage from '@/pages/NotFoundPage';
import ProductPage from '@/pages/ProductPage';
import ProductsPage from '@/pages/ProductsPage';

// Pages that most visitors never open are downloaded only when needed.
const AddProductPage = lazy(() => import('@/pages/AddProductPage'));
const AdminPage = lazy(() => import('@/pages/AdminPage'));
const AuthPage = lazy(() => import('@/pages/AuthPage'));
const CartPage = lazy(() => import('@/pages/CartPage'));
const EditProductPage = lazy(() => import('@/pages/EditProductPage'));
const OrdersPage = lazy(() => import('@/pages/OrdersPage'));

// Only decides what to show. The Express API checks the token and role itself.
function RequireAuth({ admin = false }: { admin?: boolean }) {
  const { user, loading } = useAuth();
  const { pathname } = useLocation();
  if (loading) return <Loading />;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(pathname)}`} replace />;
  if (admin && user.role !== 'admin') return <Navigate to="/products" replace />;
  return <Outlet />;
}

function useScrollToTarget() {
  const { pathname, search, hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, search, hash]);
}

export default function App() {
  useScrollToTarget();
  return (
    <>
      <a href="#main-content" className="skip-link">Skip to content</a>
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/products/:id" element={<ProductPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/register" element={<AuthPage mode="register" />} />
            <Route element={<RequireAuth />}>
              <Route path="/orders" element={<OrdersPage />} />
            </Route>
            <Route element={<RequireAuth admin />}>
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/admin/add-product" element={<AddProductPage />} />
              <Route path="/admin/edit-product/:id" element={<EditProductPage />} />
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
