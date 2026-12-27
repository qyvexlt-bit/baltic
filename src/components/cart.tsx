'use client';
import { CartArt } from './Art';
import { afterBuy, canBuy, discounted, durationText, untilText } from '@/lib/vip-shared';
import { Icon } from './Icon';
import { useEffect, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { doCheckout } from '@/app/panel/actions';
import { CarImg } from '@/components/CarImg';
import { burst, cartBar, goToPayment, payOverlay } from '@/lib/fx';
import { GiftPicker, type Friend } from './GiftPicker';
import { ask } from '@/lib/ask';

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

/** Prekės nuotrauka (arba dovana) lanku nuskrenda į krepšelį viršutinėje juostoje. */
function flyToCart(from: HTMLElement) {
  const target = document.querySelector<HTMLElement>('[data-cart-target]');
  const icon = target?.querySelector('svg');
  if (!target || !icon || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const img = from.closest('.pcard, .modal-box')?.querySelector<HTMLImageElement>('img');
  const a = (img ?? from).getBoundingClientRect();
  const b = icon.getBoundingClientRect();
  const size = 72;
  const x0 = a.left + a.width / 2 - size / 2, y0 = a.top + a.height / 2 - size / 2;
  const x1 = b.left + b.width / 2 - size / 2, y1 = b.top + b.height / 2 - size / 2;
  const cx = (x0 + x1) / 2, cy = Math.max(Math.min(y0, y1) - 140, -20); // lanko viršūnė
  const frames: Keyframe[] = Array.from({ length: 31 }, (_, i) => {
    const t = i / 30, m = 1 - t;
    const x = m * m * x0 + 2 * m * t * cx + t * t * x1;
    const y = m * m * y0 + 2 * m * t * cy + t * t * y1;
    const scale = t < 0.2 ? 0.6 + t * 3 : 1.2 - (t - 0.2) * 1.2;
    return { transform: `translate(${x}px, ${y}px) scale(${scale}) rotate(${t * 360}deg)`, offset: t };
  });
  // pagrindinis burbulas ir trys „uodegos“ kopijos
  for (let k = 3; k >= 0; k--) {
    const fly = document.createElement('span');
    fly.className = k ? 'cart-fly ghost' : 'cart-fly';
    if (!k) {
      if (img?.currentSrc) { const c = document.createElement('img'); c.src = img.currentSrc; c.alt = ''; fly.appendChild(c); }
      else fly.textContent = from.closest('.tier') ? '👑' : '🎁';
    }
    document.body.appendChild(fly);
    fly.animate(frames, { duration: 850, delay: k * 55, easing: 'cubic-bezier(.5,.05,.4,1)', fill: 'both' }).onfinish = () => {
      fly.remove();
      if (k) return;
      target.classList.remove('bump');
      void target.offsetWidth; // paleidžia animaciją iš naujo
      target.classList.add('bump');
      const ring = document.createElement('span');
      ring.className = 'cart-ring';
      ring.style.left = `${x1 + size / 2}px`;
      ring.style.top = `${y1 + size / 2}px`;
      document.body.appendChild(ring);
      setTimeout(() => ring.remove(), 700);
    };
  }
}

export function CartBadge() {
  const n = count(useCart() ?? {});
  return (
    <Link href="/panel/cart" className="chip chip-btn cart-chip" data-cart-target>
      <CartArt size={18} /> Krepšelis{n > 0 && <b className="chip-n" key={n}>{n}</b>}
    </Link>
  );
}

/**
 * Raktai krepšelyje: „12“ – prekė, „v3“ – VIP planas.
 */
export function AddToCart({ id, label = 'Į krepšelį', className = '' }: {
  id: number | string; label?: string; className?: string;
}) {
  const [done, setDone] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const router = useRouter();
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <button
      type="button"
      className={`btn btn-primary btn-sm add-btn ${className} ${done ? 'added' : ''}`}
      aria-live="polite"
      onClick={(e) => {
        const c = read();
        const key = String(id);
        if (key.startsWith('v')) {
          // VIP gali būti tik vienas: kitas planas pakeistų pirmąjį
          for (const k of Object.keys(c)) if (k.startsWith('v')) delete c[k];
          c[key] = 1;
        } else c[key] = Math.min((c[key] || 0) + 1, 20);
        write(c);
        burst(e.currentTarget);
        flyToCart(e.currentTarget);
        cartBar(() => router.push('/panel/cart'));
        setDone((d) => d + 1);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setDone(0), 1400);
      }}
    >
      <span className="add-label">{done ? '✓ Pridėta' : label}</span>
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


interface Row {
  key: string; id: number; name: string; note: string; price: number; qty: number; max: number;
  image: string | null; vip?: boolean; tier?: string;
}
interface Info {
  products: { id: number; name: string; price: number; image_url: string | null }[];
  vips: { id: number; name: string; tier: string; price: number; days: number }[];
}
type Msg = { ok: boolean; text: string } | null;

const kr = (n: number) => `${n.toLocaleString('lt-LT')} kr.`;

function buildRows(cart: CartMap, info: Info): Row[] {
  const rows: Row[] = [];
  for (const [key, qty] of Object.entries(cart)) {
    const kind = /^\D/.test(key) ? key[0] : '';
    const id = Number(kind ? key.slice(1) : key);
    const base = { key, id, qty, max: 20, image: null };
    if (kind === 'v') {
      const v = info.vips.find((x) => x.id === id);
      if (v) rows.push({ ...base, qty: 1, max: 1, vip: true, tier: v.tier, name: `VIP ${v.name}`, note: 'Pasirink trukmę', price: v.price });
    } else {
      const p = info.products.find((x) => x.id === id);
      if (p) rows.push({ ...base, name: p.name, note: `${kr(p.price)} / vnt.`, price: p.price, image: p.image_url });
    }
  }
  return rows;
}

export function CartView({ credits, vipTier, vipExpires = 0, discount = 0 }: { credits: number; vipTier?: string | null; vipExpires?: number; discount?: number }) {
  const cart = useCart();
  const router = useRouter();
  const [info, setInfo] = useState<Info | null>(null);
  const [failed, setFailed] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const [pending, start] = useTransition();
  const [gifting, setGifting] = useState(false);
  const [friend, setFriend] = useState<Friend | null>(null);
  const keys = cart ? Object.keys(cart).sort().join(',') : null;

  useEffect(() => {
    if (keys === null) return;
    let off = false;
    const list = keys.split(',');
    const pick = (re: RegExp) => list.filter((k) => re.test(k)).map((k) => k.replace(/^\D/, '')).join(',');
    fetch(`/api/shop/products?ids=${pick(/^\d/)}&vip=${pick(/^v/)}`)
      .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
      .then((d: Info) => {
        if (off) return;
        setFailed(false);
        setInfo(d);
        // išmetam tai, kas nebeparduodama, kad neliktų „vaiduoklių“ skaičiuke
        const c = read();
        const known = new Set(buildRows(c, d).map((r) => r.key));
        const gone = list.filter((k) => k && c[k] && !known.has(k));
        if (gone.length) {
          gone.forEach((k) => delete c[k]);
          write(c);
          setMsg({ ok: false, text: 'Kai kurių prekių nebeparduodama, jos išimtos iš krepšelio.' });
        }
      })
      .catch(() => { if (!off) setFailed(true); });
    return () => { off = true; };
  }, [keys]);

  const rows = cart && info ? buildRows(cart, info) : [];
  // ta pati formulė kaip serveryje; VIP planams nuolaida netaikoma
  const unit = (r: Row) => (r.vip ? r.price : discounted(r.price, discount));
  const total = rows.reduce((n, r) => n + unit(r) * r.qty, 0);
  const saved = rows.reduce((n, r) => n + (r.price - unit(r)) * r.qty, 0);
  const short = total - credits;
  const vip = rows.find((r) => r.vip);
  const replaces = vip && vipTier && vip.tier !== vipTier;
  const current = vipTier ? { tier: vipTier, expires: vipExpires } : null;
  const plan = vip && info?.vips.find((v) => v.id === vip.id);
  const blocked = !gifting && !!plan && !canBuy(current, plan.tier, plan.days);
  const result = plan && !gifting && !blocked ? afterBuy(current, plan.tier, plan.days, Math.floor(Date.now() / 1000)) : null;

  const setQty = (r: Row, q: number) => {
    setMsg(null);
    const c = read();
    if (q <= 0) delete c[r.key]; else c[r.key] = Math.min(q, r.max);
    write(c);
  };
  // kita to paties VIP lygio trukmė: krepšelyje pakeičiamas plano raktas
  const pickPlan = (old: string, id: number) => {
    setMsg(null);
    const c = read();
    delete c[old];
    c[`v${id}`] = 1;
    write(c);
  };
  const buy = async () => {
    const to = gifting ? friend : null;
    if (gifting && !to) return;
    if (to && !(await ask(`Dovanoti pirkinį už ${kr(total)} gavėjui ${to.name ?? to.id}? Atšaukti nebus galima.`))) return;
    start(async () => {
      const fx = payOverlay(to ? 'Pakuojama dovana…' : 'Apmokama…', kr(total));
      try {
        const r = await doCheckout(rows.filter((x) => !x.vip).map((x) => ({ id: x.id, qty: x.qty })), vip?.id, to?.id);
        fx.done(r.ok, r.ok ? (to ? 'Dovana išsiųsta! 🎁' : 'Apmokėta!') : r.message);
        setMsg({ ok: r.ok, text: r.message });
        if (r.ok) { write({}); setGifting(false); router.refresh(); }
      } catch {
        const text = 'Ryšio klaida. Prieš bandydamas dar kartą patikrink „Pirkimai“.';
        fx.done(false, text);
        setMsg({ ok: false, text });
      }
    });
  };

  if (failed) return <div className="card empty"><h3>Nepavyko užkrauti krepšelio</h3><button type="button" className="btn btn-ghost" onClick={() => location.reload()}>Bandyti dar kartą</button></div>;
  if (!cart || !info || (Object.keys(cart).length > 0 && rows.length === 0)) {
    return <div className="card empty"><CartScene mode="idle" /><p className="muted">Kraunama…</p></div>;
  }

  if (rows.length === 0) {
    return (
      <div className="card empty">
        <CartScene mode={msg?.ok ? 'go' : 'idle'} />
        <h3>{msg?.ok ? 'Pirkinys išvažiavo' : 'Krepšelis tuščias'}</h3>
        <p className="muted" role="status">{msg?.text ?? 'Pridėk prekių ar VIP planą.'}</p>
        <div className="chips">
          <Link className="btn btn-primary" href="/panel/shop">Į parduotuvę</Link>
          {vipTier ? <Link className="btn btn-ghost" href="/panel/vip/club">VIP klubas</Link> : <Link className="btn btn-ghost" href="/panel/vip">VIP planai</Link>}
        </div>
      </div>
    );
  }

  const line = (r: Row) => (
    <div className={`card cart-row ${r.vip ? 'is-vip' : ''}`} key={r.vip ? 'vip' : r.key}>
      <div className="cart-pic">
        {r.image ? <CarImg src={r.image} fallback={<CartArt size={28} />} />
          : r.vip ? <Icon name="vip" size={28} /> : <CartArt size={28} />}
      </div>
      <div className="cart-name"><b>{r.name}</b><small>{r.note}</small></div>
      {r.max > 1 ? (
        <div className="qty">
          <button type="button" aria-label="Mažiau" onClick={() => setQty(r, r.qty - 1)}>−</button>
          <span>{r.qty}</span>
          <button type="button" aria-label="Daugiau" disabled={r.qty >= r.max} onClick={() => setQty(r, r.qty + 1)}>+</button>
        </div>
      ) : <span className="qty-one">1 vnt.</span>}
      <b className="cart-sum">{unit(r) < r.price && <s>{kr(r.price * r.qty)}</s>}{kr(unit(r) * r.qty)}</b>
      <button type="button" className="cart-del" aria-label={`Išimti: ${r.name}`} onClick={() => setQty(r, 0)}>×</button>
      {r.vip && (
        <div className="dur" role="radiogroup" aria-label="VIP trukmė">
          {info.vips.filter((v) => v.tier === r.tier && (gifting || v.id === r.id || canBuy(current, v.tier, v.days))).map((v) => (
            <button type="button" key={v.id} role="radio" aria-checked={v.id === r.id} disabled={pending}
              className={v.id === r.id ? 'on' : ''} onClick={() => pickPlan(r.key, v.id)}>
              <span>{durationText(v.days)}</span><b>{kr(v.price)}</b>
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="cart-grid">
      <div className="cart-list">
        {msg && <div className={`alert ${msg.ok ? 'ok' : 'bad'}`} role="status">{msg.text}</div>}
        {rows.map(line)}
      </div>

      <aside className="card cart-side">
        <h4>Santrauka</h4>
        <CreditTrack total={total} credits={credits} pending={pending} />
        <dl>
          {saved > 0 && <div className="ok-t"><dt>VIP nuolaida −{discount}%</dt><dd>−{kr(saved)}</dd></div>}
          <div><dt>Turi kreditų</dt><dd>{kr(credits)}</dd></div>
          <div className={short > 0 ? 'bad-t' : ''}><dt>{short > 0 ? 'Trūksta' : 'Liks'}</dt><dd>{kr(Math.abs(short))}</dd></div>
          <div className="sum"><dt>Iš viso</dt><dd>{kr(total)}</dd></div>
        </dl>
        {result && (
          <div className="alert sm ok" role="status">
            {result.same && <div>Dabar: {untilText(vipExpires)}</div>}
            <div>{result.same ? 'Po pratęsimo' : 'Po pirkimo'}: <b>{result.until}</b></div>
            <div>Iš viso VIP: <b>{result.total}</b>, VIP kaina {kr(vip!.price)}</div>
          </div>
        )}
        {blocked && <p className="bad-t small">Tavo VIP galioja visam laikui, todėl šį planą gali tik dovanoti.</p>}
        {replaces && !gifting && !blocked && <p className="bad-t small">Dabar turi VIP „{vipTier}“. Nupirkus kitą planą, likęs jo laikas dings.</p>}
        {short > 0 ? (
          <button type="button" className="btn btn-primary btn-block" onClick={() => goToPayment(`Trūksta ${kr(short)}`, () => router.push('/panel/topup'), 'Einam papildyti…')}>Papildyti kreditus</button>
        ) : (
          <button type="button" className="btn btn-primary btn-block" disabled={pending || blocked || (gifting && !friend)} onClick={buy}>{pending ? 'Vykdoma…' : gifting ? '🎁 Siųsti dovaną' : 'Pirkti'}</button>
        )}
        {short <= 0 && (
          <button type="button" className="btn btn-ghost btn-block" disabled={pending} onClick={() => { setGifting(!gifting); setFriend(null); }}>{gifting ? 'Pirkti sau' : '🎁 Dovanoti draugui'}</button>
        )}
        {gifting && short <= 0 && <GiftPicker onChange={setFriend} />}
        <Link className="cart-more" href="/panel/shop">Tęsti apsipirkimą</Link>
      </aside>
    </div>
  );
}
