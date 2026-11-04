import { NextRequest, NextResponse } from 'next/server';
import { API_URL } from '@/lib/api';

// Returns the current user profile, using the httpOnly token cookie.
export async function GET(request: NextRequest) {
  const token = request.cookies.get('token')?.value;
  if (!token) return NextResponse.json({ success: false }, { status: 401 });

  const res = await fetch(`${API_URL}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}
