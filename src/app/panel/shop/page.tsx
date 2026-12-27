import { listCategories, listProducts } from '@/lib/shop';
import { getPanel } from '@/lib/panel';
import { ShopBrowser } from '@/components/ShopBrowser';

export default async function Shop() {
  const [p, cats, all] = await Promise.all([getPanel(), listCategories(), listProducts()]);
  const shown = new Set(cats.map((c) => c.id));
  const products = all.filter((x) => shown.has(x.category_id));
  return (
    <>
      <h1 className="ph">Parduotuvė</h1>
      {!!p.tier?.discount && <div className="alert ok">Tavo {p.tier.name} nuolaida −{p.tier.discount}% pritaikoma krepšelyje.</div>}
      {products.length === 0 ? (
        <div className="card empty"><h3>Parduotuvė dar tuščia</h3><p className="muted">Administratorius dar nepridėjo prekių.</p></div>
      ) : (
        <ShopBrowser products={products} categories={cats} credits={p.credits} />
      )}
    </>
  );
}
