import { cfg } from './config';
import { query } from './db';
import { joaat } from './vehicles';
import { parseJson } from './format';

const T = cfg.t;
const HASH_RE = /^[A-Za-z0-9]{8,64}$/;

export interface VehicleInfo {
  plate: string;
  label: string;
  model: string | null;
  category: string | null;
  customName: string | null;
  state: 'garage' | 'out' | 'pound';
  parking: string | null;
  mileage: number;
  job: string | null;
  favorite: boolean;
  hash: number;
  fuel: number | null;
  engine: number | null;
  body: number | null;
  tuned: boolean;
}

export interface CharacterInfo {
  identifier: string;
  slot: string;
  firstname: string;
  lastname: string;
  dateofbirth: string | null;
  sex: string | null;
  height: number | null;
  job: string;
  jobLabel: string;
  gradeLabel: string;
  group: string;
  cash: number;
  bank: number;
  black: number;
  phone: string | null;
  playtime: number;
  isDead: boolean;
  disabled: boolean;
  lastSeen: unknown;
  createdAt: unknown;
  licenses: string[];
  vehicles: VehicleInfo[];
}

function pct(v: unknown, max: number): number | null {
  if (v === undefined || v === null || v === '') return null;
  const n = Number(v);
  if (!isFinite(n)) return null;
  return Math.max(0, Math.min(100, Math.round((n / max) * 100)));
}

/* -------- maži cache (serverless instancijoje) -------- */
const cache = new Map<string, { at: number; v: unknown }>();
async function cached<V>(key: string, ttlMs: number, fn: () => Promise<V>): Promise<V> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.v as V;
  const v = await fn();
  cache.set(key, { at: Date.now(), v });
  return v;
}

async function vehicleCatalog() {
  return cached('veh', 5 * 60_000, async () => {
    const map = new Map<number, { name: string; model: string; category: string | null }>();
    try {
      const rows = await query<{ name: string; model: string; category: string | null }>(
        `SELECT name, model, category FROM \`${T.vehicles}\``
      );
      for (const r of rows) map.set(joaat(r.model), { name: r.name, model: r.model, category: r.category });
    } catch {}
    return map;
  });
}

async function jobLabels() {
  return cached('jobs', 5 * 60_000, async () => {
    const jobs = new Map<string, string>();
    const grades = new Map<string, string>();
    try {
      for (const r of await query<{ name: string; label: string }>(`SELECT name, label FROM \`${T.jobs}\``))
        jobs.set(r.name, r.label || r.name);
      for (const r of await query<{ job_name: string; grade: number; label: string }>(
        `SELECT job_name, grade, label FROM \`${T.jobGrades}\``
      ))
        grades.set(`${r.job_name}:${r.grade}`, r.label);
    } catch {}
    return { jobs, grades };
  });
}

/** Visi licenzijos hash'ai, susieti su Discord ID. */
export async function licensesOfDiscord(discordId: string): Promise<string[]> {
  const rows = await query<{ license: string }>(`SELECT license FROM \`${T.links}\` WHERE discord_id = ?`, [discordId]);
  return rows.map((r) => r.license);
}

export async function discordOfLicense(license: string) {
  const rows = await query<{ discord_id: string; discord_name: string | null; linked_at: unknown }>(
    `SELECT discord_id, discord_name, linked_at FROM \`${T.links}\` WHERE license IN (?, ?)`,
    [license, `license:${license}`]
  );
  return rows[0] ?? null;
}

export async function loadCharacters(licenses: string[]): Promise<CharacterInfo[]> {
  const hashes = licenses.map((l) => l.split(':').pop()!.trim()).filter((l) => HASH_RE.test(l)); // tinka ir „license:xxx“
  if (!hashes.length) return [];

  const users = await query<any>(
    `SELECT identifier, firstname, lastname, dateofbirth, sex, height, job, job_grade, \`group\`,
            accounts, metadata, phone_number, is_dead, disabled, last_seen, created_at
       FROM \`${T.users}\`
      WHERE SUBSTRING_INDEX(identifier, ':', -1) IN (?)
      ORDER BY identifier`,
    [hashes]
  );
  if (!users.length) return [];

  const ids = users.map((u: any) => u.identifier as string);
  const [catalog, { jobs, grades }] = await Promise.all([vehicleCatalog(), jobLabels()]);

  let vehRows: any[] = [];
  let licRows: any[] = [];
  try {
    vehRows = await query<any>(
      `SELECT owner, plate, vehicle, type, job, \`stored\`, parking, pound, mileage, custom_name, is_favorite
         FROM \`${T.ownedVehicles}\` WHERE owner IN (?) ORDER BY is_favorite DESC, plate`,
      [ids]
    );
  } catch {}
  try {
    licRows = await query<any>(
      `SELECT ul.owner, ul.type, l.label FROM \`${T.userLicenses}\` ul
         LEFT JOIN \`${T.licenses}\` l ON l.type = ul.type WHERE ul.owner IN (?)`,
      [ids]
    );
  } catch {}

  return users.map((u: any): CharacterInfo => {
    const acc = parseJson<Record<string, number>>(u.accounts, {});
    const vehicles: VehicleInfo[] = vehRows
      .filter((v) => v.owner === u.identifier)
      .map((v) => {
        const data = parseJson<Record<string, any>>(v.vehicle, {});
        const hash = Number(data.model) >>> 0;
        const found = catalog.get(hash);
        const modelStr = typeof data.model === 'string' ? data.model : found?.model ?? null;
        return {
          plate: v.plate,
          label: found?.name ?? modelStr ?? (data.model ? `Modelis ${data.model}` : 'Nežinoma'),
          model: modelStr,
          category: found?.category ?? null,
          customName: v.custom_name || null,
          state: v.pound ? 'pound' : Number(v.stored) === 1 ? 'garage' : 'out',
          parking: v.parking || null,
          mileage: Number(v.mileage) || 0,
          job: v.job || null,
          favorite: !!Number(v.is_favorite),
          hash,
          fuel: pct(data.fuelLevel, 100),
          engine: pct(data.engineHealth, 1000),
          body: pct(data.bodyHealth, 1000),
          tuned: data.modEngine === 3 && data.modBrakes === 2 && data.modTransmission === 2 && data.modSuspension === 3 && data.modArmor === 4 && data.modTurbo === true,
        };
      });
    return {
      identifier: u.identifier,
      slot: String(u.identifier).split(':')[0],
      firstname: u.firstname ?? '—',
      lastname: u.lastname ?? '',
      dateofbirth: u.dateofbirth,
      sex: u.sex,
      height: u.height,
      job: u.job,
      jobLabel: jobs.get(u.job) ?? u.job ?? '—',
      gradeLabel: grades.get(`${u.job}:${u.job_grade}`) ?? `Rangas ${u.job_grade ?? 0}`,
      group: u.group ?? 'user',
      cash: Number(acc.money) || 0,
      bank: Number(acc.bank) || 0,
      black: Number(acc.black_money) || 0,
      phone: u.phone_number,
      playtime: Number(parseJson<Record<string, any>>(u.metadata, {}).lastPlaytime) || 0,
      isDead: !!Number(u.is_dead),
      disabled: !!Number(u.disabled),
      lastSeen: u.last_seen,
      createdAt: u.created_at,
      licenses: licRows.filter((l) => l.owner === u.identifier).map((l) => l.label || l.type),
      vehicles,
    };
  });
}

export async function searchCharacters(q: string) {
  const like = `%${q.replace(/[%_]/g, '')}%`;
  return query<any>(
    `SELECT u.identifier, u.firstname, u.lastname, u.job, u.\`group\`, u.last_seen, u.phone_number,
            l.discord_id, l.discord_name
       FROM \`${T.users}\` u
       LEFT JOIN \`${T.links}\` l ON l.license IN (SUBSTRING_INDEX(u.identifier, ':', -1), CONCAT('license:', SUBSTRING_INDEX(u.identifier, ':', -1)))
      WHERE ? = '' OR CONCAT_WS(' ', u.firstname, u.lastname) LIKE ? OR u.identifier LIKE ?
         OR u.phone_number LIKE ? OR l.discord_id LIKE ? OR l.discord_name LIKE ?
      ORDER BY u.last_seen DESC LIMIT 60`,
    [q, like, like, like, like, like]
  );
}

export async function overviewStats() {
  const one = async (sql: string) => {
    try {
      const r = await query<{ c: string | number }>(sql);
      return Number(r[0]?.c) || 0;
    } catch {
      return 0;
    }
  };
  const [webUsers, links, characters, vehicles] = await Promise.all([
    one(`SELECT COUNT(*) c FROM \`${T.webUsers}\``),
    one(`SELECT COUNT(*) c FROM \`${T.links}\``),
    one(`SELECT COUNT(*) c FROM \`${T.users}\``),
    one(`SELECT COUNT(*) c FROM \`${T.ownedVehicles}\``),
  ]);
  return { webUsers, links, characters, vehicles };
}
