import { randomInt } from 'crypto';
import { cache } from 'react';
import type { PoolConnection } from 'mysql2/promise';
import { cfg } from './config';
import { pool, query, ensureSchema } from './db';
import { addCredits, getVip, giveVip, grantPerks, type Result } from './shop';
import { RANK } from './vip-shared';
import { MAX_PERK } from './wheel-rules';

export interface Tier { tier: string; name: string; color: string; discount: number; spins: number; role_id: string | null }
export interface Prize { id: number; label: string; kind: 'nothing' | 'credits' | 'tune' | 'plate' | 'manual'; amount: number; weight: number; tier: 'all' | 'legendary' }

export const listTiers = cache(async (): Promise<Tier[]> => {
  const r = await query<any>(`SELECT tier, name, color, discount, spins, role_id FROM balticrp_vip_tiers`);
  return r.map((t: any) => ({ ...t, discount: Number(t.discount), spins: Number(t.spins) }))
    .sort((a: Tier, b: Tier) => (RANK[a.tier] ?? 9) - (RANK[b.tier] ?? 9));
});

export async function getPerks(identifier: string): Promise<{ plates: number; tunes: number }> {
  const r = await query<any>(`SELECT plates, tunes FROM balticrp_vip_perks WHERE identifier = ?`, [identifier]);
  return { plates: Number(r[0]?.plates) || 0, tunes: Number(r[0]?.tunes) || 0 };
}

/** Paros riba skaičiuojama Lietuvos laiku. */
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Vilnius' }).format(new Date());

export async function wheelPrizes(tier: string): Promise<Prize[]> {
  const r = await query<any>(
    `SELECT id, label, kind, amount, weight, tier FROM balticrp_wheel_prizes
      WHERE enabled = 1 AND weight > 0 AND (tier = 'all' OR tier = ?) ORDER BY sort, id`, [tier]);
  return r.map((p: any) => ({ ...p, id: Number(p.id), amount: Number(p.amount), weight: Number(p.weight) }));
}

export async function spinsUsed(identifier: string): Promise<number> {
  const r = await query<any>(`SELECT COUNT(*) c FROM balticrp_wheel_spins WHERE identifier = ? AND day = ?`, [identifier, today()]);
  return Number(r[0].c);
}

async function inTransaction<T>(fn: (conn: PoolConnection) => Promise<T>): Promise<T> {
  await ensureSchema();
  const conn = await pool().getConnection();
  try {
    await conn.beginTransaction();
    const out = await fn(conn);
    await conn.commit();
    return out;
  } catch (e) {
    await conn.rollback().catch(() => {});
    throw e;
  } finally {
    conn.release();
  }
}

export type SpinResult = Result & { prizeId?: number; left?: number };

/** Prizą visada išrenka serveris; naršyklė tik parodo sukimąsi. */
export async function spinWheel(discordId: string, identifier: string, charName: string): Promise<SpinResult> {
  const vip = await getVip(identifier);
  const tier = vip && (await listTiers()).find((t) => t.tier === vip.tier);
  if (!tier) return { ok: false, message: 'Ratas skirtas tik VIP nariams.' };
  const used = await spinsUsed(identifier);
  if (used >= tier.spins) return { ok: false, message: 'Šiandienos prasukimai išnaudoti. Grįžk rytoj!' };
  const prizes = await wheelPrizes(tier.tier);
  if (!prizes.length) return { ok: false, message: 'Rate dar nėra prizų.' };
  const pick = (list: Prize[]) => {
    let roll = randomInt(list.reduce((n, p) => n + p.weight, 0));
    return list.find((p) => (roll -= p.weight) < 0)!;
  };
  // full tune ir numerių ratas neduoda virš MAX_PERK: tada iškrenta mažesnis to paties tipo prizas arba „Nieko“
  const have = await getPerks(identifier);
  const fits = (p: Prize) => (p.kind !== 'tune' && p.kind !== 'plate')
    || Math.max(p.amount, 1) <= MAX_PERK - (p.kind === 'tune' ? have.tunes : have.plates);
  let prize = pick(prizes);
  if (!fits(prize)) {
    const allowed = prizes.filter(fits);
    const same = allowed.filter((p) => p.kind === prize.kind);
    const none = allowed.filter((p) => p.kind === 'nothing');
    const list = same.length ? same : none.length ? none : allowed;
    if (!list.length) return { ok: false, message: 'Jau turi daugiausia full tune ir numerių. Panaudok juos ir suk vėl.' };
    prize = pick(list);
  }
  try {
    await inTransaction(async (conn) => {
      // unikalus (identifier, day, n) neleidžia dviem paspaudimams panaudoti to paties prasukimo
      await conn.query(
        `INSERT INTO balticrp_wheel_spins (identifier, discord_id, day, n, prize_label) VALUES (?, ?, ?, ?, ?)`,
        [identifier, discordId, today(), used + 1, prize.label]);
      if (prize.kind === 'credits' && prize.amount > 0) await addCredits(conn, identifier, prize.amount);
      if (prize.kind === 'tune') await grantPerks(conn, identifier, 0, Math.max(prize.amount, 1));
      if (prize.kind === 'plate') await grantPerks(conn, identifier, Math.max(prize.amount, 1), 0);
      if (prize.kind === 'manual') {
        const [o] = await conn.query(`INSERT INTO balticrp_orders (discord_id, identifier, char_name, total) VALUES (?, ?, ?, 0)`, [discordId, identifier, charName]);
        await conn.query(
          `INSERT INTO balticrp_order_items (order_id, product_id, name, kind, qty, price, status, info) VALUES (?, NULL, ?, 'manual', 1, 0, 'pending', 'VIP ratas')`,
          [(o as any).insertId, prize.label]);
      }
    });
  } catch (e: any) {
    if (e?.code === 'ER_DUP_ENTRY') return { ok: false, message: 'Ratas jau sukamas, palauk.' };
    console.error('rato klaida:', e);
    return { ok: false, message: 'Įvyko klaida, prasukimas nepanaudotas.' };
  }
  return { ok: true, message: prize.kind === 'nothing' ? 'Šį kartą nepasisekė.' : `Laimėjai: ${prize.label}!`, prizeId: prize.id, left: tier.spins - used - 1 };
}

/** Vardiniai numeriai: panaudoja vieną turimą teisę ir pakeičia savo mašinos numerius. */
export async function useVanityPlate(discordId: string, identifier: string, charName: string, old: string, wanted: string): Promise<Result> {
  const next = String(wanted).toUpperCase().trim().replace(/\s+/g, ' ');
  if (!/^[A-Z0-9 ]{2,8}$/.test(next)) return { ok: false, message: 'Numeriai: 2–8 simboliai (A–Z, 0–9, tarpas).' };
  const T = cfg.t.ownedVehicles;
  class Stop extends Error {}
  try {
    await inTransaction(async (conn) => {
      const [dup] = await conn.query(`SELECT 1 FROM \`${T}\` WHERE plate = ? LIMIT 1 FOR UPDATE`, [next]);
      if ((dup as unknown[]).length) throw new Stop('Tokie numeriai jau užimti.');
      const [rows] = await conn.query(`SELECT * FROM \`${T}\` WHERE plate = ? AND owner = ? LIMIT 1 FOR UPDATE`, [old, identifier]);
      const car = (rows as any[])[0];
      if (!car) throw new Stop('Mašina nerasta.');
      if (car.pound || Number(car.stored) !== 1) throw new Stop('Pirma pastatyk mašiną į garažą.');
      const [use] = await conn.query(`UPDATE balticrp_vip_perks SET plates = plates - 1 WHERE identifier = ? AND plates > 0`, [identifier]);
      if ((use as any).affectedRows !== 1) throw new Stop('Vardinių numerių teisės neturi.');
      const props = JSON.parse(car.vehicle || '{}');
      await conn.query(`UPDATE \`${T}\` SET plate = ?, vehicle = ? WHERE plate = ? AND owner = ?`, [next, JSON.stringify({ ...props, plate: next }), old, identifier]);
      const [o] = await conn.query(`INSERT INTO balticrp_orders (discord_id, identifier, char_name, total) VALUES (?, ?, ?, 0)`, [discordId, identifier, charName]);
      await conn.query(
        `INSERT INTO balticrp_order_items (order_id, product_id, name, kind, qty, price, status, info) VALUES (?, NULL, 'Vardiniai numeriai', 'plate', 1, 0, 'delivered', ?)`,
        [(o as any).insertId, `${old} → ${next}`]);
    });
  } catch (e) {
    if (e instanceof Stop) return { ok: false, message: e.message };
    console.error('numerių klaida:', e);
    return { ok: false, message: 'Įvyko klaida. Teisė nepanaudota.' };
  }
  return { ok: true, message: `Numeriai pakeisti į ${next}.` };
}

/* ---------------- giveaway ---------------- */
export async function listGiveaways() {
  return query<any>(
    `SELECT g.*, g.ends_at <= NOW() AS ended, (SELECT COUNT(*) FROM balticrp_vip_entries e WHERE e.giveaway_id = g.id) AS entries
       FROM balticrp_vip_giveaways g ORDER BY g.drawn_at IS NOT NULL, g.ends_at DESC LIMIT 20`);
}

export async function joinGiveaway(discordId: string, identifier: string, charName: string, id: number): Promise<Result> {
  const vip = await getVip(identifier);
  const [g] = await query<any>(`SELECT min_tier FROM balticrp_vip_giveaways WHERE id = ? AND drawn_at IS NULL AND ends_at > NOW()`, [id]);
  if (!g) return { ok: false, message: 'Šis giveaway jau baigėsi.' };
  if (!vip || (RANK[vip.tier] ?? 0) < (RANK[g.min_tier] ?? 1)) return { ok: false, message: 'Tavo VIP lygis per žemas.' };
  // viena Discord paskyra – vienas bilietas, kad keli personažai nedidintų šansų
  await query(`INSERT IGNORE INTO balticrp_vip_entries (giveaway_id, discord_id, identifier, name) VALUES (?, ?, ?, ?)`, [id, discordId, identifier, charName]);
  return { ok: true, message: 'Dalyvauji!' };
}

export async function drawGiveaway(id: number): Promise<Result> {
  const [g] = await query<any>(`SELECT min_tier FROM balticrp_vip_giveaways WHERE id = ? AND drawn_at IS NULL`, [id]);
  if (!g) return { ok: false, message: 'Nugalėtojas jau išrinktas.' };
  const entries = await query<any>(`SELECT discord_id, identifier, name FROM balticrp_vip_entries WHERE giveaway_id = ?`, [id]);
  // dalyvauja tik tie, kurių VIP dar galioja (viena užklausa visiems)
  const vips = entries.length
    ? await query<any>(`SELECT identifier, tier FROM \`${cfg.t.vip}\` WHERE expires > UNIX_TIMESTAMP() AND identifier IN (?)`, [entries.map((e: any) => e.identifier)])
    : [];
  const tiers = new Map(vips.map((v: any) => [v.identifier, RANK[v.tier] ?? 0]));
  const ok = entries.filter((e: any) => (tiers.get(e.identifier) ?? 0) >= (RANK[g.min_tier] ?? 1));
  if (!ok.length) return { ok: false, message: 'Nėra tinkamų dalyvių.' };
  const w = ok[randomInt(ok.length)];
  await query(`UPDATE balticrp_vip_giveaways SET winner_name = ?, winner_discord = ?, drawn_at = NOW() WHERE id = ? AND drawn_at IS NULL`, [w.name, w.discord_id, id]);
  return { ok: true, message: `Laimėjo ${w.name}.` };
}

/* ---------------- admin ---------------- */
/** days = 0 reiškia visam laikui. */
export async function adminGiveVip(identifier: string, tier: string, days: number, plates: number, tunes: number) {
  await inTransaction(async (conn) => {
    await giveVip(conn, identifier, tier, days);
    if (plates || tunes) await grantPerks(conn, identifier, plates, tunes);
  });
}

export async function adminRemoveVip(identifier: string) {
  await query(`UPDATE \`${cfg.t.vip}\` SET expires = 0 WHERE identifier = ?`, [identifier]);
}

export async function activeVips() {
  const rows = await query<any>(`SELECT identifier, tier, expires FROM \`${cfg.t.vip}\` WHERE expires > UNIX_TIMESTAMP() ORDER BY expires LIMIT 500`);
  if (!rows.length) return [];
  // vardus imam atskirai: senos F5 lentelės koduotė gali skirtis nuo users
  const users = await query<any>(`SELECT identifier, firstname, lastname FROM \`${cfg.t.users}\` WHERE identifier IN (?)`, [rows.map((r: any) => r.identifier)]).catch(() => []);
  const names = new Map(users.map((u: any) => [u.identifier, `${u.firstname} ${u.lastname}`]));
  return rows.map((r: any) => ({ identifier: r.identifier as string, tier: r.tier as string, expires: Number(r.expires), name: (names.get(r.identifier) as string) || r.identifier }));
}

/** Paskutiniai visų VIP laimėjimai. */
export async function recentWins() {
  const rows = await query<any>(`SELECT id, identifier, prize_label FROM balticrp_wheel_spins WHERE prize_label <> 'Nieko' ORDER BY id DESC LIMIT 8`);
  if (!rows.length) return [];
  const users = await query<any>(`SELECT identifier, firstname FROM \`${cfg.t.users}\` WHERE identifier IN (?)`, [rows.map((r: any) => r.identifier)]).catch(() => []);
  const names = new Map(users.map((u: any) => [u.identifier, u.firstname as string]));
  return rows.map((r: any) => ({ id: Number(r.id), name: names.get(r.identifier) || 'VIP narys', prize: r.prize_label as string }));
}

/** Tik dev: grąžina šiandienos sukimus testavimui. */
export async function resetSpins(identifier: string) {
  await query(`DELETE FROM balticrp_wheel_spins WHERE identifier = ? AND day = ?`, [identifier, today()]);
}
