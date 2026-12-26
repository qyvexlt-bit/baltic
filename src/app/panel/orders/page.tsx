import Link from 'next/link';
import { query } from '@/lib/db';
import { getPanel } from '@/lib/panel';
import { fmtDate } from '@/lib/format';

export default async function Orders() {
  const p = await getPanel();
  if (!p.active) return null;
  if (!p.active) return null;
  const rows = await query<any>(
    `SELECT o.id, o.total, o.created_at, i.name, i.qty, i.price, i.status, i.info
       FROM balticrp_orders o JOIN balticrp_order_items i ON i.order_id = o.id
      WHERE o.identifier = ? ORDER BY o.id DESC, i.id`, [p.active!.identifier]);
  const orders = new Map<number, any>();
  for (const r of rows) {
    if (!orders.has(r.id)) orders.set(r.id, { id: r.id, total: Number(r.total), at: r.created_at, items: [] });
    orders.get(r.id).items.push(r);
  }
  const list = [...orders.values()];
  const spent = list.reduce((n, o) => n + o.total, 0);
  return (
    <>
      <div className="card pad2 sumrow">
        <div><small>Išleista kreditų</small><b>{spent} kr.</b></div>
        <div><small>Užsakymų</small><b>{list.length}</b></div>
      </div>
      {list.length === 0 ? (
        <div className="card empty"><h3>Pirkimų dar nėra</h3><p className="muted">Kai ką nors nusipirksi parduotuvėje, užsakymas atsiras čia.</p><Link className="btn btn-ghost" href="/panel/shop">Į parduotuvę</Link></div>
      ) : list.map((o) => (
        <div className="card pad2" key={o.id}>
          <div className="row-h"><b>Užsakymas #{o.id}</b><span className="muted small">{fmtDate(o.at)} • {o.total} kr.</span></div>
          <ul className="plain">{o.items.map((it: any, i: number) => (
            <li key={i}><span>{it.name}{it.qty > 1 ? ` ×${it.qty}` : ''}{it.info && <small className="muted"> {it.info}</small>}</span>
              <span className={`badge ${it.status === 'delivered' ? 'ok' : 'warn'}`}>{it.status === 'delivered' ? 'Įvykdyta' : 'Laukia išdavimo'}</span></li>))}</ul>
        </div>
      ))}
    </>
  );
}
