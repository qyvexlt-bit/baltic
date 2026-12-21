import Link from 'next/link';
import { requirePanelAdmin } from '@/lib/panel';
import { searchCharacters } from '@/lib/players';
import { fmtDate } from '@/lib/format';

export default async function Players({ searchParams }: { searchParams: { q?: string } }) {
  await requirePanelAdmin();
  const q = (searchParams.q || '').trim().slice(0, 60);
  const rows = await searchCharacters(q);
  return (
    <>
      <h1 className="ph">Žaidėjai</h1>
      <form className="toolbar"><input className="input" name="q" defaultValue={q} placeholder="Vardas, telefonas, Discord, identifikatorius…" /><button className="btn btn-ghost">Ieškoti</button></form>
      <div className="card pad2"><div className="tbl-wrap"><table className="tbl">
        <thead><tr><th>Personažas</th><th>Darbas</th><th>Discord</th><th>Paskutinį kartą</th></tr></thead>
        <tbody>{rows.map((r: any) => {
          const lic = String(r.identifier).split(':').pop();
          return (<tr key={r.identifier}><td>{r.discord_id ? <Link className="lnk" href={`/panel/admin/players/${lic}`}>{r.firstname} {r.lastname}</Link> : <>{r.firstname} {r.lastname}</>}</td>
            <td>{r.job}</td><td>{r.discord_name || <span className="muted">nesusietas</span>}</td><td>{fmtDate(r.last_seen)}</td></tr>);
        })}</tbody></table></div></div>
    </>
  );
}
