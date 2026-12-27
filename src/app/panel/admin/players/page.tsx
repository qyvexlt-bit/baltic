import Link from 'next/link';
import { requirePanelAdmin } from '@/lib/panel';
import { searchCharacters } from '@/lib/players';
import { fmtDate } from '@/lib/format';
import { AdminSearch } from '@/components/AdminSearch';
import { Avatar, PageHead } from '@/components/admin/Parts';

export default async function Players({ searchParams }: { searchParams: { q?: string } }) {
  await requirePanelAdmin();
  const q = (searchParams.q || '').trim().slice(0, 60);
  const rows = await searchCharacters(q);
  return (
    <>
      <PageHead title="Žaidėjai" sub={q ? `Rasta: ${rows.length}` : 'Paspausk kortelę ir tvarkyk žaidėją.'} />
      <AdminSearch path="/panel/admin/players" q={q} placeholder="Vardas, telefonas, Discord, identifikatorius…" />
      {rows.length === 0 && <div className="card empty"><h3>Nieko nerasta</h3></div>}
      <div className="people">
        {rows.map((r: any) => (
          <Link key={r.identifier} href={`/panel/admin/players/${String(r.identifier).split(':').pop()}`} className="card person">
            <Avatar name={`${r.firstname} ${r.lastname}`} />
            <div className="qmain">
              <b>{r.firstname} {r.lastname}</b>
              <small>{r.job} • {r.discord_name || 'Discord nesusietas'}</small>
              <small>Matytas {fmtDate(r.last_seen)}</small>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
