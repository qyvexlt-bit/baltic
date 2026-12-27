import { cache } from 'react';
import { cookies } from 'next/headers';
import { requireAdmin, requireUser } from './session';
import { licensesOfDiscord, loadCharacters } from './players';
import { getCredits, getVip } from './shop';
import { listTiers } from './vip';

export const CHAR_COOKIE = 'brp_char';

/** Visa, ko reikia panelės puslapiui: vartotojas, jo personažai, aktyvus personažas, kreditai, VIP. */
export const getPanel = cache(async () => {
  const user = await requireUser();
  // Jei FiveM paskyra nerasta ar DB nepasiekiama, neperkeliam niekur: panelė parodo „Duomenys neužsikrovė“
  let licenses: string[] = [];
  let characters: Awaited<ReturnType<typeof loadCharacters>> = [];
  try {
    licenses = await licensesOfDiscord(user.discordId);
    characters = await loadCharacters(licenses);
  } catch (e) {
    console.error('Nepavyko užkrauti personažų:', e);
  }
  const want = cookies().get(CHAR_COOKIE)?.value;
  const active = characters.find((c) => c.identifier === want) ?? characters[0] ?? null;
  const [credits, vip] = active ? await Promise.all([getCredits(active.identifier), getVip(active.identifier)]) : [0, null];
  const tier = vip ? (await listTiers()).find((t) => t.tier === vip.tier) ?? null : null;
  return { user, licenses, characters, active, credits, vip, tier };
});

/** Adminui FiveM paskyra nebūtina. */
export async function requirePanelAdmin() {
  const user = await requireAdmin();
  return { user };
}
