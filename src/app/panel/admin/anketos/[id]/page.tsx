import Link from 'next/link';
import { notFound } from 'next/navigation';
import { query } from '@/lib/db';
import { requirePanelAdmin } from '@/lib/panel';
import { ensureForms } from '@/lib/forms';
import { licensesOfDiscord, loadCharacters } from '@/lib/players';
import { STATUS, when } from '@/lib/form-shared';
import { decide } from '../../../anketos/actions';
import { Decision } from '@/components/forms/Decision';

const MSG: Record<string, string> = {
  next: 'Sprendimas išsaugotas. Štai kita laukianti anketa.', note: 'Pastaba išsaugota.',
  reopened: 'Anketa grąžinta į laukiančias.', taken: 'Šią anketą jau išsprendė kitas adminas.',
};

type App = { id: number; name: string; discord_id: string; answers: string; title: string; status: string; reason: string | null; note: string | null; decided_by: string | null; sent: number; decided: number | null };

export default async function Page({ params, searchParams }: { params: { id: string }; searchParams: { m?: string } }) {
  await requirePanelAdmin();
  await ensureForms();
  const [a] = await query<App>(
    `SELECT a.*,f.title,UNIX_TIMESTAMP(a.created_at) sent,UNIX_TIMESTAMP(a.decided_at) decided FROM balticrp_applications a JOIN balticrp_forms f ON f.id=a.form_id WHERE a.id=?`,
    [Number(params.id) || 0]);
  if (!a) notFound();
  const history = await query<{ id: number; title: string; status: string; sent: number }>(
    `SELECT a.id,f.title,a.status,UNIX_TIMESTAMP(a.created_at) sent FROM balticrp_applications a JOIN balticrp_forms f ON f.id=a.form_id WHERE a.discord_id=? AND a.id<>? ORDER BY a.id DESC LIMIT 10`,
    [a.discord_id, a.id]);
  let chars: Awaited<ReturnType<typeof loadCharacters>> = [];
  try { chars = await loadCharacters(await licensesOfDiscord(a.discord_id)); } catch {}
  return (
    <div className="an-narrow">
      <p><Link className="muted" href="/panel/admin/anketos">Grįžti į sąrašą</Link></p>
      {searchParams.m && MSG[searchParams.m] && <div className="alert ok">{MSG[searchParams.m]}</div>}
      <div className="page-head"><h1>{a.name}</h1><span className={`badge ${STATUS[a.status][0]}`}>{STATUS[a.status][1]}</span></div>
      <p className="muted">{a.title}, išsiųsta {when(a.sent)}. Discord ID {a.discord_id}</p>
      <p>{chars.length ? chars.map((c) => `${c.firstname} ${c.lastname} (${c.jobLabel})`).join(', ') : <span className="muted">Personažų nerasta.</span>}</p>
      <div className="card pad">
        {(JSON.parse(a.answers) as string[][]).map(([q, v], i) => <div key={i} className="an-qa"><small>{q}</small><p className="an-wrap">{v}</p></div>)}
      </div>
      {history.length > 0 && <div className="an-list">
        <h3>Kitos šio žaidėjo anketos</h3>
        {history.map((h) => <Link key={h.id} className="card an-item" href={`/panel/admin/anketos/${h.id}`}><span>{h.title} <small>{when(h.sent)}</small></span><span className={`badge ${STATUS[h.status][0]}`}>{STATUS[h.status][1]}</span></Link>)}
      </div>}
      <form action={decide} className="card pad an-form" key={`${a.id}-${a.status}`}>
        <input type="hidden" name="id" value={a.id} />
        <label className="fld"><span>Vidinė pastaba (mato tik adminai)</span><textarea className="input" name="note" maxLength={1000} defaultValue={a.note || ''} /></label>
        {a.status === 'pending' ? <Decision /> : (
          <>
            <p>Sprendė {a.decided_by || 'nežinoma'} {when(a.decided)}{a.reason ? `. Komentaras: ${a.reason}` : ''}</p>
            <div className="an-row">
              <button className="btn btn-ghost" name="status" value="note">Išsaugoti pastabą</button>
              <button className="btn btn-danger" name="status" value="pending">Atšaukti sprendimą</button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}
