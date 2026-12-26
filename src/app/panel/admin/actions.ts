'use server';
import { revalidatePath } from 'next/cache';
import { cfg, OWNER_IDS } from '@/lib/config';
import { query, pool, ensureSchema } from '@/lib/db';
import { requirePanelAdmin } from '@/lib/panel';
import { ENTITIES, type Entity, type Field } from '@/lib/entities';
import { slugify } from '@/lib/slug';
import { IMPORT_MAX, parseImport } from '@/lib/import';
import { addCredits, markPaid } from '@/lib/shop';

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

export async function approvePayment(formData: FormData) {
  const me = await requirePanelAdmin();
  await markPaid(String(formData.get('code') || ''), me.user.discordId);
  revalidatePath('/panel', 'layout');
}

export async function cancelPayment(formData: FormData) {
  const me = await requirePanelAdmin();
  await query(`UPDATE balticrp_payment_codes SET status = 'cancelled', handled_by = ? WHERE code = ? AND status = 'pending'`,
    [me.user.discordId, String(formData.get('code') || '')]);
  revalidatePath('/panel', 'layout');
}

export async function deliverItem(formData: FormData) {
  await requirePanelAdmin();
  await query(`UPDATE balticrp_order_items SET status = 'delivered' WHERE id = ?`, [parseInt(String(formData.get('id')), 10) || 0]);
  revalidatePath('/panel', 'layout');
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
  if (role === 'user' && OWNER_IDS.includes(id)) return;
  if (role === 'user' && id === me.user.discordId) {
    const c = await query<{ c: string }>(`SELECT COUNT(*) c FROM \`${cfg.t.webUsers}\` WHERE role = 'admin'`);
    if (Number(c[0].c) <= 1) return;
  }
  await query(`UPDATE \`${cfg.t.webUsers}\` SET role = ? WHERE discord_id = ?`, [role, id]);
  revalidatePath('/panel', 'layout');
}

export async function addAdmin(formData: FormData) {
  await requirePanelAdmin();
  const id = String(formData.get('discord_id') || '').trim();
  if (!/^\d{5,25}$/.test(id)) return;
  await query(`INSERT INTO \`${cfg.t.webUsers}\` (discord_id, role) VALUES (?, 'admin') ON DUPLICATE KEY UPDATE role = 'admin'`, [id]);
  revalidatePath('/panel', 'layout');
}
