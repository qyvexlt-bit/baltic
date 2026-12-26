import { cfg } from './config';
import { query } from './db';

export interface Online { players: number; max: number }

/**
 * Žaidėjų skaičius. Šaltiniai iš eilės:
 * 1) FiveM skriptas „balticrp_online“ (įrašo į tą pačią duombazę),
 * 2) FIVEM_SERVER (ip:port), jei nurodytas,
 * 3) viešas FiveM serverių sąrašas pagal cfx.re kodą.
 */
export async function getOnline(): Promise<Online | null> {
  return (await fromDb()) ?? (await fromServer()) ?? (await fromCfx());
}

async function fromDb(): Promise<Online | null> {
  try {
    // senesnis nei 90 s įrašas reiškia, kad serveris išjungtas arba skriptas neveikia
    const r = await query<{ players: number; max_players: number }>(
      `SELECT players, max_players FROM balticrp_server_status WHERE id = 1 AND updated_at > NOW() - INTERVAL 90 SECOND`,
    );
    return r[0] ? { players: Number(r[0].players), max: Number(r[0].max_players) } : null;
  } catch {
    return null; // lentelės dar nėra
  }
}

async function fromServer(): Promise<Online | null> {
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

async function fromCfx(): Promise<Online | null> {
  const code = cfg.fivemConnect.match(/^cfx\.re\/join\/([a-z0-9]+)$/i)?.[1];
  if (!code) return null;
  try {
    const res = await fetch(`https://servers-frontend.fivem.net/api/servers/single/${code}`, {
      headers: { 'User-Agent': 'Mozilla/5.0 BalticRP' },
      next: { revalidate: 30 },
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return null;
    const d = (await res.json())?.Data;
    return d ? { players: Number(d.clients) || 0, max: Number(d.sv_maxclients) || 0 } : null;
  } catch {
    return null;
  }
}
