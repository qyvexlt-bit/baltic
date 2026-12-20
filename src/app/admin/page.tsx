import { cfg } from '@/lib/config';
import { query } from '@/lib/db';
import { requireAdmin } from '@/lib/session';
import { avatarUrl } from '@/lib/discord';
import { overviewStats } from '@/lib/players';
import { fmtDate } from '@/lib/format';
import { Emoji } from '@/components/Emoji';
import { addAdmin, setRole } from './actions';

export const dynamic = 'force-dynamic';

export default async function AdminHome() {
  const me = await requireAdmin();
  const [stats, users] = await Promise.all([
    overviewStats(),
    query<any>(
      `SELECT w.discord_id, w.username, w.global_name, w.avatar, w.role, w.last_login,
              (SELECT COUNT(*) FROM \`${cfg.t.links}\` l WHERE l.discord_id = w.discord_id) AS linked
         FROM \`${cfg.t.webUsers}\` w ORDER BY (w.role = 'admin') DESC, w.last_login DESC`
    ),
  ]);

  return (
    <>
      <div className="grid g4 stats">
        <div className="card stat"><Emoji name="creator" size={40} /><div><span>Svetainės vartotojai</span><b>{stats.webUsers}</b></div></div>
        <div className="card stat"><Emoji name="success" size={40} /><div><span>Susieti Discord</span><b>{stats.links}</b></div></div>
        <div className="card stat"><Emoji name="team" size={40} /><div><span>Personažai</span><b>{stats.characters}</b></div></div>
        <div className="card stat"><Emoji name="import" size={40} /><div><span>Transporto priemonės</span><b>{stats.vehicles}</b></div></div>
      </div>

      <div className="card pad">
        <h3 className="h3"><Emoji name="addstaff" size={24} /> Pridėti administratorių</h3>
        <p className="muted">Įvesk Discord ID. Kai tas žmogus prisijungs, gaus admin prieigą. (Discord → Nustatymai → Advanced → Developer Mode → dešinys klavišas ant vartotojo → Copy User ID)</p>
        <form action={addAdmin} className="inline-form">
          <input className="input" name="discord_id" placeholder="Discord ID, pvz. 123456789012345678" inputMode="numeric" required />
          <button className="btn btn-primary" type="submit">Suteikti admin</button>
        </form>
      </div>

      <div className="card pad">
        <h3 className="h3"><Emoji name="staff" size={24} /> Vartotojai ir prieigos</h3>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Vartotojas</th><th>Discord ID</th><th>Žaidime</th><th>Paskutinis prisijungimas</th><th>Rolė</th><th></th></tr></thead>
            <tbody>
              {users.map((u: any) => (
                <tr key={u.discord_id}>
                  <td className="user-cell">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className="avatar" src={avatarUrl(u.discord_id, u.avatar, 64)} alt="" width={32} height={32} />
                    <b>{u.global_name || u.username || '—'}</b>
                    {u.discord_id === me.discordId && <small> (tu)</small>}
                  </td>
                  <td><code>{u.discord_id}</code></td>
                  <td>{Number(u.linked) > 0 ? <span className="badge ok">Susietas</span> : <span className="badge">Ne</span>}</td>
                  <td>{fmtDate(u.last_login)}</td>
                  <td><span className={`badge ${u.role === 'admin' ? 'green' : ''}`}>{u.role === 'admin' ? 'Admin' : 'Žaidėjas'}</span></td>
                  <td className="right">
                    <form action={setRole}>
                      <input type="hidden" name="discord_id" value={u.discord_id} />
                      <input type="hidden" name="role" value={u.role === 'admin' ? 'user' : 'admin'} />
                      <button className={`btn btn-sm ${u.role === 'admin' ? 'btn-danger' : 'btn-primary'}`} type="submit">
                        {u.role === 'admin' ? 'Nuimti admin' : 'Suteikti admin'}
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
              {users.length === 0 && <tr><td colSpan={6} className="muted">Dar nėra vartotojų.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
