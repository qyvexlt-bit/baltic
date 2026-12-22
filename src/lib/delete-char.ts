import { cfg } from './config';
import { query, pool } from './db';
import { ensureMod } from './mod';

/** Ištrina personažą ir transportą, kopiją palieka balticrp_deleted_chars. Teises tikrina kviečiantysis. */
export async function removeCharacter(id: string, deletedBy: string) {
  await ensureMod();
  const online = await query(`SELECT 1 FROM balticrp_online WHERE license = ? AND seen > NOW() - INTERVAL 40 SECOND`, [id.split(':').pop()]);
  if (online.length) throw new Error('Žaidėjas prisijungęs. Pirma jį atjunk.');
  const conn = await pool().getConnection();
  try {
    await conn.beginTransaction();
    const [u] = await conn.query(`SELECT * FROM \`${cfg.t.users}\` WHERE identifier = ? FOR UPDATE`, [id]);
    const [v] = await conn.query(`SELECT * FROM \`${cfg.t.ownedVehicles}\` WHERE owner = ?`, [id]);
    if ((u as unknown[]).length) {
      await conn.query(`INSERT INTO balticrp_deleted_chars (identifier, data, deleted_by) VALUES (?, ?, ?)`, [id, JSON.stringify({ user: u, vehicles: v }), deletedBy]);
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
}
