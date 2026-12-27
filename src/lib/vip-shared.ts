/** VIP taisyklės, kurias naudoja ir serveris, ir naršyklė. */
export const LIFETIME = 2147483647; // didžiausia reikšmė, telpanti į INT stulpelį
export const RANK: Record<string, number> = { elite: 1, legendary: 2 };
/** Inventoriaus talpa žaidime (kg). Tie patys skaičiai yra fivem/balticrp_vipweight/server.lua. */
export const INVENTORY_KG: Record<string, number> = { elite: 35, legendary: 40 };

/** Discord vartotojo ID. */
export const DISCORD_ID = /^\d{17,20}$/;

export const discounted = (price: number, pct: number) => Math.ceil((price * (100 - pct)) / 100);
export const isLifetime = (expires: number) => expires >= LIFETIME - 86400;
export const durationText = (days: number) =>
  days === 0 ? 'Visam laikui' : days === 7 ? '1 savaitė' : days === 30 ? '1 mėnuo' : days === 90 ? '3 mėnesiai' : `${days} d.`;
export const untilText = (expires: number) =>
  isLifetime(expires) ? 'visam laikui' : `iki ${new Date(expires * 1000).toLocaleString('lt-LT', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Vilnius' })}`;

export type Vip = { tier: string; expires: number } | null | undefined;
/** Ar šį planą galima pirkti sau: turint „visam laikui“ – tik aukštesnį lygį visam laikui. */
export const canBuy = (cur: Vip, tier: string, days: number) =>
  !cur || !isLifetime(cur.expires) || ((RANK[tier] ?? 0) > (RANK[cur.tier] ?? 0) && days === 0);
/** Kas bus nupirkus (ta pati logika kaip giveVip). */
export function afterBuy(cur: Vip, tier: string, days: number, now: number) {
  const same = !!cur && cur.tier === tier && cur.expires > now;
  if (days === 0) return { same, total: 'Visam laikui', until: 'visam laikui' };
  const expires = Math.min((same ? cur!.expires : now) + days * 86400, LIFETIME);
  return { same, total: `${Math.ceil((expires - now) / 86400)} d.`, until: untilText(expires) };
}
