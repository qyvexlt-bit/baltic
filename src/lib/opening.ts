import { query } from './db';

export const GIVEAWAY_CREDITS = 300;
/** 2026-12-28 18:00 Lietuvos laiku. Adminas gali pakeisti /atidarymas puslapyje. */
const DEFAULT_OPENING = 1798473600;

/** Atidarymo laikas (unix sekundės) arba null. */
export async function getOpening(): Promise<number | null> {
  try {
    const r = await query<{ v: string }>(`SELECT v FROM balticrp_settings WHERE k = 'opens_at'`);
    return Number(r[0]?.v) || DEFAULT_OPENING;
  } catch {
    return DEFAULT_OPENING;
  }
}

export async function getGiveaway(discordId?: string) {
  try {
    const total = await query<{ c: string }>(`SELECT COUNT(*) c FROM balticrp_giveaway`);
    let mine: { invites: number; joined: boolean } | null = null;
    if (discordId) {
      const i = await query<{ c: string }>(
        `SELECT COUNT(*) c FROM balticrp_invites WHERE inviter_id = ? AND gone = 0 AND member_id <> ?`, [discordId, discordId]);
      const j = await query(`SELECT 1 FROM balticrp_giveaway WHERE discord_id = ?`, [discordId]);
      mine = { invites: Number(i[0].c), joined: j.length > 0 };
    }
    return { total: Number(total[0].c), mine };
  } catch {
    return { total: 0, mine: null };
  }
}
