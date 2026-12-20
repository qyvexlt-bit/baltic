import { notFound } from 'next/navigation';
import { cfg } from '@/lib/config';
import { query } from '@/lib/db';
import { Emoji } from '@/components/Emoji';
import { TableFilter, type TableRow } from '@/components/TableFilter';

export const dynamic = 'force-dynamic';

export default async function DatabasePage() {
  if (!cfg.explorer) notFound();

  const rows = await query<{ name: string; rows_: string; bytes: string }>(
    `SELECT TABLE_NAME AS name, TABLE_ROWS AS rows_, (DATA_LENGTH + INDEX_LENGTH) AS bytes
       FROM information_schema.TABLES
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = 'BASE TABLE'
      ORDER BY TABLE_NAME`
  );
  const names = new Set(rows.map((r) => r.name));

  const counts = new Map<string, number>();
  for (const r of rows) {
    const p = r.name.split('_')[0];
    counts.set(p, (counts.get(p) || 0) + 1);
  }
  const tables: TableRow[] = rows.map((r) => {
    const p = r.name.split('_')[0];
    return {
      name: r.name,
      rows: Number(r.rows_) || 0,
      sizeKb: Math.round((Number(r.bytes) || 0) / 1024),
      group: (counts.get(p) || 0) >= 3 ? p : 'kita',
    };
  });

  const used: [string, string][] = [
    ['Personažai', cfg.t.users],
    ['Transporto priemonės (savininkų)', cfg.t.ownedVehicles],
    ['Automobilių katalogas', cfg.t.vehicles],
    ['Darbai', cfg.t.jobs],
    ['Darbų rangai', cfg.t.jobGrades],
    ['Žaidėjų licencijos', cfg.t.userLicenses],
    ['Licencijų katalogas', cfg.t.licenses],
    ['Discord susiejimai', cfg.t.links],
    ['Susiejimo kodai', cfg.t.codes],
    ['Svetainės vartotojai', cfg.t.webUsers],
  ];

  return (
    <>
      <div className="card pad">
        <h3 className="h3"><Emoji name="success" size={24} /> Svetainės naudojamos lentelės</h3>
        <p className="muted">Pavadinimai nustatomi <code>.env</code> (TABLE_*). Žalia: lentelė rasta DB.</p>
        <div className="grid g3 used">
          {used.map(([label, t]) => (
            <div className="used-item" key={t}>
              <Emoji name={names.has(t) ? 'success' : 'error'} size={22} />
              <div><span>{label}</span><b>{t}</b></div>
            </div>
          ))}
        </div>
      </div>

      <div className="card pad">
        <h3 className="h3"><Emoji name="ticket" size={24} /> Visos lentelės <small>({cfg.db.database})</small></h3>
        <TableFilter tables={tables} />
      </div>
    </>
  );
}
