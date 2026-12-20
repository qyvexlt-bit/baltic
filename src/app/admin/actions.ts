'use server';
import { revalidatePath } from 'next/cache';
import { cfg } from '@/lib/config';
import { query } from '@/lib/db';
import { requireAdmin } from '@/lib/session';

async function adminCount() {
  const r = await query<{ c: string }>(`SELECT COUNT(*) c FROM \`${cfg.t.webUsers}\` WHERE role = 'admin'`);
  return Number(r[0].c);
}

export async function setRole(formData: FormData) {
  const me = await requireAdmin();
  const id = String(formData.get('discord_id') || '').trim();
  const role = formData.get('role') === 'admin' ? 'admin' : 'user';
  if (!/^\d{5,25}$/.test(id)) return;
  if (role === 'user' && id === me.discordId && (await adminCount()) <= 1) return; // paskutinio admino nenuimam
  await query(`UPDATE \`${cfg.t.webUsers}\` SET role = ? WHERE discord_id = ?`, [role, id]);
  revalidatePath('/admin');
}

/** Įrašo Discord ID iš anksto: kai tas žmogus prisijungs, jau bus adminas. */
export async function addAdmin(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get('discord_id') || '').trim();
  if (!/^\d{5,25}$/.test(id)) return;
  await query(
    `INSERT INTO \`${cfg.t.webUsers}\` (discord_id, role) VALUES (?, 'admin')
     ON DUPLICATE KEY UPDATE role = 'admin'`,
    [id]
  );
  revalidatePath('/admin');
}
