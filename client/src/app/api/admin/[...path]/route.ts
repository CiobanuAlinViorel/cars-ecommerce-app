import { NextRequest, NextResponse } from 'next/server';
import { API_URL } from '@/lib/api';

// Generic proxy for the admin endpoints: /api/admin/<anything> is forwarded to
// the Express API with the JWT from the httpOnly cookie. This keeps the token
// out of client-side JavaScript entirely.
async function forward(request: NextRequest, path: string) {
  const token = request.cookies.get('token')?.value;
  if (!token)
    return NextResponse.json({ success: false, message: 'Not authenticated' }, { status: 401 });

  const res = await fetch(`${API_URL}/api/admin/${path}${request.nextUrl.search}`, {
    method: request.method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: ['GET', 'HEAD'].includes(request.method) ? undefined : await request.text(),
  });
  if (res.status === 204) return new NextResponse(null, { status: 204 });
  return NextResponse.json(await res.json(), { status: res.status });
}

type Ctx = { params: Promise<{ path: string[] }> };

export async function GET(req: NextRequest, ctx: Ctx) {
  return forward(req, (await ctx.params).path.join('/'));
}
export async function POST(req: NextRequest, ctx: Ctx) {
  return forward(req, (await ctx.params).path.join('/'));
}
export async function PUT(req: NextRequest, ctx: Ctx) {
  return forward(req, (await ctx.params).path.join('/'));
}
export async function PATCH(req: NextRequest, ctx: Ctx) {
  return forward(req, (await ctx.params).path.join('/'));
}
export async function DELETE(req: NextRequest, ctx: Ctx) {
  return forward(req, (await ctx.params).path.join('/'));
}
