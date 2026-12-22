import { query } from '@/lib/db';
import { requirePanelAdmin } from '@/lib/panel';
import { ENTITIES } from '@/lib/entities';
import { EntityAdmin } from '@/components/EntityAdmin';
import { importF5Shop } from '../actions';

export default async function Products() {
  await requirePanelAdmin();
  const cats = await query<any>(`SELECT id, name FROM balticrp_shop_categories ORDER BY sort, id`);
  const refOptions = { category_id: cats.map((c: any) => ({ value: String(c.id), label: c.name })) };
  return (
    <>
      <h1 className="ph">Prekės</h1>
      <h3>Kategorijos</h3>
      <EntityAdmin entity={ENTITIES.categories} />
      <h3>Prekės</h3>
      <form action={importF5Shop} className="card pad2 row-h">
        <span className="muted small">Sukurti prekes iš žaidimo F5 parduotuvės (newday_f5_shop). Jau esamos praleidžiamos.</span>
        <button className="btn btn-ghost btn-sm" type="submit">Importuoti iš F5</button>
      </form>
      {cats.length === 0 ? <p className="muted">Pirmiausia sukurk bent vieną kategoriją.</p> : <EntityAdmin entity={ENTITIES.products} refOptions={refOptions} />}
    </>
  );
}
