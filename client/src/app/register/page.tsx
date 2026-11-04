import { Suspense } from 'react';
import type { Metadata } from 'next';
import AuthForm from '@/components/AuthForm';

export const metadata: Metadata = { title: 'Create an account', robots: { index: false } };

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="site-container page-section" role="status" aria-label="Loading registration"><div className="skeleton h-96 rounded-2xl" /></div>}>
      <AuthForm mode="register" />
    </Suspense>
  );
}
