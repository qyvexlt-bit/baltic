import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCategory, listProducts } from '@/lib/shop';
import { Emoji } from '@/components/Emoji';
import { AddToCart } from '@/components/cart';

export default async function Category({ params }: { params: { slug: string } }) {
  const cat = await getCategory(params.slug);
  if (!cat) notFound();
  const products = await listProducts({ categoryId: cat.id });
  return (
    <>
      <p><Link href="/panel/shop" className="muted">← Parduotuvė</Link></p>
      <div className="page-head"><Emoji name={cat.icon} size={48} /><div><h1 className="ph">{cat.name}</h1><p className="muted">{cat.description}</p></div></div>
      {products.length === 0 ? <div className="card empty"><h3>Prekių nėra</h3></div> : (
        <div className="pgrid">
          {products.map((p) => (
            <div className="card pcard big" key={p.id}>
              <div className="pimg">{p.image_url ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.image_url} alt="" /> : <Emoji name={cat.icon} size={44} />}
                {p.sold > 0 && <span className="sold">Pirkta {p.sold}×</span>}</div>
              <b>{p.name}</b>
              {p.description && <small className="muted">{p.description}</small>}
              <div className="prow"><span>{p.price} kr.</span><AddToCart id={p.id} /></div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
