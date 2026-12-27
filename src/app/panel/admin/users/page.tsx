import { query } from '@/lib/db';
import { cfg, staffOf, STAFF_NAME, STAFF_RANK, DEV_IDS, OWNER_IDS } from '@/lib/config';
import { requirePanelAdmin } from '@/lib/panel';
import { fmtDate } from '@/lib/format';
import { like, readQuery } from '@/lib/search';
import { AdminSearch } from '@/components/AdminSearch';
import { ConfirmSubmit } from '@/components/admin/Actions';
import { Avatar, PageHead } from '@/components/admin/Parts';
import { addAdmin, setRole } from '../actions';

export default async function Users({ searchParams }: { searchParams: { q?: string } }) {
  const me = await requirePanelAdmin();
  const q = readQuery(searchParams.q);
  const s = like(q);
  const boss = STAFF_RANK[me.user.staff] >= STAFF_RANK.owner;
  const rows = await query<any>(
    `SELECT discord_id, username, global_name, role, last_login FROM \`${cfg.t.webUsers}\`
      ${q ? 'WHERE discord_id LIKE ? OR username LIKE ? OR global_name LIKE ?' : ''}
      ORDER BY role='admin' DESC, last_login DESC LIMIT 300`, q ? [s, s, s] : []);
  const rank = (r: any) => STAFF_RANK[staffOf(r.discord_id, r.role)];
  rows.sort((a: any, b: any) => rank(b) - rank(a));
  return (
    <>
      <PageHead title="Vartotojai" sub="Kas prisijungė prie svetainės ir kas turi admin teises.">
        {boss && (
          <form action={addAdmin} className="filters">
            <input className="input" name="discord_id" placeholder="Discord ID" pattern="\d{5,25}" aria-label="Naujo admino Discord ID" required />
            <button className="btn btn-primary btn-sm">Pridėti adminą</button>
          </form>
        )}
      </PageHead>
      <AdminSearch path="/panel/admin/users" q={q} placeholder="Vardas ar Discord ID" />
      {rows.length === 0 && <div className="card empty"><h3>Nieko nerasta</h3></div>}
      <div className="queue">
        {rows.map((r: any) => {
          const staff = staffOf(r.discord_id, r.role);
          const locked = [...DEV_IDS, ...OWNER_IDS].includes(r.discord_id);
          const admin = r.role === 'admin';
          const name = r.global_name || r.username || r.discord_id;
          return (
            <div className="card qrow" key={r.discord_id}>
              <Avatar name={name} />
              <div className="qmain"><b>{name}</b><small>{r.discord_id} • prisijungė {fmtDate(r.last_login)}</small></div>
              <span className={`badge staff-${staff}`}>{STAFF_NAME[staff]}</span>
              {boss && !locked && <form action={setRole} className="acts">
                <input type="hidden" name="discord_id" value={r.discord_id} />
                <input type="hidden" name="role" value={admin ? 'user' : 'admin'} />
                <ConfirmSubmit
                  className="btn btn-ghost btn-sm"
                                    confirm={admin ? `Nuimti admin teises nuo ${name}?` : `Suteikti ${name} visas admin teises?`}
                >
                  {admin ? 'Nuimti' : 'Padaryti adminu'}
                </ConfirmSubmit>
              </form>}
            </div>
          );
        })}
      </div>
    </>
  );
}
