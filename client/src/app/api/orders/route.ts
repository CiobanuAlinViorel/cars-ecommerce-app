import { NextRequest, NextResponse } from 'next/server';
import { API_URL } from '@/lib/api';

// GET  /api/orders -> proxies to GET /api/orders/mine (order history)
// POST /api/orders -> proxies checkout; items are the localStorage cart contents
export async function GET(request: NextRequest) {
  const token = request.cookies.get('token')?.value;
  if (!token) return NextResponse.json({ success: false, message: 'Not authenticated' }, { status: 401 });
  const res = await fetch(`${API_URL}/api/orders/mine`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  return NextResponse.json(await res.json(), { status: res.status });
}

export async function POST(request: NextRequest) {
  const token = request.cookies.get('token')?.value;
  if (!token) return NextResponse.json({ success: false, message: 'Not authenticated' }, { status: 401 });
  const body = await request.json();
  const res = await fetch(`${API_URL}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  return NextResponse.json(await res.json(), { status: res.status });
}
