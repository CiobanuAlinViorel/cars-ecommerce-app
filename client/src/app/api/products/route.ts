import { NextRequest, NextResponse } from 'next/server';
import { API_URL } from '@/lib/api';

// Public proxy for the product list - used by client components (admin table).
export async function GET(request: NextRequest) {
  const res = await fetch(`${API_URL}/api/products${request.nextUrl.search}`, {
    cache: 'no-store',
  });
  return NextResponse.json(await res.json(), { status: res.status });
}
