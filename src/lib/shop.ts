import { stockImage } from './stock-image';
import type { PoolConnection } from 'mysql2/promise';
import { randomInt } from 'crypto';
import { cfg } from './config';
import { pool, query, ensureSchema } from './db';
import { joaat } from './vehicles';
import { CREDITS_PER_EUR, creditsError, creditsToEur } from './credits';
import { DISCORD_ID, LIFETIME, RANK, discounted, isLifetime } from './vip-shared';
import { createGift } from './gifts';

const T = cfg.t;

/* ---------------- kreditai ir VIP (jūsų F5 lentelės) ---------------- */
export async function getCredits(identifier: string): Promise<number> {
  try {
    const r = await query<{ credits: number }>(`SELECT credits FROM \`${T.credits}\` WHERE identifier = ? LIMIT 1`, [identifier]);
    return Number(r[0]?.credits) || 0;
  } catch {
    return 0;
  }
}

export interface VipState { tier: string; expires: number }

export async function getVip(identifier: string): Promise<VipState | null> {
  try {
    const r = await query<{ tier: string; expires: string }>(
      `SELECT tier, expires FROM \`${T.vip}\` WHERE identifier = ? ORDER BY expires DESC LIMIT 1`, [identifier]);
    const row = r[0];
    if (!row) return null;
    const expires = Number(row.expires) || 0;
    return expires > Math.floor(Date.now() / 1000) ? { tier: row.tier, expires } : null;
  } catch {
    return null;
  }
}

export async function addCredits(conn: PoolConnection, identifier: string, delta: number) {
  const [res] = await conn.query(`UPDATE \`${T.credits}\` SET credits = credits + ? WHERE identifier = ?`, [delta, identifier]);
  if ((res as any).affectedRows === 0) {
    await conn.query(`INSERT INTO \`${T.credits}\` (identifier, credits, last_daily) VALUES (?, ?, 0)`, [identifier, Math.max(delta, 0)]);
  }
}

/** Nuskaičiuoja kreditus; false jei nepakanka. */
export async function spendCredits(conn: PoolConnection, identifier: string, amount: number): Promise<boolean> {
  const [res] = await conn.query(
    `UPDATE \`${T.credits}\` SET credits = credits - ? WHERE identifier = ? AND credits >= ?`, [amount, identifier, amount]);
  return (res as any).affectedRows === 1;
}

/** days = 0 – visam laikui. */
export async function giveVip(conn: PoolConnection, identifier: string, tier: string, days: number) {
  const now = Math.floor(Date.now() / 1000);
  const [rows] = await conn.query(`SELECT tier, expires FROM \`${T.vip}\` WHERE identifier = ? LIMIT 1`, [identifier]);
  const cur = (rows as { tier: string; expires: string }[])[0];
  const curExp = Number(cur?.expires) || 0;
  const base = cur?.tier === tier && curExp > now ? curExp : now; // tas pats lygis: pratęsiam
  const expires = days === 0 ? LIFETIME : Math.min(base + days * 86400, LIFETIME);
  if (!cur) await conn.query(`INSERT INTO \`${T.vip}\` (identifier, tier, expires, last_daily) VALUES (?, ?, ?, 0)`, [identifier, tier, expires]);
  else await conn.query(`UPDATE \`${T.vip}\` SET tier = ?, expires = ? WHERE identifier = ?`, [tier, expires, identifier]);
}

export async function grantPerks(conn: PoolConnection, identifier: string, plates: number, tunes: number) {
  await conn.query(
    `INSERT INTO balticrp_vip_perks (identifier, plates, tunes) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE plates = plates + VALUES(plates), tunes = tunes + VALUES(tunes)`, [identifier, plates, tunes]);
}

/** Dabartinė VIP nuolaida procentais (parduotuvei ir tune). */
export async function vipDiscount(identifier: string): Promise<number> {
  const vip = await getVip(identifier);
  if (!vip) return 0;
  const r = await query<{ discount: number }>(`SELECT discount FROM balticrp_vip_tiers WHERE tier = ?`, [vip.tier]);
  return Math.min(Math.max(Number(r[0]?.discount) || 0, 0), 90);
}

/* ---------------- numeriai ---------------- */
function plate(): string {
  const L = 'ABCDEFGHJKLMNPRSTUVWXYZ';
  return cfg.plateFormat.split('').map((c) => (c === '#' ? String(randomInt(10)) : c === 'X' ? L[randomInt(L.length)] : c)).join('');
}

export async function uniquePlate(conn: PoolConnection): Promise<string> {
  for (let i = 0; i < 30; i++) {
    const p = plate();
    const [r] = await conn.query(`SELECT 1 FROM \`${T.ownedVehicles}\` WHERE plate = ? LIMIT 1`, [p]);
    if ((r as unknown[]).length === 0) return p;
  }
  throw new Error('Nepavyko sugeneruoti numerio');
}

/* ---------------- katalogas ---------------- */
export interface Category { id: number; slug: string; name: string; description: string | null; icon: string; image_url: string | null; count: number }
export interface Product {
  id: number; category_id: number; name: string; description: string | null; image_url: string | null;
  price: number; type: 'vehicle' | 'manual'; model: string | null; sold: number;
  images?: string | null; video_url?: string | null;
}

export async function listCategories(): Promise<Category[]> {
  const rows = await query<any>(
    `SELECT c.id, c.slug, c.name, c.description, c.icon, c.image_url,
            (SELECT COUNT(*) FROM balticrp_shop_products p WHERE p.category_id = c.id AND p.enabled = 1) AS cnt
       FROM balticrp_shop_categories c WHERE c.enabled = 1 ORDER BY c.sort, c.id`);
  return rows.map((r: any) => ({ ...r, count: Number(r.cnt) || 0 }));
}

export async function getCategory(slug: string) {
  const r = await query<any>(`SELECT id, slug, name, description, icon FROM balticrp_shop_categories WHERE slug = ? AND enabled = 1`, [slug]);
  return r[0] ?? null;
}

export async function listProducts(opts: { categoryId?: number; ids?: number[]; top?: number } = {}): Promise<Product[]> {
  const where: string[] = ['enabled = 1'];
  const params: unknown[] = [];
  if (opts.categoryId) { where.push('category_id = ?'); params.push(opts.categoryId); }
  if (opts.ids) { if (!opts.ids.length) return []; where.push('id IN (?)'); params.push(opts.ids); }
  const order = opts.top ? 'sold DESC, id DESC' : 'sort, id';
  const rows = await query<any>(
    `SELECT id, category_id, name, description, image_url, price, type, model, sold, images, video_url
       FROM balticrp_shop_products WHERE ${where.join(' AND ')} ORDER BY ${order} ${opts.top ? `LIMIT ${Number(opts.top)}` : ''}`, params);
  return rows.map((r: any) => ({
    ...r, price: Number(r.price), sold: Number(r.sold),
    // mašina be įkeltos nuotraukos gauna standartinę iš FiveM docs
    image_url: r.image_url || (r.type === 'vehicle' ? stockImage(r.model) : null),
  }));
}

export async function vehicleImages(): Promise<Map<number, string>> {
  const m = new Map<number, string>();
  try {
    const rows = await query<{ model: string; image_url: string }>(
      `SELECT model, image_url FROM balticrp_shop_products WHERE type = 'vehicle' AND model IS NOT NULL AND model <> '' AND image_url IS NOT NULL AND image_url <> ''`);
    for (const r of rows) m.set(joaat(r.model), r.image_url);
  } catch {}
  return m;
}

export async function listVipPlans() {
  const rows = await query<any>(`SELECT id, name, tier, price, days, perks, popular, accent, plates, tunes FROM balticrp_vip_plans WHERE enabled = 1 ORDER BY sort, id`);
  return rows.map((r: any) => ({ ...r, price: Number(r.price), days: Number(r.days), popular: !!Number(r.popular), plates: Number(r.plates), tunes: Number(r.tunes) }));
}

export async function listPackages() {
  const rows = await query<any>(`SELECT id, ROUND(price_eur * ${CREDITS_PER_EUR}) AS credits, 0 AS bonus, price_eur, popular FROM balticrp_credit_packages WHERE enabled = 1 ORDER BY sort, credits`);
  return rows.map((r: any) => ({ id: r.id, credits: Number(r.credits), bonus: Number(r.bonus), price: Number(r.price_eur), popular: !!Number(r.popular) }));
}

/* ---------------- pirkimas ---------------- */
export type Result = { ok: true; message: string } | { ok: false; message: string };

export async function checkout(discordId: string, identifier: string, charName: string, cart: { id: number; qty: number }[], vipId?: number, giftTo?: string): Promise<Result> {
  await ensureSchema();
  if (giftTo !== undefined && (!DISCORD_ID.test(giftTo) || giftTo === discordId)) {
    return { ok: false, message: giftTo === discordId ? 'Sau dovanoti negalima.' : 'Neteisingas draugo Discord ID.' };
  }
  const items = cart.filter((c) => Number.isInteger(c.id) && Number.isInteger(c.qty) && c.qty >= 1 && c.qty <= 20);
  if (!items.length && !vipId) return { ok: false, message: 'Krepšelis tuščias.' };
  const prods = await listProducts({ ids: items.map((i) => i.id) });
  const byId = new Map(prods.map((p) => [p.id, p]));
  if (items.some((i) => !byId.has(i.id))) return { ok: false, message: 'Kai kurių prekių nebeparduodama. Atnaujink krepšelį.' };
  const plan = vipId
    ? (await query<any>(`SELECT id, name, tier, price, days, plates, tunes FROM balticrp_vip_plans WHERE id = ? AND enabled = 1`, [vipId]))[0]
    : null;
  if (vipId && !plan) return { ok: false, message: 'VIP planas nebeparduodamas. Išimk jį iš krepšelio.' };
  // „visam laikui“ negalima netyčia prarasti ar nusipirkti antrą kartą
  const current = await getVip(identifier);
  if (!giftTo && plan && current && isLifetime(current.expires) && !((RANK[plan.tier] ?? 0) > (RANK[current.tier] ?? 0) && Number(plan.days) === 0)) {
    return { ok: false, message: 'Tavo VIP galioja visam laikui. Galima tik pereiti į aukštesnį lygį visam laikui.' };
  }
  const off = await vipDiscount(identifier);
  const unit = (id: number) => discounted(byId.get(id)!.price, off);
  const total = items.reduce((n, i) => n + unit(i.id) * i.qty, 0) + Number(plan?.price ?? 0);

  const conn = await pool().getConnection();
  try {
    await conn.beginTransaction();
    if (total > 0 && !(await spendCredits(conn, identifier, total))) {
      await conn.rollback();
      return { ok: false, message: 'Nepakanka kreditų. Papildyk balansą.' };
    }
    const [ord] = await conn.query(`INSERT INTO balticrp_orders (discord_id, identifier, char_name, total) VALUES (?, ?, ?, ?)`, [discordId, identifier, charName, total]);
    const orderId = (ord as any).insertId;
    if (giftTo) {
      // nieko nepristatom: draugas atsiims prisijungęs
      await createGift(conn, discordId, charName, giftTo, {
        products: items.map((it) => { const p = byId.get(it.id)!; return { id: p.id, name: p.name, type: p.type, model: p.model, qty: it.qty }; }),
        vip: plan ? { name: plan.name, tier: plan.tier, days: Number(plan.days), plates: Number(plan.plates), tunes: Number(plan.tunes), price: Number(plan.price) } : undefined,
      });
      const lines = [
        ...items.map((it) => ({ name: byId.get(it.id)!.name, qty: it.qty, price: unit(it.id), pid: it.id as number | null })),
        ...(plan ? [{ name: `VIP ${plan.name}`, qty: 1, price: Number(plan.price), pid: null }] : []),
      ];
      for (const l of lines) {
        await conn.query(
          `INSERT INTO balticrp_order_items (order_id, product_id, name, kind, qty, price, status, info) VALUES (?, ?, ?, 'gift', ?, ?, 'delivered', ?)`,
          [orderId, l.pid, l.name, l.qty, l.price, `Dovana → ${giftTo}`]);
        if (l.pid) await conn.query(`UPDATE balticrp_shop_products SET sold = sold + ? WHERE id = ?`, [l.qty, l.pid]);
      }
      await conn.commit();
      return { ok: true, message: `Nuskaičiuota ${total} kr. Dovana išsiųsta: draugas ją pamatys prisijungęs.` };
    }
    for (const it of items) {
      const p = byId.get(it.id)!;
      const plates: string[] = [];
      let status: 'delivered' | 'pending' = 'pending';
      if (p.type === 'vehicle' && p.model) {
        for (let n = 0; n < it.qty; n++) {
          const pl = await uniquePlate(conn);
          plates.push(pl);
          await conn.query(
            `INSERT INTO \`${T.ownedVehicles}\` (owner, plate, vehicle, type, stored) VALUES (?, ?, ?, 'car', 1)`,
            [identifier, pl, JSON.stringify({ model: joaat(p.model), plate: pl })]);
        }
        status = 'delivered';
      }
      await conn.query(
        `INSERT INTO balticrp_order_items (order_id, product_id, name, kind, qty, price, status, info) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [orderId, p.id, p.name, p.type, it.qty, unit(p.id), status, plates.length ? `Numeriai: ${plates.join(', ')}` : null]);
      await conn.query(`UPDATE balticrp_shop_products SET sold = sold + ? WHERE id = ?`, [it.qty, p.id]);
    }
    if (plan) {
      await giveVip(conn, identifier, plan.tier, Number(plan.days));
      if (Number(plan.plates) || Number(plan.tunes)) await grantPerks(conn, identifier, Number(plan.plates), Number(plan.tunes));
      await conn.query(
        `INSERT INTO balticrp_order_items (order_id, product_id, name, kind, qty, price, status, info) VALUES (?, NULL, ?, 'vip', 1, ?, 'delivered', ?)`,
        [orderId, `VIP ${plan.name}`, plan.price, Number(plan.days) ? `+${plan.days} d.` : 'Visam laikui']);
    }
    await conn.commit();
    const done = [`Nuskaičiuota ${total} kr.`];
    if (plan) done.push(`VIP „${plan.name}“ aktyvuotas ${Number(plan.days) ? `${plan.days} d.` : 'visam laikui'}. Ratas laukia VIP klube.`);
    if (items.length) done.push('Automobiliai jau garaže, kitas prekes išduos administracija.');
    return { ok: true, message: done.join(' ') };
  } catch (e) {
    await conn.rollback().catch(() => {});
    console.error('checkout klaida:', e);
    return { ok: false, message: 'Įvyko klaida. Kreditai nenuskaičiuoti.' };
  } finally {
    conn.release();
  }
}

/* ---------------- papildymo kodai ---------------- */
type CodeResult = Result & { code?: string };

async function insertPaymentCode(discordId: string, identifier: string, charName: string, credits: number, bonus: number, priceEur: number, giftTo?: string): Promise<CodeResult> {
  if (giftTo !== undefined && (!DISCORD_ID.test(giftTo) || giftTo === discordId)) {
    return { ok: false, message: giftTo === discordId ? 'Sau dovanoti negalima.' : 'Neteisingas draugo Discord ID.' };
  }
  const open = await query<{ c: string }>(`SELECT COUNT(*) c FROM balticrp_payment_codes WHERE discord_id = ? AND status = 'pending'`, [discordId]);
  if (Number(open[0].c) >= 5) return { ok: false, message: 'Turi per daug neapmokėtų kodų. Apmokėk arba palauk, kol administracija juos atmes.' };
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let i = 0; i < 10; i++) {
    const code = 'BRP-' + Array.from({ length: 6 }, () => A[randomInt(A.length)]).join('');
    try {
      await query(
        `INSERT INTO balticrp_payment_codes (code, discord_id, identifier, char_name, credits, bonus, price_eur, gift_to) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [code, discordId, identifier, charName, credits, bonus, priceEur, giftTo ?? null]);
      return { ok: true, message: 'Kodas sukurtas.', code };
    } catch (e: any) {
      if (e?.code !== 'ER_DUP_ENTRY') throw e;
    }
  }
  return { ok: false, message: 'Nepavyko sukurti kodo.' };
}

export async function createPaymentCode(discordId: string, identifier: string, charName: string, packageId: number, giftTo?: string): Promise<CodeResult> {
  await ensureSchema();
  const pk = await query<any>(`SELECT ROUND(price_eur * ${CREDITS_PER_EUR}) AS credits, 0 AS bonus, price_eur FROM balticrp_credit_packages WHERE id = ? AND enabled = 1`, [packageId]);
  if (!pk[0]) return { ok: false, message: 'Paketas nerastas.' };
  return insertPaymentCode(discordId, identifier, charName, pk[0].credits, pk[0].bonus, pk[0].price_eur, giftTo);
}

/** Savo dydžio paketas. Kiekis tikrinamas serveryje, kainą skaičiuoja tik serveris. */
export async function createCustomPaymentCode(discordId: string, identifier: string, charName: string, credits: number, giftTo?: string): Promise<CodeResult> {
  await ensureSchema();
  const error = creditsError(credits);
  if (error) return { ok: false, message: error };
  return insertPaymentCode(discordId, identifier, charName, credits, 0, creditsToEur(credits), giftTo);
}

/** Žaidėjas paspaudė „Apmokėjau“. Kreditų tai neįskaito: mokėjimą vis tiek tikrina administracija. */
export async function reportPaid(discordId: string, code: string): Promise<Result> {
  await ensureSchema();
  await query(
    `UPDATE balticrp_payment_codes SET reported_at = NOW()
      WHERE code = ? AND discord_id = ? AND status = 'pending' AND channel_id IS NOT NULL AND reported_at IS NULL`, [code, discordId]);
  const [r] = await query<any>(`SELECT reported_at FROM balticrp_payment_codes WHERE code = ? AND discord_id = ?`, [code, discordId]);
  return r?.reported_at ? { ok: true, message: 'Pranešta administracijai.' } : { ok: false, message: 'Pirma atidaryk ticketą Discord.' };
}

/** Admin: pažymi kodą apmokėtu ir įskaito kreditus. */
export async function markPaid(code: string, adminId: string): Promise<Result> {
  const conn = await pool().getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query(`SELECT discord_id, identifier, char_name, credits, bonus, status, gift_to FROM balticrp_payment_codes WHERE code = ? FOR UPDATE`, [code]);
    const r = (rows as any[])[0];
    if (!r) { await conn.rollback(); return { ok: false, message: 'Kodas nerastas.' }; }
    if (r.status !== 'pending') { await conn.rollback(); return { ok: false, message: 'Kodas jau apdorotas.' }; }
    const add = Number(r.credits) + Number(r.bonus);
    if (r.gift_to) await createGift(conn, r.discord_id, r.char_name || 'Draugas', r.gift_to, { credits: add });
    else await addCredits(conn, r.identifier, add);
    await conn.query(`UPDATE balticrp_payment_codes SET status = 'paid', paid_at = NOW(), handled_by = ? WHERE code = ?`, [adminId, code]);
    await conn.commit();
    return { ok: true, message: r.gift_to ? `Dovana (${add} kr.) išsiųsta draugui.` : `Įskaityta ${add} kr.` };
  } catch (e) {
    await conn.rollback().catch(() => {});
    console.error(e);
    return { ok: false, message: 'Klaida.' };
  } finally {
    conn.release();
  }
}

/* ---------------- full tune ---------------- */
export const TUNE_PRICE = 50;
const TUNE = { modEngine: 3, modBrakes: 2, modTransmission: 2, modSuspension: 3, modArmor: 4, modTurbo: true };

export async function fullTune(discordId: string, identifier: string, charName: string, plateNo: string): Promise<Result> {
  await ensureSchema();
  const off = await vipDiscount(identifier);
  const conn = await pool().getConnection();
  const fail = async (message: string): Promise<Result> => { await conn.rollback(); return { ok: false, message }; };
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query(`SELECT * FROM \`${T.ownedVehicles}\` WHERE plate = ? AND owner = ? LIMIT 1 FOR UPDATE`, [plateNo, identifier]);
    const car = (rows as any[])[0];
    if (!car) return await fail('Mašina nerasta.');
    if (car.pound || Number(car.stored) !== 1) return await fail('Pirma pastatyk mašiną į garažą.');
    const props = JSON.parse(car.vehicle);
    if (Object.entries(TUNE).every(([k, v]) => props[k] === v)) return await fail('Ši mašina jau turi full tune.');
    // pirma panaudojama nemokama teisė, tada mokama kreditais su VIP nuolaida
    const [free] = await conn.query(`UPDATE balticrp_vip_perks SET tunes = tunes - 1 WHERE identifier = ? AND tunes > 0`, [identifier]);
    const price = (free as any).affectedRows === 1 ? 0 : discounted(TUNE_PRICE, off);
    if (price > 0 && !(await spendCredits(conn, identifier, price))) return await fail('Nepakanka kreditų.');
    await conn.query(`UPDATE \`${T.ownedVehicles}\` SET vehicle = ? WHERE plate = ? AND owner = ?`, [JSON.stringify({ ...props, ...TUNE }), plateNo, identifier]);
    const [ord] = await conn.query(`INSERT INTO balticrp_orders (discord_id, identifier, char_name, total) VALUES (?, ?, ?, ?)`, [discordId, identifier, charName, price]);
    await conn.query(
      `INSERT INTO balticrp_order_items (order_id, product_id, name, kind, qty, price, status, info) VALUES (?, NULL, 'Full tune', 'tune', 1, ?, 'delivered', ?)`,
      [(ord as any).insertId, price, `Numeriai: ${plateNo}`]);
    await conn.commit();
    return { ok: true, message: 'Full tune uždėtas!' };
  } catch (e) {
    await conn.rollback().catch(() => {});
    console.error('tune klaida:', e);
    return { ok: false, message: 'Įvyko klaida. Kreditai nenuskaičiuoti.' };
  } finally {
    conn.release();
  }
}
