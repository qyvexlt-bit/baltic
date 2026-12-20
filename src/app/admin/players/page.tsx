import Link from 'next/link';
import { searchCharacters } from '@/lib/players';
import { fmtDate } from '@/lib/format';
import { Emoji } from '@/components/Emoji';

export const dynamic = 'force-dynamic';

export default async function Players({ searchParams }: { searchParams: { q?: string } }) {
  const q = (searchParams.q || '').trim().slice(0, 64);
  const rows = await searchCharacters(q);
  return (
    <div className="card pad">
      <form className="inline-form" action="/admin/players">
        <input className="input" name="q" defaultValue={q} placeholder="Ieškoti pagal vardą, pavardę, telefoną, Discord ID, license…" />
        <button className="btn btn-primary" type="submit">Ieškoti</button>
      </form>
      <div className="tbl-wrap">
        <table className="tbl">
          <thead><tr><th>Personažas</th><th>Darbas</th><th>Grupė</th><th>Telefonas</th><th>Discord</th><th>Paskutinį kartą</th></tr></thead>
          <tbody>
            {rows.map((r: any) => {
              const license = String(r.identifier).split(':').pop();
              return (
                <tr key={r.identifier}>
                  <td><Link href={`/admin/players/${license}`}><b>{r.firstname} {r.lastname}</b></Link><small> {String(r.identifier).split(':')[0]}</small></td>
                  <td>{r.job}</td>
                  <td>{r.group !== 'user' ? <span className="badge gold"><Emoji name="vip" size={14} /> {r.group}</span> : <span className="badge">user</span>}</td>
                  <td>{r.phone_number || '—'}</td>
                  <td>{r.discord_id ? <span className="badge ok">{r.discord_name || r.discord_id}</span> : <span className="badge">nesusietas</span>}</td>
                  <td>{fmtDate(r.last_seen)}</td>
                </tr>
              );
            })}
            {rows.length === 0 && <tr><td colSpan={6} className="muted">Nieko nerasta.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="muted foot">Rodoma iki 60 naujausių įrašų.</p>
    </div>
  );
}
