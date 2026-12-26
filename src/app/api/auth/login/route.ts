import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { cfg } from '@/lib/config';
import { authorizeUrl } from '@/lib/discord';
import { STATE_COOKIE } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  // Slapukas turi būti nustatytas tame pačiame domene, į kurį grįš Discord
  const host = req.headers.get('host');
  if (host && host !== new URL(cfg.siteUrl).host && !req.nextUrl.searchParams.has('c')) {
    return NextResponse.redirect(`${cfg.siteUrl}/api/auth/login?c=1`);
  }
  if (!cfg.clientId || !cfg.clientSecret) {
    return new NextResponse('DISCORD_CLIENT_ID / DISCORD_CLIENT_SECRET nenustatyti.', { status: 500 });
  }
  const state = randomBytes(16).toString('hex');
  const res = NextResponse.redirect(authorizeUrl(state));
  res.cookies.set(STATE_COOKIE, state, {
    httpOnly: true, secure: cfg.siteUrl.startsWith('https'), sameSite: 'lax', path: '/', maxAge: 600,
  });
  return res;
}
