'use server';
import { revalidatePath } from 'next/cache';
import { ensureSchema, pool } from '@/lib/db';
import { requireAdmin } from '@/lib/session';
import { prizeError, type WheelRow } from '@/lib/wheel-rules';

/** Visas ratas išsaugomas vienu kartu: arba viskas, arba nieko. */
export async function saveWheel(rows: WheelRow[], removed: number[]): Promise<{ ok: boolean; message: string }> {
  await requireAdmin();
  if (!Array.isArray(rows) || !Array.isArray(removed) || rows.length > 200) return { ok: false, message: 'Neteisingi duomenys.' };
  const clean: WheelRow[] = rows.map((r) => ({
    id: Number(r.id) || 0, label: String(r.label ?? '').trim(), kind: r.kind, amount: Number(r.amount), weight: Number(r.weight), tier: r.tier, enabled: !!r.enabled,
  }));
  const error = clean.map(prizeError).find(Boolean);
  if (error) return { ok: false, message: error };
  for (const tier of ['elite', 'legendary']) {
    if (!clean.some((r) => r.enabled && (r.tier === 'all' || tier === 'legendary'))) return { ok: false, message: 'Kiekvienam lygiui reikia bent vieno įjungto prizo.' };
  }
  await ensureSchema();
  const conn = await pool().getConnection();
  try {
    await conn.beginTransaction();
    const gone = removed.map(Number).filter((n) => Number.isInteger(n) && n > 0);
    if (gone.length) await conn.query(`DELETE FROM balticrp_wheel_prizes WHERE id IN (?)`, [gone]);
    for (const [i, r] of clean.entries()) {
      const v = [r.label, r.kind, r.amount, r.weight, r.tier, i + 1, r.enabled ? 1 : 0];
      if (r.id > 0) await conn.query(`UPDATE balticrp_wheel_prizes SET label = ?, kind = ?, amount = ?, weight = ?, tier = ?, sort = ?, enabled = ? WHERE id = ?`, [...v, r.id]);
      else await conn.query(`INSERT INTO balticrp_wheel_prizes (label, kind, amount, weight, tier, sort, enabled) VALUES (?)`, [v]);
    }
    await conn.commit();
  } catch (e) {
    await conn.rollback().catch(() => {});
    console.error('rato išsaugojimo klaida:', e);
    return { ok: false, message: 'Nepavyko išsaugoti. Niekas nepakeista.' };
  } finally {
    conn.release();
  }
  revalidatePath('/panel', 'layout');
  return { ok: true, message: 'Ratas išsaugotas.' };
}
