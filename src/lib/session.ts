import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SignJWT, jwtVerify } from 'jose';
import { cfg, staffOf, type Staff } from './config';
import { pool, query, ensureSchema } from './db';
import type { DiscordUser } from './discord';

export const SESSION_COOKIE = 'brp_session';
export const STATE_COOKIE = 'brp_oauth_state';

export interface SessionUser {
  discordId: string;
  username: string;
  globalName: string | null;
  avatar: string | null;
  role: 'admin' | 'user';
  staff: Staff;
}

const key = () => {
  if (!cfg.sessionSecret || cfg.sessionSecret.length < 16) {
    throw new Error('SESSION_SECRET nenustatytas (bent 16 simbolių).');
  }
  return new TextEncoder().encode(cfg.sessionSecret);
};

export async function signSession(discordId: string) {
  return new SignJWT({ sub: discordId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('14d')
    .sign(key());
}

/** Prisijungimo metu įrašo / atnaujina vartotoją. Pirmas žmogus gauna admin. */
export async function upsertUser(u: DiscordUser): Promise<'admin' | 'user'> {
  await ensureSchema();
  const conn = await pool().getConnection();
  try {
    await conn.query(`SELECT GET_LOCK('balticrp_first_admin', 10)`);
    const [rows] = await conn.query(`SELECT COUNT(*) AS c FROM \`${cfg.t.webUsers}\` WHERE role = 'admin'`);
    const noAdmins = Number((rows as { c: number }[])[0].c) === 0;
    const makeAdmin = noAdmins || cfg.adminIds.includes(u.id);
    await conn.query(
      `INSERT INTO \`${cfg.t.webUsers}\` (discord_id, username, global_name, avatar, role, last_login)
       VALUES (?, ?, ?, ?, ?, NOW())
       ON DUPLICATE KEY UPDATE username = VALUES(username), global_name = VALUES(global_name),
         avatar = VALUES(avatar), last_login = NOW(),
         role = IF(? = 1, 'admin', role)`,
      [u.id, u.username, u.global_name, u.avatar, makeAdmin ? 'admin' : 'user', makeAdmin ? 1 : 0]
    );
    // atnaujinam susiejimo vardą į Discord vardą (FiveM skriptas įrašo žaidimo vardą)
    await conn.query(`UPDATE \`${cfg.t.links}\` SET discord_name = ? WHERE discord_id = ?`,
      [(u.global_name || u.username).slice(0, 64), u.id]);
    const [r2] = await conn.query(`SELECT role FROM \`${cfg.t.webUsers}\` WHERE discord_id = ?`, [u.id]);
    return (r2 as { role: 'admin' | 'user' }[])[0].role;
  } finally {
    await conn.query(`SELECT RELEASE_LOCK('balticrp_first_admin')`).catch(() => {});
    conn.release();
  }
}

export const getSession = cache(async (): Promise<SessionUser | null> => {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    const id = String(payload.sub || '');
    if (!id) return null;
    const rows = await query<{ discord_id: string; username: string; global_name: string | null; avatar: string | null; role: 'admin' | 'user' }>(
      `SELECT discord_id, username, global_name, avatar, role FROM \`${cfg.t.webUsers}\` WHERE discord_id = ?`,
      [id]
    );
    const r = rows[0];
    if (!r) return null;
    return { discordId: r.discord_id, username: r.username, globalName: r.global_name, avatar: r.avatar, role: staffOf(r.discord_id, r.role) === 'user' ? 'user' : 'admin', staff: staffOf(r.discord_id, r.role) };
  } catch {
    return null;
  }
});

export async function requireUser(): Promise<SessionUser> {
  const s = await getSession();
  if (!s) redirect('/');
  return s;
}

export async function requireAdmin(): Promise<SessionUser> {
  const s = await requireUser();
  if (s.role !== 'admin') redirect('/panel');
  return s;
}
