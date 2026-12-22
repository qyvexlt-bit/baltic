import { cfg } from './config';

/** Žaidėjų skaičius serveryje (neprivaloma, reikia FIVEM_SERVER). */
export async function getOnline(): Promise<{ players: number; max: number } | null> {
  if (!cfg.fivemServer) return null;
  const base = `http://${cfg.fivemServer.replace(/^https?:\/\//, '')}`;
  try {
    const [p, i] = await Promise.all([
      fetch(`${base}/players.json`, { next: { revalidate: 20 }, signal: AbortSignal.timeout(2500) }).then((r) => r.json()),
      fetch(`${base}/info.json`, { next: { revalidate: 300 }, signal: AbortSignal.timeout(2500) }).then((r) => r.json()),
    ]);
    return { players: Array.isArray(p) ? p.length : 0, max: Number(i?.vars?.sv_maxClients) || 0 };
  } catch {
    return null;
  }
}
