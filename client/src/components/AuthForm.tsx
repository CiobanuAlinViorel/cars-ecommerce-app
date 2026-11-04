'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, ArrowUpRight, Check, CircleAlert, Eye, EyeOff, LoaderCircle, LockKeyhole } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { safeReturnPath } from '@/lib/api';

export default function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const isRegister = mode === 'register';
  const { login, register, user, loading } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = safeReturnPath(params.get('next'));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  const submitting = useRef(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting.current) return;
    setError('');
    const data = new FormData(event.currentTarget);
    const name = String(data.get('name') || '').trim();
    const email = String(data.get('email')).trim();
    const password = String(data.get('password'));
    if (isRegister && !name) {
      setError('Please enter your name.');
      return;
    }
    if (isRegister && password !== data.get('confirmPassword')) {
      setError('Your passwords don’t match. Please try again.');
      return;
    }
    submitting.current = true;
    setBusy(true);
    try {
      const profile = isRegister ? await register(name, email, password) : await login(email, password);
      const destination = next.startsWith('/admin') && profile.role !== 'admin' ? '/products' : next;
      router.push(!params.get('next') && profile.role === 'admin' ? '/admin' : destination);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We couldn’t sign you in. Please try again.');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  return (
    <div className="site-container auth-page">
      <Link href="/products" className="text-link auth-back"><ArrowLeft size={15} aria-hidden="true" /> Back to the collection</Link>
      <div className="auth-layout panel">
        <div className="auth-story">
          <Image src="/showroom.jpg" alt="" fill sizes="(max-width: 767px) 1px, 550px" className="auth-story-image" />
          <div className="auth-story-content">
            <p className="eyebrow"><span className="eyebrow-dot" /> The road ahead looks good</p>
            <h2>A new car.<br />A new chapter.<br /><span>All yours.</span></h2>
            <p>A place for your next great drive, and all the little journeys in between.</p>
            <ul>
              <li><Check size={15} aria-hidden="true" /> Keep your orders in one place</li>
              <li><Check size={15} aria-hidden="true" /> Pick up where your cart left off</li>
              <li><Check size={15} aria-hidden="true" /> Follow every step of your order</li>
            </ul>
          </div>
        </div>
        <div className="auth-form-panel">
          {loading ? (
            <div role="status" aria-label="Checking your account" className="space-y-5"><div className="skeleton h-10 w-48 rounded-lg" /><div className="skeleton h-12 rounded-lg" /><div className="skeleton h-12 rounded-lg" /><div className="skeleton h-12 rounded-lg" /></div>
          ) : user ? (
            <div className="signed-in-state">
              <span className="avatar">{user.name.charAt(0).toUpperCase()}</span>
              <h1>You&apos;re already signed in.</h1>
              <p>Welcome back, {user.name}. Your next chapter is waiting.</p>
              <Link className="button button-dark" href={next.startsWith('/admin') && user.role !== 'admin' ? '/products' : next}>Continue <ArrowUpRight size={17} aria-hidden="true" /></Link>
              <Link className="text-link" href="/orders">View my orders</Link>
            </div>
          ) : (
            <>
              <p className="eyebrow">{isRegister ? 'Good things start here' : 'Your CarShop account'}</p>
              <h1>{isRegister ? 'Make yourself at home.' : 'Welcome back.'}</h1>
              <p className="auth-intro">{isRegister ? 'Create an account and take the next step toward your next drive.' : next === '/cart' ? 'Sign in to review your cart and place your order.' : 'Sign in to pick up where you left off.'}</p>
              <form onSubmit={submit} aria-busy={busy} aria-describedby={error ? 'auth-error' : undefined}>
                <fieldset disabled={busy} className="auth-fields">
                  {isRegister && <label className="field">Full name<input name="name" required autoComplete="name" maxLength={80} placeholder="Your name" className="input" /></label>}
                  <label className="field">Email address<input name="email" type="email" required autoComplete="email" maxLength={254} placeholder="you@example.com" className="input" /></label>
                  <div className="field">
                    <label htmlFor="password">Password</label>
                    <div className="password-field">
                      <input id="password" name="password" type={visible ? 'text' : 'password'} required minLength={isRegister ? 6 : undefined} autoComplete={isRegister ? 'new-password' : 'current-password'} placeholder={isRegister ? 'Create a password' : 'Enter your password'} className="input" aria-describedby={isRegister ? 'password-hint' : undefined} />
                      <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Hide password' : 'Show password'} aria-pressed={visible}>{visible ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}</button>
                    </div>
                    {isRegister && <span id="password-hint" className="field-hint">Use at least 6 characters. Choose a password you don&apos;t use elsewhere.</span>}
                  </div>
                  {isRegister && <label className="field">Confirm password<input name="confirmPassword" type={visible ? 'text' : 'password'} required minLength={6} autoComplete="new-password" placeholder="Enter your password again" className="input" /></label>}
                </fieldset>
                {error && <div className="error-message mt-5" role="alert" id="auth-error"><CircleAlert size={16} aria-hidden="true" />{error}</div>}
                <button type="submit" className="button button-dark w-full mt-6" disabled={busy}>
                  {busy && <LoaderCircle size={17} className="spinner" aria-hidden="true" />}
                  {busy ? isRegister ? 'Creating your account…' : 'Signing you in…' : isRegister ? 'Create account' : 'Sign in'}
                  {!busy && <ArrowUpRight size={17} aria-hidden="true" />}
                </button>
              </form>
              <p className="auth-switch">{isRegister ? 'Already have an account?' : 'New to CarShop?'} <Link href={`/${isRegister ? 'login' : 'register'}${params.get('next') ? `?next=${encodeURIComponent(next)}` : ''}`}>{isRegister ? 'Sign in' : 'Create an account'}</Link></p>
              <p className="auth-security"><LockKeyhole size={13} aria-hidden="true" /> Your sign-in is protected by a secure session.</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
