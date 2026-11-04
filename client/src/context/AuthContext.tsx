'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { requestJson } from '@/lib/http';

export type User = { id: string; name: string; email: string; role: 'customer' | 'admin' };

type AuthContextType = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

// Auth state lives in React Context. The JWT itself is stored in an httpOnly
// cookie (set by our own Route Handlers), so this provider only holds the
// public user profile - it can never read the token.
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { signal: AbortSignal.timeout(10000) });
      const data = await res.json();
      setUser(data.success ? data.user : null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Hydrates the session once on mount; setState happens inside the async
    // fetch callbacks, not synchronously in the effect body.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
  }, [refresh]);

  const call = async (path: string, body: object) => {
    const data = await requestJson<{ user: User }>(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    setUser(data.user);
    return data.user;
  };

  const login = (email: string, password: string) =>
    call('/api/auth/login', { email, password });
  const register = (name: string, email: string, password: string) =>
    call('/api/auth/register', { name, email, password });

  const logout = async () => {
    await requestJson('/api/auth/logout', { method: 'POST' });
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
