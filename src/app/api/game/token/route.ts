import { NextRequest, NextResponse } from 'next/server';
import { SignJWT } from 'jose';
import { cfg } from '@/lib/config';
import { gameKey } from '@/lib/game';

export const dynamic = 'force-dynamic';

/** Kviečia tik FiveM serveris (su GAME_SECRET). Grąžina 60 s galiojančią prisijungimo nuorodą. */
export async function POST(req: NextRequest) {
  const secret = process.env.GAME_SECRET || '';
  if (secret.length < 16 || req.headers.get('x-game-secret') !== secret) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }
  const b = await req.json().catch(() => ({}));
  const discordId = String(b.discordId || '');
  const license = String(b.license || '');
  if (!/^\d{15,22}$/.test(discordId) || !/^license:[0-9a-f]{40}$/.test(license)) {
    return NextResponse.json({ error: 'bad identifiers' }, { status: 400 });
  }
  const t = await new SignJWT({ license, name: String(b.name || '').slice(0, 64), char: String(b.character || '').slice(0, 64) })
    .setProtectedHeader({ alg: 'HS256' }).setSubject(discordId).setExpirationTime('60s').sign(gameKey());
  return NextResponse.json({ url: `${cfg.siteUrl}/api/auth/game?t=${t}` });
}
