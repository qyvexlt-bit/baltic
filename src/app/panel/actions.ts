'use server';
import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { joinGiveaway, resetSpins, spinWheel, useVanityPlate } from '@/lib/vip';
import { CHAR_COOKIE, getPanel } from '@/lib/panel';
import { checkout, createCustomPaymentCode, createPaymentCode, fullTune, reportPaid } from '@/lib/shop';

export async function setCharacter(formData: FormData) {
  const p = await getPanel();
  const id = String(formData.get('identifier') || '');
  if (p.characters.some((c) => c.identifier === id)) {
    cookies().set(CHAR_COOKIE, id, { httpOnly: true, sameSite: 'none', secure: true, partitioned: true, path: '/', maxAge: 60 * 60 * 24 * 365 });
  }
  revalidatePath('/panel', 'layout');
}

export async function doCheckout(items: { id: number; qty: number }[], vipId?: number) {
  const p = await getPanel();
  if (!p.active) return { ok: false as const, message: 'Nėra aktyvaus personažo.' };
  const r = await checkout(p.user.discordId, p.active.identifier, `${p.active.firstname} ${p.active.lastname}`, items, vipId);
  revalidatePath('/panel', 'layout');
  return r;
}

export async function doCreateCode(packageId: number) {
  const p = await getPanel();
  if (!p.active) return { ok: false as const, message: 'Nėra aktyvaus personažo.' };
  const r = await createPaymentCode(p.user.discordId, p.active.identifier, `${p.active.firstname} ${p.active.lastname}`, packageId);
  revalidatePath('/panel/topup');
  return r;
}

export async function doCreateCustomCode(credits: number) {
  const p = await getPanel();
  if (!p.active) return { ok: false as const, message: 'Nėra aktyvaus personažo.' };
  const r = await createCustomPaymentCode(p.user.discordId, p.active.identifier, `${p.active.firstname} ${p.active.lastname}`, Number(credits));
  revalidatePath('/panel/topup');
  return r;
}

export async function doFullTune(plate: string) {
  const p = await getPanel();
  if (!p.active) return { ok: false as const, message: 'Nėra aktyvaus personažo.' };
  const r = await fullTune(p.user.discordId, p.active.identifier, `${p.active.firstname} ${p.active.lastname}`, String(plate));
  revalidatePath('/panel', 'layout');
  return r;
}

export async function doReportPaid(code: string) {
  const p = await getPanel();
  const r = await reportPaid(p.user.discordId, String(code));
  revalidatePath('/panel/topup/pay');
  return r;
}

const me = async () => {
  const p = await getPanel();
  return p.active ? { id: p.user.discordId, identifier: p.active.identifier, name: `${p.active.firstname} ${p.active.lastname}` } : null;
};
const NO_CHAR = { ok: false as const, message: 'Nėra aktyvaus personažo.' };

export async function doSpin() {
  const u = await me();
  if (!u) return NO_CHAR;
  // puslapio čia neperkraunam: tai padaro naršyklė, kai ratas sustoja
  return spinWheel(u.id, u.identifier, u.name);
}

export async function doVanityPlate(old: string, next: string) {
  const u = await me();
  if (!u) return NO_CHAR;
  const r = await useVanityPlate(u.id, u.identifier, u.name, String(old), String(next));
  revalidatePath('/panel', 'layout');
  return r;
}

export async function doJoinGiveaway(id: number) {
  const u = await me();
  if (!u) return NO_CHAR;
  const r = await joinGiveaway(u.id, u.identifier, u.name, Number(id));
  revalidatePath('/panel/vip/club');
  return r;
}

export async function doResetSpins() {
  const p = await getPanel();
  if (p.user.staff !== 'dev' || !p.active) return;
  await resetSpins(p.active.identifier);
  revalidatePath('/panel/vip/club');
}
