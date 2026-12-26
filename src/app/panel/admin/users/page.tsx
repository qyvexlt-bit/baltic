import { query } from '@/lib/db';
import { cfg, OWNER_IDS } from '@/lib/config';
import { requirePanelAdmin } from '@/lib/panel';
import { fmtDate } from '@/lib/format';
import { addAdmin, setRole } from '../actions';

export default async function Users() {
  const me = await requirePanelAdmin();
  const rows = await query<any>(`SELECT discord_id, username, global_name, role, last_login FROM \`${cfg.t.webUsers}\` ORDER BY role='admin' DESC, last_login DESC LIMIT 300`);
  return (
    <>
      <h1 className="ph">Vartotojai</h1>
      <form action={addAdmin} className="card pad2 ent-form inline">
        <input className="input" name="discord_id" placeholder="Discord ID" pattern="\d{5,25}" required />
        <button className="btn btn-primary btn-sm">Pridėti adminą</button>
      </form>
      <div className="card pad2"><div className="tbl-wrap"><table className="tbl">
        <thead><tr><th>Vartotojas</th><th>Rolė</th><th>Paskutinis prisijungimas</th><th /></tr></thead>
        <tbody>{rows.map((r: any) => (
          <tr key={r.discord_id}><td>{r.global_name || r.username}<br /><small className="muted">{r.discord_id}</small></td>
            <td><span className={`badge ${r.role === 'admin' || OWNER_IDS.includes(r.discord_id) ? 'green' : ''}`}>{OWNER_IDS.includes(r.discord_id) ? 'Savininkas' : r.role === 'admin' ? 'Admin' : 'Žaidėjas'}</span></td><td>{fmtDate(r.last_login)}</td>
            <td><form action={setRole}><input type="hidden" name="discord_id" value={r.discord_id} /><input type="hidden" name="role" value={r.role === 'admin' ? 'user' : 'admin'} />
              <button className="btn btn-ghost btn-sm" disabled={OWNER_IDS.includes(r.discord_id) || (r.discord_id === me.user.discordId && r.role === 'admin')}>{r.role === 'admin' ? 'Nuimti' : 'Padaryti adminu'}</button></form></td></tr>))}</tbody>
      </table></div></div>
    </>
  );
}
