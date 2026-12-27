import type { PoolConnection } from 'mysql2/promise';
import { cfg } from './config';
import { pool, query, ensureSchema } from './db';
import { joaat } from './vehicles';
import { addCredits, getVip, giveVip, grantPerks, uniquePlate } from './shop';
import { DISCORD_ID, RANK, durationText, isLifetime } from './vip-shared';

export interface GiftProduct { id: number; name: string; type: 'vehicle' | 'manual'; model: string | null; qty: number }
export interface GiftVip { name: string; tier: string; days: number; plates: number; tunes: number; price: number }
export interface GiftPayload { products?: GiftProduct[]; vip?: GiftVip; credits?: number }
export interface GiftItem { icon: string; label: string }
export interface Gift { id: number; from: string; items: GiftItem[] }

/** Gavėjo vardas, jei jis jau yra jungęsis prie svetainės. */
export async function friendName(discordId: string): Promise<string | null> {
  if (!DISCORD_ID.test(discordId)) return null;
  const r = await query<any>(`SELECT username, global_name FROM \`${cfg.t.webUsers}\` WHERE discord_id = ?`, [discordId]);
  return r[0] ? r[0].global_name || r[0].username : null;
}

export async function createGift(conn: PoolConnection, fromDiscord: string, fromName: string, to: string, payload: GiftPayload) {
  await conn.query(`INSERT INTO balticrp_gifts (from_discord, from_name, to_discord, payload) VALUES (?, ?, ?, ?)`,
    [fromDiscord, fromName.slice(0, 80), to, JSON.stringify(payload)]);
}

function describe(p: GiftPayload): GiftItem[] {
  const out: GiftItem[] = [];
  if (p.credits) out.push({ icon: '💰', label: `${p.credits} kreditų` });
  if (p.vip) out.push({ icon: '👑', label: `VIP ${p.vip.name}, ${durationText(p.vip.days).toLowerCase()}` });
  for (const x of p.products ?? []) out.push({ icon: x.type === 'vehicle' ? '🚗' : '🎁', label: x.qty > 1 ? `${x.name} ×${x.qty}` : x.name });
  return out;
}

/** Neatsiimtos dovanos. Turinio naršyklei čia neduodam: jis parodomas tik atidarius. */
export async function pendingGifts(discordId: string): Promise<{ id: number; from: string }[]> {
  const r = await query<any>(`SELECT id, from_name FROM balticrp_gifts WHERE to_discord = ? AND claimed_at IS NULL ORDER BY id LIMIT 20`, [discordId]);
  return r.map((g: any) => ({ id: Number(g.id), from: g.from_name || 'Draugas' }));
}

export type ClaimResult = { ok: true; items: GiftItem[]; note: string } | { ok: false; message: string };

/** Atsiėmimas ir pristatymas vienoje transakcijoje: dovanos negalima gauti du kartus ar prarasti. */
export async function claimGift(discordId: string, identifier: string, charName: string, id: number): Promise<ClaimResult> {
  await ensureSchema();
  const current = await getVip(identifier);
  const conn = await pool().getConnection();
  try {
    await conn.beginTransaction();
    const [lock] = await conn.query(
      `UPDATE balticrp_gifts SET claimed_at = NOW(), claimed_identifier = ? WHERE id = ? AND to_discord = ? AND claimed_at IS NULL`, [identifier, id, discordId]);
    if ((lock as any).affectedRows !== 1) { await conn.rollback(); return { ok: false, message: 'Ši dovana jau atsiimta.' }; }
    const [rows] = await conn.query(`SELECT from_name, payload FROM balticrp_gifts WHERE id = ?`, [id]);
    const g = (rows as any[])[0];
    const p = JSON.parse(g.payload) as GiftPayload;
    const from = `Dovana nuo ${g.from_name || 'draugo'}`.slice(0, 250);
    const [ord] = await conn.query(`INSERT INTO balticrp_orders (discord_id, identifier, char_name, total) VALUES (?, ?, ?, 0)`, [discordId, identifier, charName]);
    const orderId = (ord as any).insertId;
    const line = (name: string, kind: string, qty: number, status: 'delivered' | 'pending', info: string) =>
      conn.query(`INSERT INTO balticrp_order_items (order_id, product_id, name, kind, qty, price, status, info) VALUES (?, NULL, ?, ?, ?, 0, ?, ?)`,
        [orderId, name.slice(0, 100), kind, qty, status, info.slice(0, 250)]);
    let note = '';
    if (p.credits) {
      await addCredits(conn, identifier, p.credits);
      await line(`${p.credits} kreditų`, 'credits', 1, 'delivered', from);
    }
    for (const x of p.products ?? []) {
      const plates: string[] = [];
      if (x.type === 'vehicle' && x.model) {
        for (let n = 0; n < x.qty; n++) {
          const pl = await uniquePlate(conn);
          plates.push(pl);
          await conn.query(`INSERT INTO \`${cfg.t.ownedVehicles}\` (owner, plate, vehicle, type, stored) VALUES (?, ?, ?, 'car', 1)`,
            [identifier, pl, JSON.stringify({ model: joaat(x.model), plate: pl })]);
        }
      }
      await line(x.name, x.type, x.qty, plates.length ? 'delivered' : 'pending', plates.length ? `${from}. Numeriai: ${plates.join(', ')}` : from);
    }
    if (p.vip) {
      const v = p.vip;
      // geresnio ar amžino VIP dovana nesugadina: jos vertė įskaitoma kreditais
      const worse = current && ((RANK[current.tier] ?? 0) > (RANK[v.tier] ?? 0)
        || (isLifetime(current.expires) && !((RANK[v.tier] ?? 0) > (RANK[current.tier] ?? 0) && v.days === 0)));
      if (worse) {
        await addCredits(conn, identifier, v.price);
        note = `Jau turi geresnį VIP, todėl vietoj „${v.name}“ gavai ${v.price} kreditų.`;
        await line(`${v.price} kreditų`, 'credits', 1, 'delivered', `${from} (vietoj VIP ${v.name})`);
      } else {
        await giveVip(conn, identifier, v.tier, v.days);
        if (v.plates || v.tunes) await grantPerks(conn, identifier, v.plates, v.tunes);
        await line(`VIP ${v.name}`, 'vip', 1, 'delivered', from);
      }
    }
    await conn.commit();
    return { ok: true, items: describe(p), note };
  } catch (e) {
    await conn.rollback().catch(() => {});
    console.error('dovanos klaida:', e);
    return { ok: false, message: 'Įvyko klaida. Dovana niekur nedingo, pabandyk dar kartą.' };
  } finally {
    conn.release();
  }
}
