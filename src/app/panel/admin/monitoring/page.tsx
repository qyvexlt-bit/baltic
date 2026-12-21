import Link from 'next/link';
import { query } from '@/lib/db';
import { ensureMod } from '@/lib/mod';
import { requirePanelAdmin } from '@/lib/panel';
import { LiveView } from '@/components/LiveView';
import { BanForm } from '@/components/BanForm';

export default async function Monitoring() {
  await requirePanelAdmin();
  await ensureMod();
  const rows = await query<any>(`SELECT license, server_id, name, ping FROM balticrp_online WHERE seen > NOW() - INTERVAL 40 SECOND ORDER BY server_id`);
  return (
    <>
      <h1 className="ph">Monitoringas</h1>
      <p className="muted">Prisijungę: {rows.length}. Atnaujink puslapį, kad matytum naujausius duomenis. Ekraną stebėsi paspaudęs ant žaidėjo.</p>
      {rows.map((r: any) => (
        <details className="card ent-row" key={r.license}>
          <summary><b>#{r.server_id} {r.name}</b><span className="muted">{r.ping} ms</span><span className="edit">Veiksmai</span></summary>
          <div className="pad2"><Link className="lnk" href={`/panel/admin/players/${r.license}`}>Personažai</Link><BanForm license={r.license} name={r.name} /><LiveView license={r.license} /></div>
        </details>
      ))}
      {!rows.length && <div className="card empty"><p className="muted">Nieko nėra. Patikrink, ar serveryje paleisti oxmysql ir baltic_spectator.</p></div>}
    </>
  );
}
