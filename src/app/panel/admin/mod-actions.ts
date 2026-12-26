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

const licenseOf = (fd: FormData) => {
  const l = text(fd, 'license');
  return /^[A-Za-z0-9]{8,64}$/.test(l) ? l : null;
};

export async function setLink(fd: FormData) {
  await requirePanelAdmin();
  const license = licenseOf(fd);
  const id = text(fd, 'discord_id');
  if (!license) return;
  if (!/^\d{15,22}$/.test(id)) redirect(`/panel/admin/players/${license}?m=badid`);
  await query(`DELETE FROM \`${cfg.t.links}\` WHERE license = ?`, [`license:${license}`]);
  await query(
    `INSERT INTO \`${cfg.t.links}\` (license, discord_id, discord_name)
     VALUES (?, ?, (SELECT COALESCE(global_name, username) FROM \`${cfg.t.webUsers}\` WHERE discord_id = ?))
     ON DUPLICATE KEY UPDATE discord_id = VALUES(discord_id), discord_name = VALUES(discord_name), linked_at = NOW()`,
    [license, id, id]);
  revalidatePath('/panel', 'layout');
  redirect(`/panel/admin/players/${license}?m=linked`);
}

export async function removeLink(fd: FormData) {
  await requirePanelAdmin();
  const license = licenseOf(fd);
  if (!license) return;
  await query(`DELETE FROM \`${cfg.t.links}\` WHERE license IN (?, ?)`, [license, `license:${license}`]);
  revalidatePath('/panel', 'layout');
  redirect(`/panel/admin/players/${license}?m=unlinked`);
}

/** Personažo duomenų keitimas. Žaidėjas turi būti atsijungęs, kitaip ESX perrašys pakeitimus. */
export async function editCharacter(fd: FormData) {
  await requirePanelAdmin();
  const license = licenseOf(fd);
  const identifier = text(fd, 'identifier');
  if (!license || identifier.split(':').pop() !== license) return;
  const back = (m: string): never => redirect(`/panel/admin/players/${license}?m=${m}`);

  const firstname = text(fd, 'firstname').slice(0, 30);
  const lastname = text(fd, 'lastname').slice(0, 30);
  const job = text(fd, 'job');
  const grade = Number(text(fd, 'grade'));
  const group = text(fd, 'group');
  const cash = Number(text(fd, 'cash'));
  const bank = Number(text(fd, 'bank'));
  const money = (n: number) => Number.isInteger(n) && n >= 0 && n <= 2_000_000_000;
  if (!firstname || !lastname || !/^[A-Za-z0-9_]{1,30}$/.test(group) || !Number.isInteger(grade) || !money(cash) || !money(bank)) back('invalid');

  await ensureMod();
  const online = await query(
    `SELECT 1 FROM balticrp_online WHERE license IN (?, ?) AND seen > NOW() - INTERVAL 2 MINUTE`,
    [license, `license:${license}`]);
  if (online.length) back('online');

  const found = await query(`SELECT 1 FROM \`${cfg.t.jobGrades}\` WHERE job_name = ? AND grade = ?`, [job, grade]);
  if (!found.length) back('job');

  const rows = await query<{ accounts: string | null }>(`SELECT accounts FROM \`${cfg.t.users}\` WHERE identifier = ?`, [identifier]);
  if (!rows[0]) back('invalid');
  let accounts: Record<string, number> = {};
  try {
    accounts = JSON.parse(rows[0].accounts || '{}');
  } catch {
    back('invalid'); // sugadintų duomenų neperrašom
  }
  await query(
    `UPDATE \`${cfg.t.users}\` SET firstname = ?, lastname = ?, job = ?, job_grade = ?, \`group\` = ?, accounts = ? WHERE identifier = ?`,
    [firstname, lastname, job, grade, group, JSON.stringify({ ...accounts, money: cash, bank }), identifier]);
  revalidatePath('/panel', 'layout');
  back('saved');
}
