import Link from 'next/link';
import { listCategories, listProducts } from '@/lib/shop';
import { Emoji } from '@/components/Emoji';
import { CarImg } from '@/components/CarImg';
import { ProductBrowser } from '@/components/ProductBrowser';
import { AddToCart } from '@/components/cart';

function CatPic({ c }: { c: { image_url?: string | null; icon: string } }) {
  // eslint-disable-next-line @next/next/no-img-element
  return c.image_url ? <img className="thumb" src={c.image_url} alt="" /> : <Emoji name={c.icon} size={42} />;
}

export default async function Shop() {
  const [cats, top, all] = await Promise.all([listCategories(), listProducts({ top: 10 }), listProducts()]);
  const open = new Set(cats.map((c) => c.id));
  return (
    <>
      <h1 className="ph">Ką nori įsigyti?</h1>
      <p className="muted">Visos prekės perkamos kreditais. Pasirink kategoriją.</p>
      <div className="cats">
        {cats.map((c) => (
          c.count > 0 ? (
            <Link key={c.id} href={`/panel/shop/${c.slug}`} className="card cat">
              <CatPic c={c} />
              <div><b>{c.name}</b><small>{c.description}</small></div>
              <span className="arr">↗</span>
            </Link>
          ) : (
            <div key={c.id} className="card cat off">
              <CatPic c={c} />
              <div><b>{c.name}</b><small>Kol kas prekių nėra</small></div>
            </div>
          )
        ))}
        <Link href="/panel/vip" className="card cat"><Emoji name="vip" size={42} /><div><b>VIP planai</b><small>Privilegijos ir bonusai</small></div><span className="arr">↗</span></Link>
      </div>
      {cats.length === 0 && <div className="card empty"><h3>Parduotuvė dar tuščia</h3><p className="muted">Administratorius dar nepridėjo prekių.</p></div>}

      {all.length > 0 && (
        <>
          <h3>Visos prekės</h3>
          <ProductBrowser products={all.filter((p) => open.has(p.category_id))} categories={cats.map((c) => ({ id: c.id, name: c.name }))} />
        </>
      )}

      {top.length > 0 && (
        <div className="card pad2">
          <h4>Perkamiausi</h4>
          <div className="hscroll">
            {top.map((p) => (
              <div className="pcard" key={p.id}>
                <div className="pimg">
                  {p.image_url ? <CarImg src={p.image_url} fallback={<Emoji name="ticket" size={40} />} /> : <Emoji name="ticket" size={40} />}
                  {p.sold > 0 && <span className="sold">Pirkta {p.sold}×</span>}
                </div>
                <b>{p.name}</b>
                <div className="prow"><span>{p.price} kr.</span><AddToCart id={p.id} /></div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
