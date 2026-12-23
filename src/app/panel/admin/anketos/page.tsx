import { query } from '@/lib/db';
import { requirePanelAdmin } from '@/lib/panel';
import { ensureForms, type Form } from '@/lib/forms';
import { ImageUpload } from '@/components/ImageUpload';
import { decide, saveForm } from '../../anketos/actions';

const MSG: Record<string, string> = { saved: 'Anketa išsaugota.', done: 'Sprendimas išsaugotas. Botas netrukus išsiųs DM.' };

export default async function Page({ searchParams }: { searchParams: { m?: string } }) {
  await requirePanelAdmin();
  await ensureForms();
  const forms = await query<Form>(`SELECT * FROM balticrp_forms ORDER BY id`);
  const apps = await query<{ id: number; name: string; discord_id: string; answers: string; title: string }>(
    `SELECT a.id,a.name,a.discord_id,a.answers,f.title FROM balticrp_applications a JOIN balticrp_forms f ON f.id=a.form_id WHERE a.status='pending' ORDER BY a.id LIMIT 100`);
  return (
    <div className="an-narrow">
      <div className="page-head"><h1>Anketų valdymas</h1></div>
      {searchParams.m && MSG[searchParams.m] && <div className="alert an-ok">{MSG[searchParams.m]}</div>}
      <h3>Laukia sprendimo ({apps.length})</h3>
      {!apps.length && <p className="muted">Naujų anketų nėra.</p>}
      {apps.map((a) => (
        <details key={a.id} className="card pad">
          <summary><b>{a.name}</b> <span className="muted">{a.title}, Discord ID {a.discord_id}</span></summary>
          {(JSON.parse(a.answers) as string[][]).map(([q, v], i) => <div key={i} className="an-qa"><small>{q}</small><p>{v}</p></div>)}
          <form action={decide} className="an-btns">
            <input type="hidden" name="id" value={a.id} />
            <button className="btn btn-primary" name="status" value="accepted">Priimti</button>
            <button className="btn btn-danger" name="status" value="rejected">Atmesti</button>
          </form>
        </details>
      ))}
      <h3 className="an-h">Redaguoti anketas</h3>
      {forms.map((f) => (
        <details key={f.id} className="card pad">
          <summary><b>{f.title}</b> <span className={`badge ${f.is_open ? 'ok' : 'bad'}`}>{f.is_open ? 'Atidaryta' : 'Uždaryta'}</span></summary>
          <form action={saveForm} className="an-form">
            <input type="hidden" name="id" value={f.id} />
            <label className="fld"><span>Pavadinimas</span><input className="input" name="title" defaultValue={f.title} required /></label>
            <label className="fld"><span>Aprašymas</span><input className="input" name="description" defaultValue={f.description} /></label>
            <label className="fld"><span>Klausimai (vienas eilutėje)</span><textarea className="input" name="questions" rows={7} defaultValue={f.questions} required /></label>
            <ImageUpload name="banner" label="Banner" value={f.banner} />
            <label><input type="checkbox" name="is_open" defaultChecked={!!f.is_open} /> Priimti naujas anketas</label>
            <button className="btn btn-primary">Išsaugoti</button>
          </form>
        </details>
      ))}
    </div>
  );
}
