import Link from 'next/link';
import { query } from '@/lib/db';
import { getSession } from '@/lib/session';
import { ensureForms, getLook, type Form } from '@/lib/forms';
import { lookStyle } from '@/lib/look';

export const dynamic = 'force-dynamic';

export default async function Page() {
  await ensureForms();
  const [look, user, forms] = await Promise.all([getLook(), getSession(), query<Form>(`SELECT * FROM balticrp_forms ORDER BY is_open DESC, id`)]);
  return (
    <div className={`container an-view an-public ${look.layout}`} style={lookStyle(look.accent)}>
      {look.header && <img className="an-cover" src={look.header} alt="" />}
      <h1>{look.title}</h1>
      <p className="muted an-wrap">{look.intro}</p>
      <div className="an-grid">
        {forms.map((f) => (
          <div key={f.id} className="card an-card">
            {look.images && <img src={f.banner} alt="" />}
            <div className="an-body">
              <h3>{f.title}</h3>
              <p className="muted">{f.description}</p>
              {!f.is_open ? <span className="badge bad">Uždaryta</span>
                : user ? <Link className="btn btn-primary" href={`/panel/anketos/${f.slug}`}>{look.button}</Link>
                : <a className="btn btn-primary" href="/api/auth/login">Prisijungti su Discord</a>}
            </div>
          </div>
        ))}
      </div>
      {!forms.length && <p className="muted">Šiuo metu anketų nėra.</p>}
    </div>
  );
}
