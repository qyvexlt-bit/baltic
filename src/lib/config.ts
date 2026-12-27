function ident(name: string): string {
  if (!/^[A-Za-z0-9_]+$/.test(name)) throw new Error(`Neteisingas lentelės pavadinimas: ${name}`);
  return name;
}

const env = (k: string, d = '') => (process.env[k] ?? d).trim();

/** Rangai: dev > savininkas > admin > žaidėjas. Dev ir savininkas visada admin, jų nuimti negalima. */
export const DEV_IDS = ['584579209880403978'];
export const OWNER_IDS = ['1550904794624036904'];
export type Staff = 'dev' | 'owner' | 'admin' | 'user';
export const STAFF_RANK: Record<Staff, number> = { dev: 3, owner: 2, admin: 1, user: 0 };
export const STAFF_NAME: Record<Staff, string> = { dev: 'Dev', owner: 'Savininkas', admin: 'Admin', user: 'Žaidėjas' };
export const staffOf = (id: string, role: string): Staff =>
  DEV_IDS.includes(id) ? 'dev' : OWNER_IDS.includes(id) ? 'owner' : role === 'admin' ? 'admin' : 'user';

export const cfg = {
  siteUrl: env('SITE_URL', 'http://localhost:3000').replace(/\/+$/, ''),
  serverName: env('SERVER_NAME', 'Baltic Roleplay'),
  invite: env('DISCORD_INVITE', 'https://discord.gg/balticrp'),
  guildId: env('DISCORD_GUILD_ID', '1575104054378635314'),
  currency: env('CURRENCY', '€'),
  sessionSecret: env('SESSION_SECRET'),
  clientId: env('DISCORD_CLIENT_ID'),
  clientSecret: env('DISCORD_CLIENT_SECRET'),
  adminIds: [...DEV_IDS, ...OWNER_IDS, ...env('ADMIN_DISCORD_IDS').split(',').map((s) => s.trim()).filter(Boolean)],
  explorer: env('DB_EXPLORER', 'true') !== 'false',
  fivemServer: env('FIVEM_SERVER'),            // pvz. 123.45.67.89:30120 (neprivaloma, rodo žaidėjų skaičių)
  fivemConnect: (env('FIVEM_CONNECT') || 'cfx.re/join/gaq4o9z').replace(/^https?:\/\//, '').replace(/\/+$/, ''), // F8 „connect“ ir mygtukas
  plateFormat: env('PLATE_FORMAT', 'ND####XX'), // # = skaičius, X = raidė
  db: {
    host: env('DB_HOST', '127.0.0.1'),
    port: Number(env('DB_PORT', '3306')) || 3306,
    user: env('DB_USER'),
    password: process.env.DB_PASSWORD ?? '',
    database: env('DB_NAME'),
    ssl: env('DB_SSL', 'false') === 'true',
  },
  t: {
    users: ident(env('TABLE_USERS', 'users')),
    ownedVehicles: ident(env('TABLE_OWNED_VEHICLES', 'owned_vehicles')),
    vehicles: ident(env('TABLE_VEHICLES', 'vehicles')),
    jobs: ident(env('TABLE_JOBS', 'jobs')),
    jobGrades: ident(env('TABLE_JOB_GRADES', 'job_grades')),
    userLicenses: ident(env('TABLE_USER_LICENSES', 'user_licenses')),
    licenses: ident(env('TABLE_LICENSES', 'licenses')),
    credits: ident(env('TABLE_CREDITS', 'newday_f5_credits')),
    vip: ident(env('TABLE_VIP', 'newday_f5_vip')),
    links: ident(env('TABLE_DISCORD_LINKS', 'balticrp_discord_links')),
    codes: ident(env('TABLE_LINK_CODES', 'balticrp_link_codes')),
    webUsers: ident(env('TABLE_WEB_USERS', 'balticrp_web_users')),
  },
};

export const redirectUri = () => `${cfg.siteUrl}/api/auth/callback`;
