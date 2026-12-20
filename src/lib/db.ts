import mysql, { Pool, RowDataPacket } from 'mysql2/promise';
import { cfg } from './config';

const g = globalThis as unknown as { __brpPool?: Pool; __brpSchema?: Promise<void> };

export function pool(): Pool {
  if (!g.__brpPool) {
    g.__brpPool = mysql.createPool({
      host: cfg.db.host,
      port: cfg.db.port,
      user: cfg.db.user,
      password: cfg.db.password,
      database: cfg.db.database,
      ssl: cfg.db.ssl ? { rejectUnauthorized: false } : undefined,
      connectionLimit: 4,
      waitForConnections: true,
      enableKeepAlive: true,
      charset: 'utf8mb4',
      supportBigNumbers: true,
      bigNumberStrings: true,
      connectTimeout: 10000,
    });
  }
  return g.__brpPool;
}

export async function query<T = RowDataPacket>(sql: string, params: unknown[] = []): Promise<T[]> {
  await ensureSchema();
  const [rows] = await pool().query(sql, params);
  return rows as T[];
}

/** Sukuria svetainės / susiejimo lenteles, jei jų dar nėra. */
export function ensureSchema(): Promise<void> {
  if (!g.__brpSchema) {
    g.__brpSchema = (async () => {
      const p = pool();
      await p.query(
        `CREATE TABLE IF NOT EXISTS \`${cfg.t.webUsers}\` (
          discord_id  VARCHAR(32) NOT NULL,
          username    VARCHAR(64) DEFAULT NULL,
          global_name VARCHAR(64) DEFAULT NULL,
          avatar      VARCHAR(64) DEFAULT NULL,
          role        ENUM('user','admin') NOT NULL DEFAULT 'user',
          created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          last_login  DATETIME DEFAULT NULL,
          PRIMARY KEY (discord_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
      );
      await p.query(
        `CREATE TABLE IF NOT EXISTS \`${cfg.t.links}\` (
          license      VARCHAR(64) NOT NULL,
          discord_id   VARCHAR(32) NOT NULL,
          discord_name VARCHAR(64) DEFAULT NULL,
          linked_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (license),
          KEY idx_discord_id (discord_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
      );
    })().catch((e) => {
      g.__brpSchema = undefined;
      throw e;
    });
  }
  return g.__brpSchema;
}
