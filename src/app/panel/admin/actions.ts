'use server';
import { revalidatePath } from 'next/cache';
import { cfg, staffOf, STAFF_RANK } from '@/lib/config';
import { query, pool, ensureSchema } from '@/lib/db';
import { requirePanelAdmin } from '@/lib/panel';
import { ENTITIES, type Entity, type Field } from '@/lib/entities';
import { slugify } from '@/lib/slug';
import { IMPORT_MAX, parseImport } from '@/lib/import';
import { addCredits, markPaid } from '@/lib/shop';
import { adminGiveVip, adminRemoveVip, drawGiveaway } from '@/lib/vip';
import { RANK } from '@/lib/vip-shared';
import { licensesOfDiscord, loadCharacters } from '@/lib/players';

function parseValue(f: Field, fd: FormData): string | number | null | undefined {
  const raw = fd.get(f.name);
  if (f.type === 'checkbox') return raw ? 1 : 0;
  const s = typeof raw === 'string' ? raw.trim() : '';
  if (!s) {
    if (f.required) throw new Error(`Laukas „${f.label}“ privalomas`);
    return f.type === 'number' || f.type === 'decimal' || f.type === 'ref' ? (f.def as number ?? 0) : null;
  }
  if (f.type === 'number' || f.type === 'ref') {
    const n = parseInt(s, 10);
    if (!isFinite(n)) throw new Error(`„${f.label}“ turi būti skaičius`);
    return n;
  }
  if (f.type === 'decimal') {
    const n = parseFloat(s.replace(',', '.'));
    if (!isFinite(n)) throw new Error(`„${f.label}“ turi būti skaičius`);
    return n;
  }
  if (f.type === 'select' && !f.options?.some((o) => o.value === s)) throw new Error(`Neteisinga „${f.label}“ reikšmė`);
  return f.max ? s.slice(0, f.max) : s;
}

async function saveImage(raw: FormDataEntryValue | null): Promise<string | null> {
  const s = typeof raw === 'string' ? raw.trim() : '';
  const m = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(s);
  if (!m) return /^(https?:\/\/|\/api\/img\/\d+$)/.test(s) ? s.slice(0, 500) : null;
  const data = Buffer.from(m[2], 'base64');
  if (data.length > 900_000) throw new Error('Nuotrauka per didelė');
  await ensureSchema();
  const [r] = await pool().query(`INSERT INTO balticrp_images (mime, data) VALUES (?, ?)`, [m[1], data]);
  return `/api/img/${(r as { insertId: number }).insertId}`;
}

export async function uploadImage(dataUrl: string): Promise<string | null> {
  await requirePanelAdmin();
  return saveImage(dataUrl);
}

function parseGallery(raw: FormDataEntryValue | null): string | null {
  let list: unknown = [];
  try { list = JSON.parse(String(raw || '[]')); } catch {}
  const ok = Array.isArray(list) ? list.filter((u) => typeof u === 'string' && /^\/api\/img\/\d+$/.test(u)).slice(0, 10) : [];
  return ok.length ? JSON.stringify(ok) : null;
}

export type FormState = { ok: boolean; message: string; at: number } | null;

const done = (ok: boolean, message: string): FormState => ({ ok, message, at: Date.now() });

class UserError extends Error {}

async function writeEntity(ent: Entity, formData: FormData): Promise<string> {
  const id = parseInt(String(formData.get('id') || ''), 10);
  const cols: string[] = [];
  const vals: unknown[] = [];
  for (const f of ent.fields) {
    const v = f.type === 'image' ? await saveImage(formData.get(f.name))
      : f.type === 'gallery' ? parseGallery(formData.get(f.name))
      : parseValue(f, formData);
    if (f.type === 'url' && v && !/^https:\/\//i.test(String(v))) throw new UserError(`„${f.label}“ turi prasidėti https://`);
    cols.push(f.name);
    vals.push(v === undefined ? null : v);
  }
  const val = (name: string) => vals[cols.indexOf(name)];
  let note = '';
  if (ent.key === 'categories') {
    const name = String(val('name'));
    const same = await query(`SELECT id FROM balticrp_shop_categories WHERE name = ? AND id <> ? LIMIT 1`, [name, id || 0]);
    if (same.length) throw new UserError(`Kategorija „${name}“ jau yra. Redaguok ją sąraše arba parink kitą pavadinimą.`);
    const base = slugify(String(val('slug') || name));
    const taken = new Set((await query<{ slug: string }>(`SELECT slug FROM balticrp_shop_categories WHERE id <> ?`, [id || 0])).map((r) => r.slug.toLowerCase()));
    let slug = base;
    for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
    if (slug !== base) note = ` Nuoroda „${base}“ užimta, panaudota „${slug}“.`;
    vals[cols.indexOf('slug')] = slug;
  }
  if (ent.key === 'products') {
    if (Number(val('price')) < 0) throw new UserError('Kaina negali būti neigiama.');
    if (val('type') === 'vehicle' && !val('model')) throw new UserError('Automobiliui būtinas modelio spawn pavadinimas.');
  }
  if (ent.key === 'vip' && (Number(val('price')) < 0 || Number(val('days')) < 0)) throw new UserError('Kaina ir dienos negali būti neigiamos.');
  if (ent.key === 'wheel' && (Number(val('weight')) < 0 || Number(val('amount')) < 0)) throw new UserError('Svoris ir kiekis negali būti neigiami.');
  const gi = cols.indexOf('images');
  const mi = cols.indexOf('image_url');
  if (gi >= 0 && !vals[mi] && vals[gi]) vals[mi] = JSON.parse(String(vals[gi]))[0];
  if (id) {
    await query(`UPDATE \`${ent.table}\` SET ${cols.map((c) => `\`${c}\` = ?`).join(', ')} WHERE id = ?`, [...vals, id]);
    return 'Išsaugota.' + note;
  }
  await query(`INSERT INTO \`${ent.table}\` (${cols.map((c) => `\`${c}\``).join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`, vals);
  return 'Pridėta.' + note;
}

/** Klaidos grąžinamos į formą, o ne nulaužia puslapį. */
export async function saveEntity(_: FormState, formData: FormData): Promise<FormState> {
  await requirePanelAdmin();
  const ent = ENTITIES[String(formData.get('entity'))];
  if (!ent) return done(false, 'Nežinomas įrašo tipas.');
  try {
    const message = await writeEntity(ent, formData);
    revalidatePath('/panel', 'layout');
    return done(true, message);
  } catch (e: any) {
    if (e?.code === 'ER_DUP_ENTRY') return done(false, 'Toks įrašas jau yra.');
    if (e?.code) console.error('saveEntity klaida:', e);
    // parseValue / saveImage klaidos yra lietuviškos ir skirtos vartotojui; DB klaidos turi „code“
    return done(false, !e?.code && e?.message ? e.message : 'Nepavyko išsaugoti. Pabandyk dar kartą.');
  }
}

export async function deleteEntity(_: FormState, formData: FormData): Promise<FormState> {
  await requirePanelAdmin();
  const ent = ENTITIES[String(formData.get('entity'))];
  const id = parseInt(String(formData.get('id') || ''), 10);
  if (!ent || !id) return done(false, 'Įrašas nerastas.');
  if (ent.key === 'categories') {
    const r = await query<{ c: string }>(`SELECT COUNT(*) c FROM balticrp_shop_products WHERE category_id = ?`, [id]);
    if (Number(r[0].c)) return done(false, `Kategorijoje yra ${r[0].c} prek. Pirma jas perkelk arba ištrink.`);
  }
  await query(`DELETE FROM \`${ent.table}\` WHERE id = ?`, [id]);
  revalidatePath('/panel', 'layout');
  return done(true, 'Ištrinta.');
}

/** Kelių prekių pridėjimas iš įklijuoto sąrašo. */
export async function importProducts(_: FormState, formData: FormData): Promise<FormState> {
  await requirePanelAdmin();
  const categoryId = parseInt(String(formData.get('category_id') || ''), 10) || 0;
  const type = formData.get('type') === 'vehicle' ? 'vehicle' : 'manual';
  const cat = await query(`SELECT id FROM balticrp_shop_categories WHERE id = ?`, [categoryId]);
  if (!cat.length) return done(false, 'Pasirink kategoriją.');
  const rows = parseImport(String(formData.get('list') || ''), type);
  if (!rows.length) return done(false, 'Sąrašas tuščias.');
  if (rows.length > IMPORT_MAX) return done(false, `Daugiausiai ${IMPORT_MAX} prekių vienu kartu.`);
  const bad = rows.filter((r) => r.error);
  if (bad.length) return done(false, `Pataisyk klaidas: ${bad.slice(0, 5).map((r) => `${r.line} eil. – ${r.error}`).join('; ')}`);

  // jau esančios prekės praleidžiamos: automobiliai pagal modelį, kitos pagal pavadinimą kategorijoje
  const old = await query<{ name: string; model: string | null; type: string; category_id: number }>(
    `SELECT name, model, type, category_id FROM balticrp_shop_products`);
  const have = new Set(old.map((p) => (type === 'vehicle'
    ? (p.type === 'vehicle' ? p.model?.toLowerCase() : '')
    : (Number(p.category_id) === categoryId ? p.name.toLowerCase() : ''))));
  const fresh = rows.filter((r) => !have.has((type === 'vehicle' ? r.model! : r.name).toLowerCase()));
  if (fresh.length) {
    await query(`INSERT INTO balticrp_shop_products (category_id, name, price, type, model, image_url) VALUES ?`,
      [fresh.map((r) => [categoryId, r.name, r.price, type, r.model, r.image])]);
    revalidatePath('/panel', 'layout');
  }
  const skipped = rows.length - fresh.length;
  return done(true, `Pridėta prekių: ${fresh.length}.${skipped ? ` Praleista (jau yra): ${skipped}.` : ''}`);
}

export async function approvePayment(code: string) {
  const me = await requirePanelAdmin();
  const r = await markPaid(String(code), me.user.discordId);
  revalidatePath('/panel', 'layout');
  return r;
}

export async function cancelPayment(code: string) {
  const me = await requirePanelAdmin();
  const [res] = await pool().query(`UPDATE balticrp_payment_codes SET status = 'cancelled', handled_by = ? WHERE code = ? AND status = 'pending'`,
    [me.user.discordId, String(code)]);
  revalidatePath('/panel', 'layout');
  return (res as { affectedRows: number }).affectedRows ? { ok: true, message: 'Kodas atmestas.' } : { ok: false, message: 'Kodas jau apdorotas.' };
}

export async function deliverItem(id: number) {
  await requirePanelAdmin();
  await query(`UPDATE balticrp_order_items SET status = 'delivered' WHERE id = ?`, [Number(id) || 0]);
  revalidatePath('/panel', 'layout');
  return { ok: true, message: 'Pažymėta kaip išduota.' };
}

export async function adjustCredits(formData: FormData) {
  await requirePanelAdmin();
  const identifier = String(formData.get('identifier') || '');
  const amount = parseInt(String(formData.get('amount') || ''), 10);
  if (!identifier || !amount || Math.abs(amount) > 10_000_000) return;
  const conn = await pool().getConnection();
  try {
    await conn.beginTransaction();
    if (amount < 0) {
      const [r] = await conn.query(`UPDATE \`${cfg.t.credits}\` SET credits = GREATEST(credits + ?, 0) WHERE identifier = ?`, [amount, identifier]);
      void r;
    } else {
      await addCredits(conn, identifier, amount);
    }
    await conn.commit();
  } catch (e) {
    await conn.rollback().catch(() => {});
    console.error(e);
  } finally {
    conn.release();
  }
  revalidatePath('/panel', 'layout');
}

export async function setRole(formData: FormData) {
  const me = await requirePanelAdmin();
  const id = String(formData.get('discord_id') || '').trim();
  const role = formData.get('role') === 'admin' ? 'admin' : 'user';
  if (!/^\d{5,25}$/.test(id)) return;
  // admin teises tvarko tik savininkas ir dev; dev ir savininko pakeisti negalima
  if (STAFF_RANK[me.user.staff] < STAFF_RANK.owner) return;
  if (STAFF_RANK[staffOf(id, 'user')] > 0) return;
  await query(`UPDATE \`${cfg.t.webUsers}\` SET role = ? WHERE discord_id = ?`, [role, id]);
  revalidatePath('/panel', 'layout');
}

export async function addAdmin(formData: FormData) {
  const me = await requirePanelAdmin();
  if (STAFF_RANK[me.user.staff] < STAFF_RANK.owner) return;
  const id = String(formData.get('discord_id') || '').trim();
  if (!/^\d{5,25}$/.test(id)) return;
  await query(`INSERT INTO \`${cfg.t.webUsers}\` (discord_id, role) VALUES (?, 'admin') ON DUPLICATE KEY UPDATE role = 'admin'`, [id]);
  revalidatePath('/panel', 'layout');
}

const int = (fd: FormData, k: string, max: number) => Math.min(Math.max(parseInt(String(fd.get(k) || ''), 10) || 0, 0), max);
const str = (fd: FormData, k: string, max: number) => String(fd.get(k) || '').trim().slice(0, max);

export async function giveVipAction(_: FormState, fd: FormData): Promise<FormState> {
  await requirePanelAdmin();
  let identifier = str(fd, 'target', 80);
  const tier = str(fd, 'tier', 20);
  if (!RANK[tier]) return done(false, 'Pasirink VIP lygį.');
  if (/^\d{15,22}$/.test(identifier)) {
    const chars = await loadCharacters(await licensesOfDiscord(identifier));
    if (chars.length !== 1) return done(false, chars.length ? 'Šis žaidėjas turi kelis personažus. Pasirink personažą iš sąrašo.' : 'Su šiuo Discord ID personažų nerasta.');
    identifier = chars[0].identifier;
  }
  const found = await query<{ firstname: string; lastname: string }>(`SELECT firstname, lastname FROM \`${cfg.t.users}\` WHERE identifier = ?`, [identifier]);
  if (!found.length) return done(false, 'Personažas nerastas.');
  const days = int(fd, 'days', 3650);
  await adminGiveVip(identifier, tier, days, int(fd, 'plates', 20), int(fd, 'tunes', 20));
  revalidatePath('/panel', 'layout');
  return done(true, `VIP suteiktas: ${found[0].firstname} ${found[0].lastname} (${days ? `${days} d.` : 'visam laikui'}).`);
}

export async function removeVipAction(identifier: string) {
  await requirePanelAdmin();
  await adminRemoveVip(String(identifier));
  revalidatePath('/panel', 'layout');
  return { ok: true, message: 'VIP nuimtas.' };
}

export async function saveTierAction(_: FormState, fd: FormData): Promise<FormState> {
  await requirePanelAdmin();
  const color = str(fd, 'color', 12);
  const role = str(fd, 'role_id', 32);
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) return done(false, 'Spalva turi būti pvz. #3b82f6.');
  if (role && !/^\d{15,22}$/.test(role)) return done(false, 'Neteisingas rolės ID.');
  await query(`UPDATE balticrp_vip_tiers SET name = ?, color = ?, discount = ?, spins = ?, role_id = ? WHERE tier = ?`,
    [str(fd, 'name', 40) || 'VIP', color, int(fd, 'discount', 90), int(fd, 'spins', 20), role || null, str(fd, 'tier', 20)]);
  revalidatePath('/panel', 'layout');
  return done(true, 'Išsaugota.');
}

export async function createGiveawayAction(_: FormState, fd: FormData): Promise<FormState> {
  await requirePanelAdmin();
  const title = str(fd, 'title', 100), prize = str(fd, 'prize', 200), hours = int(fd, 'hours', 24 * 90);
  if (!title || !prize || !hours) return done(false, 'Užpildyk pavadinimą, prizą ir trukmę.');
  await query(`INSERT INTO balticrp_vip_giveaways (title, prize, min_tier, ends_at) VALUES (?, ?, ?, NOW() + INTERVAL ? HOUR)`,
    [title, prize, str(fd, 'min_tier', 20) === 'legendary' ? 'legendary' : 'elite', hours]);
  revalidatePath('/panel', 'layout');
  return done(true, 'Giveaway paskelbtas.');
}

export async function drawGiveawayAction(id: number) {
  await requirePanelAdmin();
  const r = await drawGiveaway(Number(id));
  revalidatePath('/panel', 'layout');
  return r;
}

export async function deleteGiveawayAction(id: number) {
  await requirePanelAdmin();
  await query(`DELETE FROM balticrp_vip_entries WHERE giveaway_id = ?`, [Number(id)]);
  await query(`DELETE FROM balticrp_vip_giveaways WHERE id = ?`, [Number(id)]);
  revalidatePath('/panel', 'layout');
  return { ok: true, message: 'Ištrinta.' };
}
