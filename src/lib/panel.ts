import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { requireUser } from './session';
import { licensesOfDiscord, loadCharacters } from './players';
import { getCredits, getVip } from './shop';

export const CHAR_COOKIE = 'brp_char';

/** Visa, ko reikia panelės puslapiui: vartotojas, jo personažai, aktyvus personažas, kreditai, VIP. */
export const getPanel = cache(async () => {
  const user = await requireUser();
  const licenses = await licensesOfDiscord(user.discordId);
  if (!licenses.length) redirect('/link');
  const characters = await loadCharacters(licenses);
  const want = cookies().get(CHAR_COOKIE)?.value;
  const active = characters.find((c) => c.identifier === want) ?? characters[0] ?? null;
  const [credits, vip] = active ? await Promise.all([getCredits(active.identifier), getVip(active.identifier)]) : [0, null];
  return { user, licenses, characters, active, credits, vip };
});

export async function requirePanelAdmin() {
  const p = await getPanel();
  if (p.user.role !== 'admin') redirect('/panel');
  return p;
}
