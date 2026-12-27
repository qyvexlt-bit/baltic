import Link from 'next/link';
import { query } from '@/lib/db';
import { requirePanelAdmin } from '@/lib/panel';
import { ensureForms, type Form } from '@/lib/forms';
import { STATUS, when } from '@/lib/form-shared';

type Row = { id: number; name: string; title: string; status: string; sent: number; decided_by: string | null };

export default async function Page({ searchParams }: { searchParams: { s?: string; f?: string; q?: string; m?: string } }) {
  await requirePanelAdmin();
  await ensureForms();
  const s = ['pending', 'accepted', 'rejected', 'all'].includes(searchParams.s || '') ? searchParams.s! : 'pending';
  const f = Number(searchParams.f) || 0;
  const q = String(searchParams.q || '').trim().slice(0, 60);
  const forms = await query<Form>(`SELECT id,title FROM balticrp_forms ORDER BY id`);
  const counts = Object.fromEntries((await query<{ status: string; c: string }>(`SELECT status,COUNT(*) c FROM balticrp_applications GROUP BY status`)).map((r) => [r.status, Number(r.c)]));
  const where: string[] = [], args: unknown[] = [];
  if (s !== 'all') { where.push('a.status=?'); args.push(s); }
  if (f) { where.push('a.form_id=?'); args.push(f); }
  if (q) { where.push('(a.name LIKE ? OR a.discord_id=?)'); args.push(`%${q}%`, q); }
  const rows = await query<Row>(
    `SELECT a.id,a.name,f.title,a.status,a.decided_by,UNIX_TIMESTAMP(a.created_at) sent FROM balticrp_applications a JOIN balticrp_forms f ON f.id=a.form_id
     ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY a.id ${s === 'pending' ? 'ASC' : 'DESC'} LIMIT 100`, args);
  const tab = (k: string, label: string) => (
    <Link className={`btn btn-sm ${s === k ? 'btn-primary' : 'btn-ghost'}`} href={{ query: { s: k, ...(f && { f }), ...(q && { q }) } }}>{label}</Link>
  );
  return (
    <div className="an-narrow">
      <div className="page-head"><h1>Anketos</h1><Link className="btn btn-ghost btn-sm" href="/panel/admin/anketos/formos">Kurti ir redaguoti anketas</Link><Link className="btn btn-ghost btn-sm" href="/panel/admin/anketos/isvaizda">Keisti išvaizdą</Link></div>
      {searchParams.m === 'done' && <div className="alert ok">Sprendimas išsaugotas. Laukiančių anketų nebeliko.</div>}
      <div className="an-row">
        {tab('pending', `Laukia (${counts.pending || 0})`)}{tab('accepted', `Priimtos (${counts.accepted || 0})`)}{tab('rejected', `Atmestos (${counts.rejected || 0})`)}{tab('all', 'Visos')}
      </div>
      <form className="an-row">
        <input type="hidden" name="s" value={s} />
        <input className="input" style={{ flex: 1, width: 'auto' }} name="q" defaultValue={q} placeholder="Vardas arba Discord ID" />
        <select className="input" style={{ width: 'auto' }} name="f" defaultValue={f || ''}>
          <option value="">Visos pozicijos</option>{forms.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
        </select>
        <button className="btn btn-ghost">Ieškoti</button>
      </form>
      <div className="an-list">
        {rows.map((a) => (
          <Link key={a.id} className="card an-item" href={`/panel/admin/anketos/${a.id}`}>
            <span><b>{a.name}</b> <small>{a.title}, {when(a.sent)}{a.decided_by ? `, sprendė ${a.decided_by}` : ''}</small></span>
            <span className={`badge ${STATUS[a.status][0]}`}>{STATUS[a.status][1]}</span>
          </Link>
        ))}
        {!rows.length && <p className="muted">Anketų pagal šiuos filtrus nėra.</p>}
      </div>
    </div>
  );
}
