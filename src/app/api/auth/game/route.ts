import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import { cfg } from '@/lib/config';
import { query } from '@/lib/db';
import { gameKey } from '@/lib/game';
import { SESSION_COOKIE, signSession } from '@/lib/session';
import { CHAR_COOKIE } from '@/lib/panel';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { payload } = await jwtVerify(req.nextUrl.searchParams.get('t') || '', gameKey());
    const id = String(payload.sub);
    const license = String(payload.license);
    const name = String(payload.name);
    // Naujas vartotojas iš žaidimo visada 'user' (admin teisės tik per esamą paskyrą)
    await query(
      `INSERT INTO \`${cfg.t.webUsers}\` (discord_id, username, last_login) VALUES (?, ?, NOW())
       ON DUPLICATE KEY UPDATE last_login = NOW()`, [id, name]);
    // Lentelėje licencija saugoma be „license:“ (taip ją skaito FiveM skriptas ir botas)
    const hex = license.replace(/^license:/, '');
    await query(`UPDATE IGNORE \`${cfg.t.links}\` SET license = ? WHERE license = ?`, [hex, license]);
    // Automatiškai susiejam, jei ši licencija dar niekam nepriskirta
    const linked = await query(
      `SELECT 1 FROM \`${cfg.t.links}\` WHERE license IN (?, ?)`, [license, hex]);
    if (!linked.length) {
      await query(`INSERT IGNORE INTO \`${cfg.t.links}\` (license, discord_id, discord_name) VALUES (?, ?, ?)`, [hex, id, name]);
    }
    const res = NextResponse.redirect(`${cfg.siteUrl}/panel`);
    const opts = '; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=43200';
    res.headers.append('Set-Cookie', `${SESSION_COOKIE}=${await signSession(id)}${opts}`);
    if (payload.char) res.headers.append('Set-Cookie', `${CHAR_COOKIE}=${encodeURIComponent(String(payload.char))}${opts}`);
    return res;
  } catch (e) {
    console.error('Žaidimo prisijungimo klaida:', e);
    return new NextResponse('Nuoroda nebegalioja. Uždaryk meniu (ESC) ir atidaryk iš naujo.', {
      status: 401, headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
}
