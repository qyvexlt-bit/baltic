import Link from 'next/link';
import { notFound } from 'next/navigation';
import { query } from '@/lib/db';
import { getPanel } from '@/lib/panel';
import { ensureForms, type Form } from '@/lib/forms';
import { parseQuestions } from '@/lib/form-shared';
import { ApplyForm } from '@/components/forms/ApplyForm';

export default async function Page({ params }: { params: { slug: string } }) {
  const p = await getPanel();
  await ensureForms();
  const [f] = await query<Form>(`SELECT * FROM balticrp_forms WHERE slug=? AND is_open=1`, [params.slug]);
  if (!f) notFound();
  return (
    <div className="an-narrow">
      <p><Link className="muted" href="/panel/anketos">Grįžti į anketas</Link></p>
      <div className="card an-card"><img src={f.banner} alt="" /><div className="an-body"><h3>{f.title}</h3><p className="muted">{f.description}</p></div></div>
      <ApplyForm id={f.id} questions={parseQuestions(f.questions)} draftKey={`brp_anketa_${p.user.discordId}_${f.id}`} />
    </div>
  );
}
