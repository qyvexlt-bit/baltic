import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCategory, listProducts } from '@/lib/shop';
import { Emoji } from '@/components/Emoji';
import { ProductBrowser } from '@/components/ProductBrowser';

export default async function Category({ params }: { params: { slug: string } }) {
  const cat = await getCategory(params.slug);
  if (!cat) notFound();
  const products = await listProducts({ categoryId: cat.id });
  return (
    <>
      <p><Link href="/panel/shop" className="muted">← Parduotuvė</Link></p>
      <div className="page-head"><Emoji name={cat.icon} size={48} /><div><h1 className="ph">{cat.name}</h1><p className="muted">{cat.description}</p></div></div>
      {products.length === 0 ? <div className="card empty"><h3>Prekių nėra</h3></div> : <ProductBrowser products={products} />}
    </>
  );
}
