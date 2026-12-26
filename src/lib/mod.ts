import { query } from '@/lib/db';

const g = globalThis as unknown as { __brpOnlineCols?: boolean };

export async function ensureMod() {
  await query(`CREATE TABLE IF NOT EXISTS balticrp_bans (id INT AUTO_INCREMENT PRIMARY KEY, license VARCHAR(64) NOT NULL, name VARCHAR(80), reason VARCHAR(200), banned_by VARCHAR(32), active TINYINT NOT NULL DEFAULT 1, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, expires_at DATETIME NULL, KEY (license))`);
  await query(`CREATE TABLE IF NOT EXISTS balticrp_online (license VARCHAR(64) PRIMARY KEY, server_id INT, name VARCHAR(80), ping INT, seen DATETIME)`);
  if (!g.__brpOnlineCols) {
    const cols = await query<any>(`SHOW COLUMNS FROM balticrp_online`);
    const have = new Set(cols.map((c: any) => c.Field));
    if (!have.has('activity')) await query(`ALTER TABLE balticrp_online ADD COLUMN activity VARCHAR(120) NULL`);
    if (!have.has('inventory')) await query(`ALTER TABLE balticrp_online ADD COLUMN inventory LONGTEXT NULL`);
    if (!have.has('inv_at')) await query(`ALTER TABLE balticrp_online ADD COLUMN inv_at DATETIME NULL`);
    g.__brpOnlineCols = true;
  }
  await query(`CREATE TABLE IF NOT EXISTS balticrp_deleted_chars (id INT AUTO_INCREMENT PRIMARY KEY, identifier VARCHAR(80), data LONGTEXT, deleted_by VARCHAR(32), deleted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`);
}
