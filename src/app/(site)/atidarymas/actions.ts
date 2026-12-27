'use server';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/session';
import { query } from '@/lib/db';

/** datetime-local reikšmę laiko Lietuvos laiku ir paverčia į unix sekundes. */
function vilniusToUnix(local: string) {
  const asUtc = Date.parse(`${local}:00Z`);
  const offset = (at: number) =>
    Date.parse(new Date(at).toLocaleString('sv-SE', { timeZone: 'Europe/Vilnius' }).replace(' ', 'T') + 'Z') - at;
  return Math.floor((asUtc - offset(asUtc - offset(asUtc))) / 1000);
}

export async function setOpening(fd: FormData) {
  await requireAdmin();
  const value = String(fd.get('when') ?? '');
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return;
  await query(`INSERT INTO balticrp_settings (k, v) VALUES ('opens_at', ?) ON DUPLICATE KEY UPDATE v = VALUES(v)`,
    [String(vilniusToUnix(value))]);
  revalidatePath('/', 'layout');
}
