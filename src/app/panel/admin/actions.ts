'use server';
import { revalidatePath } from 'next/cache';
import { cfg } from '@/lib/config';
import { query, pool, ensureSchema } from '@/lib/db';
import { requirePanelAdmin } from '@/lib/panel';
import { ENTITIES, type Field } from '@/lib/entities';
import { addCredits, markPaid } from '@/lib/shop';
import { joaat } from '@/lib/vehicles';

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

export async function saveEntity(formData: FormData) {
  await requirePanelAdmin();
  const ent = ENTITIES[String(formData.get('entity'))];
  if (!ent) return;
  const id = parseInt(String(formData.get('id') || ''), 10);
  const cols: string[] = [];
  const vals: unknown[] = [];
  for (const f of ent.fields) {
    const v = f.type === 'image' ? await saveImage(formData.get(f.name))
      : f.type === 'gallery' ? parseGallery(formData.get(f.name))
      : parseValue(f, formData);
    if (f.type === 'url' && v && !/^https:\/\//i.test(String(v))) throw new Error(`„${f.label}“ turi prasidėti https://`);
    cols.push(f.name);
    vals.push(v === undefined ? null : v);
  }
  if (ent.key === 'categories') {
    const i = cols.indexOf('slug');
    vals[i] = String(vals[i]).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'kategorija';
  }
  const gi = cols.indexOf('images');
  const mi = cols.indexOf('image_url');
  if (gi >= 0 && !vals[mi] && vals[gi]) vals[mi] = JSON.parse(String(vals[gi]))[0];
  if (id) {
    await query(`UPDATE \`${ent.table}\` SET ${cols.map((c) => `\`${c}\` = ?`).join(', ')} WHERE id = ?`, [...vals, id]);
  } else {
    await query(`INSERT INTO \`${ent.table}\` (${cols.map((c) => `\`${c}\``).join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`, vals);
  }
  revalidatePath('/panel', 'layout');
}

export async function deleteEntity(formData: FormData) {
  await requirePanelAdmin();
  const ent = ENTITIES[String(formData.get('entity'))];
  const id = parseInt(String(formData.get('id') || ''), 10);
  if (!ent || !id) return;
  await query(`DELETE FROM \`${ent.table}\` WHERE id = ?`, [id]);
  revalidatePath('/panel', 'layout');
}

/** Sukuria vieną produktą kiekvienam F5 parduotuvės (newday_f5_shop) automobiliui. */
export async function importF5Shop() {
  await requirePanelAdmin();
  let cat = (await query<{ id: number }>(`SELECT id FROM balticrp_shop_categories WHERE slug = 'transportas'`))[0];
  if (!cat) {
    await query(`INSERT INTO balticrp_shop_categories (slug, name, description, icon, sort) VALUES ('transportas', 'Transporto priemonės', 'Automobiliai ir motociklai', 'import', 1)`);
    cat = (await query<{ id: number }>(`SELECT id FROM balticrp_shop_categories WHERE slug = 'transportas'`))[0];
  }
  const rows = await query<{ model: string; label: string; price: number }>(`SELECT model, label, price FROM newday_f5_shop`).catch(() => []);
  const have = new Set((await query<{ model: string }>(`SELECT model FROM balticrp_shop_products WHERE type = 'vehicle'`)).map((r) => r.model?.toLowerCase()));
  for (const r of rows) {
    if (have.has(r.model.toLowerCase())) continue;
    await query(`INSERT INTO balticrp_shop_products (category_id, name, price, type, model) VALUES (?, ?, ?, 'vehicle', ?)`, [cat.id, r.label, r.price, r.model]);
  }
  revalidatePath('/panel', 'layout');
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

void joaat;
