'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { cfg } from '@/lib/config';
import { query, pool } from '@/lib/db';
import { ensureMod } from '@/lib/mod';
import { removeCharacter } from '@/lib/delete-char';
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
  await removeCharacter(id, me.user.discordId);
  revalidatePath('/panel', 'layout');
}

export async function changePlate(fd: FormData) {
  await requirePanelAdmin();
  const license = text(fd, 'license');
  if (!/^[A-Za-z0-9]{8,64}$/.test(license)) return;
  const old = String(fd.get('old') || '');
  const next = text(fd, 'plate').toUpperCase().replace(/\s+/g, ' ');
  const back = (r: string): never => redirect(`/panel/admin/players/${license}?plate=${r}`);
  if (!/^[A-Z0-9 ]{1,8}$/.test(next)) back('format');
  const conn = await pool().getConnection();
  let result = 'ok';
  try {
    await conn.beginTransaction();
    const [dup] = await conn.query(`SELECT 1 FROM \`${cfg.t.ownedVehicles}\` WHERE plate = ? LIMIT 1 FOR UPDATE`, [next]);
    const [rows] = await conn.query(`SELECT vehicle, stored FROM \`${cfg.t.ownedVehicles}\` WHERE plate = ? FOR UPDATE`, [old]);
    const car = (rows as { vehicle: string; stored: number }[])[0];
    if ((dup as unknown[]).length) result = 'taken';
    else if (!car) result = 'missing';
    else if (Number(car.stored) !== 1) result = 'out';
    else {
      const props = JSON.parse(car.vehicle || '{}');
      await conn.query(`UPDATE \`${cfg.t.ownedVehicles}\` SET plate = ?, vehicle = ? WHERE plate = ?`,
        [next, JSON.stringify({ ...props, plate: next }), old]);
    }
    await conn.commit();
  } catch (e) {
    await conn.rollback().catch(() => {});
    throw e;
  } finally {
    conn.release();
  }
  revalidatePath('/panel', 'layout');
  back(result);
}
