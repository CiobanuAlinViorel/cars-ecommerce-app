import { Suspense } from 'react';
import type { Metadata } from 'next';
import AuthForm from '@/components/AuthForm';

export const metadata: Metadata = { title: 'Welcome back', robots: { index: false } };

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="site-container page-section" role="status" aria-label="Loading sign in"><div className="skeleton h-96 rounded-2xl" /></div>}>
      <AuthForm mode="login" />
    </Suspense>
  );
}
