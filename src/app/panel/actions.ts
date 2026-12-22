'use server';
import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { CHAR_COOKIE, getPanel } from '@/lib/panel';
import { buyVip, checkout, createCustomPaymentCode, createPaymentCode, fullTune } from '@/lib/shop';

export async function setCharacter(formData: FormData) {
  const p = await getPanel();
  const id = String(formData.get('identifier') || '');
  if (p.characters.some((c) => c.identifier === id)) {
    cookies().set(CHAR_COOKIE, id, { httpOnly: true, sameSite: 'none', secure: true, partitioned: true, path: '/', maxAge: 60 * 60 * 24 * 365 });
  }
  revalidatePath('/panel', 'layout');
}

export async function doCheckout(items: { id: number; qty: number }[]) {
  const p = await getPanel();
  if (!p.active) return { ok: false as const, message: 'Nėra aktyvaus personažo.' };
  const r = await checkout(p.user.discordId, p.active.identifier, `${p.active.firstname} ${p.active.lastname}`, items);
  revalidatePath('/panel', 'layout');
  return r;
}

export async function doBuyVip(planId: number) {
  const p = await getPanel();
  if (!p.active) return { ok: false as const, message: 'Nėra aktyvaus personažo.' };
  const r = await buyVip(p.user.discordId, p.active.identifier, `${p.active.firstname} ${p.active.lastname}`, planId);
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
