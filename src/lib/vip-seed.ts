import type { Pool } from 'mysql2/promise';

/** Elite ir Legenda pradiniai duomenys. Įrašoma vieną kartą; vėliau viską keičia admin. */
export async function seedVip(p: Pool) {
  const [lock] = await p.query(`INSERT IGNORE INTO balticrp_settings (k, v) VALUES ('vip_seed_2', '1')`);
  if ((lock as { affectedRows: number }).affectedRows !== 1) return;
  await p.query(
    `INSERT IGNORE INTO balticrp_vip_tiers (tier, name, color, discount, spins, role_id) VALUES
      ('elite', 'Elite', '#3b82f6', 25, 1, '1586746781180493956'),
      ('legendary', 'Legenda', '#f5b301', 40, 2, '1586746822926532699')`);
  // seni planai paslepiami (neištrinami): admin gali juos vėl įjungti
  await p.query(`UPDATE balticrp_vip_plans SET enabled = 0`);
  const elite: [number, number][] = [[7, 100], [30, 200], [90, 250], [0, 300]];
  const rows = (['elite', 'legendary'] as const).flatMap((tier, t) => elite.map(([days, price], i) => [
    tier === 'elite' ? 'Elite' : 'Legenda', tier, t ? price * 1.5 : price, days, t ? 1 : 0, t ? 1 : 0, t ? '#f5b301' : '#3b82f6', t * 10 + i,
  ]));
  await p.query(`INSERT INTO balticrp_vip_plans (name, tier, price, days, plates, tunes, accent, sort) VALUES ?`, [rows]);
  // atsargūs prizai: vidutiniškai apie 1 kr. už prasukimą
  await p.query(`INSERT INTO balticrp_wheel_prizes (label, kind, amount, weight, sort) VALUES ?`, [[
    ['Nieko', 'nothing', 0, 50, 1], ['1 kr.', 'credits', 1, 24, 2], ['2 kr.', 'credits', 2, 14, 3], ['5 kr.', 'credits', 5, 7, 4],
    ['10 kr.', 'credits', 10, 3, 5], ['Full tune', 'tune', 1, 1, 6], ['Vardiniai numeriai', 'plate', 1, 1, 7],
  ]]);
}
