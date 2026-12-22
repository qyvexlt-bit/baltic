'use server';
import { redirect } from 'next/navigation';
import { cfg } from '@/lib/config';
import { query } from '@/lib/db';
import { requireUser } from '@/lib/session';

export async function linkAccount(formData: FormData) {
  const user = await requireUser();
  const code = String(formData.get('code') || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  if (code.length < 4 || code.length > 16) redirect('/link?e=format');

  // apsauga nuo kodo spėliojimo: 5 klaidos -> 10 min. pauzė
  const st = await query<{ fails: number; locked: number }>(
    `SELECT link_fails AS fails, (link_fail_at IS NOT NULL AND link_fail_at > DATE_SUB(NOW(), INTERVAL 10 MINUTE)) AS locked
       FROM \`${cfg.t.webUsers}\` WHERE discord_id = ?`, [user.discordId]);
  if (Number(st[0]?.fails) >= 5 && Number(st[0]?.locked) === 1) redirect('/link?e=locked');

  const rows = await query<{ license: string }>(
    `SELECT license FROM \`${cfg.t.codes}\` WHERE code = ? AND expires_at > NOW()`, [code]);
  if (!rows[0]) {
    await query(
      `UPDATE \`${cfg.t.webUsers}\` SET link_fails = IF(link_fail_at IS NULL OR link_fail_at < DATE_SUB(NOW(), INTERVAL 10 MINUTE), 1, link_fails + 1),
         link_fail_at = NOW() WHERE discord_id = ?`, [user.discordId]);
    redirect('/link?e=bad');
  }
  const license = rows[0].license;
  const ex = await query<{ discord_id: string }>(`SELECT discord_id FROM \`${cfg.t.links}\` WHERE license = ?`, [license]);
  if (ex[0] && ex[0].discord_id !== user.discordId) redirect('/link?e=taken');

  await query(
    `INSERT INTO \`${cfg.t.links}\` (license, discord_id, discord_name) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE discord_id = VALUES(discord_id), discord_name = VALUES(discord_name), linked_at = NOW()`,
    [license, user.discordId, (user.globalName || user.username || '').slice(0, 64)]);
  await query(`DELETE FROM \`${cfg.t.codes}\` WHERE license = ?`, [license]);
  await query(`UPDATE \`${cfg.t.webUsers}\` SET link_fails = 0, link_fail_at = NULL WHERE discord_id = ?`, [user.discordId]);
  redirect('/panel');
}
