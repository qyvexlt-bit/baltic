import { cfg } from '@/lib/config';
import { query } from '@/lib/db';
import { ensureMod } from '@/lib/mod';
import { requirePanelAdmin } from '@/lib/panel';
import { MonitorBoard, type MonPlayer } from '@/components/MonitorBoard';
import { AutoRefresh } from '@/components/AutoRefresh';

export const dynamic = 'force-dynamic';

type Item = { name: string; label?: string; count?: number };

function parseInv(raw: unknown): Item[] {
  try {
    const v = JSON.parse(String(raw ?? '[]'));
    return Array.isArray(v) ? v.filter((i) => i && i.name) : [];
  } catch {
    return [];
  }
}

export default async function Monitoring() {
  await requirePanelAdmin();
  await ensureMod();
  const rows = await query<any>(
    `SELECT license, server_id, name, ping, activity, inventory, inv_at,
            TIMESTAMPDIFF(SECOND, inv_at, NOW()) AS inv_age
     FROM balticrp_online WHERE seen > NOW() - INTERVAL 40 SECOND ORDER BY server_id`
  );
  // Žaidimo admin grupė (users.group) ir svetainės adminai (per susietą Discord)
  const [staff, web] = await Promise.all([
    query<{ license: string; grp: string }>(
      `SELECT SUBSTRING_INDEX(identifier, ':', -1) AS license, \`group\` AS grp
       FROM \`${cfg.t.users}\` WHERE \`group\` IS NOT NULL AND \`group\` NOT IN ('', 'user')`
    ),
    query<{ license: string }>(
      `SELECT l.license FROM \`${cfg.t.links}\` l JOIN \`${cfg.t.webUsers}\` w ON w.discord_id = l.discord_id WHERE w.role = 'admin'`
    ),
  ]);
  const groups = new Map(staff.map((r) => [r.license, r.grp]));
  const webAdmins = new Set(web.map((r) => r.license));
  const players: MonPlayer[] = rows.map((r: any) => ({
    license: r.license,
    serverId: r.server_id,
    name: r.name,
    ping: r.ping,
    activity: r.activity,
    group: groups.get(r.license) ?? null,
    webAdmin: webAdmins.has(r.license),
    inventory: parseInv(r.inventory),
    invAge: r.inv_age,
  }));
  return (
    <>
      <AutoRefresh seconds={5} />
      <h1 className="ph">Monitoringas</h1>
      <MonitorBoard players={players} />
    </>
  );
}
