import { NextResponse } from 'next/server';
import { cfg } from '@/lib/config';
import { SESSION_COOKIE } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function POST() {
  const res = NextResponse.redirect(`${cfg.siteUrl}/`, { status: 303 });
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
