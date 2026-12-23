import Link from 'next/link';
import { query } from '@/lib/db';
import { getPanel } from '@/lib/panel';
import { ensureForms, type Form } from '@/lib/forms';

const STATUS: Record<string, [string, string]> = { pending: ['warn', 'Laukiama'], accepted: ['ok', 'Priimta'], rejected: ['bad', 'Atmesta'] };

export default async function Page({ searchParams }: { searchParams: { sent?: string } }) {
  const p = await getPanel();
  await ensureForms();
  const forms = await query<Form>(`SELECT * FROM balticrp_forms ORDER BY id`);
  const mine = await query<{ id: number; title: string; status: string }>(
    `SELECT a.id,f.title,a.status FROM balticrp_applications a JOIN balticrp_forms f ON f.id=a.form_id WHERE a.discord_id=? ORDER BY a.id DESC LIMIT 10`, [p.user.discordId]);
  return (
    <>
      <div className="page-head"><h1>Anketos</h1></div>
      {searchParams.sent && <div className="alert an-ok">Anketa išsiųsta. Atsakymą gausi Discord žinute.</div>}
      <div className="an-grid">
        {forms.map((f) => (
          <div key={f.id} className="card an-card">
            <img src={f.banner} alt="" />
            <div className="an-body">
              <h3>{f.title}</h3><p className="muted">{f.description}</p>
              {f.is_open ? <Link className="btn btn-primary" href={`/panel/anketos/${f.slug}`}>Pildyti anketą</Link> : <span className="badge bad">Uždaryta</span>}
            </div>
          </div>
        ))}
      </div>
      {mine.length > 0 && <div className="card pad"><h3>Mano anketos</h3>
        {mine.map((a) => <div key={a.id} className="an-row"><span>{a.title}</span><span className={`badge ${STATUS[a.status][0]}`}>{STATUS[a.status][1]}</span></div>)}
      </div>}
    </>
  );
}
