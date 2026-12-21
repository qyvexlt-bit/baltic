import { query } from '@/lib/db';

export async function ensureMod() {
  await query(`CREATE TABLE IF NOT EXISTS balticrp_bans (id INT AUTO_INCREMENT PRIMARY KEY, license VARCHAR(64) NOT NULL, name VARCHAR(80), reason VARCHAR(200), banned_by VARCHAR(32), active TINYINT NOT NULL DEFAULT 1, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, expires_at DATETIME NULL, KEY (license))`);
  await query(`CREATE TABLE IF NOT EXISTS balticrp_online (license VARCHAR(64) PRIMARY KEY, server_id INT, name VARCHAR(80), ping INT, seen DATETIME)`);
  await query(`CREATE TABLE IF NOT EXISTS balticrp_deleted_chars (id INT AUTO_INCREMENT PRIMARY KEY, identifier VARCHAR(80), data LONGTEXT, deleted_by VARCHAR(32), deleted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`);
}
