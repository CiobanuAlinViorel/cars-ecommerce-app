import { NextRequest, NextResponse } from 'next/server';
import { API_URL } from '@/lib/api';

// POST /api/orders/:id/cancel -> releases an order whose payment was abandoned
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const token = request.cookies.get('token')?.value;
  if (!token) return NextResponse.json({ success: false, message: 'Not authenticated' }, { status: 401 });
  const { id } = await params;
  const res = await fetch(`${API_URL}/api/orders/${encodeURIComponent(id)}/cancel`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  return NextResponse.json(await res.json(), { status: res.status });
}
