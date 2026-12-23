import { query } from '@/lib/db';
import { ensureMod } from '@/lib/mod';
import { requirePanelAdmin } from '@/lib/panel';
import { fmtDate } from '@/lib/format';
import { BanForm } from '@/components/BanForm';
import { unban } from '../mod-actions';

export default async function Bans() {
  await requirePanelAdmin();
  await ensureMod();
  const rows = await query<any>(`SELECT id, license, name, reason, created_at, expires_at, (active = 1 AND (expires_at IS NULL OR expires_at > NOW())) AS live FROM balticrp_bans ORDER BY id DESC LIMIT 200`);
  return (
    <>
      <h1 className="ph">Banai</h1>
      <div className="card pad2"><h4>Užblokuoti žaidėją</h4><BanForm /></div>
      <div className="card pad2"><div className="tbl-wrap"><table className="tbl">
        <thead><tr><th>Žaidėjas</th><th>Priežastis</th><th>Nuo</th><th>Iki</th><th /></tr></thead>
        <tbody>{rows.map((r: any) => (
          <tr key={r.id}><td>{r.name || r.license}</td><td>{r.reason}</td><td>{fmtDate(r.created_at)}</td><td>{r.expires_at ? fmtDate(r.expires_at) : 'Visam'}</td>
            <td>{Number(r.live) ? <form action={unban}><input type="hidden" name="id" value={r.id} /><button className="btn btn-ghost btn-sm">Atblokuoti</button></form> : <span className="badge">Nebegalioja</span>}</td></tr>))}</tbody>
      </table></div></div>
    </>
  );
}
