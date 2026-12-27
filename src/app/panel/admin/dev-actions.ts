'use server';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/session';
import { resetSpins } from '@/lib/vip';

/** Tik dev: grąžina pasirinkto personažo šiandienos sukimus. Teisė tikrinama serveryje. */
export async function doResetSpins(formData: FormData) {
  const user = await requireAdmin();
  const identifier = String(formData.get('identifier') || '');
  if (user.staff !== 'dev' || !identifier) return;
  await resetSpins(identifier);
  revalidatePath('/panel', 'layout');
}
