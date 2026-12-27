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

/** Vienkartinis atnaujinimas: Legendai 2 sukimai ir geresni prizai. */
export async function upgradeVip(p: Pool) {
  const conn = await p.getConnection();
  try {
    await conn.beginTransaction();
    const [lock] = await conn.query(`INSERT IGNORE INTO balticrp_settings (k, v) VALUES ('wheel_v3', '1')`);
    if ((lock as { affectedRows: number }).affectedRows === 1) {
      await conn.query(`UPDATE balticrp_vip_tiers SET spins = 2 WHERE tier = 'legendary'`);
      // seni prizai tik išjungiami, admin gali juos vėl įjungti
      await conn.query(`UPDATE balticrp_wheel_prizes SET enabled = 0`);
      // [pavadinimas, tipas, kiekis, svoris, kam]
      const prizes: [string, string, number, number, string][] = [
        ['Nieko', 'nothing', 0, 360, 'all'], ['1 kr.', 'credits', 1, 350, 'all'], ['2 kr.', 'credits', 2, 170, 'all'],
        ['5 kr.', 'credits', 5, 60, 'all'], ['10 kr.', 'credits', 10, 30, 'all'], ['Full tune', 'tune', 1, 20, 'all'],
        ['Vardiniai numeriai', 'plate', 1, 10, 'all'],
        ['25 kr.', 'credits', 25, 10, 'legendary'], ['50 kr.', 'credits', 50, 4, 'legendary'],
        ['100 kr. JACKPOT', 'credits', 100, 1, 'legendary'], ['Full tune ×3', 'tune', 3, 3, 'legendary'],
        ['Išskirtinis automobilis', 'manual', 1, 2, 'legendary'],
      ];
      await conn.query(`INSERT INTO balticrp_wheel_prizes (label, kind, amount, weight, tier, sort) VALUES ?`,
        [prizes.map((x, i) => [...x, i + 1])]);
    }
    await conn.commit();
  } catch (e) {
    await conn.rollback().catch(() => {});
    throw e;
  } finally {
    conn.release();
  }
}

/** Vienkartinis atnaujinimas: daug geresni rato prizai. */
export async function upgradePrizes(p: Pool) {
  const conn = await p.getConnection();
  try {
    await conn.beginTransaction();
    const [lock] = await conn.query(`INSERT IGNORE INTO balticrp_settings (k, v) VALUES ('wheel_v4', '1')`);
    if ((lock as { affectedRows: number }).affectedRows === 1) {
      // seni prizai tik išjungiami, admin gali juos vėl įjungti
      await conn.query(`UPDATE balticrp_wheel_prizes SET enabled = 0`);
      // [pavadinimas, tipas, kiekis, svoris, kam]
      const prizes: [string, string, number, number, string][] = [
        ['Nieko', 'nothing', 0, 150, 'all'], ['2 kr.', 'credits', 2, 340, 'all'], ['5 kr.', 'credits', 5, 200, 'all'],
        ['Full tune', 'tune', 1, 120, 'all'], ['10 kr.', 'credits', 10, 80, 'all'], ['Vardiniai numeriai', 'plate', 1, 60, 'all'],
        ['25 kr.', 'credits', 25, 20, 'all'], ['Full tune ×2', 'tune', 2, 25, 'all'], ['50 kr.', 'credits', 50, 5, 'all'],
        ['Full tune ×3', 'tune', 3, 30, 'legendary'], ['Vardiniai numeriai ×3', 'plate', 3, 20, 'legendary'],
        ['100 kr. JACKPOT', 'credits', 100, 6, 'legendary'], ['Išskirtinis automobilis', 'manual', 1, 10, 'legendary'],
        ['250 kr. MEGA JACKPOT', 'credits', 250, 1, 'legendary'],
      ];
      await conn.query(`INSERT INTO balticrp_wheel_prizes (label, kind, amount, weight, tier, sort) VALUES ?`,
        [prizes.map((x, i) => [...x, i + 1])]);
    }
    await conn.commit();
  } catch (e) {
    await conn.rollback().catch(() => {});
    throw e;
  } finally {
    conn.release();
  }
}

/** Vienkartinis atnaujinimas: kreditai nuo 100, full tune ir numerių daugiausia 2. */
export async function upgradeBigPrizes(p: Pool) {
  const conn = await p.getConnection();
  try {
    await conn.beginTransaction();
    const [lock] = await conn.query(`INSERT IGNORE INTO balticrp_settings (k, v) VALUES ('wheel_v5', '1')`);
    if ((lock as { affectedRows: number }).affectedRows === 1) {
      await conn.query(`UPDATE balticrp_wheel_prizes SET enabled = 0`);
      // [pavadinimas, tipas, kiekis, svoris, kam]; kreditai reti, kad ratas neišdalintų daugiau, nei kainuoja VIP
      const prizes: [string, string, number, number, string][] = [
        ['Nieko', 'nothing', 0, 505, 'all'], ['Full tune', 'tune', 1, 220, 'all'], ['100 kr.', 'credits', 100, 25, 'all'],
        ['Vardiniai numeriai', 'plate', 1, 140, 'all'], ['Full tune ×2', 'tune', 2, 60, 'all'], ['150 kr.', 'credits', 150, 7, 'all'],
        ['Vardiniai numeriai ×2', 'plate', 2, 40, 'all'], ['200 kr. JACKPOT', 'credits', 200, 3, 'all'],
        ['Išskirtinis automobilis', 'manual', 1, 10, 'legendary'], ['250 kr. MEGA JACKPOT', 'credits', 250, 2, 'legendary'],
      ];
      await conn.query(`INSERT INTO balticrp_wheel_prizes (label, kind, amount, weight, tier, sort) VALUES ?`,
        [prizes.map((x, i) => [...x, i + 1])]);
    }
    await conn.commit();
  } catch (e) {
    await conn.rollback().catch(() => {});
    throw e;
  } finally {
    conn.release();
  }
}
