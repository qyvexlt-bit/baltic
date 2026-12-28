import Link from 'next/link';
import { query } from '@/lib/db';
import { requirePanelAdmin } from '@/lib/panel';
import { ensureForms, BANNER, type Form } from '@/lib/forms';
import { parseQuestions } from '@/lib/form-shared';
import { ImageUpload } from '@/components/ImageUpload';
import { Questions } from '@/components/forms/Questions';
import { deleteForm, saveForm } from '../../../anketos/actions';

const MSG: Record<string, string> = {
  saved: 'Anketa išsaugota.', deleted: 'Anketa ištrinta.',
  used: 'Ši anketa turi gautų atsakymų, todėl jos ištrinti negalima. Uždaryk ją.', empty: 'Reikia pavadinimo ir bent vieno klausimo.',
};
const NEW: Form = { id: 0, slug: '', title: '', description: '', banner: BANNER, questions: '', is_open: 1, cooldown_days: 0 };

export default async function Page({ searchParams }: { searchParams: { m?: string } }) {
  await requirePanelAdmin();
  await ensureForms();
  const forms = await query<Form>(`SELECT * FROM balticrp_forms ORDER BY id`);
  return (
    <div className="an-narrow">
      <p><Link className="muted" href="/panel/admin/anketos">Grįžti į gautas anketas</Link></p>
      <div className="page-head"><h1>Anketų kūrimas</h1></div>
      {searchParams.m && MSG[searchParams.m] && <div className="alert ok">{MSG[searchParams.m]}</div>}
      <div className="an-list">
        {[...forms, NEW].map((f) => (
          <details key={`${f.id}-${forms.length}`} className="card an-item">
            <summary>
              <b>{f.id ? f.title : 'Nauja anketa'}</b>
              {!!f.id && <span className="muted small">/anketos/{f.slug}</span>}
              {!!f.id && <span className={`badge ${f.is_open ? 'ok' : 'bad'}`}>{f.is_open ? 'Atidaryta' : 'Uždaryta'}</span>}
            </summary>
            <form action={saveForm} className="an-form">
              <input type="hidden" name="id" value={f.id} />
              <label className="fld"><span>Adresas: balticrp.lt/panel/anketos/…</span><input className="input" name="slug" defaultValue={f.slug} maxLength={28} placeholder="pvz. gauja" /></label>
              {!!f.id && <p className="muted small"><a href={`/panel/anketos/${f.slug}`} target="_blank">/panel/anketos/{f.slug}</a></p>}
              <label className="fld"><span>Pavadinimas</span><input className="input" name="title" defaultValue={f.title} maxLength={80} required /></label>
              <label className="fld"><span>Aprašymas</span><input className="input" name="description" defaultValue={f.description} maxLength={300} /></label>
              <Questions initial={parseQuestions(f.questions)} />
              <label className="fld"><span>Po atmetimo vėl pildyti galima po (dienų)</span><input className="input" type="number" name="cooldown_days" min={0} max={365} defaultValue={f.cooldown_days} /></label>
              <ImageUpload name="banner" label="Nuotrauka" value={f.banner} />
              <label className="an-check"><input type="checkbox" name="is_open" defaultChecked={!!f.is_open} /> Priimti naujas anketas</label>
              <button className="btn btn-primary">{f.id ? 'Išsaugoti' : 'Sukurti anketą'}</button>
            </form>
            {!!f.id && <details className="an-qa"><summary>Ištrinti anketą</summary>
              <form action={deleteForm} className="an-row"><input type="hidden" name="id" value={f.id} /><button className="btn btn-danger btn-sm">Taip, ištrinti</button></form>
            </details>}
          </details>
        ))}
      </div>
    </div>
  );
}
