import { notFound } from 'next/navigation';
import { query } from '@/lib/db';
import { getPanel } from '@/lib/panel';
import { ensureForms, lines, type Form } from '@/lib/forms';
import { apply } from '../actions';

export default async function Page({ params }: { params: { slug: string } }) {
  await getPanel();
  await ensureForms();
  const [f] = await query<Form>(`SELECT * FROM balticrp_forms WHERE slug=? AND is_open=1`, [params.slug]);
  if (!f) notFound();
  return (
    <div className="an-narrow">
      <div className="card an-card"><img src={f.banner} alt="" /><div className="an-body"><h3>{f.title}</h3><p className="muted">{f.description}</p></div></div>
      <form action={apply} className="card pad an-form">
        <input type="hidden" name="id" value={f.id} />
        {lines(f.questions).map((q, i) => <label key={i} className="fld"><span>{q}</span><textarea className="input" name={`q${i}`} rows={3} maxLength={1500} required /></label>)}
        <button className="btn btn-primary">Siųsti anketą</button>
      </form>
    </div>
  );
}
