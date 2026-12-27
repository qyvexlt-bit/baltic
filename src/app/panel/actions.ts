'use server';
import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { joinGiveaway, spinWheel, useVanityPlate } from '@/lib/vip';
import { CHAR_COOKIE, getPanel } from '@/lib/panel';
import { claimGift, friendName } from '@/lib/gifts';
import { checkout, createCustomPaymentCode, createPaymentCode, fullTune, reportPaid } from '@/lib/shop';

export async function setCharacter(formData: FormData) {
  const p = await getPanel();
  const id = String(formData.get('identifier') || '');
  if (p.characters.some((c) => c.identifier === id)) {
    cookies().set(CHAR_COOKIE, id, { httpOnly: true, sameSite: 'none', secure: true, partitioned: true, path: '/', maxAge: 60 * 60 * 24 * 365 });
  }
  revalidatePath('/panel', 'layout');
}

export async function doCheckout(items: { id: number; qty: number }[], vipId?: number, giftTo?: string) {
  const p = await getPanel();
  if (!p.active) return { ok: false as const, message: 'Nėra aktyvaus personažo.' };
  const r = await checkout(p.user.discordId, p.active.identifier, `${p.active.firstname} ${p.active.lastname}`, items, vipId, giftTo === undefined ? undefined : String(giftTo));
  revalidatePath('/panel', 'layout');
  return r;
}

export async function doCreateCode(packageId: number, giftTo?: string) {
  const p = await getPanel();
  if (!p.active) return { ok: false as const, message: 'Nėra aktyvaus personažo.' };
  const r = await createPaymentCode(p.user.discordId, p.active.identifier, `${p.active.firstname} ${p.active.lastname}`, packageId, giftTo === undefined ? undefined : String(giftTo));
  revalidatePath('/panel/topup');
  return r;
}

export async function doCreateCustomCode(credits: number, giftTo?: string) {
  const p = await getPanel();
  if (!p.active) return { ok: false as const, message: 'Nėra aktyvaus personažo.' };
  const r = await createCustomPaymentCode(p.user.discordId, p.active.identifier, `${p.active.firstname} ${p.active.lastname}`, Number(credits), giftTo === undefined ? undefined : String(giftTo));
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

export async function doFriendName(id: string) {
  await getPanel();
  return friendName(String(id));
}

/** Puslapio čia neperkraunam, kad nedingtų dovanos animacija: tai padaroma ją uždarius. */
export async function doClaimGift(id: number, identifier: string) {
  const p = await getPanel();
  const c = p.characters.find((x) => x.identifier === String(identifier));
  if (!c) return { ok: false as const, message: 'Personažas nerastas.' };
  return claimGift(p.user.discordId, c.identifier, `${c.firstname} ${c.lastname}`, Number(id));
}
