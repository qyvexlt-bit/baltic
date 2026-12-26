import { NextRequest, NextResponse } from 'next/server';
import { cfg } from '@/lib/config';
import { fetchDiscordUser } from '@/lib/discord';
import { SESSION_COOKIE, STATE_COOKIE, signSession, upsertUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const saved = req.cookies.get(STATE_COOKIE)?.value;
  const back = (q: string) => NextResponse.redirect(`${cfg.siteUrl}/?${q}`);

  if (url.searchParams.get('error')) return back('error=denied');
  if (!code || !state || !saved || state !== saved) return back('error=state');

  let user;
  try {
    user = await fetchDiscordUser(code);
  } catch (e) {
    console.error('Discord klaida:', e);
    return back('error=discord');
  }
  try {
    await upsertUser(user);
  } catch (e) {
    console.error('DB klaida:', e);
    return back('error=db');
  }
  try {
    const token = await signSession(user.id);
    const res = NextResponse.redirect(`${cfg.siteUrl}/panel`);
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true, secure: cfg.siteUrl.startsWith('https'), sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 14,
    });
    res.cookies.delete(STATE_COOKIE);
    return res;
  } catch (e) {
    console.error('Sesijos klaida:', e);
    return back('error=session');
  }
}
