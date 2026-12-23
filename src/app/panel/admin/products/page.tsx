import { query } from '@/lib/db';
import { requirePanelAdmin } from '@/lib/panel';
import { ENTITIES } from '@/lib/entities';
import { EntityAdmin } from '@/components/EntityAdmin';
import { BulkImport } from '@/components/BulkImport';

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
      {cats.length === 0 ? <p className="muted">Pirmiausia sukurk bent vieną kategoriją.</p> : (
        <>
          <BulkImport categories={cats.map((c: any) => ({ id: Number(c.id), name: String(c.name) }))} />
          <EntityAdmin entity={ENTITIES.products} refOptions={refOptions} />
        </>
      )}
    </>
  );
}
