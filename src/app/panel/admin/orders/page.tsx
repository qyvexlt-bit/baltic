import { query } from '@/lib/db';
import { requirePanelAdmin } from '@/lib/panel';
import { fmtDate } from '@/lib/format';
import { deliverItem } from '../actions';

export default async function AdminOrders() {
  await requirePanelAdmin();
  const rows = await query<any>(
    `SELECT i.id, i.name, i.qty, i.price, i.status, i.info, o.char_name, o.discord_id, o.created_at
       FROM balticrp_order_items i JOIN balticrp_orders o ON o.id = i.order_id ORDER BY i.status='pending' DESC, i.id DESC LIMIT 200`);
  return (
    <>
      <h1 className="ph">Užsakymai</h1>
      <p className="muted">Automobiliai išduodami automatiškai. Rankinės prekės laukia, kol pažymėsi kaip išduotas.</p>
      <div className="card pad2"><div className="tbl-wrap"><table className="tbl">
        <thead><tr><th>Prekė</th><th>Žaidėjas</th><th>Kaina</th><th>Data</th><th>Būsena</th><th /></tr></thead>
        <tbody>{rows.map((r: any) => (
          <tr key={r.id}><td>{r.name}{r.qty > 1 ? ` ×${r.qty}` : ''}{r.info && <><br /><small className="muted">{r.info}</small></>}</td>
            <td>{r.char_name}<br /><small className="muted">{r.discord_id}</small></td><td>{Number(r.price) * Number(r.qty)} kr.</td><td>{fmtDate(r.created_at)}</td>
            <td><span className={`badge ${r.status === 'delivered' ? 'ok' : 'warn'}`}>{r.status === 'delivered' ? 'Įvykdyta' : 'Laukia'}</span></td>
            <td>{r.status === 'pending' && <form action={deliverItem}><input type="hidden" name="id" value={r.id} /><button className="btn btn-primary btn-sm">Išduota</button></form>}</td></tr>))}</tbody>
      </table></div></div>
    </>
  );
}
