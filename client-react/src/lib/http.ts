import { API_URL } from './api';

const TOKEN_KEY = 'token';

// Without a server of its own, this app has to keep the JWT in localStorage.
// The Next.js version keeps it in an httpOnly cookie that scripts cannot read.
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token: string) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function apiFetch(path: string, options?: RequestInit) {
  const headers = new Headers(options?.headers);
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  return fetch(`${API_URL}${path}`, { ...options, headers });
}

export async function requestJson<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await apiFetch(path, {
      ...options,
      signal: options?.signal ? AbortSignal.any([options.signal, AbortSignal.timeout(15000)]) : AbortSignal.timeout(15000),
    });
  } catch (error) {
    if (options?.signal?.aborted) throw error;
    throw new ApiError('Unable to connect. Please check your connection and try again.', 0);
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data || data.success === false) {
    throw new ApiError(
      data?.message || (response.status === 401 ? 'Your session has expired. Please sign in again.' : 'Something went wrong. Please try again.'),
      response.status,
    );
  }
  return data as T;
}
