import mysql, { Pool, RowDataPacket } from 'mysql2/promise';
import { cfg } from './config';
import { seedVip, upgradeBigPrizes, upgradePrizes, upgradeVip } from './vip-seed';

const g = globalThis as unknown as { __brpPool?: Pool; __brpSchema?: Promise<void> };

/** Jei DB pasiektas jungčių limitas, palaukia ir bando dar kartą. */
async function retry<R>(fn: () => Promise<R>): Promise<R> {
  for (let i = 0; ; i++) {
    try {
      return await fn();
    } catch (e: any) {
      const busy = e?.code === 'ER_TOO_MANY_USER_CONNECTIONS' || e?.code === 'ER_CON_COUNT_ERROR';
      if (!busy || i >= 6) throw e;
      await new Promise((r) => setTimeout(r, 150 * (i + 1) + Math.random() * 200));
    }
  }
}

export function pool(): Pool {
  if (!g.__brpPool) {
    g.__brpPool = mysql.createPool({
      host: cfg.db.host,
      port: cfg.db.port,
      user: cfg.db.user,
      password: cfg.db.password,
      database: cfg.db.database,
      ssl: cfg.db.ssl ? { rejectUnauthorized: false } : undefined,
      connectionLimit: Number(process.env.DB_POOL) || 2, // 2 = užklausos vyksta lygiagrečiai
      maxIdle: 1, // viena jungtis lieka atvira, nereikia kaskart jungtis iš naujo
      idleTimeout: 20000,
      waitForConnections: true,
      enableKeepAlive: true,
      charset: 'utf8mb4',
      supportBigNumbers: true,
      bigNumberStrings: true,
      connectTimeout: 10000,
    });
    const p = g.__brpPool as any;
    for (const name of ['query', 'getConnection']) {
      const orig = p[name].bind(p);
      p[name] = (...args: unknown[]) => retry(() => orig(...args));
    }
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
      // Jei schema jau paruošta, šaltas startas kainuoja vieną užklausą vietoj ~30.
      // Keisdamas lenteles padidink pirmą skaičių.
      const version = ['5', cfg.t.webUsers, cfg.t.links, cfg.t.credits, cfg.t.vip].join(':').slice(0, 255);
      try {
        const [v] = await p.query(`SELECT v FROM balticrp_settings WHERE k = 'schema'`);
        if ((v as { v: string }[])[0]?.v === version) return;
      } catch (e: any) {
        if (e?.code !== 'ER_NO_SUCH_TABLE') throw e;
      }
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
      const tables = [
        `CREATE TABLE IF NOT EXISTS balticrp_shop_categories (
          id INT NOT NULL AUTO_INCREMENT, slug VARCHAR(48) NOT NULL, name VARCHAR(80) NOT NULL,
          description VARCHAR(200) DEFAULT NULL, icon VARCHAR(32) NOT NULL DEFAULT 'import',
          sort INT NOT NULL DEFAULT 0, enabled TINYINT(1) NOT NULL DEFAULT 1,
          PRIMARY KEY (id), UNIQUE KEY uq_slug (slug)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
        `CREATE TABLE IF NOT EXISTS balticrp_shop_products (
          id INT NOT NULL AUTO_INCREMENT, category_id INT NOT NULL, name VARCHAR(100) NOT NULL,
          description VARCHAR(300) DEFAULT NULL, image_url VARCHAR(500) DEFAULT NULL,
          price INT NOT NULL DEFAULT 0, type ENUM('vehicle','manual') NOT NULL DEFAULT 'manual',
          model VARCHAR(60) DEFAULT NULL, sold INT NOT NULL DEFAULT 0, sort INT NOT NULL DEFAULT 0,
          enabled TINYINT(1) NOT NULL DEFAULT 1, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (id), KEY idx_cat (category_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
        `CREATE TABLE IF NOT EXISTS balticrp_vip_plans (
          id INT NOT NULL AUTO_INCREMENT, name VARCHAR(60) NOT NULL, tier VARCHAR(20) NOT NULL,
          price INT NOT NULL DEFAULT 0, days INT NOT NULL DEFAULT 30, perks TEXT DEFAULT NULL,
          popular TINYINT(1) NOT NULL DEFAULT 0, accent VARCHAR(12) NOT NULL DEFAULT '#2eeb5c',
          sort INT NOT NULL DEFAULT 0, enabled TINYINT(1) NOT NULL DEFAULT 1,
          PRIMARY KEY (id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
        `CREATE TABLE IF NOT EXISTS balticrp_credit_packages (
          id INT NOT NULL AUTO_INCREMENT, credits INT NOT NULL, price_eur DECIMAL(8,2) NOT NULL DEFAULT 0,
          bonus INT NOT NULL DEFAULT 0, popular TINYINT(1) NOT NULL DEFAULT 0,
          sort INT NOT NULL DEFAULT 0, enabled TINYINT(1) NOT NULL DEFAULT 1,
          PRIMARY KEY (id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
        `CREATE TABLE IF NOT EXISTS balticrp_payment_codes (
          code VARCHAR(16) NOT NULL, discord_id VARCHAR(32) NOT NULL, identifier VARCHAR(80) NOT NULL,
          char_name VARCHAR(80) DEFAULT NULL, credits INT NOT NULL, bonus INT NOT NULL DEFAULT 0,
          price_eur DECIMAL(8,2) NOT NULL DEFAULT 0,
          status ENUM('pending','paid','cancelled') NOT NULL DEFAULT 'pending',
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, paid_at DATETIME DEFAULT NULL,
          handled_by VARCHAR(32) DEFAULT NULL,
          PRIMARY KEY (code), KEY idx_status (status), KEY idx_discord (discord_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
        `CREATE TABLE IF NOT EXISTS balticrp_orders (
          id INT NOT NULL AUTO_INCREMENT, discord_id VARCHAR(32) NOT NULL, identifier VARCHAR(80) NOT NULL,
          char_name VARCHAR(80) DEFAULT NULL, total INT NOT NULL DEFAULT 0,
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (id), KEY idx_ident (identifier)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
        `CREATE TABLE IF NOT EXISTS balticrp_order_items (
          id INT NOT NULL AUTO_INCREMENT, order_id INT NOT NULL, product_id INT DEFAULT NULL,
          name VARCHAR(100) NOT NULL, kind VARCHAR(16) NOT NULL DEFAULT 'manual', qty INT NOT NULL DEFAULT 1,
          price INT NOT NULL DEFAULT 0, status ENUM('delivered','pending') NOT NULL DEFAULT 'delivered',
          info VARCHAR(255) DEFAULT NULL,
          PRIMARY KEY (id), KEY idx_order (order_id), KEY idx_status (status)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
        `CREATE TABLE IF NOT EXISTS balticrp_settings (k VARCHAR(32) NOT NULL PRIMARY KEY, v VARCHAR(255) NOT NULL)`,
        `CREATE TABLE IF NOT EXISTS balticrp_invites (member_id VARCHAR(32) NOT NULL PRIMARY KEY, inviter_id VARCHAR(32) NOT NULL, gone TINYINT NOT NULL DEFAULT 0, KEY idx_inviter (inviter_id))`,
        `CREATE TABLE IF NOT EXISTS balticrp_giveaway (discord_id VARCHAR(32) NOT NULL PRIMARY KEY, joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
        `CREATE TABLE IF NOT EXISTS balticrp_news (
          id INT NOT NULL AUTO_INCREMENT, title VARCHAR(120) NOT NULL, body TEXT DEFAULT NULL,
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY (id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
        `CREATE TABLE IF NOT EXISTS balticrp_images (
          id INT NOT NULL AUTO_INCREMENT, mime VARCHAR(32) NOT NULL, data MEDIUMBLOB NOT NULL,
          PRIMARY KEY (id)) ENGINE=InnoDB`,
      ];
      for (const sql of tables) await p.query(sql);
      // dovanos: siuntėjas sumoka iškart, gavėjas atsiima prisijungęs
      await p.query(`CREATE TABLE IF NOT EXISTS balticrp_gifts (
        id INT NOT NULL AUTO_INCREMENT PRIMARY KEY, from_discord VARCHAR(32) NOT NULL, from_name VARCHAR(80) DEFAULT NULL,
        to_discord VARCHAR(32) NOT NULL, payload TEXT NOT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        claimed_at DATETIME DEFAULT NULL, claimed_identifier VARCHAR(80) DEFAULT NULL,
        KEY idx_to (to_discord, claimed_at)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
      // kreditų ir VIP lenteles anksčiau kurdavo F5 skriptas; jei jų nėra, sukuriam (esamų neliečiam)
      await p.query(`CREATE TABLE IF NOT EXISTS \`${cfg.t.credits}\` (
        identifier VARCHAR(80) NOT NULL, credits INT NOT NULL DEFAULT 0, last_daily INT NOT NULL DEFAULT 0,
        PRIMARY KEY (identifier)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
      await p.query(`CREATE TABLE IF NOT EXISTS \`${cfg.t.vip}\` (
        identifier VARCHAR(80) NOT NULL, tier VARCHAR(20) NOT NULL, expires INT NOT NULL DEFAULT 0, last_daily INT NOT NULL DEFAULT 0,
        PRIMARY KEY (identifier)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
      const [ic] = await p.query(`SHOW COLUMNS FROM balticrp_shop_categories LIKE 'image_url'`);
      if (!(ic as unknown[]).length) await p.query(`ALTER TABLE balticrp_shop_categories ADD COLUMN image_url VARCHAR(500) DEFAULT NULL`);
      const [pc] = await p.query(`SHOW COLUMNS FROM balticrp_shop_products`);
      const pcols = new Map((pc as { Field: string; Type: string }[]).map((c) => [c.Field, c.Type]));
      if (!pcols.has('images')) await p.query(`ALTER TABLE balticrp_shop_products ADD COLUMN images TEXT DEFAULT NULL`);
      if (!pcols.has('video_url')) await p.query(`ALTER TABLE balticrp_shop_products ADD COLUMN video_url VARCHAR(500) DEFAULT NULL`);
      if (String(pcols.get('description')).startsWith('varchar')) await p.query(`ALTER TABLE balticrp_shop_products MODIFY description TEXT DEFAULT NULL`);
      // mokėjimo eiga: ticketas Discord'e ir žaidėjo „Apmokėjau“ (tuos pačius stulpelius naudoja botas)
      const [pay] = await p.query(`SHOW COLUMNS FROM balticrp_payment_codes`);
      const payCols = new Set((pay as { Field: string }[]).map((c) => c.Field));
      for (const [name, type] of [['channel_id', 'VARCHAR(32)'], ['reported_at', 'DATETIME'], ['gift_to', 'VARCHAR(32)']]) {
        if (payCols.has(name)) continue;
        // botas gali būti pridėjęs stulpelį tuo pačiu metu
        await p.query(`ALTER TABLE balticrp_payment_codes ADD COLUMN ${name} ${type} DEFAULT NULL`)
          .catch((e: any) => { if (e?.code !== 'ER_DUP_FIELDNAME') throw e; });
      }
      // ---- VIP lygiai, ratas, privilegijos, giveaway ----
      for (const sql of [
        `CREATE TABLE IF NOT EXISTS balticrp_vip_tiers (tier VARCHAR(20) NOT NULL PRIMARY KEY, name VARCHAR(40) NOT NULL, color VARCHAR(12) NOT NULL,
          discount INT NOT NULL DEFAULT 0, spins INT NOT NULL DEFAULT 1, role_id VARCHAR(32) DEFAULT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
        `CREATE TABLE IF NOT EXISTS balticrp_vip_perks (identifier VARCHAR(80) NOT NULL PRIMARY KEY, plates INT NOT NULL DEFAULT 0, tunes INT NOT NULL DEFAULT 0) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
        `CREATE TABLE IF NOT EXISTS balticrp_wheel_prizes (id INT NOT NULL AUTO_INCREMENT PRIMARY KEY, label VARCHAR(60) NOT NULL,
          kind ENUM('nothing','credits','tune','plate','manual') NOT NULL DEFAULT 'nothing', amount INT NOT NULL DEFAULT 0, weight INT NOT NULL DEFAULT 1,
          tier ENUM('all','legendary') NOT NULL DEFAULT 'all', sort INT NOT NULL DEFAULT 0, enabled TINYINT(1) NOT NULL DEFAULT 1) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
        `CREATE TABLE IF NOT EXISTS balticrp_wheel_spins (id INT NOT NULL AUTO_INCREMENT PRIMARY KEY, identifier VARCHAR(80) NOT NULL, discord_id VARCHAR(32) NOT NULL,
          day DATE NOT NULL, n INT NOT NULL, prize_label VARCHAR(60) NOT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          UNIQUE KEY uq_spin (identifier, day, n)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
        `CREATE TABLE IF NOT EXISTS balticrp_vip_giveaways (id INT NOT NULL AUTO_INCREMENT PRIMARY KEY, title VARCHAR(100) NOT NULL, prize VARCHAR(200) NOT NULL,
          min_tier VARCHAR(20) NOT NULL DEFAULT 'elite', ends_at DATETIME NOT NULL, winner_name VARCHAR(80) DEFAULT NULL, winner_discord VARCHAR(32) DEFAULT NULL,
          drawn_at DATETIME DEFAULT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
        `CREATE TABLE IF NOT EXISTS balticrp_vip_entries (giveaway_id INT NOT NULL, discord_id VARCHAR(32) NOT NULL, identifier VARCHAR(80) NOT NULL, name VARCHAR(80) DEFAULT NULL,
          PRIMARY KEY (giveaway_id, discord_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
      ]) await p.query(sql);
      const [vp] = await p.query(`SHOW COLUMNS FROM balticrp_vip_plans`);
      const vcols = new Set((vp as { Field: string }[]).map((c) => c.Field));
      for (const name of ['plates', 'tunes']) {
        if (vcols.has(name)) continue;
        await p.query(`ALTER TABLE balticrp_vip_plans ADD COLUMN ${name} INT NOT NULL DEFAULT 0`)
          .catch((e: any) => { if (e?.code !== 'ER_DUP_FIELDNAME') throw e; });
      }
      await seedVip(p);
      // senesnėse versijose trūkstami stulpeliai
      const [cols] = await p.query(
        `SELECT COLUMN_NAME AS n FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?`,
        [cfg.t.webUsers]
      );
      const have = new Set((cols as { n: string }[]).map((c) => c.n));
      if (!have.has('link_fails')) await p.query(`ALTER TABLE \`${cfg.t.webUsers}\` ADD COLUMN link_fails INT NOT NULL DEFAULT 0`);
      if (!have.has('link_fail_at')) await p.query(`ALTER TABLE \`${cfg.t.webUsers}\` ADD COLUMN link_fail_at DATETIME DEFAULT NULL`);
      await upgradeVip(p);
      await upgradePrizes(p);
      await upgradeBigPrizes(p);
      await p.query(`INSERT INTO balticrp_settings (k, v) VALUES ('schema', ?) ON DUPLICATE KEY UPDATE v = VALUES(v)`, [version]);
    })().catch((e) => {
      g.__brpSchema = undefined;
      throw e;
    });
  }
  return g.__brpSchema;
}
