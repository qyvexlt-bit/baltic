'use client';
import { CartArt } from './Art';
import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { doCheckout } from '@/app/panel/actions';
import { CarImg } from '@/components/CarImg';

const KEY = 'brp_cart';
type CartMap = Record<string, number>;

function read(): CartMap {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; }
}
function write(c: CartMap) {
  try { localStorage.setItem(KEY, JSON.stringify(c)); } catch {}
  window.dispatchEvent(new Event('brp-cart'));
}
function useCart(): CartMap {
  const [cart, setCart] = useState<CartMap>({});
  useEffect(() => {
    const sync = () => setCart(read());
    sync();
    window.addEventListener('brp-cart', sync);
    window.addEventListener('storage', sync);
    return () => { window.removeEventListener('brp-cart', sync); window.removeEventListener('storage', sync); };
  }, []);
  return cart;
}

export function CartBadge() {
  const cart = useCart();
  const n = Object.values(cart).reduce((a, b) => a + b, 0);
  return (
    <Link href="/panel/cart" className="chip chip-btn">
      <CartArt size={18} /> Krepšelis{n > 0 && <b className="chip-n">{n}</b>}
    </Link>
  );
}

export function AddToCart({ id }: { id: number }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-primary btn-sm"
      onClick={() => {
        const c = read();
        c[id] = Math.min((c[id] || 0) + 1, 20);
        write(c);
        setDone(true);
        setTimeout(() => setDone(false), 1400);
      }}
    >
      {done ? '✓ Pridėta' : 'Į krepšelį'}
    </button>
  );
}

interface P { id: number; name: string; price: number; image_url: string | null }

export function CartView({ credits }: { credits: number }) {
  const cart = useCart();
  const router = useRouter();
  const [products, setProducts] = useState<P[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const ids = Object.keys(cart).join(',');

  useEffect(() => {
    if (!ids) { setProducts([]); setLoaded(true); return; }
    fetch(`/api/shop/products?ids=${ids}`).then((r) => r.json()).then((d) => { setProducts(d.products || []); setLoaded(true); }).catch(() => setLoaded(true));
  }, [ids]);

  const rows = products.filter((p) => cart[p.id]);
  const total = rows.reduce((n, p) => n + p.price * cart[p.id], 0);

  const setQty = (id: number, q: number) => {
    const c = read();
    if (q <= 0) delete c[id]; else c[id] = Math.min(q, 20);
    write(c);
  };

  if (loaded && rows.length === 0 && !msg?.ok) {
    return (
      <div className="card empty">
        <div className="empty-ico"><CartArt size={56} /></div>
        <h3>Krepšelis tuščias</h3>
        <p className="muted">Pridėk prekių iš parduotuvės.</p>
        <Link className="btn btn-ghost" href="/panel/shop">Į parduotuvę</Link>
      </div>
    );
  }

  return (
    <div className="card pad">
      {msg && <div className={`alert ${msg.ok ? 'ok' : 'bad'}`}>{msg.text}</div>}
      <div className="cart-list">
        {rows.map((p) => (
          <div className="cart-row" key={p.id}>
            {p.image_url ? <CarImg src={p.image_url} fallback={<div className="cart-ph"><CartArt size={28} /></div>} /> : <div className="cart-ph"><CartArt size={28} /></div>}
            <div className="cart-name"><b>{p.name}</b><small>{p.price} kr.</small></div>
            <div className="qty">
              <button type="button" onClick={() => setQty(p.id, cart[p.id] - 1)}>−</button>
              <span>{cart[p.id]}</span>
              <button type="button" onClick={() => setQty(p.id, cart[p.id] + 1)}>+</button>
            </div>
            <b className="cart-sum">{p.price * cart[p.id]} kr.</b>
          </div>
        ))}
      </div>
      {rows.length > 0 && (
        <div className="cart-foot">
          <div><span className="muted">Iš viso</span><b className="big">{total} kr.</b><small className={credits < total ? 'bad-t' : 'muted'}> Turi: {credits} kr.</small></div>
          <button
            className="btn btn-primary"
            disabled={pending || credits < total}
            onClick={() =>
              start(async () => {
                const r = await doCheckout(rows.map((p) => ({ id: p.id, qty: cart[p.id] })));
                setMsg({ ok: r.ok, text: r.message });
                if (r.ok) { write({}); router.refresh(); }
              })
            }
          >
            {pending ? 'Vykdoma…' : credits < total ? 'Nepakanka kreditų' : 'Pirkti'}
          </button>
        </div>
      )}
    </div>
  );
}
