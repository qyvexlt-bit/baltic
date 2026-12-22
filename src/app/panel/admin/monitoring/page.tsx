import Link from 'next/link';
import { query } from '@/lib/db';
import { ensureMod } from '@/lib/mod';
import { requirePanelAdmin } from '@/lib/panel';
import { LiveView } from '@/components/LiveView';
import { BanForm } from '@/components/BanForm';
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
  return (
    <>
      <AutoRefresh seconds={5} />
      <h1 className="ph">Monitoringas</h1>
      <p className="muted">Prisijungę: {rows.length}. Duomenys atsinaujina patys kas 5 s. Ekraną stebėsi paspaudęs ant žaidėjo.</p>
      {rows.map((r: any) => {
        const inv = parseInv(r.inventory);
        return (
          <details className="card ent-row" key={r.license}>
            <summary>
              <b>#{r.server_id} {r.name}</b>
              {r.activity ? <span className="badge green">{r.activity}</span> : <span className="badge">Nieko neatidaręs</span>}
              <span className="muted">{r.ping} ms</span>
              <span className="edit">Veiksmai</span>
            </summary>
            <div className="pad2">
              <Link className="lnk" href={`/panel/admin/players/${r.license}`}>Personažai</Link>
              <BanForm license={r.license} name={r.name} />
              <h4>Inventorius</h4>
              {inv.length ? (
                <>
                  <p className="muted small">Atnaujinta prieš {r.inv_age ?? '?'} s · daiktų: {inv.length}</p>
                  <div className="badges">
                    {inv.map((i, k) => (
                      <span className="badge" key={k}>{i.label || i.name} × {i.count ?? 1}</span>
                    ))}
                  </div>
                </>
              ) : (
                <p className="muted small">Duomenų nėra. Patikrink, ar žaidimo skriptas siunčia inventorių (baltic_spectator).</p>
              )}
              <LiveView license={r.license} />
            </div>
          </details>
        );
      })}
      {!rows.length && <div className="card empty"><p className="muted">Nieko nėra. Patikrink, ar serveryje paleisti oxmysql ir baltic_spectator.</p></div>}
    </>
  );
}
