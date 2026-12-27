import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { listProducts, listVipPlans } from '@/lib/shop';

export const dynamic = 'force-dynamic';

/** Krepšelio turinys: ids = prekės, vip = VIP planai. */
export async function GET(req: NextRequest) {
  if (!(await getSession())) return NextResponse.json({ products: [], vips: [] }, { status: 401 });
  const nums = (k: string) => (req.nextUrl.searchParams.get(k) || '').split(',').map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 50);
  const ids = nums('ids'), vip = nums('vip');
  const [products, vips] = await Promise.all([
    listProducts({ ids }),
    vip.length ? listVipPlans() : [],
  ]);
  return NextResponse.json({
    products,
    vips: vips.filter((v: { id: number }) => vip.includes(v.id)),
  });
}
