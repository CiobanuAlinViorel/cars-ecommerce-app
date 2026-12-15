import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ApiError, clearToken, getToken, requestJson, setToken } from '@/lib/http';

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

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(() => !!getToken());

  const refresh = useCallback(async () => {
    if (!getToken()) return setUser(null);
    try {
      setUser((await requestJson<{ user: User }>('/api/auth/me')).user);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) clearToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const call = async (path: string, body: object) => {
    const data = await requestJson<{ user: User; token: string }>(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const login = (email: string, password: string) => call('/api/auth/login', { email, password });
  const register = (name: string, email: string, password: string) =>
    call('/api/auth/register', { name, email, password });
  const logout = async () => {
    clearToken();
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
