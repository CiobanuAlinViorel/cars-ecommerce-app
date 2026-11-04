import { NextResponse } from 'next/server';
import { API_URL } from '@/lib/api';

// Thin proxy: forwards credentials to the Express API and stores the returned
// JWT in an httpOnly cookie (never readable from client-side JS).
export async function POST(request: Request) {
  const body = await request.json();
  const res = await fetch(`${API_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const { token, ...data } = await res.json();

  const response = NextResponse.json(data, { status: res.status });
  if (res.ok && token) {
    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24,
    });
    // Non-httpOnly copy of the role so the proxy (and UI) can gate /admin.
    response.cookies.set('role', data.user.role, {
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24,
    });
  }
  return response;
}
