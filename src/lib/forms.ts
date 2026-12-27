import { query } from './db';
import { LOOK, type Look } from './look';

export type Form = { id: number; slug: string; title: string; description: string; banner: string; questions: string; is_open: number; cooldown_days: number };
export const BANNER = '/anketos/banner.jpg';
export const lines = (s: string) => s.split('\n').map((q) => q.trim()).filter(Boolean);

let ready: Promise<void> | null = null;
export function ensureForms() {
  return (ready ??= (async () => {
    await query(`CREATE TABLE IF NOT EXISTS balticrp_forms (id INT AUTO_INCREMENT PRIMARY KEY, slug VARCHAR(32) UNIQUE, title VARCHAR(80) NOT NULL,
      description VARCHAR(300) NOT NULL, banner VARCHAR(200) NOT NULL, questions TEXT NOT NULL, is_open TINYINT NOT NULL DEFAULT 1) CHARSET=utf8mb4`);
    await query(`CREATE TABLE IF NOT EXISTS balticrp_applications (id INT AUTO_INCREMENT PRIMARY KEY, form_id INT NOT NULL, discord_id VARCHAR(32) NOT NULL,
      name VARCHAR(80) NOT NULL, answers TEXT NOT NULL, status ENUM('pending','accepted','rejected') NOT NULL DEFAULT 'pending',
      notified TINYINT NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, KEY (form_id), KEY (discord_id)) CHARSET=utf8mb4`);
    for (const [table, col, type] of [
      ['balticrp_forms', 'cooldown_days', 'INT NOT NULL DEFAULT 0'],
      ['balticrp_applications', 'reason', 'VARCHAR(600) DEFAULT NULL'],
      ['balticrp_applications', 'note', 'VARCHAR(1000) DEFAULT NULL'],
      ['balticrp_applications', 'decided_by', 'VARCHAR(80) DEFAULT NULL'],
      ['balticrp_applications', 'decided_at', 'DATETIME DEFAULT NULL'],
    ]) await query(`ALTER TABLE ${table} ADD COLUMN ${col} ${type}`).catch((e) => { if (e?.code !== 'ER_DUP_FIELDNAME') throw e; });
    // pavyzdinės anketos įrašomos tik į tuščią lentelę, kad ištrintos negrįžtų
    if ((await query(`SELECT id FROM balticrp_forms LIMIT 1`)).length) return;
    const q = ['Vardas, pavardė ir amžius (IC)', 'Kiek tau metų (OOC)?', 'Kokią RP patirtį turi?', 'Kodėl nori šios pozicijos?', 'Kiek valandų per savaitę gali skirti?'].join('\n');
    for (const [slug, title, desc] of [
      ['gauja', 'Gaujos bosas', 'Vadovauk gaujai ir kurk istorijas gatvėse.'],
      ['pd', 'PD generalinis', 'Vadovauk policijos departamentui.'],
      ['mechanikai', 'Mechanikų bosas', 'Valdyk autoservisą ir jo komandą.'],
      ['medikai', 'Medikų bosas', 'Vadovauk medikų tarnybai.'],
    ]) await query(`INSERT IGNORE INTO balticrp_forms (slug,title,description,banner,questions) VALUES (?,?,?,?,?)`, [slug, title, desc, BANNER, q]);
  })().catch((e) => { ready = null; throw e; }));
}

let lookReady: Promise<unknown> | null = null;
const ensureLook = () => (lookReady ??= query(`CREATE TABLE IF NOT EXISTS balticrp_anketos_look (id TINYINT PRIMARY KEY, data TEXT NOT NULL) CHARSET=utf8mb4`)
  .catch((e) => { lookReady = null; throw e; }));

export async function getLook(): Promise<Look> {
  await ensureLook();
  const [r] = await query<{ data: string }>(`SELECT data FROM balticrp_anketos_look WHERE id=1`);
  try { return { ...LOOK, ...JSON.parse(r?.data || '{}') }; } catch { return LOOK; }
}

export async function setLook(look: Look) {
  await ensureLook();
  await query(`INSERT INTO balticrp_anketos_look (id,data) VALUES (1,?) ON DUPLICATE KEY UPDATE data=VALUES(data)`, [JSON.stringify(look)]);
}
