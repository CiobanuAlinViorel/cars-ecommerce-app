import AuthForm from '@/components/AuthForm';
import { useTitle } from '@/lib/router';

export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  useTitle(mode === 'login' ? 'Welcome back' : 'Create an account');
  return <AuthForm key={mode} mode={mode} />;
}
