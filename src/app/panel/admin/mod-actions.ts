'use server';
import { revalidatePath } from 'next/cache';
import { cfg } from '@/lib/config';
import { query, pool } from '@/lib/db';
import { ensureMod } from '@/lib/mod';
import { requirePanelAdmin } from '@/lib/panel';

const text = (fd: FormData, k: string) => String(fd.get(k) || '').trim();

export async function banPlayer(fd: FormData) {
  const me = await requirePanelAdmin();
  const license = text(fd, 'license').replace(/^license:/, '');
  const reason = text(fd, 'reason').slice(0, 200);
  const days = Math.min(Math.max(parseInt(text(fd, 'days'), 10) || 0, 0), 3650);
  if (!/^[A-Za-z0-9]{8,64}$/.test(license) || !reason) return;
  await ensureMod();
  await query(`INSERT INTO balticrp_bans (license, name, reason, banned_by, expires_at) VALUES (?, ?, ?, ?, IF(? = 0, NULL, NOW() + INTERVAL ? DAY))`,
    [license, text(fd, 'name').slice(0, 80), reason, me.user.discordId, days, days]);
  revalidatePath('/panel/admin', 'layout');
}

export async function unban(fd: FormData) {
  await requirePanelAdmin();
  await query(`UPDATE balticrp_bans SET active = 0 WHERE id = ?`, [Number(text(fd, 'id')) || 0]);
  revalidatePath('/panel/admin', 'layout');
}

export async function deleteCharacter(fd: FormData) {
  const me = await requirePanelAdmin();
  const id = text(fd, 'identifier');
  if (!id || text(fd, 'confirm') !== 'TRINTI') return;
  await ensureMod();
  const online = await query(`SELECT 1 FROM balticrp_online WHERE license = ? AND seen > NOW() - INTERVAL 40 SECOND`, [id.split(':').pop()]);
  if (online.length) throw new Error('Žaidėjas prisijungęs. Pirma jį atjunk.');
  const conn = await pool().getConnection();
  try {
    await conn.beginTransaction();
    const [u] = await conn.query(`SELECT * FROM \`${cfg.t.users}\` WHERE identifier = ? FOR UPDATE`, [id]);
    const [v] = await conn.query(`SELECT * FROM \`${cfg.t.ownedVehicles}\` WHERE owner = ?`, [id]);
    if ((u as unknown[]).length) {
      await conn.query(`INSERT INTO balticrp_deleted_chars (identifier, data, deleted_by) VALUES (?, ?, ?)`, [id, JSON.stringify({ user: u, vehicles: v }), me.user.discordId]);
      await conn.query(`DELETE FROM \`${cfg.t.ownedVehicles}\` WHERE owner = ?`, [id]);
      await conn.query(`DELETE FROM \`${cfg.t.users}\` WHERE identifier = ?`, [id]);
    }
    await conn.commit();
  } catch (e) {
    await conn.rollback().catch(() => {});
    throw e;
  } finally {
    conn.release();
  }
  revalidatePath('/panel', 'layout');
}
