'use client';
import { CartArt } from './Art';
import { useEffect, useRef, useState, useTransition } from 'react';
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
/** null = krepšelis dar neperskaitytas (kad nesumirksėtų „tuščias“). */
function useCart(): CartMap | null {
  const [cart, setCart] = useState<CartMap | null>(null);
  useEffect(() => {
    const sync = () => setCart(read());
    sync();
    window.addEventListener('brp-cart', sync);
    window.addEventListener('storage', sync);
    return () => { window.removeEventListener('brp-cart', sync); window.removeEventListener('storage', sync); };
  }, []);
  return cart;
}

const count = (c: CartMap) => Object.values(c).reduce((a, b) => a + b, 0);

/** Krepšelis nuvažiuoja nuo mygtuko iki krepšelio viršutinėje juostoje. */
function driveToBadge(from: HTMLElement) {
  const target = document.querySelector<HTMLElement>('[data-cart-target]');
  const icon = target?.querySelector('svg');
  if (!target || !icon || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const a = from.getBoundingClientRect();
  const b = icon.getBoundingClientRect();
  const size = 34;
  const car = document.createElement('span');
  car.className = 'cart-drive rolling';
  car.appendChild(icon.cloneNode(true));
  document.body.appendChild(car);

  const x0 = a.left + a.width / 2 - size / 2, y0 = a.top - size + 6;
  const x1 = b.left + b.width / 2 - size / 2, y1 = b.top + b.height / 2 - size / 2;
  const dir = x1 >= x0 ? 1 : -1; // žiūri į tą pusę, į kurią važiuoja
  const at = (x: number, y: number, tilt: number, scale = 1) =>
    `translate(${x}px, ${y}px) scale(${dir * scale}, ${scale}) rotate(${tilt}deg)`;
  car.animate(
    [
      { transform: at(x0, y0, 0), offset: 0 },
      { transform: at(x0 - dir * 14, y0, -8), offset: 0.14 }, // įsibėgėja
      { transform: at(x0 + dir * 56, y0, 4), offset: 0.38 },  // pavažiuoja
      { transform: at(x1, y1, -14, 0.6), offset: 1 },         // užvažiuoja į viršų
    ],
    { duration: 950, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'both' },
  ).onfinish = () => {
    car.remove();
    target.classList.remove('bump');
    void target.offsetWidth; // paleidžia animaciją iš naujo
    target.classList.add('bump');
  };
}

export function CartBadge() {
  const n = count(useCart() ?? {});
  return (
    <Link href="/panel/cart" className="chip chip-btn cart-chip" data-cart-target>
      <CartArt size={18} /> Krepšelis{n > 0 && <b className="chip-n">{n}</b>}
    </Link>
  );
}

export function AddToCart({ id }: { id: number }) {
  const [done, setDone] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <button
      type="button"
      className={`btn btn-primary btn-sm add-btn ${done ? 'added' : ''}`}
      aria-live="polite"
      onClick={(e) => {
        const c = read();
        c[id] = Math.min((c[id] || 0) + 1, 20);
        write(c);
        driveToBadge(e.currentTarget);
        setDone((d) => d + 1);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setDone(0), 1400);
      }}
    >
      <span className="add-label">{done ? 'Pridėta' : 'Į krepšelį'}</span>
      {done > 0 && <span className="add-run rolling" key={done}><CartArt size={20} load={1} /></span>}
    </button>
  );
}

/** Kelias su važiuojančiu krepšeliu: „idle“ – vietoje rieda, „go“ – išvažiuoja su pirkiniais. */
function CartScene({ mode }: { mode: 'idle' | 'go' }) {
  return (
    <div className={`scene ${mode} rolling`} aria-hidden>
      <span className="scene-cart"><i /><i /><i /><CartArt size={72} load={mode === 'go' ? 2 : 0} /></span>
      <span className="road" />
    </div>
  );
}

/** Krepšelis važiuoja juosta tiek, kiek kreditų sudaro suma. */
function CreditTrack({ total, credits, pending }: { total: number; credits: number; pending: boolean }) {
  const [moving, setMoving] = useState(true);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(true);
    setMoving(true);
    const t = setTimeout(() => setMoving(false), 900);
    return () => clearTimeout(t);
  }, [total, credits]);
  const part = !ready ? 0 : credits > 0 ? Math.min(total / credits, 1) : 1;
  return (
    <div className={`track ${total > credits ? 'over' : ''} ${moving || pending ? 'rolling' : ''}`} aria-hidden>
      <span className="track-cart" style={{ left: `calc((100% - 34px) * ${part})` }}><CartArt size={34} load={2} /></span>
      <span className="track-line"><i style={{ width: `${part * 100}%` }} /></span>
    </div>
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
  const ids = cart ? Object.keys(cart).join(',') : null;

  useEffect(() => {
    if (ids === null) return;
    if (!ids) { setProducts([]); setLoaded(true); return; }
    fetch(`/api/shop/products?ids=${ids}`).then((r) => r.json()).then((d) => { setProducts(d.products || []); setLoaded(true); }).catch(() => setLoaded(true));
  }, [ids]);

  const rows = products.filter((p) => cart?.[p.id]);
  const total = rows.reduce((n, p) => n + p.price * (cart?.[p.id] ?? 0), 0);
  const items = rows.reduce((n, p) => n + (cart?.[p.id] ?? 0), 0);
  const short = total - credits;
  const kr = (n: number) => `${n.toLocaleString('lt-LT')} kr.`;

  const setQty = (id: number, q: number) => {
    setMsg(null);
    const c = read();
    if (q <= 0) delete c[id]; else c[id] = Math.min(q, 20);
    write(c);
  };

  if (!cart || !loaded) {
    return <div className="card empty"><CartScene mode="idle" /><p className="muted">Kraunama…</p></div>;
  }

  if (rows.length === 0) {
    return msg?.ok ? (
      <div className="card empty" role="status">
        <CartScene mode="go" />
        <h3>Pirkinys išvažiavo</h3>
        <p className="muted">{msg.text}</p>
        <Link className="btn btn-ghost" href="/panel/shop">Grįžti į parduotuvę</Link>
      </div>
    ) : (
      <div className="card empty">
        <CartScene mode="idle" />
        <h3>Krepšelis tuščias</h3>
        <p className="muted">Pridėk prekių iš parduotuvės.</p>
        <Link className="btn btn-primary" href="/panel/shop">Į parduotuvę</Link>
      </div>
    );
  }

  return (
    <div className="cart-grid">
      <div className="cart-list">
        {rows.map((p) => (
          <div className="card cart-row" key={p.id}>
            <div className="cart-pic">
              {p.image_url ? <CarImg src={p.image_url} fallback={<CartArt size={28} />} /> : <CartArt size={28} />}
            </div>
            <div className="cart-name"><b>{p.name}</b><small>{kr(p.price)} / vnt.</small></div>
            <div className="qty">
              <button type="button" aria-label="Mažiau" onClick={() => setQty(p.id, cart[p.id] - 1)}>−</button>
              <span>{cart[p.id]}</span>
              <button type="button" aria-label="Daugiau" disabled={cart[p.id] >= 20} onClick={() => setQty(p.id, cart[p.id] + 1)}>+</button>
            </div>
            <b className="cart-sum">{kr(p.price * cart[p.id])}</b>
            <button type="button" className="cart-del" aria-label={`Išimti: ${p.name}`} onClick={() => setQty(p.id, 0)}>×</button>
          </div>
        ))}
      </div>

      <aside className="card cart-side">
        <h4>Santrauka</h4>
        {msg && !msg.ok && <div className="alert bad sm" role="alert">{msg.text}</div>}
        <CreditTrack total={total} credits={credits} pending={pending} />
        <dl>
          <div><dt>Prekės</dt><dd>{items}</dd></div>
          <div><dt>Turi kreditų</dt><dd>{kr(credits)}</dd></div>
          <div className={short > 0 ? 'bad-t' : ''}><dt>{short > 0 ? 'Trūksta' : 'Liks'}</dt><dd>{kr(Math.abs(short))}</dd></div>
          <div className="sum"><dt>Iš viso</dt><dd>{kr(total)}</dd></div>
        </dl>
        {short > 0 ? (
          <Link className="btn btn-primary btn-block" href="/panel/topup">Papildyti kreditus</Link>
        ) : (
          <button
            type="button"
            className="btn btn-primary btn-block"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const r = await doCheckout(rows.map((p) => ({ id: p.id, qty: cart[p.id] })));
                setMsg({ ok: r.ok, text: r.message });
                if (r.ok) { write({}); router.refresh(); }
              })
            }
          >
            {pending ? 'Vykdoma…' : 'Pirkti'}
          </button>
        )}
        <Link className="cart-more" href="/panel/shop">Tęsti apsipirkimą</Link>
      </aside>
    </div>
  );
}
