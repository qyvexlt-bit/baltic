import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { listProducts } from '@/lib/shop';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  if (!(await getSession())) return NextResponse.json({ products: [] }, { status: 401 });
  const ids = (req.nextUrl.searchParams.get('ids') || '').split(',').map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 50);
  const products = await listProducts({ ids });
  return NextResponse.json({ products });
}
