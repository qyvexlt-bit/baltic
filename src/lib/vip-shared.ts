/** VIP taisyklės, kurias naudoja ir serveris, ir naršyklė. */
export const LIFETIME = 2147483647; // didžiausia reikšmė, telpanti į INT stulpelį
export const RANK: Record<string, number> = { elite: 1, legendary: 2 };

export const discounted = (price: number, pct: number) => Math.ceil((price * (100 - pct)) / 100);
export const isLifetime = (expires: number) => expires >= LIFETIME - 86400;
export const durationText = (days: number) =>
  days === 0 ? 'Visam laikui' : days === 7 ? '1 savaitė' : days === 30 ? '1 mėnuo' : days === 90 ? '3 mėnesiai' : `${days} d.`;
export const untilText = (expires: number) =>
  isLifetime(expires) ? 'visam laikui' : `iki ${new Date(expires * 1000).toLocaleString('lt-LT', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Vilnius' })}`;
