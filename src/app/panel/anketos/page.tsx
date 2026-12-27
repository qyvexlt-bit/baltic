import Link from 'next/link';
import { query } from '@/lib/db';
import { getPanel } from '@/lib/panel';
import { ensureForms, getLook, type Form } from '@/lib/forms';
import { parseQuestions, STATUS, when } from '@/lib/form-shared';
import { lookStyle } from '@/lib/look';
import { withdraw } from './actions';

type Mine = { id: number; form_id: number; title: string; status: string; answers: string; reason: string | null; sent: number; decided: number | null };

export default async function Page({ searchParams }: { searchParams: { m?: string } }) {
  const p = await getPanel();
  await ensureForms();
  const forms = await query<Form>(`SELECT * FROM balticrp_forms ORDER BY is_open DESC, id`);
  const mine = await query<Mine>(
    `SELECT a.id,a.form_id,f.title,a.status,a.answers,a.reason,UNIX_TIMESTAMP(a.created_at) sent,UNIX_TIMESTAMP(a.decided_at) decided
     FROM balticrp_applications a JOIN balticrp_forms f ON f.id=a.form_id WHERE a.discord_id=? ORDER BY a.id DESC LIMIT 20`, [p.user.discordId]);
  const look = await getLook();
  const now = Date.now() / 1000;
  return (
    <div className={`an-view ${look.layout}`} style={lookStyle(look.accent)}>
      {look.header && <img className="an-cover" src={look.header} alt="" />}
      <div className="page-head"><h1>{look.title}</h1></div>
      {look.intro && <p className="muted an-wrap an-intro">{look.intro}</p>}
      {searchParams.m === 'withdrawn' && <div className="alert ok">Anketa atšaukta.</div>}
      <div className="an-grid">
        {forms.map((f) => {
          const own = mine.filter((a) => a.form_id === f.id);
          const waiting = own.some((a) => a.status === 'pending');
          const no = own.find((a) => a.status === 'rejected' && a.decided);
          const until = no && f.cooldown_days ? Number(no.decided) + f.cooldown_days * 86400 : 0;
          return (
            <div key={f.id} className="card an-card">
              {look.images && <img src={f.banner} alt="" />}
              <div className="an-body">
                <h3>{f.title}</h3>
                <p className="muted">{f.description}</p>
                <small>Klausimų: {parseQuestions(f.questions).length}</small>
                {!f.is_open ? <span className="badge bad">Uždaryta</span>
                  : waiting ? <span className="badge warn">Tavo anketa laukia sprendimo</span>
                  : until > now ? <span className="badge">Vėl galėsi pildyti {when(until)}</span>
                  : <Link className="btn btn-primary" href={`/panel/anketos/${f.slug}`}>{look.button}</Link>}
              </div>
            </div>
          );
        })}
      </div>
      {!forms.length && <p className="muted">Šiuo metu anketų nėra.</p>}
      {mine.length > 0 && <h3 className="an-qa">Mano anketos</h3>}
      <div className="an-list">
        {mine.map((a) => (
          <details key={a.id} className="card an-item">
            <summary><span><b>{a.title}</b> <small>{when(a.sent)}</small></span><span className={`badge ${STATUS[a.status][0]}`}>{STATUS[a.status][1]}</span></summary>
            <ol className="an-steps">
              <li className="on">Išsiųsta</li>
              <li className="on">{a.status === 'pending' ? 'Laukia peržiūros' : 'Peržiūrėta'}</li>
              <li className={a.status === 'pending' ? '' : `on ${a.status === 'rejected' ? 'bad' : ''}`}>{a.status === 'pending' ? 'Atsakymas' : STATUS[a.status][1]}</li>
            </ol>
            {a.reason && <div className="alert an-wrap"><b>Administracijos komentaras:</b> {a.reason}</div>}
            {(JSON.parse(a.answers) as string[][]).map(([q, v], i) => <div key={i} className="an-qa"><small>{q}</small><p className="an-wrap">{v}</p></div>)}
            {a.status === 'pending' && (
              <details className="an-qa">
                <summary>Atšaukti anketą</summary>
                <form action={withdraw} className="an-row">
                  <input type="hidden" name="id" value={a.id} />
                  <button className="btn btn-danger btn-sm">Taip, ištrinti mano anketą</button>
                </form>
              </details>
            )}
          </details>
        ))}
      </div>
    </div>
  );
}
